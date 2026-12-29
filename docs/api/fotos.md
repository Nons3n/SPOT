# Fotografías

Ver fotos no requiere cuenta. Subir, dar like y reportar sí. El detalle de cada endpoint está en <http://localhost:8000/api/docs/>, con el proyecto levantado.

## Galería

| Solicitud | Uso |
| --- | --- |
| `GET /api/places/<id>/photos/` | Fotos publicadas de un lugar, primero las que tienen más likes |
| `POST /api/places/<id>/photos/` | Subir una foto, como `multipart/form-data` en el campo `image` |
| `PUT /api/photos/<id>/like/` | Dar like |
| `DELETE /api/photos/<id>/like/` | Quitar el like |
| `POST /api/photos/<id>/report/` | Reportar, con `reason` y `details` |
| `GET /api/me/photos/` | Fotos propias y su revisión. Acepta `?place=<id>`. |
| `DELETE /api/me/photos/<id>/` | Borrar una foto propia y sus archivos |

- Una foto nueva queda pendiente y se publica cuando alguien de moderación la aprueba.
- Quien propone un lugar puede agregarle fotos antes de que se publique.
- Cada persona da un like y hace un reporte por foto.
- La portada (`cover`) de un lugar es su foto publicada con más likes. Cuando existan los torneos, será la ganadora.
- Cada cuenta puede subir 30 fotos y enviar 30 reportes al día.
- Si una dirección de imagen empieza con `/`, es del mismo servidor que la API.

## Qué se guarda

Se aceptan archivos JPG, PNG y WebP de hasta 10 MB y 50 megapíxeles. Nunca se guarda el archivo original, sino dos copias JPG: una de hasta 2048 px por lado y una miniatura de hasta 640 px. Las copias no incluyen los datos ocultos del original, como la ubicación donde se tomó la foto, ni su nombre.

## Revisar

Solo para moderadores y administradores.

| Solicitud | Uso |
| --- | --- |
| `GET /api/moderation/photos/?status=pending` | Fotos por revisar. También `approved`, `rejected` y `reported`. |
| `POST /api/moderation/photos/<id>/review/` | Decidir, con `decision` (`approve` o `reject`) y `reason` |

El motivo es obligatorio al rechazar, y lo ve quien subió la foto. Cada decisión queda registrada con la persona, la fecha y el motivo.

Un reporte no oculta la foto por sí solo: la deja en la lista `reported`. Aprobarla de nuevo descarta los reportes y rechazarla la retira. En ambos casos los reportes quedan resueltos.

Mientras no exista el panel web, también se puede revisar en <http://localhost:8000/admin/>, en **Fotos**. Para aprobar varias, márcalas y usa la acción **Aprobar las fotos elegidas**. Para rechazar, abre la foto y agrega una **Revisión**.

## Almacenamiento

En desarrollo, los archivos quedan en `backend/media/`, que Git ignora. Para usar otro servicio, como Cloudinary, se cambia el almacenamiento `default` de `STORAGES` en la configuración.

## Pendiente

- Elegir dónde se guardarán las fotos al publicar la app.
- Las fotos pendientes o rechazadas no aparecen en la API pública, pero su archivo se abre si alguien conoce la dirección, que es larga y al azar. Conviene resolverlo al elegir el almacenamiento.
- Definir si varios reportes deben ocultar una foto antes de revisarla.
- Foto de perfil.
