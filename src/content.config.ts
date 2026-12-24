import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
const subject = z.enum(['general','social','developmental','educational','abnormal','criminal']);
const base = './src/content';
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.(md|yaml)$/, '');
const chapters = defineCollection({
  loader: glob({ pattern: '*/chapters/*.md', base, generateId }),
  schema: z.object({
    subject, order: z.number().int(), title: z.string(), titleEn: z.string(),
    level: z.enum(['入門','核心','進階']), summary: z.string(),
    keyPoints: z.array(z.string()).min(3).max(5),
    prerequisites: z.array(z.string().regex(/^[a-z]+\/\d+$/)),
    related: z.array(z.string().regex(/^[a-z]+\/\d+$/)),
    terms: z.array(z.object({ zh: z.string(), en: z.string(), def: z.string() })).min(8),
  }),
});
const studies = defineCollection({
  loader: glob({ pattern: '*/studies/*.yaml', base, generateId }),
  schema: z.object({
    subject, chapter: z.number().int(), authors: z.string(), year: z.number().int(),
    title: z.string(), venue: z.string(), doi: z.string().nullable(), url: z.string().url(),
    oneLine: z.string(), question: z.string(), method: z.string(), result: z.string(), limits: z.string(),
    evidence: z.object({
      status: z.enum(['獲支持','有爭議','重現不佳','尚未確認']), reason: z.string(),
      sources: z.array(z.object({ label: z.string(), url: z.string().url() })),
    }),
    exam: z.string(), terms: z.array(z.string()).min(1),
    difficulty: z.enum(['入門','核心','進階']), readScope: z.enum(['全文','摘要','書目']),
  }),
});
const quizzes = defineCollection({
  loader: glob({ pattern: '*/quizzes/*.yaml', base, generateId }),
  schema: z.object({
    subject, chapter: z.number().int(),
    mc: z.array(z.object({ q: z.string(), options: z.array(z.string()).length(4), answer: z.number().int().min(0).max(3), explain: z.string() })).length(8),
    essay: z.array(z.object({ q: z.string(), points: z.array(z.string()).min(3) })).length(2),
  }),
});
export const collections = { chapters, studies, quizzes };
