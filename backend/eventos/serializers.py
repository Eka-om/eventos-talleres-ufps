from rest_framework import serializers

from .models import Asistente, Evento, Inscripcion


class EventoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Evento
        fields = ("id", "nombre", "descripcion", "fecha", "lugar", "cupo")


class AsistenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Asistente
        fields = ("id", "nombre", "correo", "programa")


class InscripcionSerializer(serializers.ModelSerializer):
    evento_nombre = serializers.CharField(source="evento.nombre", read_only=True)

    class Meta:
        model = Inscripcion
        fields = (
            "id", "evento", "evento_nombre", "asistente",
            "fecha_inscripcion", "asistio",
        )