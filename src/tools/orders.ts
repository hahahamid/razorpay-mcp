import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import Razorpay from 'razorpay';
import { mapRazorpayError } from '../lib/errors.js';

export async function createOrderHandler(
  rzp: Razorpay,
  args: {
    amount: number;
    currency: string;
    receipt?: string;
    notes?: Record<string, string>;
    partial_payment?: boolean;
  }
) {
  try {
    const order = await rzp.orders.create({
      amount: args.amount,
      currency: args.currency,
      receipt: args.receipt,
      notes: args.notes,
      partial_payment: args.partial_payment,
    });
    return { content: [{ type: 'text' as const, text: JSON.stringify(order, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function fetchOrderHandler(
  rzp: Razorpay,
  args: { order_id: string }
) {
  try {
    const order = await rzp.orders.fetch(args.order_id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(order, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function listOrdersHandler(
  rzp: Razorpay,
  args: {
    from?: number;
    to?: number;
    count?: number;
    skip?: number;
    authorized?: boolean;
    receipt?: string;
  }
) {
  try {
    const orders = await rzp.orders.all({
      from: args.from,
      to: args.to,
      count: args.count ?? 10,
      skip: args.skip ?? 0,
      authorized: args.authorized ? 1 : undefined,
      receipt: args.receipt,
    });
    return { content: [{ type: 'text' as const, text: JSON.stringify(orders, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export function registerOrderTools(server: McpServer, rzp: Razorpay): void {
  server.registerTool(
    'razorpay_create_order',
    {
      title: 'Create Order',
      description:
        'Create a new Razorpay order. Amount must be in the smallest currency unit (paise for INR — ₹500 = 50000 paise). Returns an order ID used to initiate payment on the frontend.',
      inputSchema: {
        amount: z
          .number()
          .int()
          .positive()
          .describe('Order amount in smallest currency unit. E.g. 50000 for ₹500.00 INR'),
        currency: z
          .string()
          .length(3)
          .default('INR')
          .describe('ISO 4217 currency code, e.g. INR, USD'),
        receipt: z
          .string()
          .max(40)
          .optional()
          .describe('Your internal receipt or reference ID (max 40 characters)'),
        notes: z
          .record(z.string())
          .optional()
          .describe('Key-value metadata pairs for internal use (max 15 keys, 256 chars each)'),
        partial_payment: z
          .boolean()
          .optional()
          .describe('Set true to allow the customer to make partial payments on this order'),
      },
    },
    (args) => createOrderHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_fetch_order',
    {
      title: 'Fetch Order',
      description:
        'Fetch a Razorpay order by its ID. Returns order details including amount, status, attempts, and associated payments.',
      inputSchema: {
        order_id: z
          .string()
          .regex(/^order_[A-Za-z0-9]+$/)
          .describe('Razorpay order ID, e.g. order_DBJOWzybf0sJbb'),
      },
    },
    (args) => fetchOrderHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_list_orders',
    {
      title: 'List Orders',
      description:
        'List Razorpay orders with optional filtering. Timestamps are Unix epoch seconds. Returns up to 100 orders per call.',
      inputSchema: {
        from: z
          .number()
          .int()
          .optional()
          .describe('Unix timestamp — return orders created on or after this time'),
        to: z
          .number()
          .int()
          .optional()
          .describe('Unix timestamp — return orders created on or before this time'),
        count: z
          .number()
          .int()
          .min(1)
          .max(100)
          .default(10)
          .describe('Number of orders to return (1–100, default 10)'),
        skip: z
          .number()
          .int()
          .min(0)
          .default(0)
          .describe('Number of orders to skip for pagination'),
        authorized: z
          .boolean()
          .optional()
          .describe('Filter by whether orders have been authorized (payment attempted)'),
        receipt: z
          .string()
          .optional()
          .describe('Filter by your internal receipt ID'),
      },
    },
    (args) => listOrdersHandler(rzp, args)
  );
}
