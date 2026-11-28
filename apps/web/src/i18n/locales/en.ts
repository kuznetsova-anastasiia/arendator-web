import type { MessageSchema } from '../schema'

const en: MessageSchema = {
  app: {
    name: 'Arendator',
  },
  nav: {
    login: 'Sign in',
    register: 'Sign up',
    logout: 'Sign out',
    cabinet: 'My account',
  },
  language: {
    label: 'Interface language',
    uk: 'Українська',
    en: 'English',
  },
  roles: {
    tenant: 'Tenant',
    realtor: 'Realtor',
    owner: 'Owner',
  },
  home: {
    title: 'Describe the apartment you are looking for. Offers will come to you.',
    lead: 'Tenants post a request with a budget and wishes, and realtors and owners respond with options.',
    tenantCta: 'I am looking for an apartment',
    agentCta: 'I rent out apartments',
    cabinetCta: 'Go to my account',
    steps: {
      describe: {
        title: 'Describe your request',
        text: 'District, budget, number of rooms, move-in date and a few words about yourself.',
      },
      receive: {
        title: 'Get offers',
        text: 'Realtors and owners send apartments with photos and terms.',
      },
      choose: {
        title: 'Pick the best one',
        text: 'Compare responses and arrange a viewing in chat.',
      },
    },
  },
  auth: {
    register: {
      title: 'Create an account',
      subtitle: 'Choose how you will use Arendator',
      roleLabel: 'I want to',
      roles: {
        tenant: {
          title: 'Find an apartment',
          text: 'Post a request and receive offers',
        },
        realtor: {
          title: 'Offer as a realtor',
          text: 'I find apartments for clients',
        },
        owner: {
          title: 'Rent out my apartment',
          text: 'I own the property',
        },
      },
      submit: 'Sign up',
      haveAccount: 'Already have an account?',
      loginLink: 'Sign in',
    },
    login: {
      title: 'Sign in',
      subtitle: 'Good to see you again',
      submit: 'Sign in',
      forgot: 'Forgot password?',
      noAccount: 'No account yet?',
      registerLink: 'Sign up',
      notVerified: 'Please confirm your email first. We sent you a link.',
      resend: 'Send the email again',
      resent: 'Email sent. Check your inbox.',
    },
    checkEmail: {
      title: 'Check your inbox',
      text: 'We sent an email to {email}. Follow the link in it to confirm your address.',
      textNoEmail: 'We sent you an email. Follow the link in it to confirm your address.',
      hint: 'No email? Check your spam folder.',
      resend: 'Send again',
      resendIn: 'Send again in {seconds} s',
      resent: 'Email sent again.',
      back: 'Back to sign in',
    },
    verify: {
      title: 'Email confirmation',
      loading: 'Checking the link…',
      success: 'Email confirmed. Opening your account…',
      missing: 'The link has no confirmation code.',
      requestNew: 'Sign in and we will send a new email.',
      toLogin: 'Go to sign in',
    },
    forgot: {
      title: 'Reset password',
      subtitle: 'Enter your email and we will send a link to change your password.',
      submit: 'Send link',
      sent: 'If an account with this address exists, we have sent an email to it.',
      back: 'Back to sign in',
    },
    reset: {
      title: 'New password',
      subtitle: 'Choose a new password for your account.',
      submit: 'Save password',
      success: 'Password changed. Sign in with your new password.',
      toLogin: 'Sign in',
      missing: 'The link is invalid. Request a new one.',
      requestNew: 'Request a new link',
    },
  },
  fields: {
    email: 'Email',
    password: 'Password',
    passwordConfirm: 'Repeat password',
    newPassword: 'New password',
    passwordHint: 'At least 8 characters',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
  validation: {
    required: 'Required field',
    email: 'Enter a valid email',
    passwordMin: 'Password must be at least 8 characters',
    passwordMax: 'Password is too long',
    passwordMismatch: 'Passwords do not match',
    roleRequired: 'Choose an option',
    invalid: 'Invalid value',
  },
  errors: {
    AUTH_EMAIL_TAKEN: 'An account with this email already exists',
    AUTH_INVALID_CREDENTIALS: 'Wrong email or password',
    AUTH_EMAIL_NOT_VERIFIED: 'Email is not confirmed yet',
    AUTH_INVALID_TOKEN: 'The link is invalid or expired',
    AUTH_UNAUTHORIZED: 'Please sign in',
    AUTH_FORBIDDEN: 'Access denied',
    TOO_MANY_REQUESTS: 'Too many attempts. Try again in a minute.',
    VALIDATION_FAILED: 'Please check the fields',
    NETWORK_ERROR: 'No connection to the server',
    UNKNOWN: 'Something went wrong. Please try again.',
  },
  cabinet: {
    greeting: 'Signed in as {email}',
    soon: 'Coming soon',
    tenant: {
      title: 'My requests',
      text: 'Your rental requests and responses from realtors and owners will appear here.',
    },
    agent: {
      title: 'Request feed',
      text: 'The feed of tenant requests with filters by city, budget and rooms will appear here.',
    },
  },
  notFound: {
    title: 'Page not found',
    text: 'The link may be outdated or contain a mistake.',
    back: 'Go home',
  },
  titles: {
    home: 'Renting, reversed',
    register: 'Sign up',
    login: 'Sign in',
    checkEmail: 'Check your inbox',
    verifyEmail: 'Email confirmation',
    forgotPassword: 'Reset password',
    resetPassword: 'New password',
    myRequests: 'My requests',
    feed: 'Request feed',
    notFound: 'Page not found',
  },
  common: {
    loading: 'Loading…',
  },
}

export default en
