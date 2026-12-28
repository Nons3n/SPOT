from allauth.headless.contrib.rest_framework.authentication import (
    XSessionTokenAuthentication,
)
from drf_spectacular.extensions import OpenApiAuthenticationExtension


class SessionTokenAuthentication(XSessionTokenAuthentication):
    """Responde 401 si la sesión venció, para que la app pida entrar de nuevo."""

    allow_invalid_session_tokens = False


class SessionTokenScheme(OpenApiAuthenticationExtension):
    target_class = SessionTokenAuthentication
    name = "sessionToken"

    def get_security_definition(self, auto_schema):
        return {"type": "apiKey", "in": "header", "name": "X-Session-Token"}
