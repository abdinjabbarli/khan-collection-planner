import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { CredentialNotice } from './CredentialNotice';

vi.mock('../auth/supabaseClient', () => ({ authHost: 'scosqqqfvdyloqlaodpm.supabase.co' }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('CredentialNotice', () => {
  it('names KHAN, the exact credential host, and says Google passwords are never asked for', () => {
    const el = document.createElement('div');
    const root = createRoot(el);
    act(() => root.render(<CredentialNotice />));
    const text = el.textContent ?? '';
    expect(text).toContain('KHAN Collection Planner sends your email and password only to its own account service');
    expect(text).toContain('scosqqqfvdyloqlaodpm.supabase.co');
    expect(text).toContain('never asks for your Google password');
    act(() => root.unmount());
  });
});
