const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// GET /api/reports -> all HR reports (hr, admin only)
router.get("/", authMiddleware, authorize("hr", "admin"), async (req, res) => {
  try {
    // 1. employee wise leave + rank (window function)
    const employeeWise = await prisma.$queryRaw`
      SELECT u.name,
             COUNT(*)::int AS requests,
             SUM(la.total_days)::int AS total_days,
             ROUND(AVG(la.total_days), 1)::float AS avg_days,
             DENSE_RANK() OVER (ORDER BY SUM(la.total_days) DESC)::int AS rank_no
      FROM leave_applications la
      JOIN users u ON u.id = la.employee_id
      GROUP BY u.id, u.name
      ORDER BY total_days DESC`;

    // 2. department wise leave
    const departmentWise = await prisma.$queryRaw`
      SELECT d.department_name,
             COUNT(la.id)::int AS requests,
             SUM(la.total_days)::int AS total_days
      FROM leave_applications la
      JOIN employee_profiles ep ON ep.user_id = la.employee_id
      JOIN departments d ON d.id = ep.department_id
      GROUP BY d.department_name
      ORDER BY total_days DESC`;

    // 3. monthly trend
    const monthlyTrend = await prisma.$queryRaw`
      SELECT TO_CHAR(from_date, 'YYYY-MM') AS month,
             COUNT(*)::int AS requests
      FROM leave_applications
      GROUP BY TO_CHAR(from_date, 'YYYY-MM')
      ORDER BY month`;

    // 4. leave balance of everyone
    const balances = await prisma.$queryRaw`
      SELECT u.name, lt.leave_name, lb.available_days
      FROM leave_balance lb
      JOIN users u ON u.id = lb.employee_id
      JOIN leave_types lt ON lt.id = lb.leave_type_id
      ORDER BY u.name, lt.id`;

    res.json({ employeeWise, departmentWise, monthlyTrend, balances });
  } catch (err) {
    console.log("REPORTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;