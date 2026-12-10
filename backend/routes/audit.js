const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// GET /api/audit -> latest 100 logs (admin only)
router.get("/", authMiddleware, authorize("admin"), async (req, res) => {
  try {
    const logs = await prisma.$queryRaw`
      SELECT a.id, a.table_name, a.action_type, a.record_id,
             a.old_data, a.new_data, a.created_at,
             u.name AS performed_by
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.performed_by
      ORDER BY a.id DESC
      LIMIT 100`;
    res.json(logs);
  } catch (err) {
    console.log("GET AUDIT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;