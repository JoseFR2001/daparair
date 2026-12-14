import { describe, expect, it } from 'vitest';
import {
  SlidingWindowRateLimiter,
  extractClientKey,
} from './rateLimit';

describe('SlidingWindowRateLimiter', () => {
  it('allows up to 3 requests within the window and blocks the 4th with positive retryAfterSeconds', () => {
    const windowMs = 10 * 60 * 1000;
    const limiter = new SlidingWindowRateLimiter({ maxRequests: 3, windowMs });
    const baseTime = 1_700_000_000_000;

    const first = limiter.check('203.0.113.10', baseTime);
    const second = limiter.check('203.0.113.10', baseTime + 1_000);
    const third = limiter.check('203.0.113.10', baseTime + 2_000);
    const fourth = limiter.check('203.0.113.10', baseTime + 3_000);

    expect(first).toEqual({ allowed: true, remaining: 2, retryAfterSeconds: 0 });
    expect(second).toEqual({ allowed: true, remaining: 1, retryAfterSeconds: 0 });
    expect(third).toEqual({ allowed: true, remaining: 0, retryAfterSeconds: 0 });

    expect(fourth.allowed).toBe(false);
    expect(fourth.remaining).toBe(0);
    expect(fourth.retryAfterSeconds).toBe(597);
  });

  it('resets allowance cleanly after the sliding window expires', () => {
    const windowMs = 10 * 60 * 1000;
    const limiter = new SlidingWindowRateLimiter({ maxRequests: 3, windowMs });
    const baseTime = 1_700_000_000_000;

    limiter.check('198.51.100.1', baseTime);
    limiter.check('198.51.100.1', baseTime + 5_000);
    limiter.check('198.51.100.1', baseTime + 10_000);

    const blocked = limiter.check('198.51.100.1', baseTime + windowMs - 1);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    const afterFirstExpires = limiter.check('198.51.100.1', baseTime + windowMs);
    expect(afterFirstExpires).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });

    const afterAllExpire = limiter.check(
      '198.51.100.1',
      baseTime + windowMs * 2 + 10_000,
    );
    expect(afterAllExpire).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSeconds: 0,
    });
  });

  it('tracks separate client keys independently', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 3,
      windowMs: 60_000,
    });
    const now = 1_700_000_000_000;

    limiter.check('client-a', now);
    limiter.check('client-a', now + 100);
    limiter.check('client-a', now + 200);

    expect(limiter.check('client-a', now + 300).allowed).toBe(false);
    expect(limiter.check('client-b', now + 300)).toEqual({
      allowed: true,
      remaining: 2,
      retryAfterSeconds: 0,
    });
  });

  it('evicts stale entries when reaching maxTrackedKeys without unbounded growth', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 3,
      windowMs: 1_000,
      maxTrackedKeys: 2,
    });
    const baseTime = 1_700_000_000_000;

    expect(limiter.check('client-1', baseTime).allowed).toBe(true);
    expect(limiter.check('client-2', baseTime + 500).allowed).toBe(true);

    // At baseTime + 1_200, client-1 is stale and should be evicted to fit client-3
    expect(limiter.check('client-3', baseTime + 1_200).allowed).toBe(true);
    // client-2 is still active (window ends at baseTime + 1_500)
    expect(limiter.check('client-2', baseTime + 1_200)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
  });

  it('retains LRU priority for actively blocked keys over older unblocked keys at maxTrackedKeys', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 2,
      windowMs: 60_000,
      maxTrackedKeys: 2,
    });
    const baseTime = 1_700_000_000_000;

    // Abuser hits limit first
    expect(limiter.check('203.0.113.99', baseTime).allowed).toBe(true);
    expect(limiter.check('203.0.113.99', baseTime + 100).allowed).toBe(true);

    // Older benign client makes one request
    expect(limiter.check('198.51.100.10', baseTime + 200).allowed).toBe(true);

    // Abuser is blocked, refreshing its LRU position ahead of 198.51.100.10
    expect(limiter.check('203.0.113.99', baseTime + 300).allowed).toBe(false);

    // New key forces eviction at maxTrackedKeys=2; older unblocked key should be evicted, not the abuser
    expect(limiter.check('198.51.100.20', baseTime + 400).allowed).toBe(true);

    // Abuser MUST remain blocked
    expect(limiter.check('203.0.113.99', baseTime + 500).allowed).toBe(false);

    // Older unblocked key was evicted so its allowance starts fresh
    expect(limiter.check('198.51.100.10', baseTime + 600)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
  });

  it('caps and normalizes incoming keys to 64 characters', () => {
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 1,
      windowMs: 60_000,
    });
    const baseTime = 1_700_000_000_000;
    const prefix = 'a'.repeat(64);

    expect(limiter.check(`  ${prefix}extra-1  `, baseTime).allowed).toBe(true);
    expect(limiter.check(`${prefix}extra-2`, baseTime + 100).allowed).toBe(false);
    expect(limiter.check('   ', baseTime).allowed).toBe(true);
    expect(limiter.check('', baseTime + 100).allowed).toBe(false);
  });
});

