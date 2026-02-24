# Penguin Adventure MCP Gameplay Guide

## First Move
Always ask for the player name, then create a session. This establishes a run that you can tie scores and a shareable GIF to.

## Suggested Reply (if someone asks how to start)
“What’s your player name? I’ll start a session, begin level 1, and guide you through moves, hazards, and enemies.”

## MCP Tools (available in Copilot Chat)
All MCP tools are under the penguin-adventure namespace.

### Players
- list-players
  - Input: limit?: number (1-500)
  - Output: recent players
- get-player
  - Input: playerId (uuid)
  - Output: player or null

### Sessions
- create-session
  - Input: playerName (string), metadata? (object)
  - Output: session with id, playerId, metadata
- get-session
  - Input: sessionId (uuid)
  - Output: session or null

### Gameplay (MCP wrappers for gameplay endpoints)
- gameplay-flow
  - Input: none
  - Output: steps + endpoints
- gameplay-start
  - Input: sessionId (uuid)
  - Output: level 1, default controls, progress, prompt/hint
- gameplay-move
  - Input: sessionId (uuid), action (left|right|straight|jump)
  - Output: progress, prompt/hint, random hazard event, interaction
  - Note: if health drops below 10, response is "You're dead. Try again!"
- gameplay-level-complete
  - Input: sessionId (uuid)
  - Output: completed level, next level, points, progress, interaction
- gameplay-enemy-detected
  - Input: sessionId (uuid), enemyId (uuid), defeated? (bool)
  - Output: enemy, damage, points awarded, progress, interaction
  - Note: if health drops below 10, response is "You're dead. Try again!"
- gameplay-hazard-hit
  - Input: sessionId (uuid), hazardId (uuid)
  - Output: hazard, damage, points penalty, progress, interaction
  - Note: if health drops below 10, response is "You're dead. Try again!"

### Levels
- list-levels
  - Input: none
  - Output: levels
- get-level
  - Input: levelId (uuid)
  - Output: level or null
- create-level
  - Input: name, order, theme?, description?, metadata?
  - Output: level

### Enemies
- list-enemies
  - Input: none
  - Output: enemies
- get-enemy
  - Input: enemyId (uuid)
  - Output: enemy or null
- create-enemy
  - Input: name, type, damage?, health?, speed?, metadata?
  - Output: enemy

### Hazards
- list-hazards
  - Input: none
  - Output: hazards
- get-hazard
  - Input: hazardId (uuid)
  - Output: hazard or null
- create-hazard
  - Input: name, type, damage?, description?, metadata?
  - Output: hazard

### Player Controls
- list-player-controls
  - Input: none
  - Output: controls
- get-player-control
  - Input: controlId (uuid)
  - Output: control or null
- create-player-control
  - Input: action, input, description?, isDefault?
  - Output: control

### Leaderboard
- list-leaderboard
  - Input: limit?: number (1-1000)
  - Output: leaderboard entries
- create-leaderboard-entry
  - Input: playerName (string), score (number), timeMs? (number)
  - Output: leaderboard entry

### Score GIF
- create-score-gif
  - Input: sessionId (uuid), score (number)
  - Output: { url }

### Health + Users
- health
  - Input: none
  - Output: { status: "ok" }
- list-users
  - Input: none
  - Output: users

## REST API Endpoints (server)
All routes are prefixed with /api.

### Health
- GET /api/health

### Gameplay Flow
- GET /api/gameplay/flow
  - Returns steps and endpoint list.
- POST /api/gameplay/start
  - Body: { sessionId }
  - Returns: level 1, default controls, progress, intro, motivation, prompt/hint.
- POST /api/gameplay/move
  - Body: { sessionId, action }
  - action must be left, right, straight, or jump.
  - Returns: updated progress with lastAction, points awarded, prompt/hint, random hazard event (with a dynamic message), interaction, and auto-advance details. After level 2, the score GIF and tips are returned automatically.
  - If health drops below 10, the response is "You're dead. Try again!" and the run ends.
- POST /api/gameplay/levels/complete
  - Body: { sessionId }
  - Requires 3 moves per level.
  - Returns: completed level, next level, points awarded, progress, interaction.
- POST /api/gameplay/enemies/detected
  - Body: { sessionId, enemyId, defeated? }
  - Returns: enemy, damage, points awarded, progress, interaction.
  - If health drops below 10, the response is "You're dead. Try again!" and the run ends.
- POST /api/gameplay/hazards/hit
  - Body: { sessionId, hazardId }
  - Returns: hazard, damage, points penalty, progress, interaction.
  - If health drops below 10, the response is "You're dead. Try again!" and the run ends.

### Sessions
- POST /api/sessions
  - Body: { playerName, metadata? }
  - Returns: session
- GET /api/sessions/:sessionId
  - Returns: session
- POST /api/sessions/:sessionId/gif
  - Body: { score }
  - Requires completing at least 2 levels in gameplay.
  - Returns: { url }

