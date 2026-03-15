import { createRazorpayClient } from './lib/razorpay-client.js';
import { createServer } from './server.js';
import { startStdio } from './transports/stdio.js';
import { startHttp } from './transports/http.js';

process.on('unhandledRejection', (reason) => {
  console.error('[razorpay-mcp] Unhandled rejection:', reason);
});

const args = process.argv.slice(2);
const mode = args[0] ?? process.env.MCP_TRANSPORT ?? 'stdio';

const rzp = createRazorpayClient();

if (mode === 'http') {
  const port = parseInt(process.env.PORT ?? '3000', 10);
  await startHttp(rzp, port);
} else if (mode === 'stdio') {
  const server = createServer(rzp);
  await startStdio(server);
} else {
  console.error(`[razorpay-mcp] Unknown transport: "${mode}". Use "stdio" (default) or "http".`);
  process.exit(1);
}
