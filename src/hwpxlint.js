// 산출 HWPX 구조 점검기 — 한글에서 파일이 안 열리거나 표가 어긋나는 꼴을 저장 전에 잡는다(hangeul-gosu의 ‘HWPX가 한글에서 어긋나는 것’ 목록 참고).
// 오류(errors): 한글이 파일을 못 열거나 표를 깨뜨리는 것 — 칸 없는 <hp:tr>, rowCnt와 실제 줄 수 불일치, 칸 주소·합치기가 표 밖으로 나가거나 겹치는 것, 칸이 비는 자리.
// 경고(warnings): 열리기는 하지만 보기 나쁜 것 — 판면보다 넓은 표, 칸보다 넓은 표 속 표, 6 mm 미만 칸.
import JSZip from 'jszip';

const MM = 7200 / 25.4;          // 1 mm = 283.46 HWPUNIT
const NARROW = Math.round(6 * MM); // 6 mm
const num = (a, k) => { const m = new RegExp(`\\b${k}="(-?\\d+)"`).exec(a || ''); return m ? +m[1] : null; };

// 구역 XML 하나 → { errors, warnings }. textWidth: 판면 너비(HWPUNIT), 없으면 구역의 용지·여백에서 잰다
export function lintSectionXml(xml, opts = {}) {
  const errors = []; const warnings = [];
  let textWidth = opts.textWidth || null;
  if (!textWidth) {
    const pp = /<hp:pagePr\b([^>]*)>[\s\S]*?<hp:margin\b([^>]*)\/?>/.exec(xml);
    if (pp) textWidth = (num(pp[1], 'width') || 0) - (num(pp[2], 'left') || 0) - (num(pp[2], 'right') || 0) - (num(pp[2], 'gutter') || 0);
  }
  const tbls = []; const tcs = []; let nTbl = 0; const later = [];   // 표 속 표의 칸 너비는 바깥 칸이 닫힌 뒤에 알 수 있다
  const label = (t) => `표 ${t.no}(${t.rowCnt}×${t.colCnt}${t.depth ? `, 표 속 표` : ''})`;
  for (const m of xml.matchAll(/<(\/?)hp:(tbl|tr|tc|cellAddr|cellSpan|cellSz|sz)\b([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, selfClose] = m;
    const t = tbls[tbls.length - 1];
    if (tag === 'tbl') {
      if (!close) tbls.push({ no: ++nTbl, depth: tbls.length, rowCnt: num(attrs, 'rowCnt'), colCnt: num(attrs, 'colCnt'), width: null, rows: [], cell: tcs[tcs.length - 1] || null });
      else if (t) { check(t); tbls.pop(); }
      continue;
    }
    if (!t) continue;
    if (tag === 'sz' && t.width === null && !close) { t.width = num(attrs, 'width'); continue; }
    if (tag === 'tr') { if (!close && !selfClose) t.rows.push([]); else if (selfClose) t.rows.push([]); continue; }
    if (tag === 'tc') {
      if (!close) { const c = { tbl: t, row: t.rows.length - 1 }; if (t.rows.length) t.rows[t.rows.length - 1].push(c); tcs.push(c); }
      else tcs.pop();
      continue;
    }
    const c = tcs[tcs.length - 1]; if (!c || c.tbl !== t) continue;
    if (tag === 'cellAddr') { c.col = num(attrs, 'colAddr'); c.r = num(attrs, 'rowAddr'); }
    else if (tag === 'cellSpan') { c.cs = num(attrs, 'colSpan') || 1; c.rs = num(attrs, 'rowSpan') || 1; }
    else if (tag === 'cellSz') c.w = num(attrs, 'width');
  }
  function check(t) {
    const L = label(t);
    const empty = t.rows.map((r, i) => (r.length ? -1 : i)).filter((i) => i >= 0);
    if (empty.length) errors.push(`${L}: 칸 없는 줄 ${empty.length}개(${empty.map((i) => i + 1).join(', ')}번째) — 한글이 파일을 못 엶`);
    if (t.rowCnt !== null && t.rowCnt !== t.rows.length) errors.push(`${L}: rowCnt ${t.rowCnt} ≠ 실제 줄 ${t.rows.length}`);
    const R = t.rowCnt ?? t.rows.length; const C = t.colCnt ?? 0;
    if (R > 0 && C > 0 && R * C <= 200000) {
      const grid = new Uint8Array(R * C); let outside = 0; let overlap = 0;
      for (const row of t.rows) for (const c of row) {
        if (c.col == null || c.r == null) continue;
        for (let r = c.r; r < c.r + (c.rs || 1); r++) for (let k = c.col; k < c.col + (c.cs || 1); k++) {
          if (r < 0 || r >= R || k < 0 || k >= C) { outside++; continue; }
          if (grid[r * C + k]) overlap++; grid[r * C + k] = 1;
        }
      }
      const holes = grid.reduce((a, v) => a + (v ? 0 : 1), 0);
      if (outside) errors.push(`${L}: 칸 주소·합치기가 표 밖으로 나감(${outside}자리)`);
      if (overlap) errors.push(`${L}: 칸끼리 겹침(${overlap}자리)`);
      if (holes) errors.push(`${L}: 칸이 비는 자리 ${holes}곳(colCnt·rowCnt와 실제 칸 합 불일치)`);
    }
    const narrow = t.rows.flat().filter((c) => c.w != null && c.w > 0 && c.w < NARROW);
    if (narrow.length) warnings.push(`${L}: 6 mm 미만 칸 ${narrow.length}개(가장 좁은 ${(Math.min(...narrow.map((c) => c.w)) / MM).toFixed(1)} mm)`);
    if (!t.depth && textWidth > 0 && t.width > textWidth * 1.01 + 300) warnings.push(`${L}: 표 너비 ${(t.width / MM).toFixed(0)} mm > 판면 ${(textWidth / MM).toFixed(0)} mm`);
    if (t.depth && t.cell) later.push(() => t.cell.w > 0 && t.width > t.cell.w * 1.01 + 300 && warnings.push(`${L}: 표 속 표 너비 ${(t.width / MM).toFixed(0)} mm > 칸 ${(t.cell.w / MM).toFixed(0)} mm`));
  }
  for (const f of later) f();
  return { errors, warnings, tables: nTbl };
}

// HWPX 바이트(또는 JSZip) → { errors, warnings, tables } — 모든 구역을 본다
export async function lintHwpx(hwpx, opts = {}) {
  const zip = hwpx instanceof JSZip ? hwpx : await JSZip.loadAsync(hwpx);
  const out = { errors: [], warnings: [], tables: 0 };
  const names = Object.keys(zip.files).filter((n) => /^Contents\/section\d+\.xml$/.test(n)).sort();
  for (const n of names) {
    const r = lintSectionXml(await zip.file(n).async('string'), opts);
    const sec = names.length > 1 ? `${n.replace(/^Contents\/|\.xml$/g, '')} ` : '';
    out.errors.push(...r.errors.map((e) => sec + e)); out.warnings.push(...r.warnings.map((e) => sec + e)); out.tables += r.tables;
  }
  return out;
}
