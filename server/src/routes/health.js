import { Router } from 'express';

export const healthRouter = Router();

// This route lets hosting and monitoring systems confirm the API is available.
healthRouter.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});
