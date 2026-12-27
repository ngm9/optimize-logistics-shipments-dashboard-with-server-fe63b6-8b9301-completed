function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
    ? err.status : 500;
  if (status >= 500) {
    console.error(JSON.stringify({
      event: 'request_error', timestamp: new Date().toISOString(),
      requestId: res.locals.requestId, message: err.message, stack: err.stack
    }));
  }
  const message = status >= 500 ? 'Internal Server Error'
    : err.type === 'entity.parse.failed' ? 'Invalid JSON body' : err.message;

  res.status(status).json({ error: message });
}

module.exports = errorHandler;
