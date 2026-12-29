"""Configuración común a todos los entornos. Los secretos vienen del entorno."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = False
ALLOWED_HOSTS = []

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "django.contrib.gis",
    "django.contrib.postgres",
    "rest_framework",
    "drf_spectacular",
    "allauth",
    "allauth.account",
    "allauth.headless",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.google",
    "apps.users",
    "apps.cities",
    "apps.places",
    "apps.photos",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "allauth.account.middleware.AccountMiddleware",
]

ROOT_URLCONF = "config.urls"
ASGI_APPLICATION = "config.asgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

DATABASES = {
    "default": {
        "ENGINE": "django.contrib.gis.db.backends.postgis",
        "NAME": os.environ["POSTGRES_DB"],
        "USER": os.environ["POSTGRES_USER"],
        "PASSWORD": os.environ["POSTGRES_PASSWORD"],
        "HOST": os.environ["POSTGRES_HOST"],
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
    }
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_USER_MODEL = "users.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{name}"}
    for name in (
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    )
]

AUTHENTICATION_BACKENDS = [
    # Nombre de usuario y contraseña, solo para la administración de Django.
    "django.contrib.auth.backends.ModelBackend",
    # Correo y contraseña, o Google, para la app móvil y el panel web.
    "allauth.account.auth_backends.AuthenticationBackend",
]

# Duración de una sesión, en segundos.
SESSION_COOKIE_AGE = 60 * 60 * 24 * 30

# Cuentas (django-allauth). Solo se usa su API, no sus páginas.
HEADLESS_ONLY = True
HEADLESS_CLIENTS = ["app"]
# allauth exige estas direcciones para algunos correos. Los textos de SPOT no las
# muestran, porque la app todavía no tiene enlaces propios.
HEADLESS_FRONTEND_URLS = {
    "account_signup": "spot://registro",
    "account_reset_password": "spot://recuperar",
}
ACCOUNT_LOGIN_METHODS = {"email"}
ACCOUNT_SIGNUP_FIELDS = ["email*", "password1*"]
ACCOUNT_SESSION_REMEMBER = True
ACCOUNT_EMAIL_VERIFICATION = "mandatory"
ACCOUNT_EMAIL_VERIFICATION_BY_CODE_ENABLED = True
ACCOUNT_PASSWORD_RESET_BY_CODE_ENABLED = True
ACCOUNT_EMAIL_SUBJECT_PREFIX = "SPOT: "

# Google confirma de quién es el correo, así que quien ya tiene cuenta con ese
# correo entra a la misma cuenta. No activar con proveedores menos confiables.
SOCIALACCOUNT_EMAIL_AUTHENTICATION = True
SOCIALACCOUNT_EMAIL_AUTHENTICATION_AUTO_CONNECT = True

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "")
SOCIALACCOUNT_PROVIDERS = {
    "google": {
        # Sin GOOGLE_CLIENT_ID, entrar con Google queda desactivado.
        "APPS": [{"client_id": GOOGLE_CLIENT_ID, "secret": ""}]
        if GOOGLE_CLIENT_ID
        else [],
    }
}

DEFAULT_FROM_EMAIL = os.environ.get("DEFAULT_FROM_EMAIL", "SPOT <no-reply@localhost>")

LANGUAGE_CODE = "es"
TIME_ZONE = "America/Santiago"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Fotos de las personas. Para usar otro servicio, basta cambiar el almacenamiento
# "default" de STORAGES: el código no depende de que estén en este disco.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.users.authentication.SessionTokenAuthentication",
        "rest_framework.authentication.SessionAuthentication",
    ],
    # Todo endpoint exige sesión, salvo que declare lo contrario.
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_PAGINATION_CLASS": "config.pagination.DefaultPagination",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "API de SPOT",
    "DESCRIPTION": "API compartida por la app móvil y el panel web.",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # Hay varios campos "status" y "decision" con valores distintos.
    "ENUM_NAME_OVERRIDES": {
        "PlaceStatusEnum": "apps.places.models.Place.Status",
        "PhotoStatusEnum": "apps.photos.models.PlacePhoto.Status",
        "PlaceDecisionEnum": "apps.places.models.PlaceReview.Decision",
        "PhotoDecisionEnum": "apps.photos.models.PhotoReview.Decision",
    },
}
