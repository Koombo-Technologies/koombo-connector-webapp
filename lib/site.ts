export const siteName = 'Koombo';

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '')
  : 'https://koomboapp.com';

export const defaultDescription =
  'Koombo is preparing an agentic social commerce platform for Africa, helping people discover products and giving Ghanaian and African businesses tools to grow through online selling and direct customer connections.';

export const defaultKeywords = [
  'social commerce in Africa',
  'agentic commerce in Africa',
  'AI-powered commerce',
  'AI shopping assistants',
  'online marketplace Ghana',
  'buy and sell online Ghana',
  'African marketplace for sellers',
  'digital commerce for African businesses',
  'Ghanaian online shopping',
  'African e-commerce',
];

export const publicSiteRoutes = [
  '/',
  '/about',
  '/shop',
  '/contact',
  '/watch-demo',
  '/lister',
  '/lister/connectors',
  '/rider',
  '/privacy-policy',
  '/cookie-policy',
  '/terms',
];
