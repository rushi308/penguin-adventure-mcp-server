import { Hazard } from '../entities/Hazard';
import { HazardRepository } from '../repositories/HazardRepository';

export type CreateHazardInput = {
  name: string;
  type: string;
  damage?: number | null;
  description?: string | null;
  metadata?: Record<string, unknown> | null;
};

export class HazardService {
  async list(): Promise<Hazard[]> {
    return HazardRepository.findAll({ order: [['createdAt', 'DESC']] });
  }

  async getById(hazardId: string): Promise<Hazard | null> {
    return HazardRepository.findByPk(hazardId);
  }

  async create(input: CreateHazardInput): Promise<Hazard> {
    return HazardRepository.create({
      name: input.name,
      type: input.type,
      damage: input.damage ?? 0,
      description: input.description ?? null,
      metadata: input.metadata ?? null,
    });
  }
}
