from django.contrib import admin
from django.urls import path, include
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi
from rest_framework_simplejwt.views import TokenRefreshView
from usuarios.views import LoginView, VerificarCorreoView
from .views import health_view

schema_view = get_schema_view(
   openapi.Info(
      title="PetCare API",
      default_version='v1',
      description="Documentación interactiva de la API",
   ),
   public=True,
   permission_classes=[permissions.AllowAny],
)

urlpatterns = [
    path('api/usuarios/', include('usuarios.urls')),
    path('verificar-correo/<str:token>/', VerificarCorreoView.as_view(), name='verificar_correo'),
    path('admin/', admin.site.urls),
    path('api/pacientes/', include('pacientes.urls')),
    path('api/agendamiento/', include('agendamiento.urls')),
    path('api/clinica/', include('clinica.urls')),
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('api/token/', LoginView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/health/', health_view, name='health'),
]
