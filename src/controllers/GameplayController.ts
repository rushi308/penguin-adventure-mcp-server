import { Request, Response } from 'express';

import { EnemyService } from '../services/EnemyService';
import { HazardService } from '../services/HazardService';
import { LevelService } from '../services/LevelService';
import { PlayerControlService } from '../services/PlayerControlService';
import { PlayerService } from '../services/PlayerService';
import { ScoreGifService } from '../services/ScoreGifService';
import { SessionService } from '../services/SessionService';

const enemyService = new EnemyService();
const hazardService = new HazardService();
const levelService = new LevelService();
const playerControlService = new PlayerControlService();
const playerService = new PlayerService();
const scoreGifService = new ScoreGifService();
const sessionService = new SessionService();

type GameplayMetadata = {
  currentLevelOrder?: number;
  levelsCompleted?: number;
  points?: number;
  health?: number;
  lastAction?: string | null;
  canGenerateGif?: boolean;
  movesThisLevel?: number;
};

const getNumber = (value: unknown, fallback: number): number =>
  typeof value === 'number' && !Number.isNaN(value) ? value : fallback;

const buildProgress = (metadata: GameplayMetadata): Record<string, unknown> => ({
  currentLevel: getNumber(metadata.currentLevelOrder, 1),
  levelsCompleted: getNumber(metadata.levelsCompleted, 0),
  points: getNumber(metadata.points, 0),
  health: getNumber(metadata.health, 100),
  lastAction: metadata.lastAction ?? null,
  canGenerateGif: Boolean(metadata.canGenerateGif),
  movesThisLevel: getNumber(metadata.movesThisLevel, 0),
});

const normalizeMetadata = (metadata: Record<string, unknown> | null): GameplayMetadata =>
  (metadata ?? {}) as GameplayMetadata;

export class GameplayController {
  private readonly maxMovesPerLevel = 3;
  private readonly levelsRequiredForGif = 2;
  private readonly criticalHealthThreshold = 10;
  private readonly movePoints: Record<string, number> = {
    left: 10,
    right: 10,
    straight: 8,
    jump: 15,
  };

  private getLevelMotivation(levelOrder: number): string {
    if (levelOrder === 1) {
      return 'Level 1: Warm up and find your rhythm.';
    }
    if (levelOrder === 2) {
      return 'Level 2: Keep it up—timing beats speed.';
    }
    return `Level ${levelOrder}: Stay focused and keep the momentum.`;
  }

  private getEndTips(): string[] {
    return [
      'Tip: Use jump to avoid low hazards and keep your streak alive.',
      'Tip: Mix straight moves with turns to keep control.',
      'Tip: Keep an eye on points penalties from hazards.',
    ];
  }

  private getHazardMessages(): string[] {
    return [
      'Ouch! You took a hit on the ice. Shake it off and keep moving forward.',
      'Yikes! That patch of ice stung. Stay focused and push ahead.',
      'Slip! You clipped a hazard. Reset your stance and keep going.',
      'Brr! A hazard slowed you down. Keep your momentum steady.',
      'Crunch! You hit a hazard. Stay sharp and keep moving.',
    ];
  }

  private pickRandom<T>(items: T[]): T {
    return items[Math.floor(Math.random() * items.length)];
  }

  private getHint(action?: string): string {
    if (action === 'jump') {
      return 'Hint: Follow a jump with straight to stabilize your run.';
    }
    if (action === 'left' || action === 'right') {
      return 'Hint: A straight move can reset your lane position.';
    }
    return 'Hint: Mix straight and jump to avoid hazards and keep momentum.';
  }

  private getInteractiveBeat(
    action?: string,
    health = 100,
    tookDamage = false,
  ): {
    status: string;
    encouragement: string;
  } {
    if (health < this.criticalHealthThreshold) {
      return {
        status: "You're dead. Try again!",
        encouragement: 'Reset and jump back in when you are ready.',
      };
    }

    if (tookDamage) {
      return {
        status: 'Ouch! You took a hit on the ice.',
        encouragement: 'Shake it off and keep moving forward.',
      };
    }

    if (action === 'jump') {
      return {
        status: 'Nice jump! You cleared the lane.',
        encouragement: 'Keep the momentum going.',
      };
    }

    if (action === 'left' || action === 'right') {
      return {
        status: 'Smooth lane change.',
        encouragement: 'Great control out there.',
      };
    }

    return {
      status: 'Clean glide down the ice.',
      encouragement: 'Stay sharp for the next move.',
    };
  }

