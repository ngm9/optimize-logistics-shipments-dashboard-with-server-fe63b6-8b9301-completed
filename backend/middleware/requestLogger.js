const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');

function requestLogger(req, res, next) {
  const start = performance.now();
  const path = req.path;
  res.locals.requestId = randomUUID();
  res.locals.timings = {};
  const log = (outcome) => {
    console.log(JSON.stringify({
      event: 'http_request',
      timestamp: new Date().toISOString(),
      requestId: res.locals.requestId,
      method: req.method,
      path,
      statusCode: res.statusCode,
      outcome,
      ...res.locals.pagination,
      itemCount: res.locals.itemCount,
      responseBytes: Number(res.getHeader('content-length') || 0),
      ...res.locals.timings,
      durationMs: Number((performance.now() - start).toFixed(2))
    }));
  };
  res.once('finish', () => log('finished'));
  res.once('close', () => {
    if (!res.writableFinished) log('aborted');
  });
  next();
}

module.exports = requestLogger;
