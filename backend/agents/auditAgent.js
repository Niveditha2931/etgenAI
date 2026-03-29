/**
 * AuditAgent — Central logging service (UPGRADED).
 * Now accepts reasoning, beforeState, afterState for enterprise audit trail.
 */
const AuditLog = require('../models/AuditLog');

/**
 * @param {string} agent
 * @param {string} action
 * @param {object} details
 * @param {string} severity
 * @param {object} entity       - { id, type }
 * @param {object} beforeState  - snapshot before action
 * @param {object} afterState   - snapshot after action
 * @param {string} reasoning    - human-readable decision reasoning
 */
const log = async (
  agent,
  action,
  details   = {},
  severity  = 'info',
  entity    = {},
  beforeState = {},
  afterState  = {},
  reasoning   = ''
) => {
  try {
    await AuditLog.create({
      agent,
      action,
      details,
      severity,
      entityId    : entity.id  || undefined,
      entityType  : entity.type || '',
      timestamp   : new Date(),
      reasoning,
      beforeState,
      afterState,
    });
  } catch (err) {
    console.error('[AuditAgent] Failed to write log:', err.message);
  }
};

module.exports = { log };
