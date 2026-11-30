const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const BACKEND_HOST = '127.0.0.1';
const BACKEND_PORT = Number(process.env.CATCAT_PORT || 18888);

const config = getDefaultConfig(__dirname);

const prevEnhance = config.server?.enhanceMiddleware;

config.server = {
  ...config.server,
  enhanceMiddleware: (metroMiddleware, metroServer) => {
    const baseMiddleware = prevEnhance
      ? prevEnhance(metroMiddleware, metroServer)
      : metroMiddleware;

    return (req, res, next) => {
      if (req.url && req.url.startsWith('/api/')) {
        const headers = {
          ...req.headers,
          host: `${BACKEND_HOST}:${BACKEND_PORT}`,
          connection: 'close',
        };
        const proxyReq = http.request(
          {
            hostname: BACKEND_HOST,
            port: BACKEND_PORT,
            path: req.url,
            method: req.method,
            headers,
            agent: false,
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, {
              ...proxyRes.headers,
              connection: 'close',
            });
            proxyRes.pipe(res);
          }
        );

        proxyReq.on('error', (err) => {
          if (!res.headersSent) {
            res.writeHead(502, {
              'Content-Type': 'application/json; charset=utf-8',
              'Access-Control-Allow-Origin': '*',
              connection: 'close',
            });
          }
          res.end(
            JSON.stringify({
              error: `无法连接本机 Python 后端 (${BACKEND_HOST}:${BACKEND_PORT})：${err.message}`,
            })
          );
        });

        req.pipe(proxyReq);
        return;
      }

      return baseMiddleware(req, res, next);
    };
  },
};

module.exports = config;
