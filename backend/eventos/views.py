from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.viewsets import ReadOnlyModelViewSet

from .models import Asistente, Evento, Inscripcion
from .serializers import AsistenteSerializer, EventoSerializer, InscripcionSerializer

from rest_framework.decorators import action
from rest_framework.response import Response

class EventoViewSet(ReadOnlyModelViewSet):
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

class AsistenteViewSet(ReadOnlyModelViewSet):
    queryset = Asistente.objects.order_by("id")
    serializer_class = AsistenteSerializer


class InscripcionViewSet(ReadOnlyModelViewSet):
    queryset = Inscripcion.objects.select_related("evento").order_by("id")
    serializer_class = InscripcionSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ["evento", "asistente", "asistio"]