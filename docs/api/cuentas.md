# Cuentas, perfiles y roles

El inicio de sesión usa [django-allauth](https://docs.allauth.org/en/latest/headless/) en modo API. La app móvil y el panel web usan los mismos endpoints, bajo `/api/auth/app/v1/`. La lista completa está en <http://localhost:8000/api/auth/openapi.html>, con el proyecto levantado.

## Sesión

Las respuestas de inicio de sesión traen `meta.session_token`. La app lo guarda en el almacenamiento seguro del teléfono y lo envía en cada solicitud:

```
X-Session-Token: <token>
```

Una sesión dura 30 días. Si vence o se cierra, la API responde `401` y hay que entrar de nuevo.

## Correo y contraseña

| Paso | Solicitud | Datos |
| --- | --- | --- |
| Crear cuenta | `POST auth/signup` | `email`, `password` |
| Confirmar el correo | `POST auth/email/verify` | `key` |
| Entrar | `POST auth/login` | `email`, `password` |
| Pedir un código de recuperación | `POST auth/password/request` | `email` |
| Cambiar la contraseña | `POST auth/password/reset` | `key`, `password` |
| Salir | `DELETE auth/session` | |

`key` es el código que llega por correo. Crear una cuenta y pedir la recuperación responden `401` con un `session_token` provisorio: significa que falta el código, y ese token se envía en el paso siguiente.

En desarrollo los correos no se envían. Aparecen en los registros:

```powershell
docker compose logs -f backend
```

## Google

La app obtiene un `id_token` con el inicio de sesión de Google y lo envía. El backend comprueba con Google que sea válido.

```
POST /api/auth/app/v1/auth/provider/token
{
  "provider": "google",
  "process": "login",
  "token": {"client_id": "<GOOGLE_CLIENT_ID>", "id_token": "<token de Google>"}
}
```

Si ya existe una cuenta con ese correo, entra a la misma. Si esa cuenta nunca confirmó el correo, su contraseña se anula y se pide un código, para que nadie pueda reservar el correo de otra persona.

### Crear el ID de cliente

1. En [Google Cloud](https://console.cloud.google.com/), crea un proyecto llamado `SPOT`.
2. Abre [Google Auth Platform](https://console.cloud.google.com/auth/overview) y configura el nombre de la app, un correo de contacto y el público **Externo**.
3. En [Clientes](https://console.cloud.google.com/auth/clients), crea uno de tipo **Aplicación web**. En **Orígenes autorizados de JavaScript** agrega `http://localhost` y `http://localhost:4200`.
4. Copia el **ID de cliente**, que termina en `.apps.googleusercontent.com`, en `GOOGLE_CLIENT_ID` del archivo `.env`.
5. Ejecuta `docker compose up -d` para aplicar el cambio.

El secreto del cliente no se usa. Al crear la app móvil harán falta además un cliente de Android y otro de iOS, en el mismo proyecto de Google.

## Perfil

`GET /api/me/` devuelve la cuenta propia y `PATCH /api/me/` cambia `display_name` y `bio`. El correo y el rol no se cambian ahí.

## Roles

| Rol | Permisos |
| --- | --- |
| `user` | Usa la app. Es el rol inicial. |
| `moderator` | Además, revisa contenido. |
| `admin` | Además, administra la plataforma. |

Un administrador cambia el rol en <http://localhost:8000/admin/>, en **Usuarios**. Los endpoints se protegen con `IsModerator` e `IsAdministrator`, de `apps.users.permissions`. El rol no da acceso a la administración de Django, que depende de la casilla **Es staff**.
