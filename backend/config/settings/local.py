"""Desarrollo local. No usar en un servidor público."""

from .base import *  # noqa: F403

DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]

# Los correos no se envían: aparecen en los registros del backend.
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# Documentación de los endpoints de cuentas en /api/auth/openapi.html
HEADLESS_SERVE_SPECIFICATION = True
