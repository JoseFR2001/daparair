export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface SlidingWindowRateLimiterOptions {
  maxRequests?: number;
  windowMs?: number;
  maxTrackedKeys?: number;
  sweepIntervalMs?: number;
}

const DEFAULT_MAX_REQUESTS = 3;
const DEFAULT_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_MAX_TRACKED_KEYS = 2000;
const DEFAULT_SWEEP_INTERVAL_MS = 30_000;
const MAX_KEY_LENGTH = 64;

const IPV4_PATTERN = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const PORT_PATTERN = /^\d{1,5}$/;
const HEX_GROUP_PATTERN = /^[0-9a-fA-F]{1,4}$/;

function isValidPort(port: string): boolean {
  if (!PORT_PATTERN.test(port)) {
    return false;
  }
  const value = Number(port);
  return value >= 0 && value <= 65535;
}

function isValidIpv4(candidate: string): boolean {
  if (!IPV4_PATTERN.test(candidate)) {
    return false;
  }
  const octets = candidate.split('.');
  return octets.every((octet) => {
    const value = Number(octet);
    return value >= 0 && value <= 255 && String(value) === octet;
  });
}

function isValidIpv6(candidate: string): boolean {
  if (
    candidate.length === 0 ||
    candidate.length > MAX_KEY_LENGTH ||
    !candidate.includes(':') ||
    candidate.includes(':::')
  ) {
    return false;
  }

  // Reject single leading or trailing colon (e.g. ":1:2" or "1:2:")
  if (
    (candidate.startsWith(':') && !candidate.startsWith('::')) ||
    (candidate.endsWith(':') && !candidate.endsWith('::'))
  ) {
    return false;
  }

  const halves = candidate.split('::');
  if (halves.length > 2) {
    return false;
  }

  const leftGroups = halves[0] ? halves[0].split(':') : [];
  const rightGroups = halves.length === 2 && halves[1] ? halves[1].split(':') : [];

  let ipv4Tail = false;
  const lastGroupList = halves.length === 2 ? rightGroups : leftGroups;
  const lastGroup = lastGroupList[lastGroupList.length - 1];
  if (lastGroup !== undefined && lastGroup.includes('.')) {
    if (!isValidIpv4(lastGroup)) {
      return false;
    }
    lastGroupList.pop();
    ipv4Tail = true;
  }

  const allHexGroupsValid =
    leftGroups.every((group) => HEX_GROUP_PATTERN.test(group)) &&
    rightGroups.every((group) => HEX_GROUP_PATTERN.test(group));

  if (!allHexGroupsValid) {
    return false;
  }

  const totalGroups = leftGroups.length + rightGroups.length + (ipv4Tail ? 2 : 0);
  if (halves.length === 1) {
    return totalGroups === 8;
  }
  return totalGroups < 8;
}

function sanitizeIpCandidate(raw: string): string | null {
  const candidate = raw.trim();
  if (candidate.length === 0 || candidate.length > MAX_KEY_LENGTH) {
    return null;
  }
  if (isValidIpv4(candidate) || isValidIpv6(candidate)) {
    return candidate.slice(0, MAX_KEY_LENGTH);
  }
  return null;
}

