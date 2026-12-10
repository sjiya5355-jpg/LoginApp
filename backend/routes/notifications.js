const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");

// GET /api/notifications -> my notifications (newest first)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const notifications = await prisma.notifications.findMany({
      where: { user_id: req.user.id },
      orderBy: { id: "desc" },
      take: 50,
    });
    res.json(notifications);
  } catch (err) {
    console.log("GET NOTIFICATIONS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/notifications/unread-count -> number for the badge
router.get("/unread-count", authMiddleware, async (req, res) => {
  try {
    const count = await prisma.notifications.count({
      where: { user_id: req.user.id, is_read: false },
    });
    res.json({ count });
  } catch (err) {
    console.log("UNREAD COUNT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/notifications/read-all -> mark all as read
router.put("/read-all", authMiddleware, async (req, res) => {
  try {
    await prisma.notifications.updateMany({
      where: { user_id: req.user.id, is_read: false },
      data: { is_read: true },
    });
    res.json({ message: "All marked as read" });
  } catch (err) {
    console.log("READ ALL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/notifications/:id/read -> mark one as read
router.put("/:id/read", authMiddleware, async (req, res) => {
  try {
    await prisma.notifications.updateMany({
      where: { id: Number(req.params.id), user_id: req.user.id },
      data: { is_read: true },
    });
    res.json({ message: "Marked as read" });
  } catch (err) {
    console.log("READ ONE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;