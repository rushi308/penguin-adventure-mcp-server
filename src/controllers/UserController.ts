import { Request, Response } from 'express';

import { UserService } from '../services/UserService';

const userService = new UserService();

export class UserController {
  async list(_req: Request, res: Response): Promise<void> {
    const users = await userService.list();
    res.json(users);
  }
}
