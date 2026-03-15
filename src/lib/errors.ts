interface RazorpayErrorShape {
  statusCode?: number;
  error?: {
    code?: string;
    description?: string;
    field?: string;
    source?: string;
    step?: string;
    reason?: string;
  };
}

export function mapRazorpayError(err: unknown) {
  const e = err as RazorpayErrorShape;

  if (e.statusCode !== undefined && e.error !== undefined) {
    const parts = [
      `Razorpay API error (HTTP ${e.statusCode})`,
      e.error.description && `Description: ${e.error.description}`,
      e.error.code && `Code: ${e.error.code}`,
      e.error.field && `Field: ${e.error.field}`,
      e.error.reason && `Reason: ${e.error.reason}`,
    ].filter(Boolean);

    return {
      content: [{ type: 'text' as const, text: parts.join('\n') }],
      isError: true,
    };
  }

  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: 'text' as const, text: `Unexpected error: ${message}` }],
    isError: true,
  };
}
