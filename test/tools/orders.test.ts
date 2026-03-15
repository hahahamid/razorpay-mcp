import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createOrderHandler, fetchOrderHandler, listOrdersHandler } from '../../src/tools/orders.js';
import { createMockRazorpay, razorpayApiError } from '../mocks/razorpay.js';

describe('createOrderHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('creates an order and returns it', async () => {
    const mockOrder = { id: 'order_abc', amount: 50000, currency: 'INR', status: 'created' };
    vi.mocked(rzp.orders.create).mockResolvedValue(mockOrder as any);

    const result = await createOrderHandler(rzp, { amount: 50000, currency: 'INR' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'order_abc' });
    expect(rzp.orders.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 50000, currency: 'INR' })
    );
  });

  it('returns isError on validation failure', async () => {
    vi.mocked(rzp.orders.create).mockRejectedValue(
      razorpayApiError(400, 'The amount must be atleast INR 1.00')
    );

    const result = await createOrderHandler(rzp, { amount: 0, currency: 'INR' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('amount');
  });
});

describe('fetchOrderHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('fetches and returns order', async () => {
    const mockOrder = { id: 'order_xyz', amount: 10000, status: 'paid' };
    vi.mocked(rzp.orders.fetch).mockResolvedValue(mockOrder as any);

    const result = await fetchOrderHandler(rzp, { order_id: 'order_xyz' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'order_xyz' });
  });

  it('returns isError for unknown order', async () => {
    vi.mocked(rzp.orders.fetch).mockRejectedValue(
      razorpayApiError(404, 'The id provided does not exist')
    );

    const result = await fetchOrderHandler(rzp, { order_id: 'order_bad' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('404');
  });
});

describe('listOrdersHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('returns list of orders', async () => {
    const mockOrders = { entity: 'collection', count: 2, items: [{ id: 'order_1' }, { id: 'order_2' }] };
    vi.mocked(rzp.orders.all).mockResolvedValue(mockOrders as any);

    const result = await listOrdersHandler(rzp, { count: 2 });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ count: 2 });
  });

  it('applies defaults for count and skip', async () => {
    vi.mocked(rzp.orders.all).mockResolvedValue({ items: [] } as any);

    await listOrdersHandler(rzp, {});

    expect(rzp.orders.all).toHaveBeenCalledWith(
      expect.objectContaining({ count: 10, skip: 0 })
    );
  });
});
