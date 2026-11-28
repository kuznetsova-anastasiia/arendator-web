import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Response } from 'supertest';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { Locale } from '../src/generated/prisma/enums.js';
import { MailService } from '../src/mail/mail.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import type { StoredFile } from '../src/storage/storage.service.js';
import { StorageService } from '../src/storage/storage.service.js';
import { Readable } from 'node:stream';
import request from 'supertest';
import type { App } from 'supertest/types.js';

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

export class FakeStorageService {
  files = new Map<string, { body: Buffer; contentType: string }>();

  put(key: string, body: Buffer, contentType: string): Promise<void> {
    this.files.set(key, { body, contentType });
    return Promise.resolve();
  }

  get(key: string): Promise<StoredFile | null> {
    const file = this.files.get(key);
    return Promise.resolve(
      file
        ? {
            body: Readable.from(file.body),
            contentType: file.contentType,
            contentLength: file.body.length,
          }
        : null,
    );
  }

  delete(key: string): Promise<void> {
    this.files.delete(key);
    return Promise.resolve();
  }
}

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  mail: FakeMailService;
  storage: FakeStorageService;
}

export async function createTestApp(): Promise<TestContext> {
  const mail = new FakeMailService();
  const storage = new FakeStorageService();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailService)
    .useValue(mail)
    .overrideProvider(StorageService)
    .useValue(storage)
    .compile();

  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();

  return { app, prisma: app.get(PrismaService), mail, storage };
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

export async function signUp(
  ctx: TestContext,
  email: string,
  role: 'tenant' | 'realtor' | 'owner',
): Promise<{ id: string; token: string }> {
  const server = ctx.app.getHttpServer() as App;

  await request(server)
    .post('/api/auth/register')
    .send({ email, password: 'supersecret1', role })
    .expect(204);
  const { token } = ctx.mail.last('verify', email);
  const response = await request(server)
    .post('/api/auth/verify-email')
    .send({ token })
    .expect(200);
  const body = response.body as { accessToken: string; user: { id: string } };

  return { id: body.user.id, token: body.accessToken };
}
