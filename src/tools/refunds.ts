import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import Razorpay from 'razorpay';
import { mapRazorpayError } from '../lib/errors.js';

export async function issueRefundHandler(
  rzp: Razorpay,
  args: {
    payment_id: string;
    amount?: number;
    speed?: string;
    notes?: Record<string, string>;
    receipt?: string;
  }
) {
  try {
    const { payment_id, ...params } = args;
    // Razorpay SDK v2.x creates refunds via payments.refund(), not refunds.create()
    const refund = await rzp.payments.refund(payment_id, {
      amount: params.amount,
      speed: params.speed as 'normal' | 'optimum' | undefined,
      notes: params.notes,
      receipt: params.receipt,
    });
    return { content: [{ type: 'text' as const, text: JSON.stringify(refund, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export async function fetchRefundHandler(
  rzp: Razorpay,
  args: { refund_id: string; payment_id?: string }
) {
  try {
    const refund = await rzp.refunds.fetch(args.refund_id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(refund, null, 2) }] };
  } catch (err) {
    return mapRazorpayError(err);
  }
}

export function registerRefundTools(server: McpServer, rzp: Razorpay): void {
  server.registerTool(
    'razorpay_issue_refund',
    {
      title: 'Issue Refund',
      description:
        'Issue a refund for a captured Razorpay payment. If amount is omitted, a full refund is issued. Amount is in the smallest currency unit (paise for INR). Only captured payments can be refunded.',
      inputSchema: {
        payment_id: z
          .string()
          .regex(/^pay_[A-Za-z0-9]+$/)
          .describe('Razorpay payment ID to refund, e.g. pay_29QQoUBi66xm2f'),
        amount: z
          .number()
          .int()
          .positive()
          .optional()
          .describe(
            'Amount to refund in smallest currency unit (paise for INR). Omit for a full refund.'
          ),
        speed: z
          .enum(['normal', 'optimum'])
          .default('normal')
          .describe(
            '"normal" processes in 5–7 business days. "optimum" uses instant refund if available, else falls back to normal.'
          ),
        notes: z
          .record(z.string())
          .optional()
          .describe('Key-value metadata for this refund (max 15 keys)'),
        receipt: z
          .string()
          .optional()
          .describe('Your internal reference ID for this refund'),
      },
    },
    (args) => issueRefundHandler(rzp, args)
  );

  server.registerTool(
    'razorpay_fetch_refund',
    {
      title: 'Fetch Refund Status',
      description:
        'Fetch the current status and details of a Razorpay refund by its refund ID. Status will be one of: pending, processed, failed.',
      inputSchema: {
        refund_id: z
          .string()
          .regex(/^rfnd_[A-Za-z0-9]+$/)
          .describe('Razorpay refund ID, e.g. rfnd_FP8QHiV938haTz'),
        payment_id: z
          .string()
          .regex(/^pay_[A-Za-z0-9]+$/)
          .optional()
          .describe('Payment ID associated with this refund (optional, for context)'),
      },
    },
    (args) => fetchRefundHandler(rzp, args)
  );
}