### Leaderboard
- GET /api/leaderboard?limit=100
  - Returns: leaderboard entries
- POST /api/leaderboard/entries
  - Body: { playerName, score, timeMs? }
  - Returns: leaderboard entry

### Levels
- GET /api/levels
- GET /api/levels/:levelId
- POST /api/levels
  - Body: { name, order, theme?, description?, metadata? }

### Enemies
- GET /api/enemies
- GET /api/enemies/:enemyId
- POST /api/enemies
  - Body: { name, type, damage?, health?, speed?, metadata? }

### Hazards
- GET /api/hazards
- GET /api/hazards/:hazardId
- POST /api/hazards
  - Body: { name, type, damage?, description?, metadata? }

### Player Controls
- GET /api/player-controls
- GET /api/player-controls/:controlId
- POST /api/player-controls
  - Body: { action, input, description?, isDefault? }

### Players
- GET /api/players
- GET /api/players/:playerId

### Users
- GET /api/users

## How to Play in Copilot (MCP + REST)
This is the recommended, user-facing flow using Copilot Chat and the available APIs.

### 1) Ask for the player name
Always start by asking for a name. Then create a session via MCP.

Example prompt to user:
“What’s your player name?”

Copilot action:
- Tool: penguin-adventure → create-session
- Input:
  - playerName: "RushiJes"

Expected result: a session object with an id and playerId.

### 2) Start Level 1 (REST gameplay start)
Call the gameplay start endpoint with the sessionId.

- POST /api/gameplay/start
- Body: { sessionId }

Expected result: level 1 details, default controls, progress, a short intro, motivation, and a prompt for the first move.

### 3) Ask for a move/action
Prompt the player for an action and send it via gameplay move. After 3 moves, the level ends and level 2 starts automatically.

Example prompt to user:
“Choose an action: left, right, straight, or jump.”

Copilot action:
- POST /api/gameplay/move
- Body: { sessionId, action }

Expected result: updated progress with lastAction, points awarded, a hint, and a random hazard event. After the 3rd move, the level auto-completes and level 2 starts automatically. After level 2, the run ends with a final score, GIF URL, and tips.
If health drops below 10, respond with “You're dead. Try again!” and end the run.

### 4) Handle enemies and hazards
Levels include hazards and enemies. Hazards are also randomly assigned on moves, so watch for the hazard event in the move response. You can still report hazards/enemies explicitly to update points/health.

Enemies:
- POST /api/gameplay/enemies/detected
- Body: { sessionId, enemyId, defeated? }

Hazards:
- POST /api/gameplay/hazards/hit
- Body: { sessionId, hazardId }

Optional discovery endpoints:
- GET /api/enemies
- GET /api/hazards
- GET /api/levels

### 5) Complete the level
When the player finishes, call level completion.

- POST /api/gameplay/levels/complete
- Body: { sessionId }

Expected result: completed level, next level, points awarded, progress.

Repeat steps 3-5 for level 2. Each level requires 3 moves. The game ends automatically after level 2.

### 6) After 2 levels: score + GIF (automatic)
Once 2 levels are complete, the run ends automatically with the final score, GIF URL, and tips returned in the response.

Leaderboard submission (MCP or REST):
- Tool: penguin-adventure → create-leaderboard-entry
  - Input: playerName, score, timeMs?
- Or POST /api/leaderboard/entries
  - Body: { playerName, score, timeMs? }

GIF generation (automatic after level 2). Optional manual generation:
- Tool: penguin-adventure → create-score-gif
  - Input: sessionId, score
- POST /api/sessions/:sessionId/gif
- Body: { score }

Expected result: { "url": "/gifs/<sessionId>.gif" }

## Example Copilot Flow (Condensed)
1) Ask for player name → create-session.
2) Start level 1 with /api/gameplay/start.
3) Ask for 3 moves → /api/gameplay/move.
4) Report hazards/enemies → /api/gameplay/hazards/hit and /api/gameplay/enemies/detected.
5) Complete 2 levels → /api/gameplay/levels/complete.
6) Submit score → create-leaderboard-entry (MCP).
7) GIF auto-generated after level 2.

## Example Copilot Prompts
- “What’s your player name?”
- “Start a new session for player RushiJes.”
- “Start gameplay for session <sessionId>.”
- “Choose an action: left, right, straight, or jump.”
- “Move left for session <sessionId>.”
- “Report enemy <enemyId> defeated for session <sessionId>.”
- “Report hazard <hazardId> hit for session <sessionId>.”
- “Complete the current level for session <sessionId>.”
- “Submit a score of 1240 for RushiJes.”
- “Generate a score GIF for session <sessionId> using score 1240.”

## Notes
- GIFs can be generated via MCP (create-score-gif) or REST (/api/sessions/:sessionId/gif).
- GIF generation is gated behind 2 completed levels.
