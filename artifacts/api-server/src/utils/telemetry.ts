import { randomUUID } from "node:crypto";

/** Generates a short hex span/trace id fragment. */
function shortId(): string {
  return randomUUID().replace(/-/g, "").slice(0, 16);
}

export function newTraceId(): string {
  return `trace_${shortId()}`;
}

export function newSpanId(): string {
  return `span_${shortId()}`;
}

export function newCorrelationId(): string {
  return `corr_${randomUUID()}`;
}
