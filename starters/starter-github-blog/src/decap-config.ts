export const blogCollections = [
  {
    name: 'posts',
    label: 'Blog Posts',
    folder: 'posts',
    format: 'json',
    create: true,
    slug: '{{slug}}',
    sortable_fields: ['title', 'date'],
    fields: [
      { label: 'Title', name: 'title', widget: 'string' },
      { label: 'Date', name: 'date', widget: 'datetime' },
      { label: 'Description', name: 'description', widget: 'string', required: false },
      { label: 'Body', name: 'body', widget: 'richtext' },
    ],
  },
] as const;

export const decapConfig = {
  backend: { name: 'contentia', api_root: '/api/decap' },
  media_folder: 'uploads',
  public_folder: '/uploads',
  collections: blogCollections,
} as const;
