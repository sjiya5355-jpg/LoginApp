const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// ================= SIGNUP =================
router.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExist = await prisma.users.findUnique({
      where: { email },
    });

    if (userExist) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.users.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    res.status(201).json({
      message: "User Registered",
      user: newUser,
    });
  } catch (err) {
    console.log("SIGNUP ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= LOGIN (gives 2 tokens) =================
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.users.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(400).json({ message: "Wrong Password" });
    }

    // update last login only after password is correct
    await prisma.users.update({
      where: { id: user.id },
      data: { last_login: new Date() },
    });

    // Access token: short life (15 minutes)
    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    // Refresh token: long life (30 days)
    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.REFRESH_SECRET,
      { expiresIn: "30d" }
    );

    // save refresh token in database
    await prisma.refresh_tokens.create({
      data: {
        user_id: user.id,
        token: refreshToken,
      },
    });

    res.json({
      message: "Login successful",
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.log("LOGIN ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= REFRESH TOKEN =================
router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token" });
    }

    // check token exists in database
    const stored = await prisma.refresh_tokens.findFirst({
      where: { token: refreshToken },
    });

    if (!stored) {
      return res.status(403).json({ message: "Invalid refresh token" });
    }

    // check token is valid and not expired
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET);

    const user = await prisma.users.findUnique({
      where: { id: decoded.id },
    });

    if (!user) {
      return res.status(403).json({ message: "User not found" });
    }

    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    res.json({ accessToken });
  } catch (err) {
    console.log("REFRESH ERROR:", err);
    res.status(403).json({ message: "Invalid or expired refresh token" });
  }
});

// ================= FORGOT PASSWORD =================
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.users.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await prisma.password_reset.create({
      data: {
        user_id: user.id,
        token: token,
        expires_at: expiresAt,
      },
    });

    // email sending is not set up, so print the link in the terminal
    console.log(`Reset link: http://localhost:5173/reset-password/${token}`);

    res.json({ message: "Reset link sent" });
  } catch (err) {
    console.log("FORGOT PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= RESET PASSWORD =================
router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const result = await prisma.password_reset.findFirst({
      where: {
        token: token,
        expires_at: { gt: new Date() },
      },
    });

    if (!result) {
      return res.status(400).json({ message: "Link is invalid or expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.users.update({
      where: { id: result.user_id },
      data: { password: hashedPassword },
    });

    await prisma.password_reset.deleteMany({
      where: { token: token },
    });

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.log("RESET PASSWORD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= ADMIN ONLY ROUTE =================
router.get("/admin", authMiddleware, authorize("admin"), (req, res) => {
  res.json({ message: "Welcome Admin" });
});

module.exports = router;