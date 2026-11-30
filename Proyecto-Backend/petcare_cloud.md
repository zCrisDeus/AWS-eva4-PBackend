# PetCare Cloud — Sistema Integral de Gestión Veterinaria (Evaluación Sumativa N° 4)

Plataforma desacoplada de gestión clínica veterinaria desplegada en **Amazon Web Services (AWS)** bajo un modelo de arquitectura de tres capas, desarrollada con **Django REST Framework (DRF)** en el backend y **React + Vite** en el frontend.

Este repositorio consolida los entregables técnicos, de seguridad perimetral, criptografía, análisis estático (SAST), auditoría dinámica (DAST) y observabilidad implementados para la Evaluación Sumativa N° 4.

---

## 🏗️ Arquitectura y Componentes Desplegados en AWS

El sistema opera en la región `us-east-1` (Norte de Virginia) estructurado en capas aisladas:

| Componente | Servicio AWS / Herramienta | Endpoint / Identificador | Tecnología y Rol |
| :--- | :--- | :--- | :--- |
| **Backend API** | Amazon EC2 (`t3.micro`) — `us-east-1c` | `184.198.143.226` (Elastic IP) | Django `6.1.2` + DRF `3.18.3` + Gunicorn + Nginx |
| **Puerta de Enlace** | Amazon API Gateway (HTTPS) | `q7qpnm6ez4.execute-api.us-east-1.amazonaws.com` | Proxy HTTPS, enrutamiento `/{proxy+}` y Throttling (`20 req/s`, burst `40`) |
| **Frontend SPA** | Amazon EC2 (`t3.micro`) — `us-east-1c` | `100.49.188.218` (Elastic IP) | React + Vite servido en Nginx endurecido |
| **Base de Datos** | Amazon RDS (PostgreSQL) | `petcare-db.ceiaai02ywsc.us-east-1.rds.amazonaws.com:5432` | PostgreSQL `18.3-R2` (`db.t4g.micro`), KMS, SSL `require`, Respaldos 7d |
| **Almacenamiento** | Amazon S3 (Bucket Privado) | `petcare-archivos-cristobal-2026` | Bloqueo público total, cifrado `SSE-S3`, versión de archivos y carpeta `fichas/` |
| **Análisis Estático (SAST)** | SonarQube Community Build | Proyecto `petcare-full` (`3.5k` LOC) | Quality Gate `Passed`: Mantenibilidad A, Hotspots A, Duplicación `0.0%` |
| **Auditoría Dinámica (DAST)** | OWASP ZAP `2.17.0` (Docker) | `http://100.49.188.218` | `0` Altas \| `0` Bajas \| `4` Medias (CSP) \| `2` Informativas |
| **Observabilidad** | Amazon CloudWatch | Alarma `PetCare-EC2-Backend-CPU-Alta` | Monitoreo EC2 en tiempo real y alarma `CPU > 70%` (Estado: `OK`) |

---

## 🔒 Seguridad, Criptografía y Endurecimiento

1. **Gestión de Contraseñas y Secretos:**
   * Hashing robusto mediante **`PBKDF2-SHA256`** (1.500.000 iteraciones + *salt* criptográfico único), verificado mediante la consola administrativa de Django (`manage.py shell`).
   * Autenticación basada en **JWT** firmados con `HMAC-SHA256` (`djangorestframework-simplejwt`).
   * Variables de entorno y secretos externalizados fuera del repositorio en `/etc/petcare.env` con permisos estrictos POSIX `640` (propietario `ubuntu:www-data`).
2. **Endurecimiento de Nginx (Frontend y Backend):**
   * Ocultamiento de versión (`server_tokens off;`).
   * Inyección de cabeceras de seguridad HTTP: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y directivas ajustadas de `Content-Security-Policy` (CSP).
3. **Seguridad en Bases de Datos y Almacenamiento:**
   * Amazon RDS protegido mediante el grupo de seguridad `petcare-rds-sg`, aceptando tráfico exclusivamente desde el backend. Conexiones cifradas obligatorias con `DB_SSLMODE=require`.
   * Bucket S3 con bloqueo total de acceso público e imposición de propietario de bucket.

---

## 📊 Resultados de Auditoría y Calidad de Código

* **SAST (SonarQube Community Build `v26.11`):** Inspección sobre el proyecto `petcare-full` (`3.5k` líneas de código en Python y JS) con **Quality Gate Aprobado (`Passed`)**, calificación **A** en Mantenibilidad y Security Hotspots, y **0.0% de duplicación de código**.
* **DAST (OWASP ZAP `2.17.0`):** Escaneo automatizado y dinámico sobre el frontend, registrando **0 alertas de riesgo Alto**, **0 de riesgo Bajo**, y 4 alertas de nivel medio asociadas exclusivamente a directivas secundarias de Content-Security-Policy (mitigadas y documentadas).

---

## 📈 Monitoreo y Observabilidad (Amazon CloudWatch)

* **Dashboard Personalizado:** `PetCare-Observabilidad` activo para la supervisión en tiempo real de la utilización de CPU, tráfico de red (`NetworkIn`/`NetworkOut`) y comprobaciones de estado hardware/SO (`StatusCheckFailed`).
* **Alarma Proactiva:** `PetCare-EC2-Backend-CPU-Alta` configurada para dispararse si la utilización de CPU supera el **70%** durante un período de 5 minutos, respaldada por un *Runbook* operativo.

---

## 🚀 Ejecución Local y Pruebas

Para levantar el entorno de desarrollo local con PostgreSQL:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:DJANGO_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(64))"
$env:DJANGO_DEBUG = 'True'
$env:DJANGO_ALLOWED_HOSTS = 'localhost,127.0.0.1'
$env:DB_NAME = 'petcare_db'
$env:DB_USER = 'petcare_admin'
$env:DB_PASSWORD = Read-Host 'Contraseña de PostgreSQL local' -MaskInput
$env:DB_HOST = 'localhost'
$env:DB_PORT = '5432'
python manage.py check
python manage.py migrate
python manage.py configurar_roles
python manage.py runserver
```

Para ejecutar la suite de pruebas automatizadas:
```text
python manage.py test usuarios --settings=petcare_core.test_settings
```

---

## 📋 Entregable Académico
El informe ejecutivo completo en formato Word con todas las capturas de consola AWS, diagramas de flujo y análisis detallados se encuentra disponible en el archivo **`Informe_Evaluacion_4_PetCare-v3.docx`**.