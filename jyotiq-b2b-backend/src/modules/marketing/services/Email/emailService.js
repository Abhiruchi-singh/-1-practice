/**
 * EmailService - Reusable email sending service using Nodemailer
 * Configured via .env SMTP variables
 */

const nodemailer = require('nodemailer');

// Create reusable transporter using SMTP config from .env
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const EmailService = {
    /**
     * Send onboarding confirmation email
     * @param {string} toEmail - Recipient email address
     * @param {string} contactName - Recipient contact name
     * @returns {Promise<object>} Nodemailer send result
     */
    async sendOnboardingConfirmationEmail(toEmail, contactName) {
        const displayName = contactName || 'there';

        const textBody = `Hi ${displayName},\n\nYour Onboarding Request Has been Submitted. We will get back to you.\n\nThanks,\nPrmoto`;

        const htmlBody = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#f4f4f7; font-family: Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f7; padding:40px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.08);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color:#4F46E5; padding:30px 40px; text-align:center;">
                            <h1 style="color:#ffffff; margin:0; font-size:24px; font-weight:700;">Prmoto</h1>
                        </td>
                    </tr>
                    <!-- Body -->
                    <tr>
                        <td style="padding:40px;">
                            <h2 style="color:#1a1a2e; margin:0 0 16px 0; font-size:20px;">Hi ${displayName},</h2>
                            <p style="color:#4a4a68; font-size:16px; line-height:1.6; margin:0 0 24px 0;">
                                Your Onboarding Request Has been Submitted. We will get back to you.
                            </p>
                            <hr style="border:none; border-top:1px solid #e8e8ed; margin:24px 0;">
                            <p style="color:#8888a0; font-size:14px; margin:0;">
                                Thanks,<br>
                                <strong style="color:#4F46E5;">Prmoto</strong>
                            </p>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="background-color:#f9f9fb; padding:20px 40px; text-align:center;">
                            <p style="color:#8888a0; font-size:12px; margin:0;">&copy; ${new Date().getFullYear()} Prmoto. All rights reserved.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

        const mailOptions = {
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: toEmail,
            subject: 'Your Onboarding Request Has Been Submitted',
            text: textBody,
            html: htmlBody,
        };

        return await transporter.sendMail(mailOptions);
    },
};

module.exports = EmailService;
