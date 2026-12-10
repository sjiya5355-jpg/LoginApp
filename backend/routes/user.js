const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const prisma = require("../config/prisma");

// GET USER PROFILE
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await prisma.users.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, role: true, last_login: true },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      message: "Profile fetched successfully",
      user: user,
    });
  } catch (error) {
    console.log("PROFILE ERROR:", error);
    res.status(500).json({
      message: error.message,
    });
  }
});
// GET /api/users -> list of all users (for the dropdown)
router.get("/", authMiddleware, async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    });
    res.json(users);
  } catch (error) {
    console.log("GET USERS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;