describe('extractClientKey', () => {
  it('prioritizes cloudfront-viewer-address and extracts IPv4:port and [IPv6]:port', () => {
    const ipv4Headers = new Headers({
      'cloudfront-viewer-address': '203.0.113.55:54321',
      'x-forwarded-for': '198.51.100.1, 10.0.0.1',
      'x-real-ip': '198.51.100.7',
    });
    expect(extractClientKey(ipv4Headers)).toBe('203.0.113.55');

    const ipv6Headers = new Headers({
      'cloudfront-viewer-address': '[2001:db8::1]:54321',
      'x-forwarded-for': '198.51.100.1',
    });
    expect(extractClientKey(ipv6Headers)).toBe('2001:db8::1');
  });

  it('extracts the rightmost valid IP from x-forwarded-for, ignoring leftmost spoofed IP', () => {
    const headers = new Headers({
      'x-forwarded-for': ' 198.51.100.99 , 203.0.113.42, 172.16.0.5 ',
      'x-real-ip': '198.51.100.7',
    });

    expect(extractClientKey(headers)).toBe('172.16.0.5');

    const headersWithTrailingInvalid = new Headers({
      'x-forwarded-for': '198.51.100.99, 203.0.113.42, not-an-ip',
    });
    expect(extractClientKey(headersWithTrailingInvalid)).toBe('203.0.113.42');
  });

  it('falls back to x-real-ip when cloudfront-viewer-address and x-forwarded-for are missing or invalid', () => {
    const headersWithoutXff = new Headers({
      'x-real-ip': ' 198.51.100.7 ',
    });
    expect(extractClientKey(headersWithoutXff)).toBe('198.51.100.7');

    const headersWithBlankXff = new Headers({
      'x-forwarded-for': ' , ',
      'x-real-ip': '2001:db8::abcd',
    });
    expect(extractClientKey(headersWithBlankXff)).toBe('2001:db8::abcd');
  });

  it('rejects malformed or oversized IP headers and falls back to unknown', () => {
    const malformedHeaders = new Headers({
      'cloudfront-viewer-address': '999.999.999.999:80',
      'x-forwarded-for': 'spoofed-client, 256.1.1.1, [2001:db8::1]::80',
      'x-real-ip': 'not-a-valid-ip',
    });
    expect(extractClientKey(malformedHeaders)).toBe('unknown');

    const oversizedHeaders = new Headers({
      'cloudfront-viewer-address': `${'1'.repeat(100)}:443`,
      'x-forwarded-for': 'a'.repeat(120),
      'x-real-ip': '2001:db8:'.repeat(20),
    });
    expect(extractClientKey(oversizedHeaders)).toBe('unknown');
  });

  it('falls back to unknown when no IP headers are present', () => {
    const headers = new Headers();
    expect(extractClientKey(headers)).toBe('unknown');
  });
});
