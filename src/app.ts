import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import cors from 'cors';
import type { Request, Response } from 'express';
import express from 'express';
import path from 'node:path';

import { createMcpServer } from './mcp/server';
import { apiRouter } from './routes';

export const app = express();

app.use(cors());
app.use(express.json());
app.use('/gifs', express.static(path.join(process.cwd(), 'public', 'gifs')));

app.get('/', (_req, res) => {
  res.json({ message: 'Penguin Adventure API' });
});

app.use('/api', apiRouter);

const ensureMcpAcceptHeader = (req: Request): void => {
  const accept = req.headers.accept ?? '';
  const normalized = Array.isArray(accept)
    ? accept.flatMap((value) => value.split(','))
    : String(accept).split(',');
  const trimmed = normalized.map((value) => value.trim()).filter(Boolean);
  const requiredTypes = ['application/json', 'text/event-stream'];
  const merged = Array.from(new Set([...trimmed, ...requiredTypes])).join(', ');
  req.headers.accept = merged;

  if (Array.isArray(req.rawHeaders)) {
    const rawHeaders = req.rawHeaders;
    const index = rawHeaders.findIndex((value) => value.toLowerCase() === 'accept');
    if (index >= 0 && rawHeaders[index + 1] !== undefined) {
      rawHeaders[index + 1] = merged;
    } else {
      rawHeaders.push('Accept', merged);
    }
  }
};

app.all('/mcp', async (req: Request, res: Response) => {
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  let cleanedUp = false;
  const cleanup = (): void => {
    if (cleanedUp) return;
    cleanedUp = true;
    void transport.close();
    server.close();
  };

  res.on('close', cleanup);

  try {
    ensureMcpAcceptHeader(req);
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: 'Internal server error',
        },
        id: null,
      });
    }
    cleanup();
  }
});
