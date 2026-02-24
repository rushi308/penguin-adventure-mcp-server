import { Session } from '../entities/Session';
import { SessionRepository } from '../repositories/SessionRepository';
import { PlayerService } from './PlayerService';

export type CreateSessionInput = {
  playerName: string;
  metadata?: Record<string, unknown> | null;
};

export class SessionService {
  private readonly playerService = new PlayerService();

  async create(input: CreateSessionInput): Promise<Session> {
    const player = await this.playerService.findOrCreateByName(input.playerName);

    return SessionRepository.create({
      playerId: player.id,
      metadata: input.metadata ?? null,
    });
  }

  async getById(sessionId: string): Promise<Session | null> {
    return SessionRepository.findByPk(sessionId);
  }

  async updateMetadata(
    sessionId: string,
    metadata: Record<string, unknown> | null,
  ): Promise<Session | null> {
    const session = await SessionRepository.findByPk(sessionId);
    if (!session) {
      return null;
    }

    session.metadata = metadata;
    await session.save();
    return session;
  }
}
