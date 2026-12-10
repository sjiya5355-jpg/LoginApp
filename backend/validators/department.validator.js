const Joi = require("joi");

const departmentSchema = Joi.object({
  department_name: Joi.string().trim().min(2).max(100).required(),
});

module.exports = { departmentSchema };