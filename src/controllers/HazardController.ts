import { Request, Response } from 'express';

import { HazardService } from '../services/HazardService';

const hazardService = new HazardService();

export class HazardController {
  async list(_req: Request, res: Response): Promise<void> {
    const hazards = await hazardService.list();
    res.json(hazards);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const hazard = await hazardService.getById(req.params.hazardId);
    if (!hazard) {
      res.status(404).json({ message: 'Hazard not found' });
      return;
    }

    res.json(hazard);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { name, type, damage, description, metadata } = req.body as {
      name?: string;
      type?: string;
      damage?: number;
      description?: string;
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

    const hazard = await hazardService.create({
      name,
      type,
      damage: typeof damage === 'number' ? damage : null,
      description: typeof description === 'string' ? description : null,
      metadata: metadata && typeof metadata === 'object' ? metadata : null,
    });

    res.status(201).json(hazard);
  }
}
