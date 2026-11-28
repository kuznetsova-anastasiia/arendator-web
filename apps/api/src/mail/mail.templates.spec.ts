import { resetPasswordMessage, verifyEmailMessage } from './mail.templates.js';

const link = 'http://localhost:5173/verify-email?token=abc&x=1';

describe('mail templates', () => {
  it('renders the verify email message in Ukrainian', () => {
    const message = verifyEmailMessage('uk', link);

    expect(message.subject).toBe('Підтвердіть email в Arendator');
    expect(message.text).toContain(link);
    expect(message.html).toContain('lang="uk"');
  });

  it('renders the reset password message in English', () => {
    const message = resetPasswordMessage('en', link);

    expect(message.subject).toBe('Reset your Arendator password');
    expect(message.text).toContain('Set a new password');
  });

  it('escapes the link inside HTML', () => {
    const message = verifyEmailMessage('en', link);

    expect(message.html).toContain('token=abc&amp;x=1');
    expect(message.html).not.toContain('token=abc&x=1');
  });
});
