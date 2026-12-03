from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from .models import Asistente, Evento, Inscripcion


class EventoSerializer(serializers.ModelSerializer):
    cupos_disponibles = serializers.SerializerMethodField()
    creado_por = serializers.PrimaryKeyRelatedField(read_only=True)
    creado_por_nombre = serializers.CharField(source="creado_por.first_name", read_only=True)

    class Meta:
        model = Evento
        fields = (
            "id", "nombre", "descripcion", "fecha",
            "lugar", "cupo", "cupos_disponibles",
            "creado_por", "creado_por_nombre",
        )

    def get_cupos_disponibles(self, evento):
        return max(0, evento.cupo - evento.inscripciones.count())

class AsistenteSerializer(serializers.ModelSerializer):
    creado_por = serializers.PrimaryKeyRelatedField(read_only=True)
    creado_por_nombre = serializers.CharField(source="creado_por.first_name", read_only=True)

    class Meta:
        model = Asistente
        fields = (
            "id", "nombre", "correo", "programa",
            "creado_por", "creado_por_nombre",
        )


class InscripcionSerializer(serializers.ModelSerializer):
    evento_nombre = serializers.CharField(source="evento.nombre", read_only=True)
    creado_por = serializers.PrimaryKeyRelatedField(read_only=True)
    creado_por_nombre = serializers.CharField(source="creado_por.first_name", read_only=True)

    class Meta:
        model = Inscripcion
        fields = (
            "id", "evento", "evento_nombre", "asistente",
            "fecha_inscripcion", "asistio",
            "creado_por", "creado_por_nombre",
        )
    
        read_only_fields = ("fecha_inscripcion", "asistio")
    validators = []
    
    def validate(self, attrs):
        inscripcion = self.instance
        evento = attrs.get("evento", getattr(inscripcion, "evento", None))
        asistente = attrs.get("asistente", getattr(inscripcion, "asistente", None))

        if inscripcion and evento == inscripcion.evento and asistente == inscripcion.asistente:
            return attrs

        if evento.fecha <= timezone.now():
            raise serializers.ValidationError({
                "evento": "No se puede inscribir a alguien en un evento que ya pasó."
            })

        inscripciones = evento.inscripciones.all()
        if inscripcion:
            inscripciones = inscripciones.exclude(pk=inscripcion.pk)

        if inscripciones.filter(asistente=asistente).exists():
            raise serializers.ValidationError({
                "asistente": "Esta persona ya está inscrita en el evento."
            })

        if inscripciones.count() >= evento.cupo:
            raise serializers.ValidationError({
                "evento": "El evento ya llenó su cupo."
            })

        return attrs


class UsuarioSerializer(serializers.ModelSerializer):
    """Respuesta de GET /api/yo/."""

    nombre = serializers.CharField(source="first_name", read_only=True)
    correo = serializers.EmailField(source="email", read_only=True)

    class Meta:
        model = get_user_model()
        fields = ("id", "nombre", "correo")
