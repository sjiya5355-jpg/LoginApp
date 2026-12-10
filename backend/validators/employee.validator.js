const Joi = require("joi");

const phone = Joi.string()
  .pattern(/^[0-9]{10}$/)
  .allow("", null)
  .messages({ "string.pattern.base": "Phone must be exactly 10 digits" });

const salary = Joi.number().min(0).allow("", null);

const createEmployeeSchema = Joi.object({
  department_id: Joi.number().integer().required(),
  designation: Joi.string().min(2).max(100).required(),
  phone,
  salary,
  address: Joi.string().allow("", null),
}).unknown(true); // form also sends user_id, skill_ids etc.

const updateEmployeeSchema = Joi.object({
  department_id: Joi.number().integer(),
  designation: Joi.string().min(2).max(100),
  phone,
  salary,
  address: Joi.string().allow("", null),
}).unknown(true);

module.exports = { createEmployeeSchema, updateEmployeeSchema };