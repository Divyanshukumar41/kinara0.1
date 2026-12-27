const validate = require('../utils/validate');
module.exports = (schema) => (req, _res, next) => {
  try { req.validatedBody = validate(schema, req.body); next(); }
  catch (error) { next(error); }
};
