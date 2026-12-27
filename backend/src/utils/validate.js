const AppError = require('./AppError');

function validate(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    throw new AppError('Please check the submitted information.', 400, 'VALIDATION_ERROR', details);
  }
  return result.data;
}
module.exports = validate;
