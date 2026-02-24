import { Router } from 'express';

import { PlayerController } from '../controllers/PlayerController';

export const playerRouter = Router();
const playerController = new PlayerController();

playerRouter.get('/players', (req, res) => playerController.list(req, res));
playerRouter.get('/players/:playerId', (req, res) => playerController.getById(req, res));
