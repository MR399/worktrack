'use strict';

const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models');
const { writeAuditLog } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const AppError = require('../utils/AppError');
const config = require('../config/env');

/** Password policy: min 8 chars, 1 uppercase, 1 digit */
const assertPasswordPolicy = (password) => {
  if (!password || password.length < 8)
    throw new AppError('Password must be at least 8 characters', 422);
  if (!/[A-Z]/.test(password))
    throw new AppError('Password must contain at least one uppercase letter', 422);
  if (!/\d/.test(password))
    throw new AppError('Password must contain at least one digit', 422);
};

/** Strip sensitive fields from a user object */
const sanitize = (user) => {
  const plain = user.toJSON ? user.toJSON() : { ...user };
  delete plain.passwordHash;
  delete plain.password_hash;
  delete plain.failedLoginAttempts;
  delete plain.lockedUntil;
  return plain;
};

const userService = {
  /**
   * List users with optional role/department filters and pagination.
   * @param {object} query - req.query
   * @returns {Promise<{ users: object[], pagination: object }>}
   */
  async listUsers(query) {
    const { limit, offset, page } = parsePagination(query);
    const where = {};
    if (query.role) where.role = query.role;
    if (query.department) where.department = { [Op.like]: `%${query.department}%` };

    const { count, rows } = await User.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
    });

    return {
      users: rows.map(sanitize),
      pagination: buildPaginationMeta(count, page, limit),
    };
  },

  /**
   * Get a single user by ID.
   * @param {number} id
   * @returns {Promise<object>}
   * @throws {AppError} 404 if not found
   */
  async getUserById(id) {
    const user = await User.findByPk(id);
    if (!user) throw new AppError('User not found', 404);
    return sanitize(user);
  },

  /**
   * Create a new user.
   * @param {object} data - { name, email, password, role, department }
   * @param {number} actorId
   * @param {string} [ipAddress]
   * @returns {Promise<object>} created user (sanitized)
   * @throws {AppError} 409 on duplicate email, 422 on validation failure
   */
  async createUser(data, actorId, ipAddress) {
    const { name, email, password, role, department } = data;

    // Validate email format
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new AppError('Invalid email format', 422);

    assertPasswordPolicy(password);

    // Check email uniqueness
    const existing = await User.findOne({ where: { email: email.toLowerCase() } });
    if (existing) throw new AppError('Email already in use', 409);

    const rounds = parseInt(config.bcrypt?.rounds, 10) || 12;
    const passwordHash = await bcrypt.hash(password, rounds);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'employee',
      department: department || null,
      isActive: true,
    });

    await writeAuditLog({
      actorId,
      action: 'CREATE',
      entityType: 'User',
      entityId: user.id,
      changes: { after: { name, email, role } },
      ipAddress,
    });

    return sanitize(user);
  },

  /**
   * Update a user's name, email, role, or department.
   * @param {number} id
   * @param {object} data
   * @param {number} actorId
   * @param {string} [ipAddress]
   * @returns {Promise<object>} updated user
   * @throws {AppError} 404 if not found, 409 on duplicate email
   */
  async updateUser(id, data, actorId, ipAddress) {
    const user = await User.findByPk(id);
    if (!user) throw new AppError('User not found', 404);

    const { name, email, role, department } = data;
    const before = { name: user.name, email: user.email, role: user.role, department: user.department };

    if (email && email.toLowerCase() !== user.email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new AppError('Invalid email format', 422);
      const conflict = await User.findOne({
        where: { email: email.toLowerCase(), id: { [Op.ne]: id } },
      });
      if (conflict) throw new AppError('Email already in use', 409);
      user.email = email.toLowerCase();
    }

    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (department !== undefined) user.department = department;

    await user.save();

    const after = { name: user.name, email: user.email, role: user.role, department: user.department };
    await writeAuditLog({
      actorId,
      action: 'UPDATE',
      entityType: 'User',
      entityId: user.id,
      changes: { before, after },
      ipAddress,
    });

    return sanitize(user);
  },

  /**
   * Soft-delete a user by setting is_active = false.
   * Admin cannot deactivate themselves.
   * @param {number} id
   * @param {number} actorId - ID of the admin performing the action
   * @param {string} [ipAddress]
   * @throws {AppError} 404, 400 self-deactivation, 404 not found
   */
  async deactivateUser(id, actorId, ipAddress) {
    if (id === actorId) throw new AppError('Admin cannot deactivate their own account', 400);

    const user = await User.findByPk(id);
    if (!user) throw new AppError('User not found', 404);
    if (!user.isActive) throw new AppError('User is already deactivated', 400);

    await user.update({ isActive: false });

    await writeAuditLog({
      actorId,
      action: 'DELETE',
      entityType: 'User',
      entityId: user.id,
      changes: { before: { isActive: true }, after: { isActive: false } },
      ipAddress,
    });
  },
};

module.exports = userService;
