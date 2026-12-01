from django.core.validators import MinValueValidator
from django.db import models


class Evento(models.Model):
    nombre = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    fecha = models.DateTimeField()
    lugar = models.CharField(max_length=200)
    cupo = models.PositiveIntegerField(
        validators=[MinValueValidator(1, message="El cupo debe ser al menos 1.")]
    )

    def __str__(self):
        return self.nombre


class Asistente(models.Model):
    nombre = models.CharField(max_length=200)
    correo = models.EmailField(unique=True)
    programa = models.CharField(max_length=150)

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