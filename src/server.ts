import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import Razorpay from 'razorpay';
import { registerPaymentTools } from './tools/payments.js';
import { registerOrderTools } from './tools/orders.js';
import { registerRefundTools } from './tools/refunds.js';
import { registerSettlementTools } from './tools/settlements.js';

export function createServer(rzp: Razorpay): McpServer {
  const server = new McpServer({
    name: 'razorpay-mcp',
    version: '1.0.0',
  });

  registerPaymentTools(server, rzp);
  registerOrderTools(server, rzp);
  registerRefundTools(server, rzp);
  registerSettlementTools(server, rzp);

  return server;
}
