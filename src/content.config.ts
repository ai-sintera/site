import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const requirement = z.string().regex(/^FR-0(0[1-9]|1[01])$/);

const contentSchema = z
  .object({
    title: z.string().min(1).max(120),
    description: z.string().min(1).max(300),
    owner: z.enum([
      'product maintainer',
      'architecture maintainer',
      'evaluation maintainer',
      'security maintainer',
      'site maintainer',
      'runtime maintainer',
      'integration maintainer',
      'maintainer',
    ]),
    source: z.string().min(1),
    sourceRevision: z.union([z.string().regex(/^[0-9a-f]{40}$/), z.null()]),
    status: z.enum(['draft', 'proposed', 'verified', 'published']),
    requirements: z
      .array(requirement)
      .min(1)
      .refine((items) => new Set(items).size === items.length, {
        message: 'requirements must be unique',
      }),
  })
  .strict()
  .superRefine((content, context) => {
    if (content.status === 'published' && content.sourceRevision === null) {
      context.addIssue({
        code: 'custom',
        path: ['sourceRevision'],
        message: 'published content requires an immutable source revision',
      });
    }
  });

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: contentSchema,
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: contentSchema,
});

export const collections = { docs, pages };
