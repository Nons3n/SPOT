# App móvil

App de React Native con Expo SDK 58 y TypeScript. Se prueba primero en Android.

## Carpetas

| Carpeta | Contenido |
| --- | --- |
| `app/` | Pantallas. Cada archivo es una ruta de Expo Router |
| `src/components/` | Piezas de interfaz compartidas, incluido el mapa |
| `src/hooks/` | Ubicación, catálogo y formularios |
| `src/services/` | Llamadas a la API y almacenamiento de la sesión |
| `src/store/` | Sesión de la persona |
| `src/types/`, `src/utils/` | Tipos de la API, colores y textos |

## Abrirla en un teléfono Android

1. Instala Expo Go para SDK 58 desde <https://expo.dev/go?sdkVersion=58&platform=android&device=true>. La versión de Play Store puede no ser compatible.
2. Conecta el teléfono a la misma red que el PC.
3. Con el backend levantado, ejecuta en `mobile/`:

   ```powershell
   npm install
   npx expo start
   ```

4. Escanea el código QR desde Expo Go.

Los correos de prueba no se envían: el código para confirmar una cuenta aparece en `docker compose logs backend`.

## Conexión con el backend

En desarrollo, el teléfono solo habla con el servidor de Expo (puerto 8081), que reenvía `/api/` y `/media/` al backend. Así el backend sigue abierto únicamente en el PC. Está en `metro.config.js`; si cambias el puerto del backend, define `BACKEND_PORT`.

Una versión instalable no tiene ese servidor y necesitará `EXPO_PUBLIC_API_URL` con la dirección pública de la API.

## Sesión

El token se guarda cifrado con `expo-secure-store`. Las consultas personales usan claves que empiezan por `"mine"` y se borran al cerrar la sesión.

## Mapa

Usa MapLibre dentro de un WebView, con mapas de OpenFreeMap basados en OpenStreetMap. No necesita cuenta ni clave y funciona en Expo Go. Requiere internet, y la atribución que aparece en el mapa es obligatoria.

OpenFreeMap es gratuito y no garantiza disponibilidad. Antes de publicar hay que decidir si se mantiene o se cambia de proveedor. El cambio afecta solo a `src/components/map/`.

## Fotografías

La foto se elige con `expo-image-picker` y se achica a 2048 px antes de enviarla, para gastar menos datos. Se envía con `File` de `expo-file-system`, porque el `fetch` de Expo no admite la forma `{ uri, name, type }`. Un lugar sin fotos usa el color y el ícono de su categoría.

La galería indica si la persona dio like, así que con la sesión iniciada también usa una clave `"mine"`.

## Comprobaciones

```powershell
npm run typecheck
npx expo-doctor
npx expo export --platform android
```

## Pendiente

- Inicio de sesión con Google.
- Pruebas automáticas de la app.
