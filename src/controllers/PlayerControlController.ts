import { Request, Response } from 'express';

import { PlayerControlService } from '../services/PlayerControlService';

const playerControlService = new PlayerControlService();

export class PlayerControlController {
  async list(_req: Request, res: Response): Promise<void> {
    const controls = await playerControlService.list();
    res.json(controls);
  }

  async getById(req: Request, res: Response): Promise<void> {
    const control = await playerControlService.getById(req.params.controlId);
    if (!control) {
      res.status(404).json({ message: 'Player control not found' });
      return;
    }

    res.json(control);
  }

  async create(req: Request, res: Response): Promise<void> {
    const { action, input, description, isDefault } = req.body as {
      action?: string;
      input?: string;
      description?: string;
      isDefault?: boolean;
    };

    if (!action || typeof action !== 'string') {
      res.status(400).json({ message: 'action is required' });
      return;
    }

    if (!input || typeof input !== 'string') {
      res.status(400).json({ message: 'input is required' });
      return;
    }

    const control = await playerControlService.create({
      action,
      input,
      description: typeof description === 'string' ? description : null,
      isDefault: typeof isDefault === 'boolean' ? isDefault : null,
    });

    res.status(201).json(control);
  }
}
