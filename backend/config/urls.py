from django.contrib import admin
from django.urls import path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from django.urls import include, path


from rest_framework.routers import DefaultRouter

from eventos.views import AsistenteViewSet, EventoViewSet, InscripcionViewSet, YoView

router = DefaultRouter()
router.register("eventos", EventoViewSet)
router.register("asistentes", AsistenteViewSet)
router.register("inscripciones", InscripcionViewSet)

urlpatterns = [
    path("admin/", admin.site.urls),
    # Agrega aquí las rutas de tu app, por ejemplo:
    # path("api/", include("mi_app.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("api/yo/", YoView.as_view(), name="yo"),
    path("api/", include(router.urls)),
]
