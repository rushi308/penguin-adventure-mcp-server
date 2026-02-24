import { Router } from 'express';

import { HazardController } from '../controllers/HazardController';

export const hazardRouter = Router();
const hazardController = new HazardController();

hazardRouter.get('/hazards', (req, res) => hazardController.list(req, res));
hazardRouter.get('/hazards/:hazardId', (req, res) => hazardController.getById(req, res));
hazardRouter.post('/hazards', (req, res) => hazardController.create(req, res));
