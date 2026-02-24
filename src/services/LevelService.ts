import { Level } from '../entities/Level';
import { LevelRepository } from '../repositories/LevelRepository';

export type CreateLevelInput = {
  name: string;
  order: number;
  theme?: string | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
};

export class LevelService {
  async list(): Promise<Level[]> {
    return LevelRepository.findAll({ order: [['order', 'ASC']] });
  }

  async getById(levelId: string): Promise<Level | null> {
    return LevelRepository.findByPk(levelId);
  }

  async getByOrder(order: number): Promise<Level | null> {
    return LevelRepository.findOne({ where: { order } });
  }

  async create(input: CreateLevelInput): Promise<Level> {
    return LevelRepository.create({
      name: input.name,
      order: input.order,
      theme: input.theme ?? null,
      description: input.description ?? null,
      metadata: input.metadata ?? null,
    });
  }
}
