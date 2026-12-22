// 일괄 변환 — 같은 학회에 낼 원고 여러 편을 한 번에. 여기에는 화면과 무관한 셈(파일 이름·결과표·묶음 파일)만 둔다
import JSZip from 'jszip';
import { estimateLength, lengthCheck } from './structure.js';

export const MAX_BATCH = 50;                              // 한 번에 다루는 편 수
export const MAX_BATCH_BYTES = 400 * 1024 * 1024;         // 원고 파일 합계(기기 메모리)
export const LEVELS = { fail: '변환 못 함', must: '손볼 곳 있음', note: '확인할 곳 있음', ok: '걸린 것 없음' };

const clean = (s) => String(s || '').replace(/[\u0000-\u001f\u007f\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().normalize('NFC');   // 맥에서 온 이름은 자모가 풀려 있다
// 저장 이름(확장자 없이). 익명 원고는 원고 파일 이름 대신 목록 번호를 쓴다
export function batchName({ name, no, journal, anon }) {
  const base = anon ? '심사용원고' : (clean(String(name || '').replace(/\.[^.]+$/, '')) || '원고');
  return `${base}_${clean(journal) || '학회'}${anon ? `_${String(no).padStart(2, '0')}` : ''}`;
}
// 묶음 안에서 겹치지 않는 이름(윈도우는 대소문자를 가리지 않고, 맥은 자모를 풀어 쓴다)
export function uniqueName(base, used) {
  const key = (s) => s.normalize('NFC').toLowerCase();
  let n = base; for (let k = 2; used.has(key(n)); k++) n = `${base} (${k})`;
  used.add(key(n)); return n;
}

// 결과표 한 줄: 먼저 손볼 곳(빠짐·유실·분량·구조)과 확인할 곳(정오표·주의)을 나눈다. 글자를 옮겨 적지 않고 수와 이름만
export function reviewResult(res, m, j) {
  const must = [], note = [];
  const c = m.parsed.counts || {};
  if (c.objectsLost) must.push(`옮기지 못한 표·그림·수식 ${c.objectsLost}개 — 한글에서 직접 넣기`);
  if (res.lint?.length) must.push(`저장 파일 구조 문제 ${res.lint.length}건 — 한글에서 열리는지 확인`);
  if (res.authorLeft?.length) must.push(`이름·소속으로 보이는 곳이 남음 ${res.authorLeft.length}건`);
  const lostNow = (res.steps || []).filter((x) => x.kind === 'warn' && !/^원고 읽기:/.test(x.msg) && /옮기지 못함|손실 보고/.test(x.msg)).length;
  if (lostNow) must.push(`결과에 옮기지 못한 내용이 있음 — 원고를 열어 ‘과정’ 탭에서 보기`);
  const missing = (res.checklist || []).filter((x) => !x.ok && !x.warn && !/^분량/.test(x.text)).map((x) => x.text.replace(/\s*\(.*$/s, ''));
  if (missing.length) must.push(`찾지 못함: ${missing.join(', ')}`);
  if (!res.meta?.anon && (res.checklist || []).some((x) => x.warn)) note.push('저자·소속이 들어 있음(심사용이면 설정에서 제외)');
  const est = estimateLength(res.blocks || []);
  const lc = lengthCheck(j, est, res.pages);
  if (lc && lc.over > 0) must.push(`분량 ${lc.over.toLocaleString()}${lc.unit} 초과(규정 ${lc.max.toLocaleString()}${lc.unit})`);
  else if (lc && lc.unit === '쪽' && lc.cur > lc.max * 0.85) note.push(`쪽수가 규정(${lc.max}쪽)에 가까움 — 한글에서 쪽수 확인`);   // 한글은 미리보기보다 몇 쪽 는다
  if (res.authorOut?.length) note.push(`저자·소속 ${res.authorOut.length}줄 뺌 — ‘열기’로 확인`);
  const s = res.errata?.summary;
  if (s) {
    if (s.noRef) note.push(`참고문헌에 없는 인용 ${s.noRef}`);
    if (s.uncited) note.push(`인용되지 않은 참고문헌 ${s.uncited}`);
    if (s.formatBad || s.refFormatBad) note.push(`서지 양식 어긋남 ${(s.formatBad || 0) + (s.refFormatBad || 0)}`);
  }
  if (c.tables || c.pictures) note.push(`${[c.tables ? `표 ${c.tables}` : null, c.pictures ? `그림 ${c.pictures}` : null].filter(Boolean).join('·')} 옮김 — 자리 확인`);
  const warns = (res.steps || []).filter((x) => x.kind === 'warn' && !/^저장 파일 구조 점검|표 \d+개·그림 \d+개를 옮깁니다/.test(x.msg)).length;
  if (warns) note.push(`그 밖의 주의 ${warns}건 — ‘열기’ 뒤 ‘과정’ 탭`);
  return { level: must.length ? 'must' : note.length ? 'note' : 'ok', must, note, pages: res.pages, sheets: est.sheets, limit: lc ? `${lc.max.toLocaleString()}${lc.unit}` : '' };
}

// 결과표(CSV) — 엑셀·한셀에서 바로 열리게 BOM을 넣고, 수식으로 읽힐 수 있는 칸은 글자로 막는다
const cell = (v) => { let s = String(v ?? ''); if (/^\s*[=+\-@]/.test(s)) s = `'${s}`; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function resultCsv(rows) {
  const head = ['번호', '원고', '상태', '저장 파일', '쪽(미리보기)', '200자 원고지(매)', '규정 분량', '손볼 곳', '확인할 곳'];
  const lines = rows.map((r) => [r.no, r.name, LEVELS[r.level] || r.status || '', r.file || '', r.pages ?? '', r.sheets ?? '', r.limit || '', (r.must || []).join(' / '), (r.note || []).join(' / ')]);
  return new TextEncoder().encode('﻿' + [head, ...lines].map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n');
}

// entries: [{ name, data }] → ZIP 바이트. HWP·HWPX·DOCX는 이미 압축돼 있어 가볍게만 누른다
export async function zipFiles(entries) {
  const z = new JSZip(); for (const e of entries) z.file(e.name, e.data, { createFolders: false });
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 1 } });
}
