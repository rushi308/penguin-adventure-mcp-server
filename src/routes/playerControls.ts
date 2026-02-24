import { Router } from 'express';

import { PlayerControlController } from '../controllers/PlayerControlController';

export const playerControlRouter = Router();
const playerControlController = new PlayerControlController();

playerControlRouter.get('/player-controls', (req, res) => playerControlController.list(req, res));
playerControlRouter.get('/player-controls/:controlId', (req, res) =>
  playerControlController.getById(req, res),
);
playerControlRouter.post('/player-controls', (req, res) =>
  playerControlController.create(req, res),
);
