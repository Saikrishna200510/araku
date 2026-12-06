export function errorHandler(err, req, res, _next) {
  console.error('[API Error]', err.name, err.message);

  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  if (err.name === 'MulterError') {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ error: err.message });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

export function wrapRouter(router) {
  for (const layer of router.stack) {
    if (!layer.route) continue;
    for (const routeLayer of layer.route.stack) {
      const fn = routeLayer.handle;
      if (fn.length === 4) continue;
      routeLayer.handle = (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
      };
    }
  }
  return router;
}
