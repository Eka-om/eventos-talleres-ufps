from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter, SearchFilter

from rest_framework import status

from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from .models import Asistente, Evento, Inscripcion
from .serializers import (
    AsistenteSerializer,
    EventoSerializer,
    InscripcionSerializer,
    UsuarioSerializer,
)

from rest_framework.decorators import action
from rest_framework.response import Response

# Los permisos vienen de DEFAULT_PERMISSION_CLASSES en settings.py:
# leer es público, escribir pide sesión (401) y modificar un registro ajeno da 403.
class VistaConCreador(ModelViewSet):
    def perform_create(self, serializer):
        # creado_por sale del usuario autenticado con el token, nunca del cuerpo.
        serializer.save(creado_por=self.request.user)

class EventoViewSet(VistaConCreador):
    queryset = Evento.objects.all()
    serializer_class = EventoSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = {
        "lugar": ["exact"],
        "fecha": ["date__gte", "date__lte"],
    }
    search_fields = ["nombre", "descripcion"]
    ordering_fields = ["fecha", "cupo"]
    ordering = ["fecha", "id"]
    @action(detail=True, methods=["get"])
    def inscritos(self, request, pk=None):
        evento = self.get_object()
        asistentes = Asistente.objects.filter(
            inscripciones__evento=evento,
        ).order_by("id")
        datos = AsistenteSerializer(asistentes, many=True)
        return Response(datos.data)

class AsistenteViewSet(VistaConCreador):
    queryset = Asistente.objects.order_by("id")
    serializer_class = AsistenteSerializer


class InscripcionViewSet(VistaConCreador):
    queryset = Inscripcion.objects.select_related("evento").order_by("id")
    serializer_class = InscripcionSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ["evento", "asistente", "asistio"]
    @action(
        detail=True,
        methods=["post"],
        url_path="marcar-asistencia",
    )
    def marcar_asistencia(self, request, pk=None):
        inscripcion = self.get_object()
        actualizado = Inscripcion.objects.filter(
            pk=inscripcion.pk,
            asistio=False,
        ).update(asistio=True)

        if not actualizado:
            return Response(
                {"asistio": "La asistencia ya estaba marcada."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        inscripcion.asistio = True
        return Response(self.get_serializer(inscripcion).data)


class YoView(RetrieveAPIView):
    """GET /api/yo/: datos de quien hace la petición, sacados del token verificado."""

    serializer_class = UsuarioSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user
