/**
 * What to look for. `header` patterns match "name: value" lines, `cookie` patterns
 * cookie names, `generator` patterns the generator the page names, `file` patterns the
 * addresses of its files, and `html` patterns the whole page. The first group, if any,
 * is the version.
 *
 * Pages can be hostile, so `html` patterns must not contain open-ended repeats such as
 * `.*` or `[^>]+`: they make a long page take minutes.
 */
export type Signature = {
  name: string;
  category: string;
  header?: RegExp;
  cookie?: RegExp;
  generator?: RegExp;
  file?: RegExp;
  html?: RegExp;
};

const named = (product: string) => new RegExp(`^${product}\\b[ v]*([\\d.]+)?`, "i");

export const SIGNATURES: Signature[] = [
  // Servers and hosting
  { name: "nginx", category: "Web server", header: /^server: nginx(?:\/([\d.]+))?/i },
  { name: "Apache", category: "Web server", header: /^server: apache(?:\/([\d.]+))?/i },
  { name: "Microsoft IIS", category: "Web server", header: /^server: microsoft-iis(?:\/([\d.]+))?/i },
  { name: "LiteSpeed", category: "Web server", header: /^server: litespeed/i },
  { name: "Caddy", category: "Web server", header: /^(?:server: caddy|via: .*\bcaddy\b)/i },
  { name: "OpenResty", category: "Web server", header: /^server: openresty(?:\/([\d.]+))?/i },
  { name: "Cloudflare", category: "Hosting and delivery", header: /^(?:server: cloudflare|cf-ray: )/i },
  { name: "Amazon CloudFront", category: "Hosting and delivery", header: /^(?:x-amz-cf-id: |via: .*cloudfront)/i },
  { name: "Fastly", category: "Hosting and delivery", header: /^x-served-by: cache-/i },
  { name: "Akamai", category: "Hosting and delivery", header: /^(?:server: akamai|x-akamai-)/i },
  { name: "Vercel", category: "Hosting and delivery", header: /^(?:server: vercel|x-vercel-id: )/i },
  { name: "Netlify", category: "Hosting and delivery", header: /^(?:server: netlify|x-nf-request-id: )/i },
  { name: "GitHub Pages", category: "Hosting and delivery", header: /^server: github\.com/i },
  { name: "Google Frontend", category: "Hosting and delivery", header: /^server: (?:gws|google frontend|ESF)$/i },
  // Languages and frameworks on the server
  { name: "PHP", category: "Server software", header: /^x-powered-by: php(?:\/([\d.]+))?/i, cookie: /^PHPSESSID$/ },
  { name: "ASP.NET", category: "Server software", header: /^(?:x-powered-by: asp\.net|x-aspnet-version: ([\d.]+))/i, cookie: /^ASP\.NET_SessionId$/i },
  { name: "Express", category: "Server software", header: /^x-powered-by: express/i },
  { name: "Laravel", category: "Server software", cookie: /^laravel_session$/i },
  { name: "Django", category: "Server software", html: /name=["']csrfmiddlewaretoken["']/i },
  { name: "Ruby on Rails", category: "Server software", header: /^x-powered-by: phusion passenger/i, html: /name=["']csrf-param["'] content=["']authenticity_token["']/i },
  { name: "Java servlet", category: "Server software", cookie: /^JSESSIONID$/ },
  // Content management and shops
  { name: "WordPress", category: "Content management", generator: named("WordPress"), file: /\/wp-(?:content|includes)\//i },
  { name: "Drupal", category: "Content management", header: /^x-generator: drupal(?: ([\d.]+))?/i, generator: named("Drupal") },
  { name: "Joomla", category: "Content management", generator: /^Joomla!?/i },
  { name: "Ghost", category: "Content management", generator: named("Ghost") },
  { name: "Blogger", category: "Content management", generator: named("Blogger") },
  { name: "Wix", category: "Website builder", header: /^x-wix-request-id: /i, generator: /^Wix\.com/i },
  { name: "Squarespace", category: "Website builder", header: /^server: squarespace/i },
  { name: "Webflow", category: "Website builder", generator: named("Webflow") },
  { name: "Shopify", category: "Online shop", header: /^x-shopid: |^powered-by: shopify/i, file: /cdn\.shopify\.com\//i },
  { name: "WooCommerce", category: "Online shop", generator: named("WooCommerce"), file: /\/plugins\/woocommerce\//i },
  { name: "Magento", category: "Online shop", header: /^x-magento-/i, html: /text\/x-magento-init/i },
  // Static site generators
  { name: "Hugo", category: "Site generator", generator: named("Hugo") },
  { name: "Jekyll", category: "Site generator", generator: named("Jekyll") },
  { name: "Docusaurus", category: "Site generator", generator: named("Docusaurus") },
  { name: "Astro", category: "Site generator", generator: named("Astro"), html: /<astro-island/i },
  // Browser frameworks and libraries
  { name: "Next.js", category: "Web framework", header: /^x-powered-by: next\.js/i, file: /\/_next\/static\//i },
  { name: "Nuxt", category: "Web framework", file: /\/_nuxt\//i, html: /id=["']__nuxt["']/i },
  { name: "Gatsby", category: "Web framework", html: /id=["']___gatsby["']/i },
  { name: "SvelteKit", category: "Web framework", html: /data-sveltekit-|__sveltekit_/i },
  { name: "Angular", category: "Web framework", html: /\sng-version=["']([\d.]+)/i },
  { name: "Livewire", category: "Web framework", html: /\swire:(?:id|snapshot)=/i },
  { name: "jQuery", category: "Script library", file: /\bjquery(?:-(\d+(?:\.\d+)*))?(?:\.slim)?(?:\.min)?\.js\b/i },
  { name: "Bootstrap", category: "Script library", file: /\bbootstrap(?:@([\d.]+)\/[\w./-]{0,60}?)?(?:\.bundle)?(?:\.min)?\.(?:css|js)\b/i },
  // Measuring visitors
  { name: "Google Analytics or Tag Manager", category: "Visitor tracking", file: /googletagmanager\.com\/(?:gtag\/js|gtm\.js|ns\.html)/i },
  { name: "Meta Pixel", category: "Visitor tracking", html: /connect\.facebook\.net\/[\w-]{0,12}\/fbevents\.js/i },
  { name: "Matomo", category: "Visitor tracking", html: /\b(?:matomo|piwik)\.(?:js|php)\b/i },
  { name: "Hotjar", category: "Visitor tracking", html: /static\.hotjar\.com/i },
  { name: "Plausible", category: "Visitor tracking", file: /plausible\.io\/js\//i },
];
