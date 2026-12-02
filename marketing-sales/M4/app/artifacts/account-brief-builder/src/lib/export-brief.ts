import { brand } from "@/config/brand";
import type { BriefVersion, EvidenceItem, PointSection } from "@/data/types";
import { citedIds, POINT_SECTIONS } from "./domain";

interface Opts {
  version: BriefVersion;
  accountName: string;
  meetingTitle: string;
  meetingDate: string;
  dealLine: string;
  approver: string;
  approvedAt: string;
  preparer: string;
  evidence: EvidenceItem[];
  tx: (k: string, p?: Record<string, string | number>) => string;
  lang: string;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildBriefHtml(o: Opts): string {
  const c = o.version.content;
  const ids = citedIds(c);
  const refNo = (id: string) => ids.indexOf(id) + 1;
  const refs = (eids: string[]) => (eids.length ? `<sup>${eids.map((e) => `[${refNo(e)}]`).join("")}</sup>` : "");
  const flag = (u: boolean) => (u ? ` <span class="flag">${esc(o.tx("briefs.unresolved"))}</span>` : "");
  const sec = (s: PointSection) => {
    const pts = c[s];
    return `<section><h2>${esc(o.tx(`section.${s}`))}</h2>${
      pts.length ? `<ul>${pts.map((p) => `<li>${esc(p.text)}${refs(p.evidenceIds)}${flag(p.unresolved)}</li>`).join("")}</ul>` : `<p class="muted">–</p>`
    }</section>`;
  };
  const shHtml = c.stakeholders
    .map(
      (s) =>
        `<div class="sh"><div class="shn">${esc(s.name)}${refs(s.evidenceIds)}</div><div class="muted">${esc(s.role)} · ${esc(s.priority)}</div><ol>${s.questions
          .filter(Boolean)
          .map((q) => `<li>${esc(q)}</li>`)
          .join("")}</ol></div>`,
    )
    .join("");
  const sources = ids
    .map((id) => {
      const e = o.evidence.find((x) => x.id === id);
      return `<li><b>[${refNo(id)}]</b> <code>${esc(id)}</code> ${e ? `${esc(e.system)} · ${esc(e.sourceDoc)} · ${esc(e.title)}` : esc(o.tx("common.unavailable"))}</li>`;
    })
    .join("");
  const [left, right] = [POINT_SECTIONS.slice(0, 3), POINT_SECTIONS.slice(3)];
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><title>${esc(brand.companyName)} · ${esc(o.tx("export.title"))} · ${esc(o.accountName)}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}body{font-family:'${brand.fontFamily}',system-ui,sans-serif;color:#1b2433;background:${brand.colors.background};margin:0;font-size:10.5pt;line-height:1.42}
.page{max-width:820px;margin:0 auto;background:#fffdf9;padding:30px 36px}
header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${brand.colors.primary};padding-bottom:12px}
.mark{display:inline-flex;width:34px;height:34px;border-radius:6px;background:${brand.colors.primary};color:${brand.colors.accent};font-weight:700;align-items:center;justify-content:center;margin-right:10px;font-size:12px}
.co{display:flex;align-items:center;font-weight:600;color:${brand.colors.primary}}
.rule{height:3px;background:${brand.colors.accent};width:64px;margin:12px 0 4px}
h1{font-size:19pt;margin:4px 0 2px;color:${brand.colors.primary};letter-spacing:-.01em}
h2{font-size:8.5pt;text-transform:uppercase;letter-spacing:.09em;color:${brand.colors.primary};border-bottom:1px solid #e6dfd2;padding-bottom:3px;margin:14px 0 6px}
.meta{font-size:9pt;color:#5b6576;text-align:right}
.muted{color:#6a7385;font-size:9pt}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}
ul,ol{margin:0;padding-left:16px}li{margin:2px 0}
sup{color:${brand.colors.primary};font-size:7pt;margin-left:2px}
.flag{font-size:7.5pt;border:1px solid #c0503f;color:#a23a2b;border-radius:8px;padding:0 5px;margin-left:4px}
.shs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.sh{border:1px solid #e6dfd2;border-radius:6px;padding:8px}.shn{font-weight:600}
.sh ol{font-size:9pt;margin-top:4px}
.src{font-size:8pt;color:#5b6576}code{font-size:7.5pt}
footer{margin-top:14px;border-top:1px solid #e6dfd2;padding-top:6px;font-size:8pt;color:#6a7385;display:flex;justify-content:space-between}
@media print{body{background:#fff}.page{padding:0}}
</style></head><body><div class="page">
<header><div><div class="co"><span class="mark">${esc(brand.logoInitials)}</span>${esc(brand.companyName)}</div><div class="rule"></div>
<div class="muted">${esc(o.tx("export.title"))} · v${o.version.version} · ${esc(o.tx("status.approved"))}</div>
<h1>${esc(o.accountName)}</h1><div>${esc(o.meetingTitle)} · ${esc(o.meetingDate)}</div><div class="muted">${esc(o.dealLine)}</div></div>
<div class="meta">${esc(o.tx("common.preparer"))}: ${esc(o.preparer)}<br>${esc(o.tx("export.approvedBy"))}: ${esc(o.approver)}<br>${esc(o.approvedAt)}</div></header>
<section><h2>${esc(o.tx("section.stakeholders"))}</h2><div class="shs">${shHtml || '<p class="muted">–</p>'}</div></section>
<div class="grid"><div>${left.map(sec).join("")}</div><div>${right.map(sec).join("")}</div></div>
<section class="src"><h2>${esc(o.tx("export.sources"))}</h2><ul style="list-style:none;padding:0">${sources}</ul></section>
<footer><span>${esc(brand.companyName)} · ${esc(o.tx("export.confidential"))}</span><span>${esc(brand.productName)}</span></footer>
</div></body></html>`;
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openPrintView(html: string) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => w.print(), 400);
  return true;
}
