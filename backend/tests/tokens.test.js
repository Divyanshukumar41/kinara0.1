process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-long-enough';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-different';
const jwt = require('jsonwebtoken');
const { hashToken, signAccessToken } = require('../src/utils/tokens');

describe('authentication token helpers', () => {
  test('hashes a refresh token deterministically without storing the raw token', () => {
    const raw = 'sample-refresh-token';
    expect(hashToken(raw)).toBe(hashToken(raw));
    expect(hashToken(raw)).not.toBe(raw);
    expect(hashToken(raw)).toHaveLength(64);
  });

  test('includes a token version in access tokens for password-reset invalidation', () => {
    const token = signAccessToken('64b000000000000000000001', 4);
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    expect(payload.type).toBe('access');
    expect(payload.ver).toBe(4);
  });
});
