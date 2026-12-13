import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Content collections (PRD 30: src/content holds blog, guides and faq).
 * Frontmatter is validated at build time, so a post cannot ship without a
 * description, a date or a title — all of which feed SEO and the sitemap.
 */
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(60).max(180),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    /** Social card slug from public/og/; falls back to the default card. */
    image: z.string().default('blog'),
    draft: z.boolean().default(false),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().min(60).max(180),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    /** Position in the guide series, used for previous/next. */
    order: z.number().default(0),
    image: z.string().default('guides'),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog, guides };
