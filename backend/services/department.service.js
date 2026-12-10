const repo = require("../repositories/department.repository");
const cache = require("../utils/cache");
const logger = require("../utils/logger");

const getAll = async () => {
  const cached = cache.get("departments");
  if (cached) {
    logger.info("departments: cache HIT");
    return cached;
  }
  const departments = await repo.findAll();
  cache.set("departments", departments);
  return departments;
};

const create = async (name) => {
  const department = await repo.create(name.trim());
  cache.del("departments");
  return department;
};

const update = async (id, name) => {
  const department = await repo.update(id, name.trim());
  cache.del("departments");
  return department;
};

const remove = async (id) => {
  await repo.remove(id);
  cache.del("departments");
};

module.exports = { getAll, create, update, remove };