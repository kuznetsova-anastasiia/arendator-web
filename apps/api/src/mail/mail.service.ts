import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

import type { Env } from '../config/env.js';
import type { Locale } from '../generated/prisma/enums.js';
import {
  type MailMessage,
  resetPasswordMessage,
  verifyEmailMessage,
} from './mail.templates.js';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly appUrl: string;

  constructor(config: ConfigService<Env, true>) {
    const user = config.get('SMTP_USER', { infer: true });

    this.transporter = createTransport({
      host: config.get('SMTP_HOST', { infer: true }),
      port: config.get('SMTP_PORT', { infer: true }),
      secure: config.get('SMTP_SECURE', { infer: true }),
      auth: user
        ? { user, pass: config.get('SMTP_PASSWORD', { infer: true }) }
        : undefined,
    });
    this.from = config.get('MAIL_FROM', { infer: true });
    this.appUrl = config.get('APP_URL', { infer: true });
  }

  async sendVerifyEmail(
    to: string,
    locale: Locale,
    token: string,
  ): Promise<void> {
    await this.send(
      to,
      verifyEmailMessage(locale, this.link('/verify-email', token)),
    );
  }

  async sendResetPassword(
    to: string,
    locale: Locale,
    token: string,
  ): Promise<void> {
    await this.send(
      to,
      resetPasswordMessage(locale, this.link('/reset-password', token)),
    );
  }

  private link(path: string, token: string): string {
    const url = new URL(path, this.appUrl);
    url.searchParams.set('token', token);
    return url.toString();
  }

  private async send(to: string, message: MailMessage): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, ...message });
    } catch (error) {
      this.logger.error(
        `Failed to send "${message.subject}" to ${to}`,
        error as Error,
      );
    }
  }
}
