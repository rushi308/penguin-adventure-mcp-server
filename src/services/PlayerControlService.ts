import { PlayerControl } from '../entities/PlayerControl';
import { PlayerControlRepository } from '../repositories/PlayerControlRepository';

export type CreatePlayerControlInput = {
  action: string;
  input: string;
  description?: string | null;
  isDefault?: boolean | null;
};

export class PlayerControlService {
  async list(): Promise<PlayerControl[]> {
    return PlayerControlRepository.findAll({ order: [['createdAt', 'DESC']] });
  }

  async getById(controlId: string): Promise<PlayerControl | null> {
    return PlayerControlRepository.findByPk(controlId);
  }

  async create(input: CreatePlayerControlInput): Promise<PlayerControl> {
    return PlayerControlRepository.create({
      action: input.action,
      input: input.input,
      description: input.description ?? null,
      isDefault: input.isDefault ?? true,
    });
  }
}
