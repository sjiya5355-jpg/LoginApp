const express = require("express");
const router = express.Router();
const prisma = require("../config/prisma");
const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const validate = require("../middleware/validate");
const {
  createEmployeeSchema,
  updateEmployeeSchema,
} = require("../validators/employee.validator");
const { logAudit } = require("../utils/audit");

// the part of an employee we keep in the audit log
const snap = (e) => ({
  designation: e.designation,
  salary: e.salary,
  phone: e.phone,
  address: e.address,
  department_id: e.department_id,
});

// what extra data to bring with each employee (like a JOIN)
const withDetails = {
  users: { select: { id: true, name: true, email: true } },
  departments: true,
  employee_skills: { include: { skills: true } },
  employee_images: true,
};

// GET /api/employees -> list all employees
router.get("/", authMiddleware, async (req, res) => {
  try {
    const employees = await prisma.employee_profiles.findMany({
      include: withDetails,
      orderBy: { id: "desc" },
    });
    res.json(employees);
  } catch (err) {
    console.log("GET EMPLOYEES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/employees/paged -> search + filter + sort + pagination
// (must stay ABOVE the "/:id" route)
router.get("/paged", authMiddleware, async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 50);
    const search = String(req.query.search || "").trim();
    const departmentId = req.query.department_id
      ? Number(req.query.department_id)
      : undefined;

    const sortField = ["id", "designation", "salary"].includes(req.query.sort)
      ? req.query.sort
      : "id";
    const order = req.query.order === "asc" ? "asc" : "desc";

    const where = {
      ...(departmentId ? { department_id: departmentId } : {}),
      ...(search
        ? {
            OR: [
              { designation: { contains: search, mode: "insensitive" } },
              { phone: { contains: search } },
              { users: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [total, data] = await Promise.all([
      prisma.employee_profiles.count({ where }),
      prisma.employee_profiles.findMany({
        where,
        include: withDetails,
        orderBy: { [sortField]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.json({ data, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.log("PAGED EMPLOYEES ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/employees/:id -> one employee
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const employee = await prisma.employee_profiles.findUnique({
      where: { id: Number(req.params.id) },
      include: withDetails,
    });

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    res.json(employee);
  } catch (err) {
    console.log("GET EMPLOYEE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/employees -> create employee profile
router.post(
  "/",
  authMiddleware,
  upload.single("image"),
  validate(createEmployeeSchema),
  async (req, res) => {
    try {
      const {
        user_id,
        department_id,
        phone,
        address,
        designation,
        salary,
        skill_ids,
      } = req.body;

      if (!department_id || !designation) {
        return res
          .status(400)
          .json({ message: "Department and designation are required" });
      }

      const employee = await prisma.employee_profiles.create({
        data: {
          user_id: user_id ? Number(user_id) : req.user.id,
          department_id: Number(department_id),
          phone,
          address,
          designation,
          salary: salary === "" || salary === undefined ? null : salary,
          employee_skills: {
            create: (skill_ids || []).map((id) => ({ skill_id: Number(id) })),
          },
        },
        include: withDetails,
      });

      await logAudit({
        table_name: "employee_profiles",
        action_type: "CREATE",
        record_id: employee.id,
        new_data: snap(employee),
        performed_by: req.user.id,
      });

      res.status(201).json(employee);
    } catch (err) {
      console.log("ADD EMPLOYEE ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// PUT /api/employees/:id -> update employee profile
router.put(
  "/:id",
  authMiddleware,
  validate(updateEmployeeSchema),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { department_id, phone, address, designation, salary, skill_ids } =
        req.body;

      const exists = await prisma.employee_profiles.findUnique({
        where: { id },
      });
      if (!exists) {
        return res.status(404).json({ message: "Employee not found" });
      }

      // if skill_ids is sent, replace the old skills with the new ones
      if (skill_ids) {
        await prisma.employee_skills.deleteMany({
          where: { employee_id: id },
        });
        await prisma.employee_skills.createMany({
          data: skill_ids.map((sid) => ({
            employee_id: id,
            skill_id: Number(sid),
          })),
        });
      }

      const employee = await prisma.employee_profiles.update({
        where: { id },
        data: {
          department_id: department_id ? Number(department_id) : undefined,
          phone,
          address,
          designation,
          salary: salary === "" || salary === undefined ? null : salary,
        },
        include: withDetails,
      });

      await logAudit({
        table_name: "employee_profiles",
        action_type: "UPDATE",
        record_id: id,
        old_data: snap(exists),
        new_data: snap(employee),
        performed_by: req.user.id,
      });

      res.json(employee);
    } catch (err) {
      console.log("UPDATE EMPLOYEE ERROR:", err);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// DELETE /api/employees/:id -> delete employee profile
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);

    const exists = await prisma.employee_profiles.findUnique({ where: { id } });
    if (!exists) {
      return res.status(404).json({ message: "Employee not found" });
    }

    // delete the child rows first, then the employee
    await prisma.$transaction([
      prisma.employee_skills.deleteMany({ where: { employee_id: id } }),
      prisma.employee_images.deleteMany({ where: { employee_id: id } }),
      prisma.employee_profiles.delete({ where: { id } }),
    ]);

    await logAudit({
      table_name: "employee_profiles",
      action_type: "DELETE",
      record_id: id,
      old_data: snap(exists),
      performed_by: req.user.id,
    });

    res.json({ message: "Employee deleted" });
  } catch (err) {
    console.log("DELETE EMPLOYEE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/employees/:id/images -> upload multiple images (max 5)
router.post("/:id/images", authMiddleware, (req, res) => {
  upload.array("images", 5)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ message: err.message });
    }

    try {
      const id = Number(req.params.id);

      const employee = await prisma.employee_profiles.findUnique({
        where: { id },
      });
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }

      if (!req.files || req.files.length === 0) {
        return res
          .status(400)
          .json({ message: "Please select at least one image" });
      }

      await prisma.employee_images.createMany({
        data: req.files.map((file) => ({
          employee_id: id,
          image_url: `/uploads/${file.filename}`,
        })),
      });

      const images = await prisma.employee_images.findMany({
        where: { employee_id: id },
      });

      res.status(201).json(images);
    } catch (error) {
      console.log("UPLOAD IMAGES ERROR:", error);
      res.status(500).json({ message: "Server error" });
    }
  });
});

module.exports = router;