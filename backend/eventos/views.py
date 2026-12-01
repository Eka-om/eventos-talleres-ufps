from rest_framework.viewsets import ReadOnlyModelViewSet

from .models import Asistente, Evento, Inscripcion
from .serializers import AsistenteSerializer, EventoSerializer, InscripcionSerializer


class EventoViewSet(ReadOnlyModelViewSet):
    queryset = Evento.objects.order_by("fecha", "id")
    serializer_class = EventoSerializer


class AsistenteViewSet(ReadOnlyModelViewSet):
    queryset = Asistente.objects.order_by("id")
    serializer_class = AsistenteSerializer


class InscripcionViewSet(ReadOnlyModelViewSet):
    queryset = Inscripcion.objects.select_related("evento").order_by("id")
    serializer_class = InscripcionSerializer