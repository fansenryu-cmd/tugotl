// v2.7.3 시험(2026-12-16 실제 투고 원고 변환에서 나온 결함): node tools/v273_test.mjs
// 1) 첫 칸이 빈 3×3 상자에 짠 ‘＜목 차＞’ 표를 목차 표로 알아본다(목차를 또 만들지 않는다)
// 2) 원고가 흰 글자로 숨긴 각주 번호 자리(hidden)는 결과에서도 흰 글자 런에 담긴다
// 3) 정오표 붉은 표시는 결과 수(stats.red)로 알리고, 표시를 뺀 블록으로 다시 만들면 붉은 글자가 없다
// 4) 바탕틀 없는 규정형 결과의 줄 나눔 한글 단위는 한글 기본(글자 = breakNonLatinWord KEEP_WORD), 바탕틀 학회는 바탕틀 그대로
import fs from 'node:fs';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, buildToc, reorderSections, applyBlanks } from '../src/structure.js';
import { buildErrata } from '../src/errata.js';
import { describeObject } from '../src/objects.js';
import { JOURNALS } from '../src/journals.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const tpl = (j) => (j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null);
const prep = (parsed, j, errata = false) => { let b = recognize(parsed.paragraphs, j); if (errata) buildErrata(b, j); b = buildToc(b, j).blocks; b = reorderSections(b, j).blocks; return applyBlanks(b, j).blocks; };
const unzip = async (hwpx) => { const z = await JSZip.loadAsync(hwpx); const names = Object.keys(z.files).filter((n) => /^Contents\/section\d+\.xml$/.test(n)); return { header: await z.file('Contents/header.xml').async('string'), sec: (await Promise.all(names.map((n) => z.file(n).async('string')))).join('') }; };
const colorOf = (header, id) => ((new RegExp(`<hh:charPr id="${id}"[^>]*textColor="([^"]*)"`).exec(header) || [])[1] || '').toUpperCase();

// ── 1) 목차 표 알아보기 ──
const cell = (t) => `<hp:tc><hp:subList><hp:p id="0"><hp:run charPrIDRef="0">${t ? `<hp:t>${t}</hp:t>` : ''}</hp:run></hp:p></hp:subList></hp:tc>`;
const tbl = (cells) => `<hp:tbl rowCnt="3" colCnt="3"><hp:sz width="1000" height="1000"/>${cells.map(cell).join('')}</hp:tbl>`;
ok(describeObject(tbl(['', '', '', '', '＜목    차＞', '', '', '', '']), 'tbl').toc === true, '첫 칸이 빈 상자 가운데의 ‘＜목 차＞’를 목차 표로');
ok(describeObject(tbl(['목차', 'Ⅰ. 서론', '', '', '', '', '', '', '']), 'tbl').toc === true, '첫 칸 ‘목차’는 전처럼 목차 표로');
ok(!describeObject(tbl(['', '구분', '내용', '1', '목차', '', '', '', '']), 'tbl').toc, '글이 있는 첫 칸이 ‘구분’이면 목차 표가 아님');
ok(!describeObject(tbl(['', '차례대로 진행', '', '', '', '', '', '', '']), 'tbl').toc, '‘차례대로 …’로 시작하는 칸은 목차 표가 아님');

