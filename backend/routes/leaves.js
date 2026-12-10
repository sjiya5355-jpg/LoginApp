const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const { logAudit } = require("../utils/audit");
const { sendLeaveStatusEmail } = require("../services/emailService");


const { applyLeaveSchema } = require("../validators/leave.validator");

// GET /api/leaves/types -> all leave types
router.get("/types", authMiddleware, async (req, res) => {
  try {
    const types = await prisma.leave_types.findMany({
      orderBy: { id: "asc" },
    });
    res.json(types);
  } catch (err) {
    console.log("GET LEAVE TYPES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/leaves/balance -> my leave balance
router.get("/balance", authMiddleware, async (req, res) => {
  try {
    const balance = await prisma.leave_balance.findMany({
      where: { employee_id: req.user.id },
      include: { leave_types: true },
      orderBy: { leave_type_id: "asc" },
    });
    res.json(balance);
  } catch (err) {
    console.log("GET BALANCE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/leaves/apply -> apply for leave
router.post(
  "/apply",
  authMiddleware,
  validate(applyLeaveSchema),
  async (req, res) => {
    try {
      const { leave_type_id, from_date, to_date, reason } = req.body;

      const from = new Date(from_date);
      const to = new Date(to_date);

      if (to < from) {
        return res
          .status(400)
          .json({ message: "To date cannot be before from date" });
      }

      // total days (both dates counted)
      const totalDays = Math.round((to - from) / 86400000) + 1;

      // 1. enough balance?
      const balance = await prisma.leave_balance.findFirst({
        where: {
          employee_id: req.user.id,
          leave_type_id: Number(leave_type_id),
        },
      });

      if (!balance || balance.available_days < totalDays) {
        return res.status(400).json({ message: "Not enough leave balance" });
      }

      // 2. already applied for these dates?
      const overlap = await prisma.leave_applications.findFirst({
        where: {
          employee_id: req.user.id,
          status: { in: ["Pending", "Approved"] },
          from_date: { lte: to },
          to_date: { gte: from },
        },
      });

      if (overlap) {
        return res
          .status(400)
          .json({ message: "You already have a leave on these dates" });
      }

      // 3. save the application
      const leave = await prisma.leave_applications.create({
        data: {
          employee_id: req.user.id,
          leave_type_id: Number(leave_type_id),
          from_date: from,
          to_date: to,
          total_days: totalDays,
          reason,
        },
      });

      await logAudit({
        table_name: "leave_applications",
        action_type: "CREATE",
        record_id: leave.id,
        new_data: leave,
        performed_by: req.user.id,
      });
      const employee = await prisma.users.findUnique({
        where: { id: leave.employee_id },
      });

      if (employee) sendLeaveStatusEmail(employee, newStatus);

      res.status(201).json(leave);
    } catch (err) {
      console.log("APPLY LEAVE ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// GET /api/leaves/my -> my leave history
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const leaves = await prisma.leave_applications.findMany({
      where: { employee_id: req.user.id },
      include: { leave_types: true },
      orderBy: { id: "desc" },
    });
    res.json(leaves);
  } catch (err) {
    console.log("GET MY LEAVES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/leaves/pending -> leaves waiting for approval (manager, hr, admin)
router.get(
  "/pending",
  authMiddleware,
  authorize("manager", "hr", "admin"),
  async (req, res) => {
    try {
      const leaves = await prisma.leave_applications.findMany({
        where: {
          status: "Pending",
          employee_id: { not: req.user.id },
        },
        include: {
          users: { select: { id: true, name: true, email: true } },
          leave_types: true,
        },
        orderBy: { id: "asc" },
      });
      res.json(leaves);
    } catch (err) {
      console.log("GET PENDING LEAVES ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// one function for both approve and reject
const decide = (newStatus) => async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { remarks } = req.body;

    const leave = await prisma.leave_applications.findUnique({
      where: { id },
    });

    if (!leave) {
      return res.status(404).json({ message: "Leave not found" });
    }

    if (leave.status !== "Pending") {
      return res.status(400).json({ message: "This leave is already decided" });
    }

    if (leave.employee_id === req.user.id) {
      return res
        .status(403)
        .json({ message: "You cannot approve your own leave" });
    }

    // all steps below happen together, or none of them happen
    const steps = [
      prisma.leave_applications.update({
        where: { id },
        data: { status: newStatus },
      }),
      prisma.approval_history.create({
        data: {
          leave_id: id,
          approved_by: req.user.id,
          action: newStatus,
          remarks: remarks || null,
        },
      }),
      prisma.notifications.create({
        data: {
          user_id: leave.employee_id,
          title: `Leave ${newStatus}`,
          message: `Your leave has been ${newStatus.toLowerCase()}`,
        },
      }),
    ];

    if (newStatus === "Approved") {
      steps.push(
        prisma.leave_balance.updateMany({
          where: {
            employee_id: leave.employee_id,
            leave_type_id: leave.leave_type_id,
          },
          data: { available_days: { decrement: leave.total_days } },
        })
      );
    }

    await prisma.$transaction(steps);
    await logAudit({
      table_name: "leave_applications",
      action_type: newStatus === "Approved" ? "APPROVE" : "REJECT",
      record_id: id,
      old_data: { status: leave.status },
      new_data: { status: newStatus },
      performed_by: req.user.id,
    });

    res.json({ message: `Leave ${newStatus}` });
  } catch (err) {
    console.log("DECIDE LEAVE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/leaves/:id/approve
router.put(
  "/:id/approve",
  authMiddleware,
  authorize("manager", "hr", "admin"),
  decide("Approved")
);

// PUT /api/leaves/:id/reject
router.put(
  "/:id/reject",
  authMiddleware,
  authorize("manager", "hr", "admin"),
  decide("Rejected")
);

module.exports = router;