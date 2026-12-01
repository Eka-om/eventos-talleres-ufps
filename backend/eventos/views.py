from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter, SearchFilter

from rest_framework import status

from rest_framework.permissions import SAFE_METHODS, IsAdminUser
from rest_framework.viewsets import ModelViewSet

from .models import Asistente, Evento, Inscripcion
from .serializers import AsistenteSerializer, EventoSerializer, InscripcionSerializer

from rest_framework.decorators import action
from rest_framework.response import Response

class EscrituraSoloAdmin(IsAdminUser):
    def has_permission(self, request, view):
        return request.method in SAFE_METHODS or super().has_permission(request, view)


class VistaConEscrituraSoloAdmin(ModelViewSet):
    permission_classes = [EscrituraSoloAdmin]

class EventoViewSet(VistaConEscrituraSoloAdmin):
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

class AsistenteViewSet(VistaConEscrituraSoloAdmin):
    queryset = Asistente.objects.order_by("id")
    serializer_class = AsistenteSerializer


class InscripcionViewSet(VistaConEscrituraSoloAdmin):
    queryset = Inscripcion.objects.select_related("evento").order_by("id")
    serializer_class = InscripcionSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ["evento", "asistente", "asistio"]
    @action(
        detail=True,
        methods=["post"],
        url_path="marcar-asistencia",
        permission_classes=[IsAdminUser],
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