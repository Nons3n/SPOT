const http = require("node:http");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// En desarrollo, el teléfono solo se conecta a este servidor, que reenvía /api/
// al backend. Así el backend no queda abierto a toda la red.
const BACKEND = { hostname: "127.0.0.1", port: process.env.BACKEND_PORT || 8000 };

function forwardToBackend(req, res) {
  const request = http.request(
    {
      ...BACKEND,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `${BACKEND.hostname}:${BACKEND.port}` },
    },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    },
  );
  request.on("error", () => {
    if (res.headersSent) return res.end();
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ detail: "El backend no responde." }));
  });
  req.pipe(request);
}

config.server.enhanceMiddleware = (middleware) => (req, res, next) =>
  req.url.startsWith("/api/")
    ? forwardToBackend(req, res)
    : middleware(req, res, next);

module.exports = config;
