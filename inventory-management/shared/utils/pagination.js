'use strict';
const getPaginationParams = (query) => {
  const page   = Math.max(1, parseInt(query.page)  || 1);
  const limit  = Math.min(parseInt(query.limit) || parseInt(process.env.PAGINATION_DEFAULT_LIMIT) || 10,
                          parseInt(process.env.PAGINATION_MAX_LIMIT) || 100);
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};
const getSortParams = (sortBy, sortOrder = 'DESC', allowed = [], def = 'created_at') => ({
  sortBy:    allowed.includes(sortBy) ? sortBy : def,
  sortOrder: ['ASC','DESC'].includes((sortOrder||'').toUpperCase()) ? sortOrder.toUpperCase() : 'DESC',
});
const getLimitOffsetClause = (limit, offset) => {
  const safeLimit = Math.max(1, parseInt(limit) || parseInt(process.env.PAGINATION_DEFAULT_LIMIT) || 10);
  const safeOffset = Math.max(0, parseInt(offset) || 0);
  return `LIMIT ${safeLimit} OFFSET ${safeOffset}`;
};
const buildSearchConditions = (search, fields) => {
  if (!search || !fields.length) return { condition: '', params: [] };
  return { condition: `(${fields.map(f => `${f} LIKE ?`).join(' OR ')})`,
           params: fields.map(() => `%${search}%`) };
};
module.exports = { getPaginationParams, getSortParams, getLimitOffsetClause, buildSearchConditions };
