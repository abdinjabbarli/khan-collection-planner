import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { PageShell, SiteFooter } from './PageShell';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function renderText(node: React.ReactNode) {
  const el = document.createElement('div');
  const root = createRoot(el);
  act(() => root.render(node));
  return { text: el.textContent ?? '', unmount: () => act(() => root.unmount()) };
}

describe('site identity', () => {
  it('footer says what the project is and that it is not affiliated with another Khan', () => {
    const r = renderText(<SiteFooter />);
    expect(r.text).toContain('student final project');
    expect(r.text).toContain('not affiliated with Khan Academy or any other organisation named Khan');
    r.unmount();
  });

  it('does not repeat the product name in the tab title', () => {
    const r = renderText(<PageShell title="Sign in to KHAN Collection Planner"><p>x</p></PageShell>);
    expect(document.title).toBe('Sign in to KHAN Collection Planner');
    r.unmount();
    const r2 = renderText(<PageShell title="Resources"><p>x</p></PageShell>);
    expect(document.title).toBe('Resources | KHAN Collection Planner');
    r2.unmount();
  });
});
