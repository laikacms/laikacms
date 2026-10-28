import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { collectStream, runTask } from 'contentia/compat';

import { laika } from './laika.js';

const app = new Hono();

// Decap JSON:API — forward all /api/decap/* requests to the embedded laika handler.
// c.req.raw is the Web API Request object that laika.fetch expects.
app.all('/api/decap/*', c => laika.fetch(c.req.raw));

// Blog index — list published posts via laika.documents (no extra HTTP round-trip).
app.get('/', async c => {
  const { items: records } = await collectStream(
    laika.documents.listRecords({
      pagination: { page: 1, perPage: 100 },
      folder: 'posts',
      depth: 1,
      type: 'published',
    }),
  );

  const posts = records
    .filter(r => r.type === 'published')
    .sort((a, b) => {
      if (a.updatedAt && b.updatedAt) return b.updatedAt.localeCompare(a.updatedAt);
      return b.key.localeCompare(a.key);
    });

  const items = posts
    .map(post => {
      const slug = post.key.replace(/^posts\//, '').replace(/\.[^.]+$/, '');
      const title = typeof (post.content as Record<string, unknown>)?.['title'] === 'string'
        ? (post.content as Record<string, unknown>)['title'] as string
        : slug;
      const date = post.updatedAt ? ` · <time>${new Date(post.updatedAt).toLocaleDateString()}</time>` : '';
      return `<li style="margin-bottom:1rem"><a href="/blog/${slug}">${title}</a>${date}</li>`;
    })
    .join('\n      ');

  const body = posts.length === 0
    ? '<p>No posts yet. <a href="/admin/">Open the CMS</a> to write your first post.</p>'
    : `<ul style="list-style:none;padding:0">\n      ${items}\n    </ul>`;

  return c.html(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>My Blog</title></head>
<body>
  <h1>My Blog</h1>
  ${body}
  <p><a href="/admin/">Admin →</a></p>
</body>
</html>`);
});

// Individual blog post — read a single document via laika.documents.
app.get('/blog/:slug', async c => {
  const { slug } = c.req.param();

  let post;
  try {
    post = await runTask(laika.documents.getDocument(`posts/${slug}.json`));
  } catch {
    return c.notFound();
  }

  const { title, date, description, body } = post.content as {
    title?: string,
    date?: string,
    description?: string,
    body?: string,
  };

  return c.html(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${title ?? slug}</title></head>
<body>
  <article>
    <h1>${title ?? slug}</h1>
    ${date ? `<time>${new Date(date).toLocaleDateString()}</time>` : ''}
    ${description ? `<p><em>${description}</em></p>` : ''}
    <pre style="white-space:pre-wrap;font-family:inherit">${body ?? ''}</pre>
  </article>
  <p><a href="/">← Back</a></p>
</body>
</html>`);
});

// Uploaded media — stored in content/uploads/ by the Decap assets repository.
app.use('/uploads/*', serveStatic({ root: './content' }));

// Static files from public/ — serves /admin/index.html, /admin/bundle.js, etc.
app.use('/*', serveStatic({ root: './public' }));

const PORT = Number(process.env.PORT ?? 3000);
// Seed config.yml before accepting requests so direct repo access in SSR
// routes (laika.documents.*) is safe without a prior fetch() call.
await laika.ensureReady();
serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Hono blog running at http://localhost:${info.port}`);
  console.log(`  Blog:  http://localhost:${info.port}/`);
  console.log(`  Admin: http://localhost:${info.port}/admin/`);
});
