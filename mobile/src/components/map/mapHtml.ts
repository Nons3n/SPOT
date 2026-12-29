import type { Coordinates } from "../../types";
import { colors } from "../../utils/theme";

const LIBRARY = "https://unpkg.com/maplibre-gl@5.24.2/dist/maplibre-gl";
// Mapa gratuito y sin clave, con datos de OpenStreetMap.
const STYLE = "https://tiles.openfreemap.org/styles/liberty";

/** Texto JSON que se puede insertar en un <script> sin cerrarlo. */
export function safeJson(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function mapHtml(center: Coordinates, zoom: number) {
  return `<!doctype html>
<html lang="es">
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<link rel="stylesheet" href="${LIBRARY}.css" integrity="sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK" crossorigin="anonymous">
<style>
html,body,#map{margin:0;height:100%;background:${colors.background}}
.pin{width:34px;height:34px;box-sizing:border-box;border:3px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.35)}
.pin.selected{width:44px;height:44px}
.me{width:16px;height:16px;border:3px solid #fff;border-radius:50%;background:#2B6CF6;box-shadow:0 0 0 6px rgba(43,108,246,.2)}
</style>
</head>
<body>
<div id="map"></div>
<script src="${LIBRARY}.js" integrity="sha384-X6kbdejl82fAIaiA17OIV7LfhWyT6rQvwuUjE6h1+vcrMM+DMjVkzy6lgHDrNksF" crossorigin="anonymous"></script>
<script>
(function () {
  function send(message) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  if (!window.maplibregl) return send({ type: "error" });
  var map;
  try {
    map = new maplibregl.Map({
      container: "map",
      style: "${STYLE}",
      center: [${center.lng}, ${center.lat}],
      zoom: ${zoom},
      attributionControl: { compact: false },
      dragRotate: false,
      pitchWithRotate: false
    });
  } catch (error) {
    return send({ type: "error" });
  }
  map.touchZoomRotate.disableRotation();
  var markers = {};
  var me = null;

  function reportView() {
    var c = map.getCenter();
    var b = map.getBounds();
    send({
      type: "move",
      center: { lat: c.lat, lng: c.lng },
      bbox: [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()]
    });
  }
  map.on("moveend", reportView);
  map.on("click", function () { send({ type: "press", id: null }); });

  // Los nombres nunca llegan aquí: solo ids, colores y coordenadas.
  window.spotMap = {
    places: function (places) {
      var next = {};
      places.forEach(function (place) {
        var marker = markers[place.id];
        if (!marker) {
          var box = document.createElement("div");
          box.appendChild(document.createElement("div"));
          box.addEventListener("click", function (event) {
            event.stopPropagation();
            send({ type: "press", id: place.id });
          });
          marker = new maplibregl.Marker({ element: box, anchor: "bottom" })
            .setLngLat([place.lng, place.lat])
            .addTo(map);
        }
        var pin = marker.getElement().firstChild;
        pin.className = place.selected ? "pin selected" : "pin";
        pin.style.background = place.color;
        marker.getElement().style.zIndex = place.selected ? 2 : 1;
        next[place.id] = marker;
      });
      Object.keys(markers).forEach(function (id) {
        if (!next[id]) markers[id].remove();
      });
      markers = next;
    },
    me: function (point) {
      if (me) me.remove();
      me = null;
      if (!point) return;
      var dot = document.createElement("div");
      dot.className = "me";
      me = new maplibregl.Marker({ element: dot }).setLngLat([point.lng, point.lat]).addTo(map);
    },
    go: function (point, zoom) {
      map.easeTo({ center: [point.lng, point.lat], zoom: zoom || Math.max(map.getZoom(), 15) });
    }
  };
  send({ type: "ready" });
  reportView();
})();
</script>
</body>
</html>`;
}
