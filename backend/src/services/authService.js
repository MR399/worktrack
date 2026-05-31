'use strict';

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User, RefreshToken } = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const AppError = require('../utils/AppError');
const config = require('../config/env');

/** How many failed attempts before lockout */
const MAX_LOGIN_ATTEMPTS = 5;

/** Lockout duration in minutes */
const LOCKOUT_MINUTES = 15;

/**
 * Validates that a password meets policy requirements.
 * Min 8 chars, at least 1 uppercase letter, at least 1 digit.
 *
 * @param {string} password
 * @throws {AppError} 422 if policy is not met
 */
const assertPasswordPolicy = (password) => {
  if (!password || password.length < 8) {
    throw new AppError('Password must be at least 8 characters', 422);
  }
  if (!/[A-Z]/.test(password)) {
    throw new AppError('Password must contain at least one uppercase letter', 422);
  }
  if (!/\d/.test(password)) {
    throw new AppError('Password must contain at least one digit', 422);
  }
};

/**
 * Issues a new JWT access token.
 *
 * @param {{ id: number, email: string, role: string }} user
 * @returns {string} signed JWT
 */
const signAccessToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

/**
 * Issues a new JWT refresh token.
 *
 * @param {{ id: number }} user
 * @returns {string} signed JWT
 */
const signRefreshToken = (user) =>
  jwt.sign({ id: user.id, type: 'refresh' }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });

/**
 * Stores a hashed refresh token in the database.
 *
 * @param {number} userId
 * @param {string} rawToken - The plain refresh token to hash and store
 * @returns {Promise<void>}
 */
const persistRefreshToken = async (userId, rawToken) => {
  const tokenHash = await bcrypt.hash(rawToken, 10); // cost 10 is fine for tokens
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // matches JWT_REFRESH_EXPIRES_IN=7d

  await RefreshToken.create({ userId, tokenHash, expiresAt });
};

/**
 * Finds a stored refresh token record by comparing the raw token against all stored hashes for a user.
 * Returns the matching record or null.
 *
 * @param {number} userId
 * @param {string} rawToken
 * @returns {Promise<RefreshToken|null>}
 */
const findStoredRefreshToken = async (userId, rawToken) => {
  const stored = await RefreshToken.findAll({
    where: {
      userId,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  for (const record of stored) {
    const match = await bcrypt.compare(rawToken, record.tokenHash);
    if (match) return record;
  }

  return null;
};

/**
 * Safe user payload for API responses — no sensitive fields.
 *
 * @param {User} user
 * @returns {{ id, name, email, role, department }}
 */
const toPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
});

// ─────────────────────────────────────────────────────────────────────────────
// Service Methods
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Authenticates a user with email and password.
 * Handles brute-force lockout and audit logging.
 *
 * @param {string} email
 * @param {string} password
 * @param {string} [ipAddress]
 * @returns {Promise<{ accessToken: string, refreshToken: string, user: object }>}
 * @throws {AppError} 401 invalid credentials | 403 deactivated | 423 locked
 */
const login = async (email, password, ipAddress) => {
  // Use unscoped() to include password_hash, failed_login_attempts, locked_until
  const user = await User.unscoped().findOne({ where: { email } });

  // Always throw the same error for "not found" and "wrong password" to prevent user enumeration
  if (!user) {
    throw new AppError('Invalid credentials', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account deactivated. Contact your administrator.', 403);
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError('Account temporarily locked. Try again later.', 423);
  }

  const passwordMatch = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatch) {
    user.failedLoginAttempts += 1;

    if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
      const lockUntil = new Date();
      lockUntil.setMinutes(lockUntil.getMinutes() + LOCKOUT_MINUTES);
      user.lockedUntil = lockUntil;
    }

    await user.save();
    throw new AppError('Invalid credentials', 401);
  }

  // Successful login — reset lockout counters
  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await persistRefreshToken(user.id, refreshToken);

  await writeAuditLog({
    actorId: user.id,
    action: 'LOGIN',
    entityType: 'User',
    entityId: user.id,
    ipAddress,
  });

  return { accessToken, refreshToken, user: toPublicUser(user) };
};

/**
 * Issues a new token pair from a valid refresh token.
 * Rotates the refresh token (old one is invalidated).
 *
 * @param {string} rawRefreshToken
 * @returns {Promise<{ accessToken: string, refreshToken: string, user: object }>}
 * @throws {AppError} 401 if token is invalid or expired
 */
const refreshTokens = async (rawRefreshToken) => {
  let decoded;

  try {
    decoded = jwt.verify(rawRefreshToken, config.jwt.refreshSecret);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  if (decoded.type !== 'refresh') {
    throw new AppError('Invalid token type', 401);
  }

  const storedToken = await findStoredRefreshToken(decoded.id, rawRefreshToken);
  if (!storedToken) {
    throw new AppError('Refresh token not recognized or already used', 401);
  }

  const user = await User.findByPk(decoded.id);
  if (!user || !user.isActive) {
    throw new AppError('User not found or deactivated', 401);
  }

  // Rotate: delete old, issue new
  await storedToken.destroy();

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  await persistRefreshToken(user.id, newRefreshToken);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken, user: toPublicUser(user) };
};

/**
 * Invalidates a specific refresh token (logout from current device).
 *
 * @param {number} userId
 * @param {string} rawRefreshToken
 * @param {string} [ipAddress]
 * @returns {Promise<void>}
 */
const logout = async (userId, rawRefreshToken, ipAddress) => {
  const storedToken = await findStoredRefreshToken(userId, rawRefreshToken);
  if (storedToken) {
    await storedToken.destroy();
  }

  await writeAuditLog({
    actorId: userId,
    action: 'LOGOUT',
    entityType: 'User',
    entityId: userId,
    ipAddress,
  });
};

/**
 * Changes the authenticated user's password after verifying the current one.
 *
 * @param {number} userId
 * @param {string} currentPassword
 * @param {string} newPassword
 * @returns {Promise<void>}
 * @throws {AppError} 401 wrong current password | 422 policy violation
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.unscoped().findByPk(userId);
  if (!user) throw new AppError('User not found', 404);

  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) throw new AppError('Current password is incorrect', 401);

  assertPasswordPolicy(newPassword);

  user.passwordHash = await bcrypt.hash(newPassword, config.bcrypt.rounds);
  await user.save();

  await writeAuditLog({
    actorId: userId,
    action: 'UPDATE',
    entityType: 'User',
    entityId: userId,
    changes: { before: { passwordChanged: false }, after: { passwordChanged: true } },
  });
};

/**
 * Returns the current authenticated user's public profile.
 *
 * @param {number} userId
 * @returns {Promise<object>}
 */
const getMe = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404);
  return toPublicUser(user);
};

module.exports = { login, refreshTokens, logout, changePassword, getMe };
