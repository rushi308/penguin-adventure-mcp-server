import { Request, Response } from 'express';

import { LevelService } from '../services/LevelService';

const levelService = new LevelService();

export class LevelController {
  async list(_req: Request, res: Response): Promise<void> {
    const levels = await levelService.list();
    res.json(levels);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const level = await levelService.getById(req.params.levelId);
    if (!level) {
      res.status(404).json({ message: 'Level not found' });
      return;
    }

    res.json(level);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { name, order, theme, description, metadata } = req.body as {
      name?: string;
      order?: number;
      theme?: string;
      description?: string;
      metadata?: Record<string, unknown>;
    };

    if (!name || typeof name !== 'string') {
      res.status(400).json({ message: 'name is required' });
      return;
    }

    if (typeof order !== 'number' || Number.isNaN(order)) {
      res.status(400).json({ message: 'order must be a number' });
      return;
    }

    const level = await levelService.create({
      name,
      order,
      theme: typeof theme === 'string' ? theme : null,
      description: typeof description === 'string' ? description : null,
      metadata: metadata && typeof metadata === 'object' ? metadata : null,
    });

    res.status(201).json(level);
  }
}
