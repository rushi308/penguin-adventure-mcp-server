import { Enemy } from '../entities/Enemy';
import { EnemyRepository } from '../repositories/EnemyRepository';

export type CreateEnemyInput = {
  name: string;
  type: string;
  damage?: number | null;
  health?: number | null;
  speed?: number | null;
  metadata?: Record<string, unknown> | null;
};

export class EnemyService {
  async list(): Promise<Enemy[]> {
    return EnemyRepository.findAll({ order: [['createdAt', 'DESC']] });
  }

  async getById(enemyId: string): Promise<Enemy | null> {
    return EnemyRepository.findByPk(enemyId);
  }

  async create(input: CreateEnemyInput): Promise<Enemy> {
    return EnemyRepository.create({
      name: input.name,
      type: input.type,
      damage: input.damage ?? 0,
      health: input.health ?? null,
      speed: input.speed ?? null,
      metadata: input.metadata ?? null,
    });
  }
}
