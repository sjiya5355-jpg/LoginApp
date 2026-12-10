const prisma = require("../config/prisma");

// turns Decimal / Date values into plain JSON
const clean = (value) =>
  value === undefined || value === null
    ? undefined
    : JSON.parse(JSON.stringify(value));

async function logAudit({
  table_name,
  action_type,
  record_id,
  old_data,
  new_data,
  performed_by,
}) {
  try {
    await prisma.audit_logs.create({
      data: {
        table_name,
        action_type,
        record_id,
        old_data: clean(old_data),
        new_data: clean(new_data),
        performed_by,
      },
    });
  } catch (err) {
    // audit problem must never break the real action
    console.log("AUDIT LOG ERROR:", err);
  }
}

module.exports = { logAudit };