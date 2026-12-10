const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const cache = require("../utils/cache");
const logger = require("../utils/logger");

// GET /api/skills
router.get("/", authMiddleware, async (req, res) => {
  try {
    // Check cache first
    const cached = cache.get("skills");

    if (cached) {
      logger.info("skills: cache HIT");
      return res.json(cached);
    }

    // Fetch from database if cache is empty
    const skills = await prisma.skills.findMany({
      orderBy: { id: "asc" },
    });

    // Save in cache
    cache.set("skills", skills);

    res.json(skills);

  } catch (err) {
    logger.error("GET SKILLS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/skills
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { skill_name } = req.body;

    if (!skill_name) {
      return res.status(400).json({
        message: "Skill name is required"
      });
    }

    const skill = await prisma.skills.create({
      data: { skill_name },
    });

    // Clear old cache
    cache.del("skills");

    res.status(201).json(skill);

  } catch (err) {
    logger.error("ADD SKILL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/skills/:id
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { skill_name } = req.body;

    if (!skill_name) {
      return res.status(400).json({
        message: "Skill name is required"
      });
    }

    const skill = await prisma.skills.update({
      where: { id },
      data: { skill_name },
    });

    // Clear old cache
    cache.del("skills");

    res.json(skill);

  } catch (err) {
    logger.error("UPDATE SKILL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/skills/:id
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.skills.delete({
      where: { id },
    });

    // Clear old cache
    cache.del("skills");

    res.json({ message: "Skill deleted" });

  } catch (err) {
    logger.error("DELETE SKILL ERROR:", err);

    if (err.code === "P2003") {
      return res.status(400).json({
        message: "This skill is used by employees, so it can't be deleted"
      });
    }

    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;