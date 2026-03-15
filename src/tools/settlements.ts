import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import Razorpay from 'razorpay';
import { mapRazorpayError } from '../lib/errors.js';

export async function fetchSettlementHandler(
  rzp: Razorpay,
  args: { settlement_id: string }
) {
  try {
    const settlement = await rzp.settlements.fetch(args.settlement_id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(settlement, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function listSettlementsHandler(
  rzp: Razorpay,
  args: {
    from?: number;
    to?: number;
    count?: number;
    skip?: number;
  }
) {
  try {
    const settlements = await rzp.settlements.all({
      from: args.from,
      to: args.to,
      count: args.count ?? 10,
      skip: args.skip ?? 0,
    });
    return { content: [{ type: 'text' as const, text: JSON.stringify(settlements, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export function registerSettlementTools(server: McpServer, rzp: Razorpay): void {
  server.registerTool(
    'razorpay_fetch_settlement',
    {
      title: 'Fetch Settlement',
      description:
        'Fetch details of a specific Razorpay settlement by ID. Returns settlement amount, UTR number, status, and the date funds were transferred to your bank account.',
      inputSchema: {
        settlement_id: z
          .string()
          .regex(/^setl_[A-Za-z0-9]+$/)
          .describe('Razorpay settlement ID, e.g. setl_DHBFH7kzOmMtks'),
      },
    },
    (args) => fetchSettlementHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_list_settlements',
    {
      title: 'List Settlements',
      description:
        'List Razorpay settlements with optional date range and pagination. Timestamps are Unix epoch seconds. Each settlement represents a batch of payments transferred to your bank account.',
      inputSchema: {
        from: z
          .number()
          .int()
          .optional()
          .describe('Unix timestamp — return settlements created on or after this time'),
        to: z
          .number()
          .int()
          .optional()
          .describe('Unix timestamp — return settlements created on or before this time'),
        count: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(10)
          .describe('Number of settlements to return (1–100, default 10)'),
        skip: z
          .number()
          .int()
          .min(0)
          .default(0)
          .describe('Number of settlements to skip for pagination'),
      },
    },
    (args) => listSettlementsHandler(rzp, args)
  );
}
