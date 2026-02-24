import { Router } from 'express';

import { SessionController } from '../controllers/SessionController';

export const sessionRouter = Router();
const sessionController = new SessionController();

sessionRouter.post('/sessions', (req, res) => sessionController.create(req, res));
sessionRouter.get('/sessions/:sessionId', (req, res) => sessionController.getById(req, res));
sessionRouter.post('/sessions/:sessionId/gif', (req, res) =>
  sessionController.createScoreGif(req, res),
);
