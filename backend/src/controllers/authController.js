const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const User = require('../models/User');
const RefreshSession = require('../models/RefreshSession');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../utils/validate');
const { hashToken, signAccessToken, signRefreshToken, cookieOptions } = require('../utils/tokens');
const { sendPasswordResetEmail } = require('../utils/email');

const registerSchema = z.object({ fullName: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254), password: z.string().min(8).max(72), confirmPassword: z.string().min(8).max(72) }).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1).max(72), rememberMe: z.boolean().optional().default(false) });
const issueSession = async (user, req, res, rememberMe = false, sessionId = null) => {
  const session = sessionId ? await RefreshSession.findById(sessionId) : await RefreshSession.create({ userId: user._id, tokenHash: 'pending', expiresAt: new Date(Date.now() + (rememberMe ? 30 : 7) * 86400000), userAgent: req.get('user-agent') || '', ipAddress: req.ip, rememberMe });
  const refreshToken = signRefreshToken(user._id, session._id, rememberMe);
  const decoded = jwt.decode(refreshToken);
  session.tokenHash = hashToken(refreshToken);
  session.expiresAt = new Date(decoded.exp * 1000);
  session.revokedAt = null;
  session.userAgent = req.get('user-agent') || '';
  session.ipAddress = req.ip;
  session.rememberMe = rememberMe;
  await session.save();
  res.cookie('kinara_refresh', refreshToken, cookieOptions(rememberMe));
  return { accessToken: signAccessToken(user._id, user.tokenVersion || 0), user: publicUser(user) };
};
const publicUser = (user) => ({ id: user._id, fullName: user.fullName, email: user.email, profileImage: user.profileImage, theme: user.theme, preferences: user.preferences, createdAt: user.createdAt });

exports.register = asyncHandler(async (req, res) => {
  const input = validate(registerSchema, req.body);
  const email = input.email.toLowerCase();
  if (await User.exists({ email })) throw new AppError('An account with this email already exists.', 409, 'EMAIL_IN_USE');
  const user = await User.create({ fullName: input.fullName, email, password: input.password });
  const session = await issueSession(user, req, res, false);
  res.status(201).json({ success: true, ...session });
});

exports.login = asyncHandler(async (req, res) => {
  const input = validate(loginSchema, req.body);
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password +tokenVersion');
  if (!user || !(await user.comparePassword(input.password))) throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS');
  const session = await issueSession(user, req, res, input.rememberMe);
  res.json({ success: true, ...session });
});

exports.refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.kinara_refresh;
  if (!token) throw new AppError('Your session has expired. Please sign in again.', 401, 'NO_REFRESH_TOKEN');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET); }
  catch { res.clearCookie('kinara_refresh', cookieOptions()); throw new AppError('Your session has expired. Please sign in again.', 401, 'INVALID_REFRESH_TOKEN'); }
  if (payload.type !== 'refresh') throw new AppError('Invalid refresh token.', 401, 'INVALID_REFRESH_TOKEN');
  const session = await RefreshSession.findOne({ _id: payload.sid, userId: payload.sub, tokenHash: hashToken(token), revokedAt: null, expiresAt: { $gt: new Date() } }).select('+tokenHash');
  if (!session) { await RefreshSession.findOneAndUpdate({ _id: payload.sid, userId: payload.sub, revokedAt: null }, { revokedAt: new Date() }); res.clearCookie('kinara_refresh', cookieOptions()); throw new AppError('Your session has expired. Please sign in again.', 401, 'SESSION_REVOKED'); }
  const user = await User.findById(payload.sub).select('+tokenVersion');
  if (!user) throw new AppError('Account not found.', 401, 'ACCOUNT_NOT_FOUND');
  const data = await issueSession(user, req, res, Boolean(session.rememberMe), session._id);
  res.json({ success: true, ...data });
});

exports.logout = asyncHandler(async (req, res) => {
  const token = req.cookies.kinara_refresh;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
      await RefreshSession.findOneAndUpdate({ _id: payload.sid, userId: payload.sub, tokenHash: hashToken(token) }, { revokedAt: new Date() });
    } catch { /* A malformed or expired cookie is still cleared. */ }
  }
  res.clearCookie('kinara_refresh', { ...cookieOptions(), maxAge: undefined });
  res.json({ success: true, message: 'You have been signed out.' });
});

exports.me = asyncHandler(async (req, res) => res.json({ success: true, user: publicUser(req.user) }));

exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = validate(z.object({ email: z.string().email() }), req.body).email.toLowerCase();
  const user = await User.findOne({ email }).select('+passwordResetToken +passwordResetExpires +tokenVersion');
  const response = { success: true, message: 'When an account matches that email, a reset link will be sent.' };
  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    const resetOrigin = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
    const resetUrl = `${resetOrigin}/reset-password?token=${rawToken}`;
    try {
      const delivered = await sendPasswordResetEmail(user.email, resetUrl);
      if (!delivered && process.env.NODE_ENV !== 'production') response.resetUrl = resetUrl;
    } catch (error) {
      user.passwordResetToken = undefined; user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      throw error;
    }
  }
  res.json(response);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const resetSchema = z.object({ token: z.string().min(20), password: z.string().min(8).max(72), confirmPassword: z.string().min(8).max(72) }).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match.' });
  const input = validate(resetSchema, req.body);
  const user = await User.findOne({ passwordResetToken: hashToken(input.token), passwordResetExpires: { $gt: new Date() } }).select('+passwordResetToken +passwordResetExpires +tokenVersion');
  if (!user) throw new AppError('This password reset link is invalid or has expired.', 400, 'INVALID_RESET_TOKEN');
  user.password = input.password; user.tokenVersion = (user.tokenVersion || 0) + 1; user.passwordResetToken = undefined; user.passwordResetExpires = undefined;
  await user.save();
  await RefreshSession.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() });
  res.json({ success: true, message: 'Password updated. Please sign in again.' });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const schema = z.object({ fullName: z.string().trim().min(2).max(80).optional(), theme: z.enum(['mountain','river','sunset','ocean','cream','lavender','dark-forest','classic']).optional(), preferences: z.object({ colorMode: z.enum(['light','dark','system']).optional(), fontSize: z.enum(['small','medium','large']).optional(), editorFont: z.enum(['serif','sans','mono']).optional() }).optional() });
  const input = validate(schema, req.body);
  if (input.fullName) req.user.fullName = input.fullName;
  if (input.theme) req.user.theme = input.theme;
  if (input.preferences) req.user.preferences = { ...(req.user.preferences || {}), ...input.preferences };
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
});
