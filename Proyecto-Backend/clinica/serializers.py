from rest_framework import serializers
from .models import FichaClinica, Recordatorio


class FichaClinicaSerializer(serializers.ModelSerializer):
    mascota_nombre = serializers.CharField(source='mascota.nombre', read_only=True)
    profesional_nombre = serializers.CharField(source='profesional.__str__', read_only=True)

    class Meta:
        model = FichaClinica
        fields = '__all__'

    def validate_archivo_adjunto(self, value):
        if not value:
            return value
        max_size = 5 * 1024 * 1024  # 5 MB
        if value.size > max_size:
            raise serializers.ValidationError('El archivo no debe superar los 5 MB.')
        allowed_ext = ('.pdf', '.jpg', '.jpeg', '.png')
        if not value.name.lower().endswith(allowed_ext):
            raise serializers.ValidationError('Formato no permitido. Usa PDF, JPG o PNG.')
        return value


class RecordatorioSerializer(serializers.ModelSerializer):
    mascota_nombre = serializers.CharField(source='mascota.nombre', read_only=True)

    class Meta:
        model = Recordatorio
        fields = '__all__'
        read_only_fields = ('enviado_en', 'simulado_en', 'intentos', 'ultimo_error')