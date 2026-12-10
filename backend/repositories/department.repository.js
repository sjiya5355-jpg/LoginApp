const prisma = require("../config/prisma");

const findAll = () =>
  prisma.departments.findMany({ orderBy: { id: "asc" } });

const create = (department_name) =>
  prisma.departments.create({ data: { department_name } });

const update = (id, department_name) =>
  prisma.departments.update({ where: { id }, data: { department_name } });

const remove = (id) => prisma.departments.delete({ where: { id } });

module.exports = { findAll, create, update, remove };