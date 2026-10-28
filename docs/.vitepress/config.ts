import { defineConfig } from 'vitepress';

const websiteUrl = 'https://laikacms.com/';
const contentiaDocs = 'https://contentia.dev/docs/';

export default defineConfig({
  title: 'Laika CMS',
  description: 'The Decap CMS distribution built on the Contentia content API.',
  // Served at laikacms.com/docs/ alongside the marketing site (see the
  // laika-cloud repo, ADR-0028). `pnpm build:site` at the workspace root
  // assembles apps/website/dist + this dist into one Cloudflare Pages deploy.
  base: '/docs/',
  cleanUrls: true,
  metaChunk: true,
  lastUpdated: true,
  markdown: {
    // ```mermaid fences become the raw diagram source; theme/mermaid.ts renders them client-side.
    config: md => {
      const fence = md.renderer.rules.fence!;
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        if (token.info.trim() !== 'mermaid') return fence(tokens, idx, options, env, self);
        return `<pre class="mermaid" v-pre>${md.utils.escapeHtml(token.content)}</pre>\n`;
      };
    },
  },
  // Same typefaces as apps/website: Archivo (display), IBM Plex Sans (body), IBM Plex Mono (code).
  head: [
    ['link', { rel: 'icon', href: '/docs/laika-icon.png' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href:
          'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;450;500;600&family=IBM+Plex+Mono:wght@400;500&family=Archivo:wght@400;500;600;700&display=swap',
      },
    ],
  ],
  themeConfig: {
    // The website's lockup: round icon + "Laika CMS".
    logo: '/laika-icon.png',
    siteTitle: 'Laika CMS',
    // The site title leads back to the marketing site, not the docs root. Absolute URL on purpose:
    // root-relative links get the `/docs/` base prepended.
    logoLink: { link: websiteUrl, target: '_self' },
    nav: [
      { text: 'Website', link: websiteUrl, target: '_self', noIcon: true },
      { text: 'Guides', link: '/guides/', activeMatch: '/guides/' },
      { text: 'Contentia docs', link: contentiaDocs, target: '_self', noIcon: true },
      { text: 'Contributing', link: '/contributing/', activeMatch: '/contributing/' },
    ],
    sidebar: [
      { text: 'Introduction', link: '/' },
      {
        text: 'Guides',
        items: [
          { text: 'Overview', link: '/guides/' },
          { text: 'The decap-cms Fork', link: '/guides/fork' },
          { text: 'Quickstart: FileSystem + Decap', link: '/guides/quickstart-fs' },
          { text: 'Local Mode Dev Editing', link: '/guides/local-mode' },
          { text: 'Standalone Worker', link: '/guides/standalone-worker' },
          { text: 'Serving the Admin Shell', link: '/guides/admin-shell' },
          { text: 'Authentication', link: '/guides/auth' },
          { text: 'Widgets & Editor Components', link: '/guides/widgets-and-editors' },
          { text: 'AI Assistant', link: '/guides/ai-assistant' },
          { text: 'Git Gateway', link: '/guides/git-gateway' },
          { text: 'Framework Setup Notes', link: '/guides/frameworks' },
        ],
      },
      {
        text: 'Content API (Contentia)',
        items: [
          { text: 'Getting Started', link: `${contentiaDocs}guides/getting-started`, target: '_self' },
          { text: 'Adapters', link: `${contentiaDocs}adapters/`, target: '_self' },
          { text: 'Concepts', link: `${contentiaDocs}concepts/`, target: '_self' },
          { text: 'Reference', link: `${contentiaDocs}reference/`, target: '_self' },
        ],
      },
      {
        text: 'Contributing',
        items: [
          { text: 'Overview', link: '/contributing/' },
          { text: 'Local Setup', link: '/contributing/local-setup' },
          { text: 'Inner Loop', link: '/contributing/inner-loop' },
          { text: 'Landing a PR', link: '/contributing/landing-a-pr' },
          { text: 'House Style', link: '/contributing/house-style' },
          { text: 'Starter Templates', link: '/contributing/starters' },
        ],
      },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/laikacms/laikacms' }],
    search: { provider: 'local' },
    editLink: {
      pattern: 'https://github.com/laikacms/laikacms/edit/develop/docs/:path',
      text: 'Edit this page on GitHub',
    },
    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © Laika contributors',
    },
  },
});
