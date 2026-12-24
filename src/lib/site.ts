import { getCollection } from 'astro:content';
export const SUBJECTS = [
  { id: 'general', name: '普通心理學', en: 'General Psychology', why: '所有科目的共同基礎', before: [], books: ['Robert J. Sternberg《普通心理學》(主要課本)', 'OpenStax, Psychology 2e(免費英文課本)'] },
  { id: 'social', name: '社會心理學', en: 'Social Psychology', why: '解釋情境與他人如何影響行為', before: ['general/2','general/13'], books: ['Aronson、Wilson、Akert 等,Social Psychology'] },
  { id: 'developmental', name: '發展心理學', en: 'Developmental Psychology', why: '理解教育與犯罪成因的時間軸', before: ['general/6','general/11'], books: ['Santrock,Life-Span Development'] },
  { id: 'educational', name: '教育心理學', en: 'Educational Psychology', why: '把學習、動機與發展用在教學上', before: ['general/6','general/7','general/10','general/11'], books: ['Slavin,Educational Psychology: Theory and Practice', '張春興《教育心理學》'] },
  { id: 'abnormal', name: '變態心理學', en: 'Abnormal Psychology', why: '認識心理疾患的診斷、成因與治療', before: ['general/3','general/12','general/14','general/15'], books: ['Hooley、Nock、Butcher,Abnormal Psychology'] },
  { id: 'criminal', name: '犯罪心理學', en: 'Criminal Psychology', why: '整合前面各科來理解犯罪與司法', before: ['general/7','general/12','general/13','general/15'], books: ['Bartol & Bartol,Criminal Behavior: A Psychological Approach'] },
] as const;
export const STATUSES = ['獲支持','有爭議','重現不佳','尚未確認'] as const;
const b = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (p: string) => `${b}${p}`;
export const subjectOf = (id: string) => SUBJECTS.find((s) => s.id === id)!;
export const chapterHref = (s: string, n: number) => href(`/${s}/${n}/`);
export const studyHref = (id: string) => href(`/study/${id.replace('/studies/', '/')}/`);
export async function load() {
  const chapters = (await getCollection('chapters')).sort((a, z) => SUBJECTS.findIndex(s=>s.id===a.data.subject) - SUBJECTS.findIndex(s=>s.id===z.data.subject) || a.data.order - z.data.order);
  const studies = (await getCollection('studies')).sort((a, z) => a.data.year - z.data.year);
  const quizzes = await getCollection('quizzes');
  const ref = (r: string) => { const [s, n] = r.split('/'); const c = chapters.find(c => c.data.subject === s && c.data.order === +n); return c && { href: chapterHref(s, +n), label: `${subjectOf(s).name} ${n}・${c.data.title}` }; };
  return { chapters, studies, quizzes, ref };
}
