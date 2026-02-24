import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import * as z from 'zod';

import { EnemyService } from '../services/EnemyService';
import { HazardService } from '../services/HazardService';
import { LeaderboardService } from '../services/LeaderboardService';
import { LevelService } from '../services/LevelService';
import { PlayerControlService } from '../services/PlayerControlService';
import { PlayerService } from '../services/PlayerService';
import { ScoreGifService } from '../services/ScoreGifService';
import { SessionService } from '../services/SessionService';
import { UserService } from '../services/UserService';

const playerService = new PlayerService();
const leaderboardService = new LeaderboardService();
const sessionService = new SessionService();
const enemyService = new EnemyService();
const hazardService = new HazardService();
const levelService = new LevelService();
const playerControlService = new PlayerControlService();
const userService = new UserService();
const scoreGifService = new ScoreGifService();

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

const maxMovesPerLevel = 3;
const levelsRequiredForGif = 2;
const criticalHealthThreshold = 10;
const movePoints: Record<string, number> = {
  left: 10,
  right: 10,
  straight: 8,
  jump: 15,
};

const getLevelMotivation = (levelOrder: number): string => {
  if (levelOrder === 1) {
    return 'Level 1: Warm up and find your rhythm.';
  }
  if (levelOrder === 2) {
    return 'Level 2: Keep it up—timing beats speed.';
  }
  return `Level ${levelOrder}: Stay focused and keep the momentum.`;
};

const getEndTips = (): string[] => [
  'Tip: Use jump to avoid low hazards and keep your streak alive.',
  'Tip: Mix straight moves with turns to keep control.',
  'Tip: Keep an eye on points penalties from hazards.',
];

const getHazardMessages = (): string[] => [
  'Ouch! You took a hit on the ice. Shake it off and keep moving forward.',
  'Yikes! That patch of ice stung. Stay focused and push ahead.',
  'Slip! You clipped a hazard. Reset your stance and keep going.',
  'Brr! A hazard slowed you down. Keep your momentum steady.',
  'Crunch! You hit a hazard. Stay sharp and keep moving.',
];

