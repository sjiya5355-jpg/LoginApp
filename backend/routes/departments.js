const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const controller = require("../controllers/department.controller");
const { departmentSchema } = require("../validators/department.validator");

router.get("/", authMiddleware, controller.getAll);
router.post("/", authMiddleware, validate(departmentSchema), controller.create);
router.put("/:id", authMiddleware, validate(departmentSchema), controller.update);
router.delete("/:id", authMiddleware, controller.remove);

module.exports = router;