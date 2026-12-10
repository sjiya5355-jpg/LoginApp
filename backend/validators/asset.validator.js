const Joi = require("joi");

const createSchema = Joi.object({
  asset_code: Joi.string().min(2).max(50).required(),
  asset_name: Joi.string().min(2).max(200).required(),
  asset_type: Joi.string().max(100).required(),
  purchase_date: Joi.date().required(),
  purchase_cost: Joi.number().min(0).required(),
});

const assignSchema = Joi.object({
  employee_id: Joi.number().integer().required(),
  remarks: Joi.string().allow("", null),
});

const returnSchema = Joi.object({
  status: Joi.string().valid("Returned", "Damaged", "Lost").required(),
  remarks: Joi.string().allow("", null),
});

module.exports = { createSchema, assignSchema, returnSchema };