"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
async function sendEmail(to, subject, html) {
    if (!env_1.env.smtpHost || !env_1.env.smtpUser || !env_1.env.smtpPass) {
        console.log(`[Email Dev Fallback] To: ${to} | Subject: ${subject}\n${html.replace(/<[^>]+>/g, ' ')}`);
        return;
    }
    const transporter = nodemailer_1.default.createTransport({
        host: env_1.env.smtpHost,
        port: env_1.env.smtpPort,
        secure: env_1.env.smtpPort === 465,
        auth: {
            user: env_1.env.smtpUser,
            pass: env_1.env.smtpPass,
        },
    });
    await transporter.sendMail({
        from: env_1.env.smtpFrom,
        to,
        subject,
        html,
    });
}
