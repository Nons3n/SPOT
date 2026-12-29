# Ciudades, categorías y lugares

Explorar no requiere cuenta. Proponer un lugar sí. El detalle de cada endpoint está en <http://localhost:8000/api/docs/>, con el proyecto levantado.

## Explorar

| Solicitud | Devuelve |
| --- | --- |
| `GET /api/cities/` | Ciudades habilitadas |
| `GET /api/categories/` | Categorías habilitadas |
| `GET /api/places/` | Lugares publicados, por páginas |
| `GET /api/places/<id>/` | Ficha de un lugar |

Cada lugar incluye su portada en `cover`. Ver [fotografías](fotos.md).

Los filtros de `/api/places/` se pueden combinar:

| Filtro | Ejemplo | Efecto |
| --- | --- | --- |
| `city` | `santiago` | Lugares de esa ciudad |
| `categories` | `cafeteria,spot-fotografico` | Lugares con **cualquiera** de esas categorías |
| `search` | `mirador` | Busca en el nombre y la descripción |
| `near` | `-33.4378,-70.6505` | Ordena por cercanía y agrega `distance_m` |
| `radius` | `1000` | Metros máximos desde `near` |
| `bbox` | `-33.45,-70.66,-33.43,-70.64` | Zona visible del mapa: sur, oeste, norte, este |
| `page_size` | `200` | Resultados por página. El máximo es 200. |

La ubicación enviada en `near` no se guarda en la base de datos.

## Proponer

| Solicitud | Uso |
| --- | --- |
| `GET /api/me/proposals/` | Ver las propuestas propias y sus revisiones |
| `POST /api/me/proposals/` | Proponer un lugar |
| `PATCH /api/me/proposals/<id>/` | Corregir una propuesta. Vuelve a quedar pendiente. |

```json
{
  "name": "Café de ejemplo",
  "description": "Buen café y buena luz.",
  "address": "",
  "location": {"lat": -33.44, "lng": -70.644},
  "categories": ["cafeteria", "spot-fotografico"]
}
```

- Un lugar tiene una o más categorías.
- La ciudad se obtiene de la ubicación. Fuera del radio de una ciudad habilitada, la propuesta se rechaza.
- `possible_duplicates` avisa si ya hay un lugar parecido cerca. Es un aviso y no impide enviar la propuesta.
- Cada cuenta puede enviar 20 propuestas al día.

## Revisar

Solo para moderadores y administradores.

| Solicitud | Uso |
| --- | --- |
| `GET /api/moderation/places/?status=pending` | Lugares por revisar |
| `POST /api/moderation/places/<id>/review/` | Decidir, con `decision` y `reason` |

| Estado actual | Decisiones posibles |
| --- | --- |
| Pendiente | `approve`, `request_changes`, `reject` |
| Con cambios solicitados | `reject` |
| Aprobado | `request_changes`, `reject`. El lugar deja de ser público. |
| Rechazado | `approve` |

El motivo es obligatorio si no se aprueba. Cada decisión queda registrada con la persona, la fecha y el motivo.

Mientras no exista el panel web, también se puede revisar en <http://localhost:8000/admin/>: abre el lugar, agrega una **Revisión** al final de la página y guarda. Ahí mismo se administran las ciudades y las categorías.

## Pendiente

- Valoraciones y opiniones: falta definir sus reglas.
- Verificación por la comunidad: falta definir sus reglas.
