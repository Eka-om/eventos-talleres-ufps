from django.contrib import admin

from .models import Asistente, Evento, Inscripcion

admin.site.register(Evento)
admin.site.register(Asistente)
admin.site.register(Inscripcion)