// ── 2) 숨긴 각주 번호 ──
const txt = ['웹소설 장르 연구', '홍길동*', '1. 서론', '본문 문장입니다.[^2] 둘째 문장.', '참고문헌', '김철수, 「다른 논문」, 『다른학보』 1, 2020.', '', '[^1]: * 한국대학교 국어국문학과 교수', '[^2]: 김철수, 「없는 논문」, 『가상학보』 3, 2026, 1쪽.'].join('\n');
const parsed = await parseManuscript('t.txt', new TextEncoder().encode(txt));
for (const id of ['klnc', 'koli']) {
  const j = JOURNALS.find((x) => x.id === id);
  const blocks = prep(parsed, j);
  const au = blocks.find((b) => b.role === 'author');
  if (!au) { ok(false, `${id}: 저자 줄 인식`); continue; }
  au.footnotes = [{ offset: 0, ord: 0, text: '* 한국대학교 국어국문학과 교수', paras: [{ text: '* 한국대학교 국어국문학과 교수', runs: [] }], noNumber: true, hidden: true }];
  const res = await buildDocument({ journal: j, templateBytes: tpl(j), blocks }); res.doc.free();
  const { header, sec } = await unzip(res.hwpx);
  const fns = [...sec.matchAll(/<hp:footNote[ >]/g)].map((m) => { const rs = sec.lastIndexOf('<hp:run', m.index); return colorOf(header, /charPrIDRef="(\d+)"/.exec(sec.slice(rs, rs + 80))[1]); });
  ok(fns[0] === '#FFFFFF', `${id}: 숨긴 저자 각주 번호 자리는 흰 글자(${fns[0]})`);
  ok(fns.slice(1).every((c) => c !== '#FFFFFF'), `${id}: 다른 각주 번호는 흰 글자가 아님`);
  ok(/홍길동\*/.test(sec.replace(/<[^>]+>/g, '')), `${id}: 저자 글은 그대로`);
}

// ── 3) 정오표 붉은 표시 수와 붉은 표시 없는 사본 ──
{
  const j = JOURNALS.find((x) => x.id === 'koli');
  const blocks = prep(parsed, j, true);
  const res = await buildDocument({ journal: j, templateBytes: tpl(j), blocks }); res.doc.free();
  const red = res.stats.red || {};
  ok((red.paras || 0) + (red.footnotes || 0) > 0, `붉은 표시 수를 알림(참고문헌 ${red.paras}, 각주 ${red.footnotes})`);
  const redIds = (h) => new Set([...h.matchAll(/<hh:charPr id="(\d+)"[^>]*textColor="#FF0000"/gi)].map((m) => m[1]));
  const usesRed = ({ header, sec }) => { const ids = redIds(header); return [...sec.matchAll(/charPrIDRef="(\d+)"/g)].some((m) => ids.has(m[1])); };
  ok(usesRed(await unzip(res.hwpx)), '정오표 결과에는 붉은 글자가 있음');
  const plainBlocks = blocks.map((b) => { const c = { ...b }; delete c.flag; if (b.footnotes) c.footnotes = b.footnotes.map((f) => { const g = { ...f }; delete g.flag; return g; }); return c; });
  const res2 = await buildDocument({ journal: j, templateBytes: tpl(j), blocks: plainBlocks }); res2.doc.free();
  ok(!usesRed(await unzip(res2.hwpx)), '붉은 표시를 뺀 사본에는 붉은 글자가 없음');
  ok(((res2.stats.red || {}).paras || 0) + ((res2.stats.red || {}).footnotes || 0) === 0, '사본의 붉은 표시 수는 0');
}

// ── 4) 줄 나눔 한글 단위 ──
for (const [id, want] of [['klnc', 'KEEP_WORD'], ['koli', null]]) {
  const j = JOURNALS.find((x) => x.id === id); if (!j) { ok(false, `학회 ${id} 없음`); continue; }
  const res = await buildDocument({ journal: j, templateBytes: tpl(j), blocks: prep(parsed, j) }); res.doc.free();
  const { header, sec } = await unzip(res.hwpx);
  const brk = {}; for (const m of header.matchAll(/<hh:paraPr id="(\d+)"[\s\S]*?breakNonLatinWord="(\w+)"/g)) brk[m[1]] = m[2];
  const used = new Set([...sec.matchAll(/<hp:p [^>]*paraPrIDRef="(\d+)"/g)].map((m) => brk[m[1]]));
  if (want) ok(used.size === 1 && used.has(want), `${id}(규정형): 줄 나눔 한글 단위가 글자(${[...used].join(',')})`);
  else {
    // 바탕틀 학회는 바탕틀 값을 따른다 — 강제로 바꾸지 않았는지만 본다
    ok(!res.steps.some((s) => /줄 나눔 한글 단위/.test(s.msg)), `${id}(바탕틀): 줄 나눔 단위를 바꾸지 않음`);
  }
}

console.log(`v273_test: ${pass} 통과, ${fail} 실패`);
process.exit(fail ? 1 : 0);
