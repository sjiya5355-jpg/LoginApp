const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false });

  if (error) {
    return res.status(422).json({
      message: error.details.map((d) => d.message).join(", "),
    });
  }

  next();
};

module.exports = validate;