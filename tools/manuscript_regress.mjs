// 실제 원고 회귀 시험(로컬 전용 — 원고는 저장소에 없다): node tools/manuscript_regress.mjs [원고 파일 …]
// 인자가 없으면 tests/원고/*.hwp(x). 학회 8곳(규정형 4·바탕틀 4)으로 바꿔
//  · 표 상자에 짠 목차(‘＜목 차＞’)가 있는 원고에 목차를 또 만들지 않는지(목차 글이 결과에 한 번)
//  · 원고가 흰 글자로 숨긴 각주 번호 자리가 결과에서도 흰 글자인지
//  · 본문 글자·각주 수가 그대로인지 본다.
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, buildToc, reorderSections, applyBlanks } from '../src/structure.js';
import { JOURNALS } from '../src/journals.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
const IDS = ['klnc', 'mkliterature', 'novel', 'kll', 'interlali', 'koli', 'daejung', 'kopoetics'];
const tpl = (j) => (j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null);
let files = process.argv.slice(2);
if (!files.length) { const d = new URL('../tests/원고/', import.meta.url); files = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.hwpx?$/i.test(f)).map((f) => path.join(d.pathname.replace(/^\/(\w:)/, '$1'), f)) : []; }
if (!files.length) { console.log('원고 없음 — tests/원고 에 넣거나 인자로 주세요'); process.exit(0); }
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const norm = (s) => s.replace(/\s+/g, '');
for (const f of files) {
  const name = path.basename(f).slice(0, 24);
  const parsed = await parseManuscript(path.basename(f), new Uint8Array(fs.readFileSync(f)));
  const tocTable = parsed.paragraphs.some((p) => (p.objects || []).some((o) => o.info && o.info.toc));
  const hidden = parsed.paragraphs.reduce((a, p) => a + p.footnotes.filter((x) => x.hidden).length, 0);
  const fnIn = parsed.paragraphs.reduce((a, p) => a + p.footnotes.length, 0);
  const srcToc = (norm(parsed.paragraphs.map((p) => p.text + (p.objects || []).map((o) => o.xml.replace(/<[^>]+>/g, '')).join('')).join('')).match(/목차/g) || []).length;
  console.log(`${name}: 목차 표 ${tocTable ? '있음' : '없음'}, 숨긴 각주 번호 ${hidden}, 각주 ${fnIn}`);
  for (const id of IDS) {
    const j = JOURNALS.find((x) => x.id === id);
    let blocks = recognize(parsed.paragraphs, j); const t = buildToc(blocks, j); blocks = reorderSections(t.blocks, j).blocks; blocks = applyBlanks(blocks, j).blocks;
    const res = await buildDocument({ journal: j, templateBytes: tpl(j), blocks }); res.doc.free();
    const z = await JSZip.loadAsync(res.hwpx); const header = await z.file('Contents/header.xml').async('string'); const sec = await z.file('Contents/section0.xml').async('string');
    const white = new Set([...header.matchAll(/<hh:charPr id="(\d+)"[^>]*textColor="#FFFFFF"/gi)].map((m) => m[1]));
    const fnRuns = [...sec.matchAll(/<hp:footNote[ >]/g)].map((m) => { const rs = sec.lastIndexOf('<hp:run', m.index); return white.has(/charPrIDRef="(\d+)"/.exec(sec.slice(rs, rs + 80))[1]); });
    if (tocTable) {
      ok(!t.added, `${name} ${id}: 목차 표가 있는데 목차를 또 만듦(${t.added}항목)`);
      { const n = (norm(sec.replace(/<[^>]+>/g, '')).match(/목차/g) || []).length; ok(n <= srcToc, `${name} ${id}: 결과의 ‘목차’ 글 ${n}번 > 원고 ${srcToc}번`); }
    }
    ok(fnRuns.filter(Boolean).length === hidden, `${name} ${id}: 흰 번호 각주 ${fnRuns.filter(Boolean).length}, 원고 ${hidden}`);
    ok(fnRuns.length === fnIn, `${name} ${id}: 각주 ${fnIn} → ${fnRuns.length}`);
  }
}
console.log(`manuscript_regress: ${pass} 통과, ${fail} 실패`);
process.exit(fail ? 1 : 0);
