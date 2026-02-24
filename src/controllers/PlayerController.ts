import { Request, Response } from 'express';

import { PlayerService } from '../services/PlayerService';

const playerService = new PlayerService();

export class PlayerController {
  async list(_req: Request, res: Response): Promise<void> {
    const players = await playerService.list();
    res.json(players);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const player = await playerService.getById(req.params.playerId);
    if (!player) {
      res.status(404).json({ message: 'Player not found' });
      return;
    }

    res.json(player);
  }
}
