from django.apps import AppConfig


class EventosConfig(AppConfig):
    name = 'eventos'

    def ready(self):
        # Registra el esquema Bearer del token de Firebase en Swagger.
        from . import autenticacion  # noqa: F401
