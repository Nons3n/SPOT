# SPOT

Aplicación móvil para descubrir lugares, panoramas y experiencias urbanas, con un panel web de administración. Parte en Santiago de Chile y se diseña para sumar otras ciudades.

> **Estado:** preparación inicial. El backend tiene cuentas, roles, lugares y fotografías, con propuestas, revisión y búsqueda por cercanía. La app móvil permite explorar, ver el mapa, crear una cuenta, proponer lugares y compartir fotos. Todavía no hay eventos, y el panel aún no tiene código.

## Qué hará

- **Explorar:** lugares y panoramas en tarjetas con fotografías grandes.
- **Mapa:** lugares georreferenciados con filtros por categoría combinables.
- **Agenda:** eventos con fecha y ubicación, revisados antes de publicarse.
- **Comunidad:** propuestas de lugares, fotos, opiniones y valoraciones.
- **Colecciones y rutas:** listas personales y recorridos con paradas ordenadas.
- **Progreso:** visitas, XP, insignias y torneos fotográficos.
- **Administración:** moderación de lugares, eventos, fotos y reportes.

## Tecnologías propuestas

Se confirmarán al implementar cada componente.

| Capa | Tecnología |
| --- | --- |
| App móvil | React Native, Expo y TypeScript |
| Panel web | Angular y TypeScript |
| API | Python, Django 5.2 LTS y Django REST Framework |
| Base de datos | PostgreSQL y PostGIS |
| Tareas en segundo plano | Celery y Redis |
| Notificaciones | Firebase Cloud Messaging |
| Mapas | MapLibre y OpenFreeMap |
| Imágenes | Cloudinary (por evaluar) |

El backend será un monolito modular. La app y el panel usarán la misma API REST y ninguno accederá directamente a la base de datos.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `mobile/` | Aplicación móvil |
| `admin/` | Panel web de administración y moderación |
| `backend/config/` | Configuración general de Django |
| `backend/apps/` | Módulos del backend, uno por dominio |
| `backend/integrations/` | Mapas, fuentes de eventos y almacenamiento |
| `docs/` | Arquitectura, base de datos y API |
| `infrastructure/` | Infraestructura y despliegue |

Los archivos `.gitkeep` solo sirven para que Git guarde las carpetas vacías. Se pueden borrar cuando la carpeta tenga contenido.

## Levantar el proyecto

Necesitas [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y abierto. Ejecuta los comandos en PowerShell, desde la raíz del repositorio.

1. Crea tu configuración local y cambia las claves en `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Inicia la base de datos y el backend. Si Docker pide compartir la carpeta `backend`, acepta:

   ```powershell
   docker compose up -d --build
   ```

   Usa el mismo comando después de bajar cambios, por si hay librerías nuevas.

3. Abre <http://localhost:8000/api/health/>. Debe responder `{"status":"ok"}`.

| Dirección | Qué es |
| --- | --- |
| <http://localhost:8000/api/docs/> | Documentación de la API |
| <http://localhost:8000/admin/> | Administración de Django |

Para detener todo sin borrar los datos, usa `docker compose down`.

## Comandos del backend

Con el proyecto levantado:

```powershell
# Crear un administrador
docker compose exec backend python manage.py createsuperuser

# Ejecutar las pruebas
docker compose exec backend python manage.py test

# Crear migraciones después de cambiar un modelo
docker compose exec backend python manage.py makemigrations

# Ver los registros
docker compose logs -f backend
```

Más detalles en [backend](docs/architecture/backend.md), [cuentas, perfiles y roles](docs/api/cuentas.md), [ciudades, categorías y lugares](docs/api/lugares.md) y [fotografías](docs/api/fotos.md).

## App móvil

Necesitas [Node.js](https://nodejs.org/) y Expo Go para SDK 58 en un teléfono Android, conectado a la misma red. Con el backend levantado:

```powershell
cd mobile
npm install
npx expo start
```

Escanea el código QR con Expo Go. Más detalles en [app móvil](docs/architecture/mobile.md).

## Etapas

0. Preparación
1. Base técnica
2. API y usuarios
3. Lugares
4. App móvil inicial
5. Fotografías
6. Eventos
7. Colecciones y rutas
8. Visitas y progreso
9. Torneos
10. Panel web
11. Calidad y despliegue

## Seguridad

No subas claves ni contraseñas. Guárdalas en `.env`, que Git ignora, y agrega a `.env.example` solo los nombres de las variables con valores de ejemplo.
