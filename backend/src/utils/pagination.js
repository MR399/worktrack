'use strict';

/**
 * Parses and normalizes pagination query parameters.
 * Accepts both `pageSize` and `limit` from query string (pageSize takes precedence).
 *
 * @param {object} query  - Express req.query
 * @param {number} [maxLimit=100] - Maximum allowed page size
 * @returns {{ limit: number, offset: number, page: number }}
 */
const parsePagination = (query, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawSize = parseInt(query.pageSize, 10) || parseInt(query.limit, 10) || 20;
  const limit = Math.min(maxLimit, Math.max(1, rawSize));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

/**
 * Builds a standard pagination metadata object for API responses.
 *
 * @param {number} count  - Total number of records
 * @param {number} page
 * @param {number} limit
 * @returns {{ total: number, page: number, pageSize: number, totalPages: number, hasNext: boolean, hasPrev: boolean }}
 */
const buildPaginationMeta = (count, page, limit) => {
  const totalPages = Math.ceil(count / limit) || 1;
  return {
    total: count,
    page,
    pageSize: limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};

module.exports = { parsePagination, buildPaginationMeta };
