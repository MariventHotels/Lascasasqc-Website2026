// This final middleware keeps internal error details on the server and gives clients a safe message.
export function errorHandler(error, req, res, next) {
  console.error(error);
  res.status(500).json({ message: 'Something went wrong. Please try again later.' });
}
