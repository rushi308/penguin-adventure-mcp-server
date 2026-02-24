import { LeaderboardEntry } from '../entities/LeaderboardEntry';
import { Player } from '../entities/Player';
import { LeaderboardRepository } from '../repositories/LeaderboardRepository';
import { PlayerService } from './PlayerService';

export type CreateEntryInput = {
  playerName: string;
  score: number;
  timeMs?: number | null;
};

export class LeaderboardService {
  private readonly playerService = new PlayerService();

  async list(limit = 100): Promise<LeaderboardEntry[]> {
    return LeaderboardRepository.findAll({
      order: [
        ['score', 'DESC'],
        ['createdAt', 'ASC'],
      ],
      limit,
      include: [Player],
    });
  }

  async createEntry(input: CreateEntryInput): Promise<LeaderboardEntry> {
    const player = await this.playerService.findOrCreateByName(input.playerName);

    return LeaderboardRepository.create({
      playerId: player.id,
      score: input.score,
      timeMs: input.timeMs ?? null,
    });
  }
}
