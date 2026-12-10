const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");

// GET /api/dashboard/stats
router.get("/stats", authMiddleware, async (req, res) => {
  try {
    // 1. total numbers
    const totalEmployees = await prisma.employee_profiles.count();
    const totalDepartments = await prisma.departments.count();
    const totalSkills = await prisma.skills.count();
    const totalLeaveRequests = await prisma.leave_applications.count();
    const pendingLeaves = await prisma.leave_applications.count({ where: { status: "Pending" } });
    const approvedLeaves = await prisma.leave_applications.count({ where: { status: "Approved" } });
    const rejectedLeaves = await prisma.leave_applications.count({ where: { status: "Rejected" } });
    const totalImages = await prisma.employee_images.count();

    // 2. how many employees in each department
    const grouped = await prisma.employee_profiles.groupBy({
      by: ["department_id"],
      _count: { id: true },
    });

    const departments = await prisma.departments.findMany({
      orderBy: { id: "asc" },
    });

    const employeesByDepartment = departments.map((dept) => {
      const found = grouped.find((g) => g.department_id === dept.id);
      return {
        department: dept.department_name,
        count: found ? found._count.id : 0,
      };
    });

    // 3. latest 5 employees
    const latestEmployees = await prisma.employee_profiles.findMany({
      take: 5,
      orderBy: { created_at: "desc" },
      include: {
        users: { select: { name: true, email: true } },
        departments: true,
      },
    });

    res.json({
      totalEmployees,
      totalDepartments,
      totalSkills,
      totalLeaveRequests,
      pendingLeaves,
      approvedLeaves,
      rejectedLeaves,
      totalImages,
      employeesByDepartment,
      latestEmployees,
    });
  } catch (err) {
    console.log("DASHBOARD STATS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});
// GET /api/dashboard/charts -> data for the charts
router.get("/charts", authMiddleware, async (req, res) => {
  try {
    const leaveStatus = await prisma.$queryRaw`
      SELECT status AS name, COUNT(*)::int AS value
      FROM leave_applications
      GROUP BY status`;

    const monthlyLeaves = await prisma.$queryRaw`
      SELECT TO_CHAR(from_date, 'YYYY-MM') AS month, COUNT(*)::int AS leaves
      FROM leave_applications
      GROUP BY 1
      ORDER BY 1`;

    const departmentLeaves = await prisma.$queryRaw`
      SELECT d.department_name AS name,
             COALESCE(SUM(la.total_days), 0)::int AS days
      FROM departments d
      LEFT JOIN employee_profiles ep ON ep.department_id = d.id
      LEFT JOIN leave_applications la ON la.employee_id = ep.user_id
      GROUP BY d.department_name
      ORDER BY d.department_name`;

    const assetMonthly = await prisma.$queryRaw`
      SELECT TO_CHAR(allocated_date, 'YYYY-MM') AS month,
             COUNT(*)::int AS assigned
      FROM asset_allocations
      GROUP BY 1
      ORDER BY 1`;

    res.json({ leaveStatus, monthlyLeaves, departmentLeaves, assetMonthly });
  } catch (err) {
    console.log("CHARTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;