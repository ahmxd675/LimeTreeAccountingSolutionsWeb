// Cloudflare Pages also serves the site on the project's default hostname.
// Keep branch previews independent and let the custom domain serve static files.
export function onRequest(context) {
  const url = new URL(context.request.url);
  const alias = url.hostname === 'limetreeaccountingsolutionsweb.pages.dev'
    || url.hostname === 'www.limetreeaccounting.org';
  const canonical = url.hostname === 'limetreeaccounting.org';
  if (!alias && !canonical) return context.next();

  // Preserve the existing index redirects on routes handled by Pages Functions.
  const index = url.pathname === '/index.html' || url.pathname === '/blog/index.html';
  if (!alias && !index) return context.next();

  url.protocol = 'https:';
  url.hostname = 'limetreeaccounting.org';
  url.port = '';
  if (index) url.pathname = url.pathname.slice(0, -'index.html'.length);
  return Response.redirect(url.href, 301);
}
