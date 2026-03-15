import { describe, it, expect, vi, beforeEach } from 'vitest';
import { issueRefundHandler, fetchRefundHandler } from '../../src/tools/refunds.js';
import { createMockRazorpay, razorpayApiError } from '../mocks/razorpay.js';

describe('issueRefundHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('issues a full refund when amount is omitted', async () => {
    const mockRefund = { id: 'rfnd_abc', amount: 50000, status: 'processed' };
    vi.mocked(rzp.payments.refund).mockResolvedValue(mockRefund as any);

    const result = await issueRefundHandler(rzp, { payment_id: 'pay_abc', speed: 'normal' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'rfnd_abc' });
    expect(rzp.payments.refund).toHaveBeenCalledWith(
      'pay_abc',
      expect.objectContaining({ speed: 'normal' })
    );
  });

  it('issues a partial refund with specified amount', async () => {
    const mockRefund = { id: 'rfnd_xyz', amount: 10000, status: 'processed' };
    vi.mocked(rzp.payments.refund).mockResolvedValue(mockRefund as any);

    const result = await issueRefundHandler(rzp, {
      payment_id: 'pay_abc',
      amount: 10000,
      speed: 'optimum',
    });

    expect(result.isError).toBeUndefined();
    expect(rzp.payments.refund).toHaveBeenCalledWith(
      'pay_abc',
      expect.objectContaining({ amount: 10000 })
    );
  });

  it('returns isError when payment is not captured', async () => {
    vi.mocked(rzp.payments.refund).mockRejectedValue(
      razorpayApiError(400, 'The payment is in a state where refund cannot be issued')
    );

    const result = await issueRefundHandler(rzp, { payment_id: 'pay_auth', speed: 'normal' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('refund cannot be issued');
  });
});

describe('fetchRefundHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('fetches and returns refund details', async () => {
    const mockRefund = { id: 'rfnd_abc', status: 'processed', amount: 50000 };
    vi.mocked(rzp.refunds.fetch).mockResolvedValue(mockRefund as any);

    const result = await fetchRefundHandler(rzp, { refund_id: 'rfnd_abc' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'rfnd_abc', status: 'processed' });
  });

  it('returns isError for unknown refund ID', async () => {
    vi.mocked(rzp.refunds.fetch).mockRejectedValue(
      razorpayApiError(404, 'The id provided does not exist')
    );

    const result = await fetchRefundHandler(rzp, { refund_id: 'rfnd_bad' });
    expect(result.isError).toBe(true);
  });
});
