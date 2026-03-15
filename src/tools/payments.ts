import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import Razorpay from 'razorpay';
import { mapRazorpayError } from '../lib/errors.js';

// Exported handlers for unit testing without McpServer
export async function fetchPaymentHandler(
  rzp: Razorpay,
  args: { payment_id: string }
) {
  try {
    const payment = await rzp.payments.fetch(args.payment_id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(payment, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function paymentStatusHandler(
  rzp: Razorpay,
  args: { payment_id: string }
) {
  try {
    const payment = await rzp.payments.fetch(args.payment_id);
    const summary = {
      id: payment.id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      captured: payment.captured,
      method: payment.method,
      created_at: payment.created_at,
      order_id: payment.order_id,
      email: payment.email,
      contact: payment.contact,
    };
    return { content: [{ type: 'text' as const, text: JSON.stringify(summary, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function capturePaymentHandler(
  rzp: Razorpay,
  args: { payment_id: string; amount: number; currency: string }
) {
  try {
    const result = await rzp.payments.capture(args.payment_id, args.amount, args.currency);
    return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export function registerPaymentTools(server: McpServer, rzp: Razorpay): void {
  server.registerTool(
    'razorpay_fetch_payment',
    {
      title: 'Fetch Payment',
      description:
        'Fetch full details of a Razorpay payment by its ID. Returns status, amount (in paise), method, order ID, customer info, and metadata.',
      inputSchema: {
        payment_id: z
          .string()
          .regex(/^pay_[A-Za-z0-9]+$/)
          .describe('Razorpay payment ID, e.g. pay_29QQoUBi66xm2f'),
      },
    },
    (args) => fetchPaymentHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_payment_status',
    {
      title: 'Check Payment Status',
      description:
        'Get a concise status summary for a Razorpay payment: status, amount, captured flag, method, and timestamps. Use this for quick status checks instead of fetching the full payment object.',
      inputSchema: {
        payment_id: z
          .string()
          .regex(/^pay_[A-Za-z0-9]+$/)
          .describe('Razorpay payment ID, e.g. pay_29QQoUBi66xm2f'),
      },
    },
    (args) => paymentStatusHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_capture_payment',
    {
      title: 'Capture Payment',
      description:
        'Capture an authorized Razorpay payment. Amount must be in the smallest currency unit (paise for INR — ₹500 = 50000 paise). Amount must be <= the authorized amount. Only payments with status "authorized" can be captured.',
      inputSchema: {
        payment_id: z
          .string()
          .regex(/^pay_[A-Za-z0-9]+$/)
          .describe('Razorpay payment ID to capture'),
        amount: z
          .number()
          .int()
          .positive()
          .describe(
            'Amount to capture in smallest currency unit (paise for INR). E.g. 50000 for ₹500.00'
          ),
        currency: z
          .string()
          .length(3)
          .default('INR')
          .describe('ISO 4217 currency code, e.g. INR, USD'),
      },
    },
    (args) => capturePaymentHandler(rzp, args)
  );
}
