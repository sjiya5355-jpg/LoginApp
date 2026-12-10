const Joi = require("joi");

const applyLeaveSchema = Joi.object({
  leave_type_id: Joi.number().integer().required(),
  from_date: Joi.date().required(),
  to_date: Joi.date().min(Joi.ref("from_date")).required().messages({
    "date.min": "To date cannot be before from date",
  }),
  reason: Joi.string().min(3).max(500).required(),
});

module.exports = { applyLeaveSchema };