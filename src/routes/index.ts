import { Router } from 'express';

import { enemyRouter } from './enemies';
import { gameplayRouter } from './gameplay';
import { hazardRouter } from './hazards';
import { healthRouter } from './health';
import { leaderboardRouter } from './leaderboards';
import { levelRouter } from './levels';
import { playerControlRouter } from './playerControls';
import { playerRouter } from './players';
import { sessionRouter } from './sessions';
import { userRouter } from './users';

export const apiRouter = Router();

apiRouter.use(healthRouter);
apiRouter.use(leaderboardRouter);
apiRouter.use(enemyRouter);
apiRouter.use(gameplayRouter);
apiRouter.use(hazardRouter);
apiRouter.use(levelRouter);
apiRouter.use(playerRouter);
apiRouter.use(playerControlRouter);
apiRouter.use(sessionRouter);
apiRouter.use(userRouter);
