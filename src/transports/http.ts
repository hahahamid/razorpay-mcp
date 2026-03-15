import { randomUUID } from 'node:crypto';
import { createMcpExpressApp } from '@modelcontextprotocol/sdk/server/express.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import Razorpay from 'razorpay';
import { createServer } from '../server.js';

type AnyTransport = StreamableHTTPServerTransport | SSEServerTransport;

export async function startHttp(rzp: Razorpay, port: number): Promise<void> {
  const app = createMcpExpressApp({ host: '0.0.0.0' });
  const sessions = new Map<string, AnyTransport>();

  // Modern Streamable HTTP transport (MCP spec 2025-11-25)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.all('/mcp', async (req: any, res: any) => {
    const sessionId = req.headers['mcp-session-id'] as string | undefined;

    if (sessionId && sessions.has(sessionId)) {
      const t = sessions.get(sessionId)!;
      if (t instanceof StreamableHTTPServerTransport) {
        await t.handleRequest(req, res, req.body);
        return;
      }
      res.status(400).json({ error: 'Session uses a different transport protocol' });
      return;
    }

    if (!sessionId && req.method === 'POST' && isInitializeRequest(req.body)) {
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: (sid) => sessions.set(sid, transport),
      });
      transport.onclose = () => {
        if (transport.sessionId) sessions.delete(transport.sessionId);
      };
      const server = createServer(rzp);
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
      return;
    }

    res.status(400).json({
      error: 'Bad request: include mcp-session-id header or send an initialize request',
    });
  });

  // Legacy SSE transport (MCP spec 2024-11-05) for backwards-compatible clients
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.get('/sse', async (req: any, res: any) => {
    const transport = new SSEServerTransport('/messages', res);
    sessions.set(transport.sessionId, transport);
    res.on('close', () => sessions.delete(transport.sessionId));
    const server = createServer(rzp);
    await server.connect(transport);
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  app.post('/messages', async (req: any, res: any) => {
    const sessionId = req.query.sessionId as string;
    const transport = sessions.get(sessionId);
    if (transport instanceof SSEServerTransport) {
      await transport.handlePostMessage(req, res, req.body);
    } else {
      res.status(400).json({ error: 'No SSE session found for the given sessionId' });
    }
  });

  const httpServer = app.listen(port, () => {
    console.error(`Razorpay MCP server running`);
    console.error(`  Streamable HTTP: http://0.0.0.0:${port}/mcp`);
    console.error(`  Legacy SSE:      http://0.0.0.0:${port}/sse`);
  });

  process.on('SIGINT', async () => {
    for (const [sid, t] of sessions) {
      await t.close();
      sessions.delete(sid);
    }
    httpServer.close(() => process.exit(0));
  });
}
