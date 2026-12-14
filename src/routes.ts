export const ROUTES = {
  home: '/',
  privacy: '/privacy',
  account: '/account',
  resetPassword: '/reset-password',
  howItWorks: '/how-it-works',
  resources: '/resources',
  console: '/console',
} as const;

export type RouteKey = keyof typeof ROUTES;

/** Exact path match ignoring a trailing slash (Netlify serves index.html for every path). */
export function routeFor(pathname: string): RouteKey {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const hit = (Object.keys(ROUTES) as RouteKey[]).find((k) => ROUTES[k] === clean);
  return hit ?? 'home';
}
