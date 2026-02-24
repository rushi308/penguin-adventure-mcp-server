import { Player } from '../entities/Player';
import { PlayerRepository } from '../repositories/PlayerRepository';

export class PlayerService {
  async list(): Promise<Player[]> {
    return PlayerRepository.findAll({ order: [['createdAt', 'DESC']] });
  }

  async getById(playerId: string): Promise<Player | null> {
    return PlayerRepository.findByPk(playerId);
  }

  async findOrCreateByName(name: string): Promise<Player> {
    const [player] = await PlayerRepository.findOrCreate({
      where: { name },
      defaults: { name },
    });
    return player;
  }
}
