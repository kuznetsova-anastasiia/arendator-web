import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Response } from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Locale } from '../src/generated/prisma/enums.js';
import { MailService } from '../src/mail/mail.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export interface SentMail {
  type: 'verify' | 'reset';
  to: string;
  locale: Locale;
  token: string;
}

export class FakeMailService {
  sent: SentMail[] = [];

  sendVerifyEmail(to: string, locale: Locale, token: string): Promise<void> {
    this.sent.push({ type: 'verify', to, locale, token });
    return Promise.resolve();
  }

  sendResetPassword(to: string, locale: Locale, token: string): Promise<void> {
    this.sent.push({ type: 'reset', to, locale, token });
    return Promise.resolve();
  }

  last(type: SentMail['type'], to: string): SentMail {
    const mail = [...this.sent]
      .reverse()
      .find((item) => item.type === type && item.to === to);

    if (!mail) {
      throw new Error(`No ${type} email sent to ${to}`);
    }

    return mail;
  }
}

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  mail: FakeMailService;
}

export async function createTestApp(): Promise<TestContext> {
  const mail = new FakeMailService();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailService)
    .useValue(mail)
    .compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();

  return { app, prisma: app.get(PrismaService), mail };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "email_tokens", "refresh_tokens", "users" CASCADE',
  );
}

export function refreshCookie(response: Response): string {
  const header = response.headers['set-cookie'] as unknown as
    string[] | undefined;
  const cookie = header?.find((value) => value.startsWith('refresh_token='));

  if (!cookie) {
    throw new Error('Response has no refresh_token cookie');
  }

  return cookie.split(';')[0];
}
