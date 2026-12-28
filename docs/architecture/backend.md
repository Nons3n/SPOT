# Backend

Un solo proyecto Django, dividido en módulos por dominio dentro de `backend/apps/`. La app móvil y el panel web usan su API REST.

## Decisiones

| Decisión | Motivo |
| --- | --- |
| Django 5.2 LTS | Tiene soporte extendido. La siguiente LTS será la 6.2. |
| El backend corre en Docker | GeoDjango necesita GDAL, GEOS y PROJ, difíciles de instalar en Windows. También evita depender del Python de cada equipo. |
| Modelo `users.User` propio | Django hace muy difícil cambiar el modelo de usuario después de la primera migración. Tiene un rol y su perfil está en `UserProfile`. |
| Cuentas con django-allauth | Resuelve la verificación, la recuperación, los límites de intentos y Google sin escribir esa seguridad a mano. Ver [cuentas](../api/cuentas.md). |
| Endpoints cerrados por defecto | Cada endpoint público debe declararlo de forma explícita. |
| Secretos en variables de entorno | Sin `DJANGO_SECRET_KEY` o los datos de la base, el backend no arranca. |
| Una propuesta es un `Place` sin aprobar | Evita copiar datos entre dos tablas al aprobar. Las decisiones quedan en `PlaceReview`. |

## Configuración

- `config/settings/base.py`: común a todos los entornos, con `DEBUG` apagado.
- `config/settings/local.py`: solo para desarrollo.

La configuración de producción se creará en la etapa de despliegue.

## Agregar un módulo

1. En la carpeta del módulo, borra `.gitkeep` y crea `__init__.py` y `apps.py`, con `name = "apps.<módulo>"`.
2. Agrégalo a `INSTALLED_APPS` en `base.py`.
3. Usa `models.py`, `serializers.py`, `views.py`, `services.py`, `permissions.py`, `urls.py` y `tests/` según lo necesite. La lógica de negocio va en `services.py`.

## Pendiente

- Servicio para enviar correos reales, antes de publicar.
- Caché compartida para los límites de intentos, cuando haya más de un proceso.
- Celery y Redis, cuando exista la primera tarea en segundo plano.
