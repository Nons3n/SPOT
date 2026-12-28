# Backend

Un solo proyecto Django, dividido en módulos por dominio dentro de `backend/apps/`. La app móvil y el panel web usan su API REST.

## Decisiones

| Decisión | Motivo |
| --- | --- |
| Django 5.2 LTS | Tiene soporte extendido. La siguiente LTS será la 6.2. |
| El backend corre en Docker | GeoDjango necesita GDAL, GEOS y PROJ, difíciles de instalar en Windows. También evita depender del Python de cada equipo. |
| Modelo `users.User` propio | Django hace muy difícil cambiar el modelo de usuario después de la primera migración. Por ahora es igual al de Django. |
| Endpoints cerrados por defecto | Cada endpoint público debe declararlo de forma explícita. |
| Secretos en variables de entorno | Sin `DJANGO_SECRET_KEY` o los datos de la base, el backend no arranca. |

## Configuración

- `config/settings/base.py`: común a todos los entornos, con `DEBUG` apagado.
- `config/settings/local.py`: solo para desarrollo.

La configuración de producción se creará en la etapa de despliegue.

## Agregar un módulo

1. En la carpeta del módulo, borra `.gitkeep` y crea `__init__.py` y `apps.py`, con `name = "apps.<módulo>"`.
2. Agrégalo a `INSTALLED_APPS` en `base.py`.
3. Usa `models.py`, `serializers.py`, `views.py`, `services.py`, `permissions.py`, `urls.py` y `tests/` según lo necesite. La lógica de negocio va en `services.py`.

## Pendiente

- Método de autenticación de la app móvil e inicio de sesión con correo o nombre de usuario (etapa 2).
- Celery y Redis, cuando exista la primera tarea en segundo plano.
