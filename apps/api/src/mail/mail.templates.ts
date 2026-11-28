import type { Locale } from '../generated/prisma/enums.js';

export interface MailMessage {
  subject: string;
  text: string;
  html: string;
}

interface TemplateCopy {
  subject: string;
  greeting: string;
  body: string;
  action: string;
  expires: string;
  ignore: string;
}

type TemplateName = 'verifyEmail' | 'resetPassword';

const copy: Record<TemplateName, Record<Locale, TemplateCopy>> = {
  verifyEmail: {
    uk: {
      subject: 'Підтвердіть email в Arendator',
      greeting: 'Вітаємо!',
      body: 'Щоб завершити реєстрацію, підтвердіть свою адресу електронної пошти.',
      action: 'Підтвердити email',
      expires: 'Посилання дійсне 24 години.',
      ignore:
        'Якщо ви не реєструвалися в Arendator, просто проігноруйте цей лист.',
    },
    en: {
      subject: 'Confirm your email for Arendator',
      greeting: 'Welcome!',
      body: 'To finish signing up, please confirm your email address.',
      action: 'Confirm email',
      expires: 'The link is valid for 24 hours.',
      ignore: 'If you did not sign up for Arendator, just ignore this email.',
    },
  },
  resetPassword: {
    uk: {
      subject: 'Відновлення пароля в Arendator',
      greeting: 'Вітаємо!',
      body: 'Ми отримали запит на зміну пароля для вашого акаунта.',
      action: 'Встановити новий пароль',
      expires: 'Посилання дійсне 1 годину.',
      ignore:
        'Якщо ви не надсилали цей запит, проігноруйте лист. Пароль залишиться без змін.',
    },
    en: {
      subject: 'Reset your Arendator password',
      greeting: 'Hello!',
      body: 'We received a request to change the password for your account.',
      action: 'Set a new password',
      expires: 'The link is valid for 1 hour.',
      ignore:
        'If you did not request this, ignore this email. Your password will stay the same.',
    },
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render(
  template: TemplateName,
  locale: Locale,
  link: string,
): MailMessage {
  const t = copy[template][locale];
  const safeLink = escapeHtml(link);

  const text = [
    t.greeting,
    '',
    t.body,
    '',
    `${t.action}: ${link}`,
    '',
    t.expires,
    t.ignore,
  ].join('\n');

  const html = `<!doctype html>
<html lang="${locale}">
  <body style="margin:0;padding:24px;background:#f3f5f7;font-family:Arial,sans-serif;color:#16202b;">
    <table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:32px;">
      <tr><td>
        <p style="font-size:20px;font-weight:bold;margin:0 0 16px;">Arendator</p>
        <p style="margin:0 0 12px;">${escapeHtml(t.greeting)}</p>
        <p style="margin:0 0 24px;">${escapeHtml(t.body)}</p>
        <p style="margin:0 0 24px;">
          <a href="${safeLink}" style="display:inline-block;background:#1d5fd1;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;">${escapeHtml(t.action)}</a>
        </p>
        <p style="margin:0 0 8px;font-size:13px;color:#5a6775;">${escapeHtml(t.expires)}</p>
        <p style="margin:0 0 16px;font-size:13px;color:#5a6775;">${escapeHtml(t.ignore)}</p>
        <p style="margin:0;font-size:12px;color:#5a6775;word-break:break-all;">${safeLink}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject: t.subject, text, html };
}

export function verifyEmailMessage(locale: Locale, link: string): MailMessage {
  return render('verifyEmail', locale, link);
}

export function resetPasswordMessage(
  locale: Locale,
  link: string,
): MailMessage {
  return render('resetPassword', locale, link);
}
