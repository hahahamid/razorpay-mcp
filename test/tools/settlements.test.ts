import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchSettlementHandler, listSettlementsHandler } from '../../src/tools/settlements.js';
import { createMockRazorpay, razorpayApiError } from '../mocks/razorpay.js';

describe('fetchSettlementHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('fetches and returns settlement', async () => {
    const mockSettlement = { id: 'setl_abc', amount: 100000, status: 'processed', utr: 'HDFC12345' };
    vi.mocked(rzp.settlements.fetch).mockResolvedValue(mockSettlement as any);

    const result = await fetchSettlementHandler(rzp, { settlement_id: 'setl_abc' });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ id: 'setl_abc', utr: 'HDFC12345' });
  });

  it('returns isError for unknown settlement', async () => {
    vi.mocked(rzp.settlements.fetch).mockRejectedValue(
      razorpayApiError(404, 'The id provided does not exist')
    );

    const result = await fetchSettlementHandler(rzp, { settlement_id: 'setl_bad' });
    expect(result.isError).toBe(true);
  });
});

describe('listSettlementsHandler', () => {
  let rzp: ReturnType<typeof createMockRazorpay>;

  beforeEach(() => {
    rzp = createMockRazorpay();
    vi.clearAllMocks();
  });

  it('returns a list of settlements', async () => {
    const mockSettlements = { count: 1, items: [{ id: 'setl_abc' }] };
    vi.mocked(rzp.settlements.all).mockResolvedValue(mockSettlements as any);

    const result = await listSettlementsHandler(rzp, {});

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text)).toMatchObject({ count: 1 });
  });

  it('applies default count and skip', async () => {
    vi.mocked(rzp.settlements.all).mockResolvedValue({ items: [] } as any);

    await listSettlementsHandler(rzp, {});

    expect(rzp.settlements.all).toHaveBeenCalledWith(
      expect.objectContaining({ count: 10, skip: 0 })
    );
  });

  it('passes date range filters', async () => {
    vi.mocked(rzp.settlements.all).mockResolvedValue({ items: [] } as any);

    await listSettlementsHandler(rzp, { from: 1700000000, to: 1710000000, count: 5 });

    expect(rzp.settlements.all).toHaveBeenCalledWith(
      expect.objectContaining({ from: 1700000000, to: 1710000000, count: 5 })
    );
  });
});
