const express = require("express");
const router = express.Router();

const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const validate = require("../middleware/validate");
const { logAudit } = require("../utils/audit");
const { sendAssetAssignedEmail } = require("../services/emailService");


const { createSchema, assignSchema, returnSchema } = require("../validators/asset.validator");

// GET /api/assets -> all assets with current holder
router.get("/", authMiddleware, async (req, res) => {
  try {
    const assets = await prisma.$queryRaw`
      SELECT a.id, a.asset_code, a.asset_name, a.asset_type,
             a.purchase_date, a.purchase_cost::float AS purchase_cost,
             a.status, u.name AS assigned_to
      FROM assets a
      LEFT JOIN asset_allocations al
        ON al.asset_id = a.id AND al.status = 'Allocated'
      LEFT JOIN users u ON u.id = al.employee_id
      ORDER BY a.id`;
    res.json(assets);
  } catch (err) {
    console.log("GET ASSETS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/assets/my -> assets given to me
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const assets = await prisma.$queryRaw`
      SELECT a.asset_code, a.asset_name, a.asset_type,
             al.allocated_date, al.return_date, al.status
      FROM asset_allocations al
      JOIN assets a ON a.id = al.asset_id
      WHERE al.employee_id = ${req.user.id}
      ORDER BY al.id DESC`;
    res.json(assets);
  } catch (err) {
    console.log("GET MY ASSETS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/assets -> create asset (hr, admin)
router.post(
  "/",
  authMiddleware,
  authorize("hr", "admin"),
  validate(createSchema),
  async (req, res) => {
    try {
      const { asset_code, asset_name, asset_type, purchase_date, purchase_cost } =
        req.body;

      const asset = await prisma.$transaction(async (tx) => {
        const created = await tx.assets.create({
          data: {
            asset_code,
            asset_name,
            asset_type,
            purchase_date: new Date(purchase_date),
            purchase_cost,
            status: "Available",
          },
        });

        await tx.asset_history.create({
          data: {
            asset_id: created.id,
            action: "Created",
            remarks: "Asset added to inventory",
            created_by: req.user.id,
          },
        });

        await logAudit({
          table_name: "assets",
          action_type: "CREATE",
          record_id: created.id,
          new_data: created,
          performed_by: req.user.id,
        });
        sendAssetAssignedEmail(employee, asset);

        return created;
      });

      res.status(201).json(asset);
    } catch (err) {
      if (err.code === "P2002") {
        return res.status(400).json({ message: "Asset code already exists" });
      }
      console.log("CREATE ASSET ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// POST /api/assets/:id/assign -> give asset to an employee (hr, admin)
router.post(
  "/:id/assign",
  authMiddleware,
  authorize("hr", "admin"),
  validate(assignSchema),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { employee_id, remarks } = req.body;

      const asset = await prisma.assets.findUnique({ where: { id } });
      if (!asset) {
        return res.status(404).json({ message: "Asset not found" });
      }
      if (asset.status !== "Available") {
        return res
          .status(400)
          .json({ message: `Asset is not available (${asset.status})` });
      }

      const employee = await prisma.users.findUnique({
        where: { id: Number(employee_id) },
      });
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      await prisma.$transaction(async (tx) => {
        await tx.asset_allocations.create({
          data: {
            asset_id: id,
            employee_id: employee.id,
            allocated_by: req.user.id,
          },
        });

        await tx.assets.update({
          where: { id },
          data: { status: "Allocated" },
        });

        await tx.asset_history.create({
          data: {
            asset_id: id,
            action: "Assigned",
            remarks: remarks || `Assigned to ${employee.name}`,
            created_by: req.user.id,
          },
        });

        await tx.notifications.create({
          data: {
            user_id: employee.id,
            title: "Asset Assigned",
            message: `${asset.asset_name} assigned successfully`,
          },
        });
      });
      await logAudit({
        table_name: "assets",
        action_type: "ASSIGN",
        record_id: id,
        old_data: { status: "Available" },
        new_data: { status: "Allocated", employee_id: employee.id },
        performed_by: req.user.id,
      });
      res.json({ message: "Asset assigned" });
    } catch (err) {
      console.log("ASSIGN ASSET ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// POST /api/assets/:id/return -> take asset back (hr, admin)
router.post(
  "/:id/return",
  authMiddleware,
  authorize("hr", "admin"),
  validate(returnSchema),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { status, remarks } = req.body;

      const allocation = await prisma.asset_allocations.findFirst({
        where: { asset_id: id, status: "Allocated" },
      });
      if (!allocation) {
        return res.status(400).json({ message: "This asset is not allocated" });
      }

      // Returned -> can be given again; Damaged / Lost -> cannot
      const assetStatus = status === "Returned" ? "Available" : status;

      await prisma.$transaction(async (tx) => {
        await tx.asset_allocations.update({
          where: { id: allocation.id },
          data: { status, return_date: new Date() },
        });

        await tx.assets.update({
          where: { id },
          data: { status: assetStatus },
        });

        await tx.asset_history.create({
          data: {
            asset_id: id,
            action: status,
            remarks: remarks || `Marked as ${status}`,
            created_by: req.user.id,
          },
        });
      });
      await logAudit({
        table_name: "assets",
        action_type: "RETURN",
        record_id: id,
        old_data: { status: "Allocated" },
        new_data: { status: assetStatus },
        performed_by: req.user.id,
      });

      res.json({ message: `Asset marked as ${status}` });
    } catch (err) {
      console.log("RETURN ASSET ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// GET /api/assets/:id/history -> full life of one asset
router.get("/:id/history", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const history = await prisma.$queryRaw`
      SELECT h.id, h.action, h.remarks, h.created_at, u.name AS done_by
      FROM asset_history h
      LEFT JOIN users u ON u.id = h.created_by
      WHERE h.asset_id = ${id}
      ORDER BY h.id DESC`;
    res.json(history);
  } catch (err) {
    console.log("ASSET HISTORY ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;