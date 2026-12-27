const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const signAccessToken = (userId, tokenVersion = 0) => jwt.sign({ sub: userId.toString(), ver: tokenVersion, type: 'access' }, process.env.JWT_ACCESS_SECRET, { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' });
const signRefreshToken = (userId, sessionId, rememberMe = false) => jwt.sign(
  { sub: userId.toString(), sid: sessionId.toString(), type: 'refresh' },
  process.env.JWT_REFRESH_SECRET,
  { expiresIn: rememberMe ? (process.env.REFRESH_TOKEN_REMEMBER_TTL || '30d') : (process.env.REFRESH_TOKEN_TTL || '7d') }
);
const cookieOptions = (rememberMe = false) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth',
  ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}),
});
module.exports = { hashToken, signAccessToken, signRefreshToken, cookieOptions };
