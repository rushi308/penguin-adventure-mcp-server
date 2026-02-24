import { Router } from 'express';

import { GameplayController } from '../controllers/GameplayController';

export const gameplayRouter = Router();
const gameplayController = new GameplayController();

gameplayRouter.get('/gameplay/welcome', (req, res) => gameplayController.welcome(req, res));
gameplayRouter.get('/gameplay/flow', (req, res) => gameplayController.flow(req, res));
gameplayRouter.post('/gameplay/start', (req, res) => gameplayController.start(req, res));
gameplayRouter.post('/gameplay/move', (req, res) => gameplayController.move(req, res));
gameplayRouter.post('/gameplay/levels/complete', (req, res) =>
  gameplayController.completeLevel(req, res),
);
gameplayRouter.post('/gameplay/enemies/detected', (req, res) =>
  gameplayController.enemyDetected(req, res),
);
gameplayRouter.post('/gameplay/hazards/hit', (req, res) => gameplayController.hazardHit(req, res));
