import { vi } from 'vitest';
import type Razorpay from 'razorpay';

export function createMockRazorpay() {
  return {
    payments: {
      fetch: vi.fn(),
      capture: vi.fn(),
      refund: vi.fn(),
    },
    orders: {
      create: vi.fn(),
      fetch: vi.fn(),
      all: vi.fn(),
    },
    refunds: {
      fetch: vi.fn(),
      all: vi.fn(),
    },
    settlements: {
      fetch: vi.fn(),
      all: vi.fn(),
    },
  } as unknown as Razorpay;
}

export const razorpayApiError = (statusCode: number, description: string, code = 'BAD_REQUEST_ERROR') => ({
  statusCode,
  error: { code, description },
});
