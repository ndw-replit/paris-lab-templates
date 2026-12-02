import { toast } from 'sonner';
import { brand } from '@/config/brand';
import { useStore } from '@/store/store';
import { useT } from '@/i18n/translations';
import { accountingCsv, accountingRows, downloadCsv, packJobs, sumTotals, jobRow, validateAccounting } from '@/lib/costing';
import type { Pack } from '@/lib/types';

export const accountingFilename = (pack: Pack) => `${brand.shortName}_${pack.site.replace(/\s+/g, '-')}_${pack.period}_accounting.csv`;

export function packTotal(pack: Pack, jobs: import('@/lib/types').Job[]) {
  const snap = pack.snapshots[pack.snapshots.length - 1];
  if (pack.status === 'approved' && snap) return snap.total;
  return sumTotals(packJobs(jobs, pack).map((j) => jobRow(j, [], 1))).total;
}

/** Exports an approved pack as accounting CSV using the saved mapping. Writes an audit entry. */
export function useExportPack() {
  const { state, logExport } = useStore();
  const { t, eur } = useT();
  return (pack: Pack) => {
    const rows = accountingRows(pack, state.jobs);
    const total = packTotal(pack, state.jobs);
    const v = validateAccounting(rows, total);
    if (!v.rowsOk || !v.totalOk) {
      toast.error(t('toast.exportBlocked'));
      return;
    }
    const name = accountingFilename(pack);
    downloadCsv(name, accountingCsv(rows, state.mapping));
    logExport(pack.id, { file: name, rows: rows.length, total: v.csvTotal });
    toast.success(t('toast.exported', { file: name }), { description: t('toast.exportedTotal', { total: eur(v.csvTotal) }) });
  };
}
