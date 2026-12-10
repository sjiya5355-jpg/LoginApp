const service = require("../services/department.service");
const asyncHandler = require("../utils/asyncHandler");

const getAll = asyncHandler(async (req, res) => {
  res.json(await service.getAll());
});

const create = asyncHandler(async (req, res) => {
  const department = await service.create(req.body.department_name);
  res.status(201).json(department);
});

const update = asyncHandler(async (req, res) => {
  const department = await service.update(
    Number(req.params.id),
    req.body.department_name
  );
  res.json(department);
});

const remove = asyncHandler(async (req, res) => {
  await service.remove(Number(req.params.id));
  res.json({ message: "Department deleted" });
});

module.exports = { getAll, create, update, remove };