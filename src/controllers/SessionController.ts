import { Request, Response } from 'express';

import { PlayerService } from '../services/PlayerService';
import { ScoreGifService } from '../services/ScoreGifService';
import { SessionService } from '../services/SessionService';

const sessionService = new SessionService();
const playerService = new PlayerService();
const scoreGifService = new ScoreGifService();

export class SessionController {
  async create(req: Request, res: Response): Promise<void> {
    const { playerName, metadata } = req.body as {
      playerName?: string;
      metadata?: Record<string, unknown>;
    };

    if (!playerName || typeof playerName !== 'string') {
      res.status(400).json({ message: 'playerName is required' });
      return;
    }

    const session = await sessionService.create({
      playerName,
      metadata: metadata && typeof metadata === 'object' ? metadata : null,
    });

    res.status(201).json(session);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const session = await sessionService.getById(req.params.sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    res.json(session);
  }

  async createScoreGif(req: Request, res: Response): Promise<void> {
    const { score } = req.body as { score?: number };

    if (typeof score !== 'number' || Number.isNaN(score)) {
      res.status(400).json({ message: 'score must be a number' });
      return;
    }

    const session = await sessionService.getById(req.params.sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const metadata = (session.metadata ?? {}) as Record<string, unknown>;
    const levelsCompleted =
      typeof metadata.levelsCompleted === 'number' ? metadata.levelsCompleted : 0;
    const canGenerateGif =
      typeof metadata.canGenerateGif === 'boolean' ? metadata.canGenerateGif : levelsCompleted >= 2;
    if (!canGenerateGif) {
      res.status(400).json({ message: 'Complete at least 2 levels to generate a score GIF' });
      return;
    }

    const player = await playerService.getById(session.playerId);
    const playerName = player?.name ?? 'Player';

    const result = await scoreGifService.generate({
      sessionId: session.id,
      playerName,
      score,
    });

    res.status(201).json({ url: result.publicUrl });
  }
}
