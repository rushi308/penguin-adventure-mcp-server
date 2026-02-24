# Penguin Adventure MCP Server

An API and Model Context Protocol (MCP) server that powers the Penguin Adventure game. It exposes REST endpoints for gameplay data (levels, enemies, hazards, players, sessions, leaderboards) and an MCP interface for tooling and automation in VS Code.

## Features

- REST API with controllers, services, repositories, and entities
- MCP server entrypoint for game-aware tooling
- Database migrations and seeders
- Score GIF generation support

## Tech Stack

- Node.js + TypeScript
- Express
- TypeORM
- MCP server integration

## Getting Started

### Prerequisites

- Node.js 18+ (recommended)
- npm 9+ (or equivalent)

### Install

```bash
npm install
```

### Configure Environment

Create a `.env` file in the project root. Update values to match your database setup:

```bash
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=penguin_adventure
```

### Database Migrations

```bash
npm run migration:run
```

### Seed Data

```bash
npm run seed
```

### Run the API

```bash
npm run dev
```

The API should be available at `http://localhost:3000`.

## MCP Server

The MCP server entrypoint is in `src/mcp/server.ts`. Start it using the same runtime environment and configuration as the API server. If you run it separately, ensure it can reach the same database and config values.

## API Overview

Base path: `/api`

- `GET /health` - health check
- `GET /levels` - list levels
- `GET /enemies` - list enemies
- `GET /hazards` - list hazards
- `GET /players` - list players
- `GET /player-controls` - list player controls
- `GET /sessions` - list sessions
- `GET /leaderboards` - list leaderboard entries

See the route files in `src/routes` for the full set of endpoints and handlers.

## Project Structure

```
src/
	app.ts
	server.ts
	config/
	controllers/
	entities/
	mcp/
	repositories/
	routes/
	services/
	types/
```

## Scripts

Common scripts are listed in `package.json`. Typical usage:

- `npm run dev` - start the API in development mode
- `npm run build` - compile TypeScript
- `npm run start` - run compiled output
- `npm run migration:run` - apply migrations
- `npm run seed` - run seeders

## Notes

- If you run into database issues, confirm the config in `src/config` and `.env`.
- The `public/gifs` directory is used for score GIFs if enabled.

## License

MIT
