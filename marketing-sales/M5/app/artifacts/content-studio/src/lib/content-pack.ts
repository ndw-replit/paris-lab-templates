import { brand, type Language } from '@/config/brand';
import { TODAY } from '@/data/seed';
import type { TKey } from '@/i18n/translations';
import { fmtDate } from './format';
import { fullName, personById } from './people';
import type { Person, WorkspaceData } from './types';

type T = (k: TKey, p?: Record<string, string | number>) => string;

/** Markdown export of every approved refresh version. */
export function buildContentPack(data: WorkspaceData, lang: Language, t: T, by: Person): string {
  const out: string[] = [`# ${t('pack.title')} — ${brand.companyName}`, '', `_${t('pack.generated', { date: fmtDate(TODAY, lang), name: fullName(by) })}_`, ''];
  for (const r of data.refreshes.filter((x) => x.status === 'approved')) {
    const v = r.versions.find((x) => x.number === r.submittedVersion);
    const page = data.pages.find((p) => p.id === r.pageId);
    const dec = [...r.decisions].reverse().find((d) => d.kind === 'approve');
    if (!v || !page || !dec) continue;
    out.push('---', '', `## ${page.url} (${t(`format.${v.format}` as TKey)}, v${v.number})`, '');
    out.push(`- **${t('pack.approver')}:** ${fullName(personById(dec.by))}`, `- **${t('pack.approvedOn')}:** ${fmtDate(dec.at, lang)}`, `- **${t('pack.keyword')}:** ${v.content.keyword}`, '');
    out.push(`### ${t('ed.titleField')}`, v.content.title, '', `### ${t('ed.description')}`, v.content.description, '');
    out.push(`### ${t('ed.headings')}`, ...v.content.headings.map((h) => `- ${h}`), '', `### ${t('ed.body')}`, '', v.content.body.replace(/^(#{2,3}) /gm, '#$1 '), '');
    if (v.content.faq.length) {
      out.push(`### ${t('ed.faq')}`, '');
      for (const f of v.content.faq) out.push(`**${f.question}**`, '', f.answer, '');
    }
  }
  return out.join('\n');
}
