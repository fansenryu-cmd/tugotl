// 일괄 변환 시험(2026-12-22): node tools/batch_convert_test.mjs [묶음 ZIP을 쓸 폴더] — 원고는 모두 지어낸 글
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { initEngine } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize } from '../src/structure.js';
import { JOURNALS } from '../src/journals.js';
import { convertManuscript, redCount, stripRed } from '../src/convert.js';
import { batchName, uniqueName, reviewResult, resultCsv, zipFiles, LEVELS } from '../src/batch.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const enc = (s) => new TextEncoder().encode(s);
const tpl = (j) => (j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null);

// ── 이름
ok(batchName({ name: '홍길동 논문.v2.hwp', journal: '한국문학' }) === '홍길동 논문.v2_한국문학', '확장자만 뗀 이름');
ok(!/[\\/:*?"<>|]/.test(batchName({ name: 'a:b?.docx', journal: 'A/B: C' })), '파일 이름에 못 쓰는 글자');
ok(batchName({ name: '홍길동.hwp', no: 3, journal: '한국문학', anon: true }) === '심사용원고_한국문학_03', '익명은 번호만');
{ const u = new Set(); ok(uniqueName('가', u) === '가' && uniqueName('가', u) === '가 (2)' && uniqueName('가'.normalize('NFD'), u) !== '가'.normalize('NFD'), '겹친 이름(자모 분리 포함)'); ok(uniqueName('Abc', u) === 'Abc' && uniqueName('abc', u) === 'abc (2)', '대소문자만 다른 이름'); }

// ── 결과표
{
  const s = new TextDecoder('utf-8', { ignoreBOM: true }).decode(resultCsv([{ no: 1, name: '=cmd|1.hwp', level: 'must', must: ['가, 나', '다'], note: ['"라"'], pages: 3, sheets: 12.5 }, { no: 2, name: '나.hwp', level: null, status: '변환 전' }]));
  ok(s.charCodeAt(0) === 0xFEFF, 'CSV BOM'); ok(s.includes("'=cmd|1.hwp"), '수식으로 읽힐 이름 막기'); ok(s.includes('"가, 나 / 다"') && s.includes('"""라"""'), '쉼표·따옴표'); ok(/2,나\.hwp,변환 전/.test(s), '변환 전 줄');
}

// ── 다섯 편을 한 학회로
const full = (k) => `# 가상 원고 ${k}의 제목\n\n홍길동${k}\n\n국문초록\n\n이 글은 시험하려고 지어낸 원고 ${k}의 초록이다. 내용에는 뜻이 없고 길이만 채운다.\n\n주제어: 가상, 시험, 원고, 일괄, 변환\n\n# 1. 서론\n\n원고 ${k}의 고유한 본문 문장이다.[^1] 지어낸 문장을 이어 쓴다.\n\n# 2. 결론\n\n원고 ${k}를 마친다.\n\n참고문헌\n\n김가상, 「시험 논문 ${k}」, 『가상문학』 1, 가상학회, 2020, 1-20쪽.\n\nAbstract\n\nThis is an invented abstract for manuscript ${k}, written only for testing.\n\nKeywords: test, batch, manuscript, invented, format\n\n[^1]: 김가상, 「시험 논문 ${k}」, 『가상문학』 1, 가상학회, 2020, 3쪽.\n`;
const inputs = [['원고.md', enc(full('가'))], ['원고.txt', enc(full('나'))], ['깨진 원고.hwp', new Uint8Array(4096).fill(7)], ['빠진 원고.md', enc('# 초록도 참고문헌도 없는 글\n\n# 1. 서론\n\n본문 한 줄뿐인 지어낸 원고이다.\n')], ['그림.pdf', enc('%PDF-1.4')], ['다른 원고.md', enc(full('다').replace(/김가상, 「시험 논문 다」, 『가상문학』 1, 가상학회, 2020, 3쪽/, '박없음, 「참고문헌에 없는 글」, 『없는학보』 9, 없는학회, 2011, 7쪽'))]];
const options = { cite: 'journal', reorder: true, keepSourceBlanks: false, dropAuthor: false, errata: true, toc: true };
async function runAll(j, opt) {
  const rows = [], used = new Set(), entries = []; let no = 0;
  for (const [name, bytes] of inputs) {
    no++; let m;
    try { m = { name, parsed: await parseManuscript(name, bytes) }; } catch (e) { rows.push({ no, name, level: 'fail', must: [String(e.message)] }); continue; }
    const res = await convertManuscript({ m, blocks: recognize(m.parsed.paragraphs, j), journal: j, templateBytes: tpl(j), options: opt }); res.doc.free();
    const file = `${uniqueName(batchName({ name, no, journal: j.journal, anon: !!opt.dropAuthor }), used)}.hwp`;
    rows.push({ no, name, file, res, ...reviewResult(res, m, j) }); entries.push({ name: file, data: res.hwp });
  }
  return { rows, entries };
}
const picks = [JOURNALS.find((j) => j.template && j.structure?.includes('abstractKo') && j.structure?.includes('abstractEn') && (!j.length?.max || !['단어'].includes(j.length.unit))), JOURNALS.find((j) => !j.template && j.structure?.includes('abstractKo'))];
for (const j of picks) {
  const { rows, entries } = await runAll(j, options); const by = (n) => rows.find((r) => r.name === n);
  ok(entries.length === 4 && rows.filter((r) => r.level === 'fail').length === 2, `${j.id}: 깨진 파일 둘만 실패하고 나머지는 계속`);
  ok(/지원하지 않는/.test(by('그림.pdf').must[0]) && /열 수 없습니다/.test(by('깨진 원고.hwp').must[0]), `${j.id}: 실패 까닭`);
  ok(by('원고.md').file !== by('원고.txt').file, `${j.id}: 확장자만 다른 두 원고의 저장 이름`);
  ok(by('빠진 원고.md').level === 'must' && by('빠진 원고.md').must.some((x) => /찾지 못함: .*참고문헌/.test(x)), `${j.id}: 빠진 것 — ${by('빠진 원고.md').must}`);
  ok(!by('원고.md').must.length, `${j.id}: 갖춘 원고에는 손볼 곳 없음 — ${by('원고.md').must}`);
  ok(by('다른 원고.md').note.some((x) => /참고문헌에 없는 인용 1/.test(x)) && redCount(by('다른 원고.md').res) > 0, `${j.id}: 정오표 — ${by('다른 원고.md').note}`);
  ok(stripRed(by('다른 원고.md').res.blocks).every((b) => !b.flag && (b.footnotes || []).every((f) => !f.flag)), `${j.id}: 붉은 표시 빼기`);
  // 묶음을 풀어 각 파일이 제 원고의 글인지 본다(섞임 없음)
  const zip = await zipFiles([...entries, { name: '결과표.csv', data: resultCsv(rows) }]); const z = await JSZip.loadAsync(zip);
  ok(Object.keys(z.files).length === 5, `${j.id}: 묶음 안 파일 5개`);
  for (const [n, k] of [['원고.md', '가'], ['원고.txt', '나'], ['다른 원고.md', '다']]) {
    const back = await parseManuscript('x.hwp', await z.file(by(n).file).async('uint8array')); const text = back.paragraphs.map((p) => p.text).join('\n');
    ok(text.includes(`원고 ${k}의 고유한 본문`) && !['가', '나', '다'].some((o) => o !== k && text.includes(`원고 ${o}의 고유한`)), `${j.id}: ‘${n}’의 글이 제 파일에`);
    ok(back.paragraphs.flatMap((p) => p.footnotes).length === 1, `${j.id}: ‘${n}’의 각주 1개`);
  }
  if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], `일괄_${j.id}.zip`), zip);
}
// ── 익명 원고: 파일 이름·로그에 원고 이름이 없다
{
  const { rows } = await runAll(picks[0], { ...options, dropAuthor: true }); const done = rows.filter((r) => r.file);
  ok(done.every((r) => r.file === `심사용원고_${picks[0].journal}_${String(r.no).padStart(2, '0')}.hwp`), '익명 파일 이름은 목록 번호');
  ok(done.every((r) => !r.res.logText.includes(r.name) && !r.res.logText.includes('홍길동')), '익명 로그');
  ok(done.filter((r) => /원고\.(md|txt)$/.test(r.name) && !/빠진/.test(r.name)).every((r) => !r.res.blocks.some((b) => /홍길동/.test(b.text || ''))), '저자 줄 빠짐');
}
// ── 분량 초과
{
  const j = { ...picks[0], length: { max: 1, unit: '매', text: '1매' } }; const m = { name: 'a.md', parsed: await parseManuscript('a.md', enc(full('가'))) };
  const res = await convertManuscript({ m, blocks: recognize(m.parsed.paragraphs, j), journal: j, templateBytes: tpl(j), options }); res.doc.free(); const r = reviewResult(res, m, j);
  ok(r.level === 'must' && r.must.some((x) => /분량 .*매 초과\(규정 1매\)/.test(x)), `분량 초과 — ${r.must}`);
  ok(LEVELS[r.level] === '손볼 곳 있음', '상태 이름');
}
console.log(`batch_convert_test: ${pass} 통과 / ${fail} 실패 (학회 ${picks.map((j) => j.id).join(', ')})`);
process.exit(fail ? 1 : 0);
