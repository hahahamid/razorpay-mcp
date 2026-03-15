import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  fetchPaymentHandler,
  paymentStatusHandler,
  capturePaymentHandler,
} from '../../src/tools/payments.js';
import { createMockRazorpay, razorpayApiError } from '../mocks/razorpay.js';

describe('fetchPaymentHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('returns payment JSON on success', async () => {
    const mockPayment = { id: 'pay_abc123', status: 'captured', amount: 50000, currency: 'INR' };
    vi.mocked(rzp.payments.fetch).mockResolvedValue(mockPayment as any);

    const result = await fetchPaymentHandler(rzp, { payment_id: 'pay_abc123' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'pay_abc123', status: 'captured' });
  });

  it('returns isError on Razorpay 404', async () => {
    vi.mocked(rzp.payments.fetch).mockRejectedValue(
      razorpayApiError(404, 'The id provided does not exist')
    );

    const result = await fetchPaymentHandler(rzp, { payment_id: 'pay_bad' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('404');
    expect(result.content[0].text).toContain('does not exist');
  });

  it('returns isError on unexpected Error', async () => {
    vi.mocked(rzp.payments.fetch).mockRejectedValue(new Error('Network timeout'));

    const result = await fetchPaymentHandler(rzp, { payment_id: 'pay_abc' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Network timeout');
  });
});

describe('paymentStatusHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('returns a summary with key fields only', async () => {
    const mockPayment = {
      id: 'pay_abc123',
      status: 'captured',
      amount: 50000,
      currency: 'INR',
      captured: true,
      method: 'card',
      created_at: 1710000000,
      order_id: 'order_xyz',
      email: 'test@example.com',
      contact: '+919999999999',
      // Extra fields that should NOT appear in summary
      bank: 'HDFC',
      wallet: null,
    };
    vi.mocked(rzp.payments.fetch).mockResolvedValue(mockPayment as any);

    const result = await paymentStatusHandler(rzp, { payment_id: 'pay_abc123' });

    expect(result.isError).toBeUndefined();
    const summary = JSON.parse(result.content[0].text);
    expect(summary).toMatchObject({ id: 'pay_abc123', status: 'captured', captured: true });
    expect(summary.bank).toBeUndefined();
  });

  it('returns isError on API failure', async () => {
    vi.mocked(rzp.payments.fetch).mockRejectedValue(razorpayApiError(400, 'Invalid payment id'));

    const result = await paymentStatusHandler(rzp, { payment_id: 'pay_bad' });
    expect(result.isError).toBe(true);
  });
});

describe('capturePaymentHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('captures payment and returns result', async () => {
    const mockResult = { id: 'pay_abc123', status: 'captured', amount: 50000 };
    vi.mocked(rzp.payments.capture).mockResolvedValue(mockResult as any);

    const result = await capturePaymentHandler(rzp, {
      payment_id: 'pay_abc123',
      amount: 50000,
      currency: 'INR',
    });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ status: 'captured' });
    expect(rzp.payments.capture).toHaveBeenCalledWith('pay_abc123', 50000, 'INR');
  });

  it('returns isError when payment already captured', async () => {
    vi.mocked(rzp.payments.capture).mockRejectedValue(
      razorpayApiError(400, 'This payment has already been captured')
    );

    const result = await capturePaymentHandler(rzp, {
      payment_id: 'pay_abc123',
      amount: 50000,
      currency: 'INR',
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('already been captured');
  });
});
