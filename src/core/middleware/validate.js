import { ValidationError } from "../errors/AppError.js";

/**
 * Validates a specific Express request segment (`body`, `query`, `params`)
 * using a Yup schema, transforming and stripping unknown fields.
 */
export function validateRequest(schema, source = "body") {
  return async function yupValidationMiddleware(req, _res, next) {
    try {
      const validated = await schema.validate(req[source] || {}, {
        abortEarly: false,
        stripUnknown: true,
      });

      req[source] = validated;
      req.validated = {
        ...(req.validated || {}),
        [source]: validated,
      };
      next();
    } catch (error) {
      if (error.name === "ValidationError") {
        const fieldErrors = {};
        if (Array.isArray(error.inner) && error.inner.length > 0) {
          for (const issue of error.inner) {
            if (issue.path && !fieldErrors[issue.path]) {
              fieldErrors[issue.path] = issue.message;
            }
          }
        } else if (error.path) {
          fieldErrors[error.path] = error.message;
        } else {
          fieldErrors._form = error.message;
        }

        const firstMessage =
          Object.values(fieldErrors)[0] || error.message || "Validation failed";
        return next(new ValidationError(firstMessage, fieldErrors));
      }
      return next(error);
    }
  };
}
