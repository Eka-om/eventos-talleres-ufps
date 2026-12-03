"""
Autenticación con el token de Firebase (login con Google).

El frontend inicia sesión con Google mediante Firebase y manda el ID Token
en cada petición que necesita sesión:

    Authorization: Bearer <id_token>

La API no tiene endpoint de login ni recibe contraseñas. En cada petición
verifica el token preguntándole a Google (Identity Toolkit, accounts:lookup),
que revisa la firma, la expiración, que el token sea de nuestro proyecto de
Firebase y que no esté revocado. Solo si Google lo acepta se identifica al
usuario; nunca se confía en un correo o un nombre que mande el cliente.
"""
import json
import urllib.error
import urllib.request

from django.conf import settings
from django.contrib.auth import get_user_model
from drf_spectacular.extensions import OpenApiAuthenticationExtension
from rest_framework import authentication, exceptions, status

URL_VERIFICACION = "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key={}"


class ServicioNoDisponible(exceptions.APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "No se pudo verificar la sesión en este momento. Intenta de nuevo."
    default_code = "servicio_no_disponible"


def verificar_token_con_google(token):
    """Devuelve los datos del usuario si Google acepta el token; si no, lanza 401."""
    api_key = settings.FIREBASE_API_KEY
    if not api_key:
        # Falta configurar la variable de entorno: es un error del servidor,
        # no del usuario, y nunca se deja pasar la petición sin verificar.
        raise ServicioNoDisponible("La autenticación no está configurada en el servidor.")

    peticion = urllib.request.Request(
        URL_VERIFICACION.format(api_key),
        data=json.dumps({"idToken": token}).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(peticion, timeout=10) as respuesta:
            datos = json.loads(respuesta.read())
    except urllib.error.HTTPError:
        # Google responde 400 si el token está alterado, expirado, revocado
        # o es de otro proyecto.
        raise exceptions.AuthenticationFailed("Token inválido o expirado.")
    except (urllib.error.URLError, TimeoutError, ValueError):
        raise ServicioNoDisponible()

    usuarios = datos.get("users") or []
    if not usuarios:
        raise exceptions.AuthenticationFailed("Token inválido o expirado.")

    usuario = usuarios[0]
    if usuario.get("disabled"):
        raise exceptions.AuthenticationFailed("La cuenta está deshabilitada.")
    if not usuario.get("emailVerified"):
        raise exceptions.AuthenticationFailed("El correo de la cuenta no está verificado.")
    return usuario


def obtener_o_crear_usuario(datos):
    """Busca el usuario de Django por el UID de Firebase y lo crea la primera vez."""
    User = get_user_model()
    uid = datos["localId"]  # identificador estable de la cuenta en Firebase
    nombre = (datos.get("displayName") or "")[:150]
    correo = datos.get("email") or ""

    usuario, creado = User.objects.get_or_create(
        username=uid,
        defaults={"first_name": nombre, "email": correo},
    )
    if creado:
        # Estos usuarios entran solo con Google: sin contraseña en Django,
        # así no pueden usar el login del admin.
        usuario.set_unusable_password()
        usuario.save(update_fields=["password"])
    elif usuario.first_name != nombre or usuario.email != correo:
        usuario.first_name = nombre
        usuario.email = correo
        usuario.save(update_fields=["first_name", "email"])
    return usuario


class FirebaseAuthentication(authentication.BaseAuthentication):
    palabra_clave = "Bearer"

    def authenticate(self, request):
        partes = authentication.get_authorization_header(request).split()
        if not partes:
            # Sin header: visitante anónimo. Los permisos deciden (leer sí,
            # escribir no: 401).
            return None
        if len(partes) != 2 or partes[0].decode().lower() != self.palabra_clave.lower():
            raise exceptions.AuthenticationFailed(
                "El header Authorization debe tener el formato: Bearer <token>."
            )
        try:
            token = partes[1].decode()
        except UnicodeError:
            raise exceptions.AuthenticationFailed("Token inválido o expirado.")

        datos = verificar_token_con_google(token)
        return (obtener_o_crear_usuario(datos), None)

    def authenticate_header(self, request):
        # Con este valor DRF responde 401 (y no 403) cuando falta la sesión.
        return self.palabra_clave


class FirebaseAuthenticationScheme(OpenApiAuthenticationExtension):
    """Le dice a Swagger que la API usa un token Bearer."""

    target_class = "eventos.autenticacion.FirebaseAuthentication"
    name = "FirebaseIdToken"

    def get_security_definition(self, auto_schema):
        return {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}
