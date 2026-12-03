from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


def campo_creado_por(related_name):
    # Quién creó el registro. Lo asigna la vista a partir del token verificado
    # (editable=False: no aparece en formularios ni se puede enviar en el cuerpo).
    # null=True solo para los registros que ya existían antes de este campo.
    return models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name=related_name,
        null=True,
        editable=False,
    )


class Evento(models.Model):
    nombre = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    fecha = models.DateTimeField()
    lugar = models.CharField(max_length=200)
    cupo = models.PositiveIntegerField(
        validators=[MinValueValidator(1, message="El cupo debe ser al menos 1.")]
    )
    creado_por = campo_creado_por("eventos_creados")

    def __str__(self):
        return self.nombre


class Asistente(models.Model):
    nombre = models.CharField(max_length=200)
    correo = models.EmailField(unique=True)
    programa = models.CharField(max_length=150)
    creado_por = campo_creado_por("asistentes_creados")

    def __str__(self):
        return self.nombre


class Inscripcion(models.Model):
    evento = models.ForeignKey(
        Evento,
        on_delete=models.PROTECT,
        related_name="inscripciones",
    )
    asistente = models.ForeignKey(
        Asistente,
        on_delete=models.PROTECT,
        related_name="inscripciones",
    )
    fecha_inscripcion = models.DateTimeField(auto_now_add=True)
    asistio = models.BooleanField(default=False)
    creado_por = campo_creado_por("inscripciones_creadas")

    class Meta:
        verbose_name = "inscripción"
        verbose_name_plural = "inscripciones"
        constraints = [
            models.UniqueConstraint(
                fields=["evento", "asistente"],
                name="inscripcion_unica_por_evento_y_asistente",
            ),
        ]

    def __str__(self):
        return f"{self.asistente} - {self.evento}"