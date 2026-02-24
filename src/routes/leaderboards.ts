import { Router } from 'express';

import { LeaderboardController } from '../controllers/LeaderboardController';

export const leaderboardRouter = Router();
const leaderboardController = new LeaderboardController();

leaderboardRouter.get('/leaderboard', (req, res) => leaderboardController.list(req, res));
leaderboardRouter.post('/leaderboard/entries', (req, res) =>
  leaderboardController.create(req, res),
);
