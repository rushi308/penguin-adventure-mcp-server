import { Request, Response } from 'express';

import { EnemyService } from '../services/EnemyService';

const enemyService = new EnemyService();

export class EnemyController {
  async list(_req: Request, res: Response): Promise<void> {
    const enemies = await enemyService.list();
    res.json(enemies);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const enemy = await enemyService.getById(req.params.enemyId);
    if (!enemy) {
      res.status(404).json({ message: 'Enemy not found' });
      return;
    }

    res.json(enemy);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { name, type, damage, health, speed, metadata } = req.body as {
      name?: string;
      type?: string;
      damage?: number;
      health?: number;
      speed?: number;
      metadata?: Record<string, unknown>;
    };

    if (!name || typeof name !== 'string') {
      res.status(400).json({ message: 'name is required' });
      return;
    }

    if (!type || typeof type !== 'string') {
      res.status(400).json({ message: 'type is required' });
      return;
    }

    if (damage !== undefined && (typeof damage !== 'number' || Number.isNaN(damage))) {
      res.status(400).json({ message: 'damage must be a number' });
      return;
    }

    const enemy = await enemyService.create({
      name,
      type,
      damage: typeof damage === 'number' ? damage : null,
      health: typeof health === 'number' ? health : null,
      speed: typeof speed === 'number' ? speed : null,
      metadata: metadata && typeof metadata === 'object' ? metadata : null,
    });

    res.status(201).json(enemy);
  }
}