  private buildDeathResponse(metadata: GameplayMetadata): Record<string, unknown> {
    return {
      message: "You're dead. Try again!",
      progress: buildProgress(metadata),
      gameOver: true,
      prompt: "You're dead. Try again!",
      nextStep: 'Create a new session to play again.',
      hint: 'Hint: Jump early to avoid hazards and keep your health up.',
    };
  }

  async flow(_req: Request, res: Response): Promise<void> {
    res.json({
      steps: [
        'Create a session with a player name.',
        'Start gameplay to load level 1 and controls.',
        'Send 3 move actions per level (left, right, straight, jump).',
        'Report hazards/enemies for damage and points.',
        'Complete 2 levels to auto-generate the score GIF and tips.',
      ],
      endpoints: {
        start: 'POST /api/gameplay/start',
        move: 'POST /api/gameplay/move',
        levelComplete: 'POST /api/gameplay/levels/complete',
        enemyDetected: 'POST /api/gameplay/enemies/detected',
        hazardHit: 'POST /api/gameplay/hazards/hit',
      },
    });
  }

  async welcome(_req: Request, res: Response): Promise<void> {
    const controls = (await playerControlService.list()).filter((control) => control.isDefault);

    res.json({
      title: 'Welcome to Penguin Adventure',
      summary:
        'Guide a brave penguin through icy lanes. Pick a move each turn, avoid hazards, and defeat enemies to build your score.',
      howToPlay: [
        'Create a session with your player name.',
        'Start gameplay to load level 1 and default controls.',
        'Make 3 moves per level: left, right, straight, or jump.',
        'Report hazards and enemies to adjust health and points.',
        'Complete 2 levels to unlock a score GIF.',
      ],
      actions: ['left', 'right', 'straight', 'jump'],
      rules: {
        movesPerLevel: this.maxMovesPerLevel,
        levelsForGif: this.levelsRequiredForGif,
      },
      controls,
      endpoints: {
        createSession: 'POST /api/sessions',
        start: 'POST /api/gameplay/start',
        move: 'POST /api/gameplay/move',
        levelComplete: 'POST /api/gameplay/levels/complete',
        enemyDetected: 'POST /api/gameplay/enemies/detected',
        hazardHit: 'POST /api/gameplay/hazards/hit',
      },
      nextStep: 'Create a session to begin.',
    });
  }

