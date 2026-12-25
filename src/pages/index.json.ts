import { FIGURES } from '../figures/index.mjs';
import { load, chapterHref, studyHref, subjectOf } from '../lib/site';
export async function GET() {
  const { chapters, studies } = await load();
  return new Response(JSON.stringify([
    ...chapters.map(c => ({ k: '章節', t: c.data.title, s: `${subjectOf(c.data.subject).name}・${c.data.summary}`, u: chapterHref(c.data.subject, c.data.order), x: [c.data.titleEn, ...c.data.keyPoints, ...c.data.terms.flatMap(t => [t.zh, t.en]), c.body!.replace(/\[\[([a-z0-9-]+)\]\]/g, (_, id) => `${(FIGURES as any)[id].title} ${(FIGURES as any)[id].caption}`)].join(' ').toLowerCase() })),
    ...studies.map(s => ({ k: '研究', t: s.data.oneLine, s: `${s.data.authors}(${s.data.year})`, u: studyHref(s.id), x: [s.data.title, ...s.data.terms, s.data.question, s.data.result].join(' ').toLowerCase() })),
  ]));
}
