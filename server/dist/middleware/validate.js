"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
const zod_1 = require("zod");
const AppError_1 = require("../utils/AppError");
function validate(schema) {
    return (req, _res, next) => {
        try {
            req.body = schema.parse(req.body);
            next();
        }
        catch (err) {
            if (err instanceof zod_1.ZodError) {
                const msg = err.errors.map((e) => `${e.path.join('.') || 'body'}: ${e.message}`).join('; ');
                next(new AppError_1.AppError(msg, 400));
                return;
            }
            next(err);
        }
    };
}
