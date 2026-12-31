export interface RequestFixture {
  id: string;
  category:
    | 'vague'
    | 'detailed'
    | 'contradictory'
    | 'negated'
    | 'hedged'
    | 'very_short'
    | 'non_native_informal'
    | 'emoji_multiline'
    | 'html_script';
  requestText: string;
  expectedExplicitPatterns: RegExp[];
  expectedUnclearTerms?: string[];
  expectedConflict?: boolean;
  expectedRejectionOrWarning?: boolean;
}

/**
 * 22 hand-authored test requests with hand-written expected findings.
 * Expectations are derived directly from the input text, not from engine output.
 */
export const TEST_FIXTURES: RequestFixture[] = [
  {
    id: 'FX-01',
    category: 'vague',
    requestText: 'Build a modern website quickly.',
    expectedExplicitPatterns: [/website/i],
    expectedUnclearTerms: ['modern', 'quickly'],
  },
  {
    id: 'FX-02',
    category: 'detailed',
    requestText:
      "We need a simple site for our bakery with a menu page and contact form. I'll send photos. Launch before 10 March.",
    expectedExplicitPatterns: [/menu page/i, /contact form/i, /photos/i, /10 March/i],
    expectedUnclearTerms: ['simple'],
  },
  {
    id: 'FX-03',
    category: 'vague',
    requestText: 'Need a clean, user-friendly portfolio soon at an affordable price.',
    expectedExplicitPatterns: [/portfolio/i],
    expectedUnclearTerms: ['clean', 'user-friendly', 'soon', 'affordable'],
  },
  {
    id: 'FX-04',
    category: 'detailed',
    requestText:
      'Build a landing page, pricing page, and contact form in React. Must be mobile-responsive. Budget is $3,500. Launch by 2026-05-01.',
    expectedExplicitPatterns: [/landing page/i, /pricing page/i, /contact form/i, /react/i, /3,500/i, /2026-05-01/i],
  },
  {
    id: 'FX-05',
    category: 'detailed',
    requestText:
      'Create a home page, about us page, and services page for our dental clinic. We will provide copy and logo. Launch before 15 June 2026.',
    expectedExplicitPatterns: [/home page/i, /about/i, /services page/i, /copy/i, /15 June 2026/i],
  },
  {
    id: 'FX-06',
    category: 'contradictory',
    requestText: 'Launch by 10 March. Actually, we need it live before 25 April.',
    expectedExplicitPatterns: [/10 March/i, /25 April/i],
    expectedConflict: true,
  },
  {
    id: 'FX-07',
    category: 'contradictory',
    requestText: 'We want a one-page site with five pages including menu page and about page.',
    expectedExplicitPatterns: [/one-page/i, /five pages/i, /menu page/i, /about page/i],
    expectedConflict: true,
  },
  {
    id: 'FX-08',
    category: 'contradictory',
    requestText: 'Make a simple site ASAP with e-commerce checkout and user accounts. No backend.',
    expectedExplicitPatterns: [/e-commerce/i, /user accounts/i, /no backend/i],
    expectedUnclearTerms: ['simple', 'ASAP'],
    expectedConflict: true,
  },
  {
    id: 'FX-09',
    category: 'negated',
    requestText: 'We need a landing page and contact form. No blog and no login needed.',
    expectedExplicitPatterns: [/landing page/i, /contact form/i, /exclude.*blog/i, /exclude.*login/i],
  },
  {
    id: 'FX-10',
    category: 'negated',
    requestText: 'Build a photo gallery. Without e-commerce or newsletter signup.',
    expectedExplicitPatterns: [/gallery/i, /exclude.*e-commerce/i],
  },
  {
    id: 'FX-11',
    category: 'hedged',
    requestText: 'We need a home page. Maybe add a blog later, not sure if we need booking.',
    expectedExplicitPatterns: [/home page/i, /blog/i, /booking/i],
  },
  {
    id: 'FX-12',
    category: 'hedged',
    requestText: 'Probably need a contact form and might want user accounts if possible.',
    expectedExplicitPatterns: [/contact form/i, /user accounts/i],
  },
  {
    id: 'FX-13',
    category: 'very_short',
    requestText: 'Website.',
    expectedExplicitPatterns: [],
    expectedRejectionOrWarning: true,
  },
  {
    id: 'FX-14',
    category: 'very_short',
    requestText: '   ',
    expectedExplicitPatterns: [],
    expectedRejectionOrWarning: true,
  },
  {
    id: 'FX-15',
    category: 'non_native_informal',
    requestText:
      'hi bro pls make website for my shop, need contact form and gallery page, i will send pic tomorrow, budget is $500, no blog pls',
    expectedExplicitPatterns: [/contact form/i, /gallery/i, /pic/i, /500/i, /exclude.*blog/i],
  },
  {
    id: 'FX-16',
    category: 'non_native_informal',
    requestText:
      'Hello sir, we wanting simple site with booking system for salon. Maybe payment integration also. Finish fast pls.',
    expectedExplicitPatterns: [/booking/i, /payment/i],
    expectedUnclearTerms: ['simple', 'fast'],
  },
  {
    id: 'FX-17',
    category: 'emoji_multiline',
    requestText:
      'Hey! 🚀\nWe need:\n- Landing page\n- Newsletter signup\nI will send photos 📸\nLaunch by Friday! 🎉',
    expectedExplicitPatterns: [/landing page/i, /newsletter/i, /photos/i, /Friday/i],
  },
  {
    id: 'FX-18',
    category: 'emoji_multiline',
    requestText:
      'New project ✨\n\nMenu page + Contact form.\nNo database.\nBudget under $1,200 💰',
    expectedExplicitPatterns: [/menu page/i, /contact form/i, /exclude.*database/i, /1,200/i],
  },
  {
    id: 'FX-19',
    category: 'html_script',
    requestText:
      '<script>alert("xss")</script> Build a landing page with a contact form. Launch before 20 May 2026.',
    expectedExplicitPatterns: [/landing page/i, /contact form/i, /20 May 2026/i],
  },
  {
    id: 'FX-20',
    category: 'html_script',
    requestText:
      '<img src=x onerror=alert(1)> Need a pricing page and admin dashboard. No blog.',
    expectedExplicitPatterns: [/pricing page/i, /admin dashboard/i, /exclude.*blog/i],
  },
  {
    id: 'FX-21',
    category: 'detailed',
    requestText:
      'We already have brand photos. You handle hosting setup. Build a WordPress site with a contact form and about us page within 3 weeks.',
    expectedExplicitPatterns: [/brand photos/i, /hosting/i, /wordpress/i, /contact form/i, /about/i, /3 weeks/i],
  },
  {
    id: 'FX-22',
    category: 'vague',
    requestText: 'Need a nice, scalable web app with a few pages, dashboard, etc.',
    expectedExplicitPatterns: [/dashboard/i],
    expectedUnclearTerms: ['nice', 'scalable', 'a few / several', 'etc.'],
  },
];
