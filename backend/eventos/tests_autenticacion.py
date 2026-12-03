"""
Pruebas de autenticación y permisos (Parte 2 de la actividad).

No llaman a Google: se reemplaza la llamada HTTP (urlopen) por una respuesta
simulada. Cada token de prueba representa a una cuenta distinta.

Correr con:  python manage.py test eventos
"""
import io
import json
import urllib.error
from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Asistente, Evento, Inscripcion

CUENTAS = {
    "token-ana": {"localId": "uid-ana", "email": "ana@gmail.com",
                  "displayName": "Ana Pérez", "emailVerified": True},
    "token-luis": {"localId": "uid-luis", "email": "luis@gmail.com",
                   "displayName": "Luis Gómez", "emailVerified": True},
}


def google_simulado(peticion, timeout=None):
    token = json.loads(peticion.data)["idToken"]
    if token not in CUENTAS:
        # Lo que hace Google con un token alterado o expirado.
        raise urllib.error.HTTPError(peticion.full_url, 400, "INVALID_ID_TOKEN", {}, io.BytesIO(b"{}"))
    return io.BytesIO(json.dumps({"users": [CUENTAS[token]]}).encode())


@override_settings(FIREBASE_API_KEY="clave-de-prueba")
@patch("eventos.autenticacion.urllib.request.urlopen", side_effect=google_simulado)
class AutenticacionYPermisosTests(TestCase):
    def setUp(self):
        self.cliente = APIClient()
        self.evento_datos = {
            "nombre": "Taller de Django",
            "fecha": (timezone.now() + timedelta(days=10)).isoformat(),
            "lugar": "Aula 101",
            "cupo": 20,
        }

    def como(self, token):
        self.cliente.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def crear_evento(self, token="token-ana"):
        self.como(token)
        respuesta = self.cliente.post("/api/eventos/", self.evento_datos, format="json")
        self.assertEqual(respuesta.status_code, 201, respuesta.data)
        return respuesta.data

    # --- 401 -----------------------------------------------------------

    def test_leer_sin_token_responde_200(self, _):
        self.assertEqual(self.cliente.get("/api/eventos/").status_code, 200)

    def test_crear_sin_token_responde_401(self, _):
        respuesta = self.cliente.post("/api/eventos/", self.evento_datos, format="json")
        self.assertEqual(respuesta.status_code, 401)
        self.assertEqual(respuesta["WWW-Authenticate"], "Bearer")

    def test_token_alterado_responde_401(self, _):
        self.como("token-ana-alterado")
        respuesta = self.cliente.post("/api/eventos/", self.evento_datos, format="json")
        self.assertEqual(respuesta.status_code, 401)
        self.assertFalse(Evento.objects.exists())

    def test_token_alterado_tambien_da_401_al_leer(self, _):
        self.como("token-ana-alterado")
        self.assertEqual(self.cliente.get("/api/eventos/").status_code, 401)

    def test_header_sin_bearer_responde_401(self, _):
        self.cliente.credentials(HTTP_AUTHORIZATION="Token token-ana")
        respuesta = self.cliente.post("/api/eventos/", self.evento_datos, format="json")
        self.assertEqual(respuesta.status_code, 401)

    def test_correo_no_verificado_responde_401(self, _):
        CUENTAS["token-sin-verificar"] = {"localId": "uid-x", "email": "x@x.com", "emailVerified": False}
        try:
            self.como("token-sin-verificar")
            self.assertEqual(self.cliente.get("/api/yo/").status_code, 401)
        finally:
            del CUENTAS["token-sin-verificar"]

    @override_settings(FIREBASE_API_KEY="")
    def test_sin_api_key_no_deja_pasar(self, _):
        self.como("token-ana")
        respuesta = self.cliente.post("/api/eventos/", self.evento_datos, format="json")
        self.assertEqual(respuesta.status_code, 503)
        self.assertFalse(Evento.objects.exists())

    def test_acciones_post_sin_token_responden_401(self, _):
        self.assertEqual(self.cliente.post("/api/inscripciones/1/marcar-asistencia/").status_code, 401)
        self.assertEqual(self.cliente.delete("/api/eventos/1/").status_code, 401)
        self.assertEqual(self.cliente.patch("/api/eventos/1/", {}, format="json").status_code, 401)

    # --- usuario y /api/yo/ ---------------------------------------------

    def test_yo_sin_token_responde_401(self, _):
        self.assertEqual(self.cliente.get("/api/yo/").status_code, 401)

    def test_yo_devuelve_nombre_y_correo(self, _):
        self.como("token-ana")
        respuesta = self.cliente.get("/api/yo/")
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.data["nombre"], "Ana Pérez")
        self.assertEqual(respuesta.data["correo"], "ana@gmail.com")

    def test_usuario_se_crea_una_sola_vez_y_sin_contrasena(self, _):
        self.como("token-ana")
        self.cliente.get("/api/yo/")
        self.cliente.get("/api/yo/")
        usuarios = get_user_model().objects.filter(username="uid-ana")
        self.assertEqual(usuarios.count(), 1)
        self.assertFalse(usuarios.get().has_usable_password())

    # --- creado_por -----------------------------------------------------

    def test_creado_por_sale_del_token_y_no_del_cuerpo(self, _):
        self.como("token-luis")
        self.cliente.get("/api/yo/")
        luis = get_user_model().objects.get(username="uid-luis")

        self.como("token-ana")
        datos = {**self.evento_datos, "creado_por": luis.id}
        respuesta = self.cliente.post("/api/eventos/", datos, format="json")
        self.assertEqual(respuesta.status_code, 201)
        evento = Evento.objects.get(pk=respuesta.data["id"])
        self.assertEqual(evento.creado_por.username, "uid-ana")
        self.assertEqual(respuesta.data["creado_por_nombre"], "Ana Pérez")

    def test_no_se_puede_cambiar_creado_por_al_editar(self, _):
        evento = self.crear_evento("token-ana")
        self.como("token-luis")
        self.cliente.get("/api/yo/")
        luis = get_user_model().objects.get(username="uid-luis")
        self.como("token-ana")
        self.cliente.patch(f"/api/eventos/{evento['id']}/", {"creado_por": luis.id}, format="json")
        self.assertEqual(Evento.objects.get(pk=evento["id"]).creado_por.username, "uid-ana")

    # --- 403 y creador ----------------------------------------------------

    def test_otro_usuario_no_puede_editar_ni_borrar(self, _):
        evento = self.crear_evento("token-ana")
        self.como("token-luis")
        url = f"/api/eventos/{evento['id']}/"
        self.assertEqual(self.cliente.patch(url, {"cupo": 5}, format="json").status_code, 403)
        self.assertEqual(self.cliente.put(url, self.evento_datos, format="json").status_code, 403)
        self.assertEqual(self.cliente.delete(url).status_code, 403)
        self.assertTrue(Evento.objects.filter(pk=evento["id"]).exists())

    def test_creador_puede_editar_y_borrar(self, _):
        evento = self.crear_evento("token-ana")
        url = f"/api/eventos/{evento['id']}/"
        self.assertEqual(self.cliente.patch(url, {"cupo": 5}, format="json").status_code, 200)
        self.assertEqual(self.cliente.delete(url).status_code, 204)

    def test_marcar_asistencia_solo_el_creador_de_la_inscripcion(self, _):
        evento = self.crear_evento("token-ana")
        asistente = self.cliente.post(
            "/api/asistentes/",
            {"nombre": "Pedro", "correo": "pedro@ufps.edu.co", "programa": "Sistemas"},
            format="json",
        ).data
        inscripcion = self.cliente.post(
            "/api/inscripciones/",
            {"evento": evento["id"], "asistente": asistente["id"]},
            format="json",
        ).data
        url = f"/api/inscripciones/{inscripcion['id']}/marcar-asistencia/"

        self.como("token-luis")
        self.assertEqual(self.cliente.post(url).status_code, 403)
        self.assertFalse(Inscripcion.objects.get(pk=inscripcion["id"]).asistio)

        self.como("token-ana")
        self.assertEqual(self.cliente.post(url).status_code, 200)
        self.assertEqual(self.cliente.post(url).status_code, 400)  # ya estaba marcada

    def test_otro_usuario_si_puede_crear_y_leer(self, _):
        evento = self.crear_evento("token-ana")
        self.como("token-luis")
        self.assertEqual(self.cliente.get(f"/api/eventos/{evento['id']}/").status_code, 200)
        self.assertEqual(self.cliente.get(f"/api/eventos/{evento['id']}/inscritos/").status_code, 200)
        self.crear_evento("token-luis")

    def test_registro_sin_creador_no_lo_modifica_nadie(self, _):
        viejo = Asistente.objects.create(nombre="Viejo", correo="v@ufps.edu.co", programa="X")
        self.como("token-ana")
        self.assertEqual(self.cliente.delete(f"/api/asistentes/{viejo.id}/").status_code, 403)


class AdminTests(TestCase):
    def test_admin_sigue_funcionando_con_usuario_y_contrasena(self):
        get_user_model().objects.create_superuser("admin", "admin@ufps.edu.co", "clave-larga-de-prueba-123")
        self.assertTrue(self.client.login(username="admin", password="clave-larga-de-prueba-123"))
        self.assertEqual(self.client.get("/admin/eventos/evento/").status_code, 200)