  async start(req: Request, res: Response): Promise<void> {
    const { sessionId } = req.body as { sessionId?: string };

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ message: 'sessionId is required' });
      return;
    }

    const session = await sessionService.getById(sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const baseMetadata: GameplayMetadata = {
      currentLevelOrder: 1,
      levelsCompleted: 0,
      points: 0,
      health: 100,
      lastAction: null,
      canGenerateGif: false,
      movesThisLevel: 0,
    };

    await sessionService.updateMetadata(session.id, baseMetadata as Record<string, unknown>);

    const level = await levelService.getByOrder(1);
    if (!level) {
      res.status(404).json({ message: 'Level 1 not found' });
      return;
    }

    const controls = (await playerControlService.list()).filter((control) => control.isDefault);

    res.json({
      message: 'Game started. You are on level 1.',
      sessionId: session.id,
      level,
      controls,
      progress: buildProgress(baseMetadata),
      intro:
        'Welcome to Penguin Adventure! Each level has 3 moves. Choose an action each turn, hazards may appear, and enemies can be defeated for points. After each level, you auto-advance until level 2 is complete, then you can generate a score GIF.',
      levelMotivation: this.getLevelMotivation(1),
      interaction: this.getInteractiveBeat(undefined, baseMetadata.health ?? 100, false),
      prompt: 'Choose an action: left, right, straight, or jump.',
      hint: 'Hint: Jump helps avoid low hazards.',
    });
  }

  async move(req: Request, res: Response): Promise<void> {
    const { sessionId, action } = req.body as { sessionId?: string; action?: string };
    const allowedActions = new Set(['left', 'right', 'straight', 'jump']);

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ message: 'sessionId is required' });
      return;
    }

    if (!action || typeof action !== 'string' || !allowedActions.has(action)) {
      res.status(400).json({ message: 'action must be left, right, straight, or jump' });
      return;
    }

    const session = await sessionService.getById(sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
    const currentOrder = getNumber(metadata.currentLevelOrder, 1);
    const currentMoves = getNumber(metadata.movesThisLevel, 0);
    const currentPoints = getNumber(metadata.points, 0);
    const actionPoints = this.movePoints[action] ?? 0;
    const updatedMetadata: GameplayMetadata = {
      ...metadata,
      lastAction: action,
      movesThisLevel: currentMoves + 1,
      points: currentPoints + actionPoints,
    };

    const hazards = await hazardService.list();
    let hazardEvent: {
      hazard: unknown;
      damage: number;
      pointsPenalty: number;
      message: string;
    } | null = null;

    if (hazards.length > 0) {
      const randomIndex = Math.floor(Math.random() * hazards.length);
      const hazard = hazards[randomIndex];
      const damage = getNumber(hazard.damage, 0);
      const pointsPenalty = getNumber(hazard.metadata?.pointsPenalty, 0);
      const currentHealth = getNumber(updatedMetadata.health, 100);
      updatedMetadata.health = Math.max(currentHealth - damage, 0);
      updatedMetadata.points = Math.max((updatedMetadata.points ?? 0) - pointsPenalty, 0);
      hazardEvent = {
        hazard,
        damage,
        pointsPenalty,
        message: this.pickRandom(this.getHazardMessages()),
      };
    }

    await sessionService.updateMetadata(session.id, updatedMetadata as Record<string, unknown>);

    if (getNumber(updatedMetadata.health, 100) < this.criticalHealthThreshold) {
      res.json(this.buildDeathResponse(updatedMetadata));
      return;
    }

    const movesThisLevel = getNumber(updatedMetadata.movesThisLevel, 0);
    const levelReadyToComplete = movesThisLevel >= this.maxMovesPerLevel;

    let levelTransition: Record<string, unknown> | null = null;
    if (levelReadyToComplete) {
      const level = await levelService.getByOrder(currentOrder);
      if (level) {
        const levelPoints = getNumber(level.metadata?.points, 100);
        const updatedLevelsCompleted = getNumber(updatedMetadata.levelsCompleted, 0) + 1;
        const updatedPointsTotal = getNumber(updatedMetadata.points, 0) + levelPoints;
        const nextLevelOrder = currentOrder + 1;
        const canGenerateGif = updatedLevelsCompleted >= this.levelsRequiredForGif;

        const completedMetadata: GameplayMetadata = {
          ...updatedMetadata,
          currentLevelOrder: nextLevelOrder,
          levelsCompleted: updatedLevelsCompleted,
          points: updatedPointsTotal,
          canGenerateGif,
          movesThisLevel: 0,
        };

        await sessionService.updateMetadata(
          session.id,
          completedMetadata as Record<string, unknown>,
        );

        const nextLevel = canGenerateGif ? null : await levelService.getByOrder(nextLevelOrder);
        let gifUrl: string | null = null;
        let endTips: string[] | null = null;

        if (canGenerateGif) {
          const player = await playerService.getById(session.playerId);
          const playerName = player?.name ?? 'Player';
          const result = await scoreGifService.generate({
            sessionId: session.id,
            playerName,
            score: updatedPointsTotal,
          });
          gifUrl = result.publicUrl;
          endTips = this.getEndTips();
        }

        levelTransition = {
          completedLevel: level,
          nextLevel,
          pointsAwarded: levelPoints,
          progress: buildProgress(completedMetadata),
          levelMotivation: nextLevel ? this.getLevelMotivation(nextLevelOrder) : null,
          motivation: nextLevel ? this.getLevelMotivation(nextLevelOrder) : null,
          gameOver: canGenerateGif,
          finalScore: canGenerateGif ? updatedPointsTotal : null,
          gifUrl,
          tips: endTips,
          cheerUpMessage: canGenerateGif
            ? 'Great job finishing the run—your penguin made it through!'
            : null,
        };
      } else {
        levelTransition = {
          message: 'Current level not found for auto-complete.',
          progress: buildProgress(updatedMetadata),
        };
      }
    }

    const runComplete = Boolean(levelTransition?.gameOver);
    const interaction = this.getInteractiveBeat(
      action,
      getNumber(updatedMetadata.health, 100),
      Boolean(hazardEvent && hazardEvent.damage > 0),
    );

    res.json({
      action,
      pointsAwarded: actionPoints,
      progress: buildProgress(updatedMetadata),
      hazardEvent,
      levelReadyToComplete,
      levelTransition,
      levelMotivation: this.getLevelMotivation(currentOrder),
      interaction,
      prompt: levelReadyToComplete
        ? runComplete
          ? 'Run complete. Your score and GIF are ready.'
          : 'Level complete. Starting next level.'
        : 'Choose your next action: left, right, straight, or jump.',
      hint: this.getHint(action),
    });
  }

  async completeLevel(req: Request, res: Response): Promise<void> {
    const { sessionId } = req.body as { sessionId?: string };

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ message: 'sessionId is required' });
      return;
    }

    const session = await sessionService.getById(sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
    const movesThisLevel = getNumber(metadata.movesThisLevel, 0);
    if (movesThisLevel < this.maxMovesPerLevel) {
      res.status(400).json({
        message: `You need ${this.maxMovesPerLevel} moves to complete the level.`,
        progress: buildProgress(metadata),
      });
      return;
    }

    const currentOrder = getNumber(metadata.currentLevelOrder, 1);
    const level = await levelService.getByOrder(currentOrder);
    if (!level) {
      res.status(404).json({ message: 'Current level not found' });
      return;
    }

    const levelPoints = getNumber(level.metadata?.points, 100);
    const updatedLevelsCompleted = getNumber(metadata.levelsCompleted, 0) + 1;
    const updatedPoints = getNumber(metadata.points, 0) + levelPoints;
    const nextLevelOrder = currentOrder + 1;
    const canGenerateGif = updatedLevelsCompleted >= this.levelsRequiredForGif;

    const updatedMetadata: GameplayMetadata = {
      ...metadata,
      currentLevelOrder: nextLevelOrder,
      levelsCompleted: updatedLevelsCompleted,
      points: updatedPoints,
      canGenerateGif,
      movesThisLevel: 0,
    };

    await sessionService.updateMetadata(session.id, updatedMetadata as Record<string, unknown>);

    const nextLevel = canGenerateGif ? null : await levelService.getByOrder(nextLevelOrder);
    let gifUrl: string | null = null;
    let endTips: string[] | null = null;

    if (canGenerateGif) {
      const player = await playerService.getById(session.playerId);
      const playerName = player?.name ?? 'Player';
      const result = await scoreGifService.generate({
        sessionId: session.id,
        playerName,
        score: updatedPoints,
      });
      gifUrl = result.publicUrl;
      endTips = this.getEndTips();
    }

    res.json({
      completedLevel: level,
      nextLevel,
      pointsAwarded: levelPoints,
      progress: buildProgress(updatedMetadata),
      levelMotivation: nextLevel
        ? this.getLevelMotivation(nextLevelOrder)
        : this.getLevelMotivation(currentOrder),
      motivation: nextLevel
        ? this.getLevelMotivation(nextLevelOrder)
        : this.getLevelMotivation(currentOrder),
      interaction: this.getInteractiveBeat(
        undefined,
        getNumber(updatedMetadata.health, 100),
        false,
      ),
      prompt: nextLevel
        ? 'Next level ready. Choose an action: left, right, straight, or jump.'
        : 'Run complete. Your score and GIF are ready.',
      hint: this.getHint(),
      gameOver: canGenerateGif,
      finalScore: canGenerateGif ? updatedPoints : null,
      gifUrl,
      tips: endTips,
      cheerUpMessage: canGenerateGif ? 'Amazing finish—take a bow, you earned it!' : null,
    });
  }

  async enemyDetected(req: Request, res: Response): Promise<void> {
    const { sessionId, enemyId, defeated } = req.body as {
      sessionId?: string;
      enemyId?: string;
      defeated?: boolean;
    };

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ message: 'sessionId is required' });
      return;
    }

    if (!enemyId || typeof enemyId !== 'string') {
      res.status(400).json({ message: 'enemyId is required' });
      return;
    }

    const session = await sessionService.getById(sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const enemy = await enemyService.getById(enemyId);
    if (!enemy) {
      res.status(404).json({ message: 'Enemy not found' });
      return;
    }

    const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
    const currentOrder = getNumber(metadata.currentLevelOrder, 1);
    const currentHealth = getNumber(metadata.health, 100);
    const currentPoints = getNumber(metadata.points, 0);
    const damage = getNumber(enemy.damage, 0);
    const newHealth = Math.max(currentHealth - damage, 0);
    const pointsAwarded = defeated ? getNumber(enemy.metadata?.points, 25) : 0;

    const updatedMetadata: GameplayMetadata = {
      ...metadata,
      health: newHealth,
      points: currentPoints + pointsAwarded,
    };

    await sessionService.updateMetadata(session.id, updatedMetadata as Record<string, unknown>);

    if (getNumber(updatedMetadata.health, 100) < this.criticalHealthThreshold) {
      res.json(this.buildDeathResponse(updatedMetadata));
      return;
    }

    const interaction = this.getInteractiveBeat(
      undefined,
      getNumber(updatedMetadata.health, 100),
      damage > 0,
    );

    res.json({
      enemy,
      damage,
      pointsAwarded,
      progress: buildProgress(updatedMetadata),
      levelMotivation: this.getLevelMotivation(currentOrder),
      interaction,
      hint: defeated
        ? 'Hint: Keep moving—momentum boosts your score.'
        : 'Hint: Consider a jump to dodge the next threat.',
    });
  }

  async hazardHit(req: Request, res: Response): Promise<void> {
    const { sessionId, hazardId } = req.body as { sessionId?: string; hazardId?: string };

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ message: 'sessionId is required' });
      return;
    }

    if (!hazardId || typeof hazardId !== 'string') {
      res.status(400).json({ message: 'hazardId is required' });
      return;
    }

    const session = await sessionService.getById(sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found' });
      return;
    }

    const hazard = await hazardService.getById(hazardId);
    if (!hazard) {
      res.status(404).json({ message: 'Hazard not found' });
      return;
    }

    const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
    const currentOrder = getNumber(metadata.currentLevelOrder, 1);
    const currentHealth = getNumber(metadata.health, 100);
    const currentPoints = getNumber(metadata.points, 0);
    const damage = getNumber(hazard.damage, 0);
    const pointsPenalty = getNumber(hazard.metadata?.pointsPenalty, 0);
    const newHealth = Math.max(currentHealth - damage, 0);
    const newPoints = Math.max(currentPoints - pointsPenalty, 0);

    const updatedMetadata: GameplayMetadata = {
      ...metadata,
      health: newHealth,
      points: newPoints,
    };

    await sessionService.updateMetadata(session.id, updatedMetadata as Record<string, unknown>);

    if (getNumber(updatedMetadata.health, 100) < this.criticalHealthThreshold) {
      res.json(this.buildDeathResponse(updatedMetadata));
      return;
    }

    const interaction = this.getInteractiveBeat(
      undefined,
      getNumber(updatedMetadata.health, 100),
      damage > 0,
    );

    res.json({
      hazard,
      damage,
      pointsPenalty,
      progress: buildProgress(updatedMetadata),
      levelMotivation: this.getLevelMotivation(currentOrder),
      interaction,
      hint: 'Hint: Jump can help clear low hazards on the next move.',
    });
  }
}
