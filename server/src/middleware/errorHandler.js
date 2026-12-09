export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status =
    error.type === 'entity.parse.failed'
      ? 400
      : error.type === 'entity.too.large'
        ? 413
        : 500;

  console.error('[API Error]', {
    method: req.method,
    status,
  });

  const messages = {
    400: 'Invalid request body.',
    413: 'Request body is too large.',
    500: 'Something went wrong. Please try again later.',
  };

  return res.status(status).json({
    message: messages[status],
  });
}