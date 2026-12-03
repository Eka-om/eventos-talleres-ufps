from rest_framework.permissions import SAFE_METHODS, BasePermission


class EsCreadorOSoloLectura(BasePermission):
    """
    Leer (GET, HEAD, OPTIONS) es libre. Editar, borrar o ejecutar una acción
    POST sobre un registro solo lo puede hacer quien lo creó; cualquier otro
    usuario con sesión recibe 403.

    Se usa junto con IsAuthenticatedOrReadOnly, que es la que responde 401
    a quien no tiene sesión.
    """

    message = "Solo quien creó este registro puede modificarlo."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.creado_por_id is not None and obj.creado_por_id == request.user.id
