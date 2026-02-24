import { Request, Response } from 'express';

import { LeaderboardService } from '../services/LeaderboardService';

const leaderboardService = new LeaderboardService();

export class LeaderboardController {
  async list(req: Request, res: Response): Promise<void> {
    const limitValue = Number(req.query.limit ?? 100);
    const limit = Number.isNaN(limitValue) ? 100 : Math.min(Math.max(limitValue, 1), 1000);
    const entries = await leaderboardService.list(limit);
    res.json(entries);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { playerName, score, timeMs } = req.body as {
      playerName?: string;
      score?: number;
      timeMs?: number;
    };

    if (!playerName || typeof playerName !== 'string') {
      res.status(400).json({ message: 'playerName is required' });
      return;
    }

    if (typeof score !== 'number' || Number.isNaN(score)) {
      res.status(400).json({ message: 'score must be a number' });
      return;
    }

    const entry = await leaderboardService.createEntry({
      playerName,
      score,
      timeMs: typeof timeMs === 'number' ? timeMs : null,
    });

    res.status(201).json(entry);
  }
}