const pickRandom = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const getInteractiveBeat = (
  action?: string,
  health = 100,
  tookDamage = false,
): { status: string; encouragement: string } => {
  if (health < criticalHealthThreshold) {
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
};

const buildDeathResponse = (metadata: GameplayMetadata): Record<string, unknown> => ({
  message: "You're dead. Try again!",
  progress: buildProgress(metadata),
  gameOver: true,
  prompt: "You're dead. Try again!",
  nextStep: 'Create a new session to play again.',
  hint: 'Hint: Jump early to avoid hazards and keep your health up.',
});

export const createMcpServer = (): McpServer => {
  const server = new McpServer(
    {
      name: 'penguin-adventure-mcp',
      version: '1.0.0',
    },
    {
      capabilities: {
        logging: {},
      },
    },
  );

  server.registerTool(
    'list-players',
    {
      title: 'List Players',
      description: 'Return the most recent players.',
      inputSchema: {
        limit: z.number().int().min(1).max(500).optional(),
      },
    },
    async ({ limit }: { limit?: number }): Promise<CallToolResult> => {
      const players = await playerService.list();
      const sliced = limit ? players.slice(0, limit) : players;
      return {
        content: [{ type: 'text', text: JSON.stringify(sliced) }],
        structuredContent: {
          items: sliced.map((player) => player.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'get-player',
    {
      title: 'Get Player',
      description: 'Fetch a player by id.',
      inputSchema: {
        playerId: z.string().uuid(),
      },
    },
    async ({ playerId }: { playerId: string }): Promise<CallToolResult> => {
      const player = await playerService.getById(playerId);
      return {
        content: [{ type: 'text', text: JSON.stringify(player) }],
        structuredContent: player ? player.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-session',
    {
      title: 'Create Session',
      description: 'Start a game session for a player (auto-create by name).',
      inputSchema: {
        playerName: z.string().min(1),
        metadata: z.record(z.unknown()).optional(),
      },
    },
    async ({
      playerName,
      metadata,
    }: {
      playerName: string;
      metadata?: Record<string, unknown>;
    }): Promise<CallToolResult> => {
      const session = await sessionService.create({
        playerName,
        metadata: metadata ?? null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(session) }],
        structuredContent: session.toJSON(),
      };
    },
  );

  server.registerTool(
    'list-leaderboard',
    {
      title: 'List Global Leaderboard',
      description: 'Return the global leaderboard entries.',
      inputSchema: {
        limit: z.number().int().min(1).max(1000).optional(),
      },
    },
    async ({ limit }: { limit?: number }): Promise<CallToolResult> => {
      const entries = await leaderboardService.list(limit ?? 100);
      return {
        content: [{ type: 'text', text: JSON.stringify(entries) }],
        structuredContent: {
          items: entries.map((entry) => entry.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'create-leaderboard-entry',
    {
      title: 'Create Leaderboard Entry',
      description: 'Submit a score to the global leaderboard.',
      inputSchema: {
        playerName: z.string().min(1),
        score: z.number(),
        timeMs: z.number().optional(),
      },
    },
    async ({
      playerName,
      score,
      timeMs,
    }: {
      playerName: string;
      score: number;
      timeMs?: number;
    }): Promise<CallToolResult> => {
      const entry = await leaderboardService.createEntry({
        playerName,
        score,
        timeMs: typeof timeMs === 'number' ? timeMs : null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(entry) }],
        structuredContent: entry.toJSON(),
      };
    },
  );

  server.registerTool(
    'health',
    {
      title: 'Health Check',
      description: 'Check API health status.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => ({
      content: [{ type: 'text', text: JSON.stringify({ status: 'ok' }) }],
      structuredContent: { status: 'ok' },
    }),
  );

  server.registerTool(
    'gameplay-flow',
    {
      title: 'Gameplay Flow',
      description: 'Return the recommended gameplay flow and endpoints.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => ({
      content: [
        {
          type: 'text',
          text: JSON.stringify({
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
          }),
        },
      ],
      structuredContent: {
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
      },
    }),
  );

  server.registerTool(
    'gameplay-welcome',
    {
      title: 'Gameplay Welcome',
      description: 'Return the gameplay welcome briefing and how-to-play steps.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const controls = (await playerControlService.list()).filter((control) => control.isDefault);
      const payload = {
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
          movesPerLevel: maxMovesPerLevel,
          levelsForGif: levelsRequiredForGif,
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
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'gameplay-start',
    {
      title: 'Start Gameplay',
      description: 'Start gameplay for a session (level 1 + default controls).',
      inputSchema: {
        sessionId: z.string().uuid(),
      },
    },
    async ({ sessionId }: { sessionId: string }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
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
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Level 1 not found' }) }],
          structuredContent: { message: 'Level 1 not found' },
        };
      }

      const controls = (await playerControlService.list()).filter((control) => control.isDefault);

      const payload = {
        message: 'Game started. You are on level 1.',
        sessionId: session.id,
        level,
        controls,
        progress: buildProgress(baseMetadata),
        intro:
          'Welcome to Penguin Adventure! Each level has 3 moves. Choose an action each turn, hazards may appear, and enemies can be defeated for points. After each level, you auto-advance until level 2 is complete, then you can generate a score GIF.',
        levelMotivation: getLevelMotivation(1),
        interaction: getInteractiveBeat(undefined, baseMetadata.health ?? 100, false),
        prompt: 'Choose an action: left, right, straight, or jump.',
        hint: 'Hint: Jump helps avoid low hazards.',
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'gameplay-move',
    {
      title: 'Gameplay Move',
      description: 'Send a move action (left, right, straight, jump).',
      inputSchema: {
        sessionId: z.string().uuid(),
        action: z.enum(['left', 'right', 'straight', 'jump']),
      },
    },
    async ({
      sessionId,
      action,
    }: {
      sessionId: string;
      action: string;
    }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
      }

      const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
      const currentOrder = getNumber(metadata.currentLevelOrder, 1);
      const currentMoves = getNumber(metadata.movesThisLevel, 0);
      const currentPoints = getNumber(metadata.points, 0);
      const actionPoints = movePoints[action] ?? 0;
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
          message: pickRandom(getHazardMessages()),
        };
      }

      await sessionService.updateMetadata(session.id, updatedMetadata as Record<string, unknown>);

      if (getNumber(updatedMetadata.health, 100) < criticalHealthThreshold) {
        const payload = buildDeathResponse(updatedMetadata);
        return {
          content: [{ type: 'text', text: JSON.stringify(payload) }],
          structuredContent: payload,
        };
      }

      const updatedMovesThisLevel = getNumber(updatedMetadata.movesThisLevel, 0);
      const levelReadyToComplete = updatedMovesThisLevel >= maxMovesPerLevel;

      let levelTransition: Record<string, unknown> | null = null;
      if (levelReadyToComplete) {
        const level = await levelService.getByOrder(currentOrder);
        if (level) {
          const levelPoints = getNumber(level.metadata?.points, 100);
          const updatedLevelsCompleted = getNumber(updatedMetadata.levelsCompleted, 0) + 1;
          const updatedPointsTotal = getNumber(updatedMetadata.points, 0) + levelPoints;
          const nextLevelOrder = currentOrder + 1;
          const canGenerateGif = updatedLevelsCompleted >= levelsRequiredForGif;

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
            endTips = getEndTips();
          }

          levelTransition = {
            completedLevel: level,
            nextLevel,
            pointsAwarded: levelPoints,
            progress: buildProgress(completedMetadata),
            levelMotivation: nextLevel ? getLevelMotivation(nextLevelOrder) : null,
            gameOver: canGenerateGif,
            finalScore: canGenerateGif ? updatedPointsTotal : null,
            gifUrl,
            tips: endTips,
          };
        } else {
          levelTransition = {
            message: 'Current level not found for auto-complete.',
            progress: buildProgress(updatedMetadata),
          };
        }
      }

      const payload = {
        action,
        pointsAwarded: actionPoints,
        progress: buildProgress(updatedMetadata),
        hazardEvent,
        levelReadyToComplete,
        levelTransition,
        interaction: getInteractiveBeat(
          action,
          getNumber(updatedMetadata.health, 100),
          Boolean(hazardEvent && hazardEvent.damage > 0),
        ),
        prompt: levelReadyToComplete
          ? levelTransition?.gameOver
            ? 'Run complete. Your score and GIF are ready.'
            : 'Level complete. Starting next level.'
          : 'Choose your next action: left, right, straight, or jump.',
        hint: 'Hint: Straight is safest after a jump.',
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'gameplay-level-complete',
    {
      title: 'Complete Gameplay Level',
      description: 'Complete the current level and advance.',
      inputSchema: {
        sessionId: z.string().uuid(),
      },
    },
    async ({ sessionId }: { sessionId: string }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
      }

      const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
      const movesThisLevel = getNumber(metadata.movesThisLevel, 0);
      if (movesThisLevel < maxMovesPerLevel) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                message: `You need ${maxMovesPerLevel} moves to complete the level.`,
                progress: buildProgress(metadata),
              }),
            },
          ],
          structuredContent: {
            message: `You need ${maxMovesPerLevel} moves to complete the level.`,
            progress: buildProgress(metadata),
          },
        };
      }
      const currentOrder = getNumber(metadata.currentLevelOrder, 1);
      const level = await levelService.getByOrder(currentOrder);
      if (!level) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Current level not found' }) }],
          structuredContent: { message: 'Current level not found' },
        };
      }

      const levelPoints = getNumber(level.metadata?.points, 100);
      const updatedLevelsCompleted = getNumber(metadata.levelsCompleted, 0) + 1;
      const updatedPoints = getNumber(metadata.points, 0) + levelPoints;
      const nextLevelOrder = currentOrder + 1;
      const canGenerateGif = updatedLevelsCompleted >= levelsRequiredForGif;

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
        endTips = getEndTips();
      }

      const payload = {
        completedLevel: level,
        nextLevel,
        pointsAwarded: levelPoints,
        progress: buildProgress(updatedMetadata),
        interaction: getInteractiveBeat(undefined, getNumber(updatedMetadata.health, 100), false),
        prompt: nextLevel
          ? 'Next level ready. Choose an action: left, right, straight, or jump.'
          : 'Run complete. Your score and GIF are ready.',
        gameOver: canGenerateGif,
        finalScore: canGenerateGif ? updatedPoints : null,
        gifUrl,
        tips: endTips,
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'gameplay-enemy-detected',
    {
      title: 'Enemy Detected',
      description: 'Report an enemy encounter and optional defeat.',
      inputSchema: {
        sessionId: z.string().uuid(),
        enemyId: z.string().uuid(),
        defeated: z.boolean().optional(),
      },
    },
    async ({
      sessionId,
      enemyId,
      defeated,
    }: {
      sessionId: string;
      enemyId: string;
      defeated?: boolean;
    }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
      }

      const enemy = await enemyService.getById(enemyId);
      if (!enemy) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Enemy not found' }) }],
          structuredContent: { message: 'Enemy not found' },
        };
      }

      const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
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

      if (getNumber(updatedMetadata.health, 100) < criticalHealthThreshold) {
        const payload = buildDeathResponse(updatedMetadata);
        return {
          content: [{ type: 'text', text: JSON.stringify(payload) }],
          structuredContent: payload,
        };
      }

      const payload = {
        enemy,
        damage,
        pointsAwarded,
        progress: buildProgress(updatedMetadata),
        interaction: getInteractiveBeat(
          undefined,
          getNumber(updatedMetadata.health, 100),
          damage > 0,
        ),
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'gameplay-hazard-hit',
    {
      title: 'Hazard Hit',
      description: 'Report a hazard hit.',
      inputSchema: {
        sessionId: z.string().uuid(),
        hazardId: z.string().uuid(),
      },
    },
    async ({
      sessionId,
      hazardId,
    }: {
      sessionId: string;
      hazardId: string;
    }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
      }

      const hazard = await hazardService.getById(hazardId);
      if (!hazard) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Hazard not found' }) }],
          structuredContent: { message: 'Hazard not found' },
        };
      }

      const metadata = normalizeMetadata(session.metadata as Record<string, unknown> | null);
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

      if (getNumber(updatedMetadata.health, 100) < criticalHealthThreshold) {
        const payload = buildDeathResponse(updatedMetadata);
        return {
          content: [{ type: 'text', text: JSON.stringify(payload) }],
          structuredContent: payload,
        };
      }

      const payload = {
        hazard,
        damage,
        pointsPenalty,
        progress: buildProgress(updatedMetadata),
        interaction: getInteractiveBeat(
          undefined,
          getNumber(updatedMetadata.health, 100),
          damage > 0,
        ),
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'list-levels',
    {
      title: 'List Levels',
      description: 'Return all levels in order.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const levels = await levelService.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(levels) }],
        structuredContent: {
          items: levels.map((level) => level.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'get-level',
    {
      title: 'Get Level',
      description: 'Fetch a level by id.',
      inputSchema: {
        levelId: z.string().uuid(),
      },
    },
    async ({ levelId }: { levelId: string }): Promise<CallToolResult> => {
      const level = await levelService.getById(levelId);
      return {
        content: [{ type: 'text', text: JSON.stringify(level) }],
        structuredContent: level ? level.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-level',
    {
      title: 'Create Level',
      description: 'Create a new level.',
      inputSchema: {
        name: z.string().min(1),
        order: z.number().int(),
        theme: z.string().optional(),
        description: z.string().optional(),
        metadata: z.record(z.unknown()).optional(),
      },
    },
    async ({
      name,
      order,
      theme,
      description,
      metadata,
    }: {
      name: string;
      order: number;
      theme?: string;
      description?: string;
      metadata?: Record<string, unknown>;
    }): Promise<CallToolResult> => {
      const level = await levelService.create({
        name,
        order,
        theme: theme ?? null,
        description: description ?? null,
        metadata: metadata ?? null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(level) }],
        structuredContent: level.toJSON(),
      };
    },
  );

  server.registerTool(
    'list-enemies',
    {
      title: 'List Enemies',
      description: 'Return all enemies.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const enemies = await enemyService.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(enemies) }],
        structuredContent: {
          items: enemies.map((enemy) => enemy.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'get-enemy',
    {
      title: 'Get Enemy',
      description: 'Fetch an enemy by id.',
      inputSchema: {
        enemyId: z.string().uuid(),
      },
    },
    async ({ enemyId }: { enemyId: string }): Promise<CallToolResult> => {
      const enemy = await enemyService.getById(enemyId);
      return {
        content: [{ type: 'text', text: JSON.stringify(enemy) }],
        structuredContent: enemy ? enemy.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-enemy',
    {
      title: 'Create Enemy',
      description: 'Create a new enemy.',
      inputSchema: {
        name: z.string().min(1),
        type: z.string().min(1),
        damage: z.number().optional(),
        health: z.number().optional(),
        speed: z.number().optional(),
        metadata: z.record(z.unknown()).optional(),
      },
    },
    async ({
      name,
      type,
      damage,
      health,
      speed,
      metadata,
    }: {
      name: string;
      type: string;
      damage?: number;
      health?: number;
      speed?: number;
      metadata?: Record<string, unknown>;
    }): Promise<CallToolResult> => {
      const enemy = await enemyService.create({
        name,
        type,
        damage: typeof damage === 'number' ? damage : null,
        health: typeof health === 'number' ? health : null,
        speed: typeof speed === 'number' ? speed : null,
        metadata: metadata ?? null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(enemy) }],
        structuredContent: enemy.toJSON(),
      };
    },
  );

  server.registerTool(
    'list-hazards',
    {
      title: 'List Hazards',
      description: 'Return all hazards.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const hazards = await hazardService.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(hazards) }],
        structuredContent: {
          items: hazards.map((hazard) => hazard.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'get-hazard',
    {
      title: 'Get Hazard',
      description: 'Fetch a hazard by id.',
      inputSchema: {
        hazardId: z.string().uuid(),
      },
    },
    async ({ hazardId }: { hazardId: string }): Promise<CallToolResult> => {
      const hazard = await hazardService.getById(hazardId);
      return {
        content: [{ type: 'text', text: JSON.stringify(hazard) }],
        structuredContent: hazard ? hazard.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-hazard',
    {
      title: 'Create Hazard',
      description: 'Create a new hazard.',
      inputSchema: {
        name: z.string().min(1),
        type: z.string().min(1),
        damage: z.number().optional(),
        description: z.string().optional(),
        metadata: z.record(z.unknown()).optional(),
      },
    },
    async ({
      name,
      type,
      damage,
      description,
      metadata,
    }: {
      name: string;
      type: string;
      damage?: number;
      description?: string;
      metadata?: Record<string, unknown>;
    }): Promise<CallToolResult> => {
      const hazard = await hazardService.create({
        name,
        type,
        damage: typeof damage === 'number' ? damage : null,
        description: description ?? null,
        metadata: metadata ?? null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(hazard) }],
        structuredContent: hazard.toJSON(),
      };
    },
  );

  server.registerTool(
    'list-player-controls',
    {
      title: 'List Player Controls',
      description: 'Return all player controls.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const controls = await playerControlService.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(controls) }],
        structuredContent: {
          items: controls.map((control) => control.toJSON()),
        },
      };
    },
  );

  server.registerTool(
    'get-player-control',
    {
      title: 'Get Player Control',
      description: 'Fetch a player control by id.',
      inputSchema: {
        controlId: z.string().uuid(),
      },
    },
    async ({ controlId }: { controlId: string }): Promise<CallToolResult> => {
      const control = await playerControlService.getById(controlId);
      return {
        content: [{ type: 'text', text: JSON.stringify(control) }],
        structuredContent: control ? control.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-player-control',
    {
      title: 'Create Player Control',
      description: 'Create a new player control.',
      inputSchema: {
        action: z.string().min(1),
        input: z.string().min(1),
        description: z.string().optional(),
        isDefault: z.boolean().optional(),
      },
    },
    async ({
      action,
      input,
      description,
      isDefault,
    }: {
      action: string;
      input: string;
      description?: string;
      isDefault?: boolean;
    }): Promise<CallToolResult> => {
      const control = await playerControlService.create({
        action,
        input,
        description: description ?? null,
        isDefault: typeof isDefault === 'boolean' ? isDefault : null,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(control) }],
        structuredContent: control.toJSON(),
      };
    },
  );

  server.registerTool(
    'get-session',
    {
      title: 'Get Session',
      description: 'Fetch a session by id.',
      inputSchema: {
        sessionId: z.string().uuid(),
      },
    },
    async ({ sessionId }: { sessionId: string }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      return {
        content: [{ type: 'text', text: JSON.stringify(session) }],
        structuredContent: session ? session.toJSON() : undefined,
      };
    },
  );

  server.registerTool(
    'create-score-gif',
    {
      title: 'Create Score GIF',
      description: 'Generate a score GIF for a completed session.',
      inputSchema: {
        sessionId: z.string().uuid(),
        score: z.number(),
      },
    },
    async ({ sessionId, score }: { sessionId: string; score: number }): Promise<CallToolResult> => {
      const session = await sessionService.getById(sessionId);
      if (!session) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ message: 'Session not found' }) }],
          structuredContent: { message: 'Session not found' },
        };
      }

      const metadata = (session.metadata ?? {}) as Record<string, unknown>;
      const levelsCompleted =
        typeof metadata.levelsCompleted === 'number' ? metadata.levelsCompleted : 0;
      const canGenerateGif =
        typeof metadata.canGenerateGif === 'boolean'
          ? metadata.canGenerateGif
          : levelsCompleted >= levelsRequiredForGif;
      if (!canGenerateGif) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                message: 'Complete at least 2 levels to generate a score GIF',
              }),
            },
          ],
          structuredContent: { message: 'Complete at least 2 levels to generate a score GIF' },
        };
      }

      const player = await playerService.getById(session.playerId);
      const playerName = player?.name ?? 'Player';

      const result = await scoreGifService.generate({
        sessionId: session.id,
        playerName,
        score,
      });

      const payload = { url: result.publicUrl };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload) }],
        structuredContent: payload,
      };
    },
  );

  server.registerTool(
    'list-users',
    {
      title: 'List Users',
      description: 'Return all users.',
      inputSchema: {},
    },
    async (): Promise<CallToolResult> => {
      const users = await userService.list();
      return {
        content: [{ type: 'text', text: JSON.stringify(users) }],
        structuredContent: {
          items: users.map((user) => user.toJSON()),
        },
      };
    },
  );

  return server;
};
