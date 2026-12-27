const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError('Please sign in to continue.', 401, 'UNAUTHENTICATED');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET); }
  catch { throw new AppError('Your session has expired. Please sign in again.', 401, 'INVALID_ACCESS_TOKEN'); }
  if (payload.type !== 'access') throw new AppError('Invalid access token.', 401, 'INVALID_ACCESS_TOKEN');
  const user = await User.findById(payload.sub).select('_id fullName email profileImage theme preferences +tokenVersion');
  if (!user) throw new AppError('Account not found.', 401, 'ACCOUNT_NOT_FOUND');
  if ((payload.ver ?? 0) !== (user.tokenVersion || 0)) throw new AppError('Your session is no longer valid. Please sign in again.', 401, 'TOKEN_REVOKED');
  req.user = user;
  next();
});
module.exports = { requireAuth };
