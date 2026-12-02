const path = require('node:path');
const fs = require('node:fs');
const nodemailer = require('nodemailer');

class EmailService {
  constructor(options) {
    this.smtpHost = options.smtpHost;
    if (this.smtpHost) {
      this.transporter = nodemailer.createTransport({
        host: options.smtpHost,
        port: options.smtpPort,
        secure: options.smtpSecure,
        auth: {
          user: options.smtpUser,
          pass: options.smtpPassword
        }
      });
    } else {
      console.log('SMTP Host not configured. Email Service will run in MOCK mode (logging to console).');
      this.transporter = null;
    }

    this.from = options.fromEmail || 'no-reply@jyotiq-b2b.com';
  }

  async sendEmail({ to, subject, html, text = null }) {
    const message = {
      from: this.from,
      to,
      subject
    };

    if (text) {
      message.text = text;
    }

    if (html) {
      message.html = html;
    }

    console.log(`[Email Sent Mock] To: ${to} | Subject: ${subject}`);
    if (text) {
      console.log(`[Email Text Content]:\n${text}`);
    }
    if (html) {
      console.log(`[Email HTML Content]:\n${html}`);
    }

    if (this.transporter) {
      try {
        const info = await this.transporter.sendMail(message);
        return info;
      } catch (error) {
        console.error(`Failed to send email via SMTP, falling back to mock:`, error.message);
        return { messageId: 'mock-id-fallback', accepted: [to] };
      }
    }

    return { messageId: 'mock-id', accepted: [to] };
  }

  renderTemplate(templateName, context) {
    const templatePath = path.join(__dirname, '../..', 'email-templates', `${templateName}.html`);

    if (!fs.existsSync(templatePath)) {
      throw new Error(`Email template not found: ${templateName}`);
    }

    let template = fs.readFileSync(templatePath, 'utf-8');

    for (const [key, value] of Object.entries(context)) {
      template = template.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
    }

    return template;
  }

  async sendVerifyEmail({ to, verificationLink, userFullName }) {
    const subject = 'Verify your email address';
    const html = this.renderTemplate('verify-email', {
      verificationLink,
      userFullName,
      year: new Date().getFullYear()
    });

    return this.sendEmail({ to, subject, html });
  }

  async sendBlogPostedEmail({ to, postTitle, postUrl, tenantName }) {
    const subject = `New blog post: ${postTitle}`;
    const html = this.renderTemplate('blog-posted', {
      postTitle,
      postUrl,
      tenantName,
      year: new Date().getFullYear()
    });

    return this.sendEmail({ to, subject, html });
  }

  async sendTenantOnboardedEmail({ to, tenantName, loginUrl }) {
    const subject = `Welcome to Jyotiq B2B, ${tenantName}`;
    const html = this.renderTemplate('tenant-onboarded', {
      tenantName,
      loginUrl,
      year: new Date().getFullYear()
    });

    return this.sendEmail({ to, subject, html });
  }

  async sendSubscriptionPurchasedEmail({ to, tenantName, planName, amount, invoiceNumber, invoiceUrl }) {
    const subject = `Your subscription is active - ${planName}`;
    const html = this.renderTemplate('subscription-purchased', {
      tenantName,
      planName,
      amount,
      invoiceNumber,
      invoiceUrl,
      year: new Date().getFullYear()
    });

    return this.sendEmail({ to, subject, html });
  }

  async sendForgotPasswordOtpEmail({ to, otp, userFullName }) {
  const subject = 'Forgot Password OTP';
  const html = this.renderTemplate('forgot-password-otp', {
    otp,
    userFullName,
    year: new Date().getFullYear()
  });

  return this.sendEmail({ to, subject, html });
}


  
}

let emailService = null;

const createEmailService = (options) => {
  if (!emailService) {
    emailService = new EmailService(options);
  }
  return emailService;
};

module.exports = {
  EmailService,
  createEmailService
};