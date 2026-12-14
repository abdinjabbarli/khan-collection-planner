import { describe, expect, it } from 'vitest';
import { routeFor } from './routes';
import { emailErrorMessage } from './auth/AuthContext';

describe('routeFor', () => {
  it('matches exact paths, with or without a trailing slash', () => {
    expect(routeFor('/console')).toBe('console');
    expect(routeFor('/reset-password/')).toBe('resetPassword');
    expect(routeFor('/how-it-works')).toBe('howItWorks');
    expect(routeFor('/consolex')).toBe('home');
    expect(routeFor('/')).toBe('home');
  });
});

describe('emailErrorMessage', () => {
  it('maps Supabase codes to plain messages without upstream text', () => {
    expect(emailErrorMessage({ code: 'invalid_credentials' })).toMatch(/do not match/);
    expect(emailErrorMessage({ code: 'email_address_not_authorized' })).toMatch(/restricted/);
    expect(emailErrorMessage({ status: 429 })).toMatch(/wait/);
    expect(emailErrorMessage({ code: 'something_new' })).toBe('That did not work. Please check the details and try again.');
  });
});