function parseCloudFrontViewerAddress(rawHeader: string): string | null {
  const value = rawHeader.trim();
  if (value.length === 0 || value.length > MAX_KEY_LENGTH + 8) {
    return null;
  }

  // Bracketed IPv6 with optional :port, e.g. "[2001:db8::1]:54321"
  if (value.startsWith('[')) {
    const closingBracketIndex = value.indexOf(']');
    if (closingBracketIndex <= 1) {
      return null;
    }
    const ipPart = value.slice(1, closingBracketIndex);
    const remainder = value.slice(closingBracketIndex + 1);
    if (remainder.length > 0) {
      if (!remainder.startsWith(':') || !isValidPort(remainder.slice(1))) {
        return null;
      }
    }
    return isValidIpv6(ipPart) ? ipPart.slice(0, MAX_KEY_LENGTH) : null;
  }

  // IPv4 with :port, e.g. "1.2.3.4:54321"
  const firstColon = value.indexOf(':');
  const lastColon = value.lastIndexOf(':');
  if (firstColon > 0 && firstColon === lastColon) {
    const ipPart = value.slice(0, firstColon);
    const portPart = value.slice(firstColon + 1);
    if (isValidPort(portPart) && isValidIpv4(ipPart)) {
      return ipPart.slice(0, MAX_KEY_LENGTH);
    }
    return null;
  }

  return sanitizeIpCandidate(value);
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxTrackedKeys: number;
  private readonly sweepIntervalMs: number;
  private readonly hits = new Map<string, number[]>();
  private lastSweepMs = Number.NEGATIVE_INFINITY;

  constructor(options: SlidingWindowRateLimiterOptions = {}) {
    this.maxRequests = options.maxRequests ?? DEFAULT_MAX_REQUESTS;
    this.windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
    this.maxTrackedKeys = options.maxTrackedKeys ?? DEFAULT_MAX_TRACKED_KEYS;
    this.sweepIntervalMs = options.sweepIntervalMs ?? DEFAULT_SWEEP_INTERVAL_MS;

    if (this.maxRequests <= 0) {
      throw new RangeError('maxRequests must be greater than 0.');
    }
    if (this.windowMs <= 0) {
      throw new RangeError('windowMs must be greater than 0.');
    }
    if (this.maxTrackedKeys <= 0) {
      throw new RangeError('maxTrackedKeys must be greater than 0.');
    }
    if (this.sweepIntervalMs < 0) {
      throw new RangeError('sweepIntervalMs must be greater than or equal to 0.');
    }
  }

  check(key: string, nowMs: number = Date.now()): RateLimitResult {
    const safeKey = key.trim().slice(0, MAX_KEY_LENGTH) || 'unknown';
    const windowStart = nowMs - this.windowMs;
    const existing = this.hits.get(safeKey) ?? [];
    const activeTimestamps = existing.filter((timestamp) => timestamp > windowStart);

    if (activeTimestamps.length >= this.maxRequests) {
      // Refresh LRU insertion order so actively blocked keys are not evicted first.
      this.hits.delete(safeKey);
      this.hits.set(safeKey, activeTimestamps);

      const oldestTimestamp = activeTimestamps[0];
      const retryAfterMs = Math.max(0, oldestTimestamp + this.windowMs - nowMs);
      const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));

      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    if (!this.hits.has(safeKey) && this.hits.size >= this.maxTrackedKeys) {
      if (nowMs - this.lastSweepMs >= this.sweepIntervalMs) {
        this.evictStaleEntries(windowStart);
        this.lastSweepMs = nowMs;
      }

      if (this.hits.size >= this.maxTrackedKeys) {
        const oldestKey = this.hits.keys().next().value;
        if (oldestKey !== undefined) {
          this.hits.delete(oldestKey);
        }
      }
    }

    activeTimestamps.push(nowMs);
    this.hits.delete(safeKey);
    this.hits.set(safeKey, activeTimestamps);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - activeTimestamps.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.hits.clear();
    this.lastSweepMs = Number.NEGATIVE_INFINITY;
  }

  private evictStaleEntries(windowStart: number): void {
    for (const [entryKey, timestamps] of this.hits.entries()) {
      const active = timestamps.filter((timestamp) => timestamp > windowStart);
      if (active.length === 0) {
        this.hits.delete(entryKey);
      } else if (active.length !== timestamps.length) {
        this.hits.set(entryKey, active);
      }
    }
  }
}

export function extractClientKey(headers: Headers): string {
  const viewerAddress = headers.get('cloudfront-viewer-address');
  if (viewerAddress) {
    const parsedViewerIp = parseCloudFrontViewerAddress(viewerAddress);
    if (parsedViewerIp) {
      return parsedViewerIp;
    }
  }

  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const tokens = forwardedFor.split(',');
    for (let i = tokens.length - 1; i >= 0; i -= 1) {
      const validIp = sanitizeIpCandidate(tokens[i]);
      if (validIp) {
        return validIp;
      }
    }
  }

  const realIp = headers.get('x-real-ip');
  if (realIp) {
    const validRealIp = sanitizeIpCandidate(realIp);
    if (validRealIp) {
      return validRealIp;
    }
  }

  return 'unknown';
}

export const reportRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: DEFAULT_MAX_REQUESTS,
  windowMs: DEFAULT_WINDOW_MS,
});
