// URLs from the old WordPress site (mountbell.com sitemap, October 2026) and where they now live.
// Used by astro.config.mjs.

export const moved = {
  '/immigration/': '/countries/',
  '/assistance/': '/services/',
  '/courses/': '/study-abroad/',
  '/gallery/': '/about-us/',
  '/video-gallery/': '/about-us/',
  '/privacy-policy-2/': '/privacy-policy/',
  '/10-key-things-to-remember-when-studying-in-finland/': '/study-abroad/',
  '/top-5-reasons-to-attend-study-abroad-education-fair/': '/study-abroad/',
  // The old study-abroad country pages. The new country pages are about migration, so these go to the study hub.
  ...Object.fromEntries(
    ['uk', 'canada', 'australia', 'newzealand', 'ireland', 'france', 'germany', 'dubai', 'sweden', 'netherlands', 'finland', 'latvia', 'malta']
      .map((c) => [`/${c}-study-abroad-agency/`, '/study-abroad/']),
  ),
};

// WordPress leftovers with no replacement. They answer 404.
export const gone = [
  '/hello-world/',
  '/sample-page/',
  '/top-5-reasons-to-attend-study-abroad-education-fair-copy/',
  '/top-5-reasons-to-attend-study-abroad-education-fair-copy-2/',
  '/top-5-reasons-to-attend-study-abroad-education-fair-1-copy/',
  '/category/uncategorized/',
  '/author/mountbell/',
  '/elementor-hf/header/',
  '/elementor-hf/footer/',
  '/sitemap_index.xml',
  '/page-sitemap.xml',
  '/post-sitemap.xml',
  '/category-sitemap.xml',
  '/author-sitemap.xml',
  '/elementor-hf-sitemap.xml',
];
