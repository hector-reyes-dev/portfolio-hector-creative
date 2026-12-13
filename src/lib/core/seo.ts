import { siteContent } from './site-content';

export const SITE_NAME = 'Héctor Reyes';

// Private/transactional links are not public profiles, so they never reach `sameAs`.
const EXCLUDED_PROFILE_LABELS = new Set(['CV']);

/** Schema.org `@graph` (Person + WebSite) built only from real data in site-content. */
export function buildJsonLd(site: URL) {
  const personId = new URL('#person', site).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': personId,
        name: SITE_NAME,
        jobTitle: siteContent.hero.role,
        url: site.href,
        sameAs: siteContent.contact.links
          .filter((link) => !EXCLUDED_PROFILE_LABELS.has(link.label))
          .map((link) => link.url)
      },
      {
        '@type': 'WebSite',
        '@id': new URL('#website', site).href,
        url: site.href,
        name: SITE_NAME,
        inLanguage: 'es-MX',
        publisher: { '@id': personId }
      }
    ]
  };
}

/** Serializes JSON-LD safe to inline in a `<script>` (no early `</script>` termination). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
