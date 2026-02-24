import { Router } from 'express';

import { EnemyController } from '../controllers/EnemyController';

export const enemyRouter = Router();
const enemyController = new EnemyController();

enemyRouter.get('/enemies', (req, res) => enemyController.list(req, res));
enemyRouter.get('/enemies/:enemyId', (req, res) => enemyController.getById(req, res));
enemyRouter.post('/enemies', (req, res) => enemyController.create(req, res));
