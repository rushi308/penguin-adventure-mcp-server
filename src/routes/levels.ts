import { Router } from 'express';

import { LevelController } from '../controllers/LevelController';

export const levelRouter = Router();
const levelController = new LevelController();

levelRouter.get('/levels', (req, res) => levelController.list(req, res));
levelRouter.get('/levels/:levelId', (req, res) => levelController.getById(req, res));
levelRouter.post('/levels', (req, res) => levelController.create(req, res));
