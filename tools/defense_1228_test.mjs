// 2026-12-28 방어 점검: node tools/defense_1228_test.mjs
import fs from 'node:fs';
import JSZip from 'jszip';
import { initEngine, HwpDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize } from '../src/structure.js';
import { buildErrata } from '../src/errata.js';
import { JOURNALS } from '../src/journals.js';
import { scanSection } from '../src/objects.js';
import { makeDocxRes, drawingXml } from '../src/docxobj.js';
import { stripImageMeta, stripBinsMeta } from '../src/imgmeta.js';
import { flattenBins } from '../src/pngflat.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('  ✗', msg); } };
const timed = async (fn) => { const t = performance.now(); let r, err = null; try { r = await fn(); } catch (e) { err = e; } return { r, err, ms: performance.now() - t }; };
const zipOf = async (files) => { const z = new JSZip(); for (const [k, v] of Object.entries(files)) z.file(k, v); return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }); };
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const docx = (body, ns = W) => zipOf({ 'word/document.xml': `<w:document ${ns}><w:body>${body}</w:body></w:document>` });
const P = (t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`;

// 닫히지 않은 여는 표지 반복 — 빨리 거부
for (const tok of ['<!--', '<?', '<![CDATA[']) {
  const t = await timed(async () => parseManuscript('a.docx', await docx(P('가') + tok.repeat(500000))));
  ok(t.err && /비정상/.test(t.err.message) && t.ms < 10000, `닫히지 않은 ${tok} 거부 (${Math.round(t.ms)} ms)`);
}
// 주석을 지우면 새로 생기는 여는 표지도 거부
for (const tok of ['<!<!---->--', '<<!---->?', '<!<!---->[CDATA[']) {
  const t = await timed(async () => parseManuscript('a.docx', await docx(P('가') + tok.repeat(200000))));
  ok(t.err && /비정상/.test(t.err.message) && t.ms < 10000, `쪼갠 ${tok} 거부 (${Math.round(t.ms)} ms)`);
}
{ const t = await timed(async () => parseManuscript('a.docx', await docx(`<!-- <![CDATA[ <? --> <![CDATA[<!--]]>${P('가')}`)));
  ok(!t.err && t.r.paragraphs[0].text === '가', `닫힌 주석 안의 표지는 그대로 읽음 ${t.err?.message || ''}`); }
{ const t = await timed(async () => parseManuscript('a.docx', await docx('<x:p><x:r><x:t>가</x:t></x:r></x:p>' + '<a '.repeat(200000), 'xmlns:x="http://schemas.openxmlformats.org/wordprocessingml/2006/main"')));
  ok(t.ms < 10000, `다른 접두사 문서의 짝 없는 태그 (${Math.round(t.ms)} ms)`); }

// 확장자를 바꾼 HWPX도 사전 검사
{ const long = await zipOf({ 'Contents/section0.xml': `<hp:p><hp:run><hp:t>${'가'.repeat(200001)}</hp:t></hp:run></hp:p>` });
  for (const n of ['a.hwpx', 'a.hwp', 'a.hml']) { const t = await timed(() => parseManuscript(n, long)); ok(t.err && /자가 넘는/.test(t.err.message), `${n}: 긴 문단 사전 거부 (${t.err?.message.slice(0, 40)})`); }
  const bad = Uint8Array.from([0x50, 0x4b, 3, 4, 1, 2, 3, 4, 5, 6, 7, 8]);
  const t = await timed(() => parseManuscript('a.hwp', bad)); ok(t.err && /압축 구조/.test(t.err.message), '읽지 못하는 압축 파일은 엔진에 넘기지 않음');
  const u = await timed(async () => parseManuscript('a.hwpx', await zipOf({ 'Contents/section0.xml': '<hp:p>' + '<hp:t>'.repeat(300000) }))); ok(u.ms < 15000, `닫히지 않은 <hp:t> (${Math.round(u.ms)} ms)`);
  const tpl = fs.readFileSync(new URL('../templates/' + fs.readdirSync(new URL('../templates/', import.meta.url)).find((f) => f.endsWith('.hwp')), import.meta.url));
  const d = new HwpDocument(tpl); const hx = d.exportHwpx(); d.free();
  for (const n of ['a.hwpx', 'a.hwp']) { const r = await timed(() => parseManuscript(n, hx)); ok(!r.err, `${n}: 보통 HWPX는 그대로 열림 ${r.err?.message || ''}`); } }

// 문단 길이 상한은 모든 형식에
for (const [n, b] of [['a.txt', new TextEncoder().encode('.'.repeat(200001))], ['a.docx', await docx(P('가'.repeat(200001)))], ['b.txt', new TextEncoder().encode('본문[^1]\n\n[^1]: ' + 'a'.repeat(200001))]]) {
  const t = await timed(() => parseManuscript(n, b)); ok(t.err && /자가 넘는/.test(t.err.message), `${n}: 긴 문단 거부`);
}

// 점만·한글만 이어진 긴 줄
{ const j = JOURNALS[0];
  for (const ch of ['.', '. ', '가']) { const t = await timed(() => recognize([{ text: ch.repeat(100000), runs: [], footnotes: [] }], j)); ok(!t.err && t.ms < 3000, `recognize ‘${ch}’ 10만 (${Math.round(t.ms)} ms)`); }
  const t = await timed(() => buildErrata(recognize([{ text: '본문', runs: [], footnotes: [{ offset: 1, text: '가'.repeat(100000) }] }], j), j)); ok(!t.err && t.ms < 8000, `정오표 긴 각주 (${Math.round(t.ms)} ms)`);
  const e = buildErrata(recognize([{ text: '본문 서울중앙지방법원 2000. 1. 1. 선고 99가합1234 판결.', runs: [], footnotes: [] }], j), j); ok(!!e, '판결 인용 처리'); }
// 목차 줄 판정은 예전 식과 같다
{ const old = (x) => /(?:[·‧⋅․…⋯.\-─_]\s*){5,}\s*\d{1,4}\s*$/.test(x) || /[가-힣A-Za-z0-9)\]>]\s*(?:[·‧⋅․…⋯.]\s*){8,}\s*(?:[ⅰ-ⅿⅠ-Ⅻ]{1,4}|[ivxIVX]{1,5})?\s*$/.test(x);
  const neu = (x) => /(?:[·‧⋅․…⋯.\-─_]\s*){5}\d{1,4}\s*$/.test(x) || /[가-힣A-Za-z0-9)\]>]\s*(?:[·‧⋅․…⋯.]\s*){8,}(?:(?:[ⅰ-ⅿⅠ-Ⅻ]{1,4}|[ivxIVX]{1,5})\s*)?$/.test(x);
  const src = fs.readFileSync(new URL('../src/structure.js', import.meta.url), 'utf8'); ok(src.includes('(?:[·‧⋅․…⋯.\\-─_]\\s*){5}\\d{1,4}'), '새 식이 소스에 있음');
  const A = ['.', '·', '…', '-', ' ', '  ', '1', '23', '가', 'a', ')', 'ⅱ', 'iv']; let seed = 7; const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n; let diff = 0;
  for (let k = 0; k < 60000; k++) { let s = ''; for (let i = rnd(22); i >= 0; i--) s += A[rnd(k % 2 ? 5 : A.length)]; if (k % 3 === 0) s = '장' + '.'.repeat(rnd(14)) + A[rnd(A.length)] + A[rnd(A.length)]; if (old(s) !== neu(s)) diff++; }
  ok(diff === 0, `목차 줄 판정 차이 ${diff}`); }

// 개체 스캔: 큰 문서에서도 선형, 결과는 같음
{ const plain = '<hp:p><hp:run><hp:t>abc</hp:t></hp:run><hp:linesegarray>' + 'x'.repeat(400) + '</hp:linesegarray></hp:p>';
  const obj = '<hp:p><hp:ctrl><hp:newNum num="1" numType="TABLE"/></hp:ctrl></hp:p><hp:p><hp:run><hp:tbl><hp:tr><hp:tc><hp:subList><hp:p><hp:run><hp:pic></hp:pic></hp:run></hp:p></hp:subList></hp:tc></hp:tr></hp:tbl><hp:pic></hp:pic></hp:run></hp:p>';
  const small = scanSection(plain + obj + plain + obj); const objs = small.flatMap((p) => p.objects);
  ok(objs.map((o) => o.tag).join() === 'tbl,pic,tbl,pic' && objs[0].pre.includes('newNum') && objs[1].pre === '', '개체·새 번호 짝');
  const t = await timed(() => scanSection(plain.repeat(20000) + obj)); ok(t.ms < 4000 && t.r.flatMap((p) => p.objects).length === 2, `문단 2만 개 (${Math.round(t.ms)} ms)`); }

// 같은 그림 반복 참조: 합계 상한, 합성은 한 번
{ const R = makeDocxRes(); const bytes = new Uint8Array(16 * 1024 * 1024); const run = '<wp:inline><wp:extent cx="1270" cy="1270"/><a:blip r:embed="r1"/></wp:inline>';
  const got = drawingXml(R, run.repeat(40), { rel: () => ({ bytes, ext: 'jpg' }) });
  ok(got.filter((g) => !g.lost).length === 16 && got.filter((g) => g.lost === 'image').length === 24, '크기×참조 수 256 MB까지');
  const png = fs.readFileSync(new URL('../node_modules/@rhwp/core/package.json', import.meta.url)); const bins = { a: { type: 'image/png', bytes: png }, b: { type: 'image/png', bytes: png } };
  await flattenBins(bins); ok(bins.a.bytes === bins.b.bytes, '같은 바이트는 같은 결과를 함께 씀'); }

// 익명 저장: 그림 정보 제거
{ const seg = (m, data) => Buffer.concat([Buffer.from([0xff, m, (data.length + 2) >> 8, (data.length + 2) & 255]), Buffer.from(data)]);
  const exif = Buffer.concat([Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x02', 'latin1'), Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0x01, 0x3b, 0, 2, 0, 0, 0, 4, 0x4b, 0x49, 0x4d, 0, 0, 0, 0, 0])]);
  const scan = Buffer.from([0x11, 0xff, 0x00, 0x22, 0xff, 0xd0, 0x33]);
  const jpg = new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from('JFIF\0')), seg(0xe1, exif), seg(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0SECRET-XMP')), seg(0xe2, Buffer.from('ICC_PROFILE\0x')), seg(0xfe, Buffer.from('SECRET-COM')), seg(0xdb, Buffer.from([1, 2, 3])), seg(0xda, Buffer.from([1, 0])), scan, Buffer.from([0xff, 0xd9]), Buffer.from('SECRET-TRAIL')]));
  const out = Buffer.from(stripImageMeta(jpg));
  ok(!/SECRET|KIM|xap/.test(out.toString('latin1')), 'JPEG 작성자 정보 제거');
  ok(out.includes('JFIF') && out.includes('ICC_PROFILE') && out.includes(scan) && out.subarray(-2).equals(Buffer.from([0xff, 0xd9])), '그림 자료는 남음');
  ok(out.includes(Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6])), '회전 값은 남김');
  const junk = Buffer.from(stripImageMeta(new Uint8Array(Buffer.concat([Buffer.from(jpg.subarray(0, 2)), seg(0xfe, Buffer.from('SECRET-COM')), Buffer.from([0]), Buffer.from(jpg.subarray(2))]))));
  ok(junk.equals(out), '조각 사이에 군더더기가 있어도 제거');
  const ch = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); return Buffer.concat([len, Buffer.from(type, 'latin1'), data, Buffer.alloc(4)]); };
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = new Uint8Array(Buffer.concat([sig, ch('IHDR', Buffer.alloc(13)), ch('tEXt', Buffer.from('Author\0SECRET')), ch('iTXt', Buffer.from('SECRET')), ch('eXIf', Buffer.from('SECRET')), ch('IDAT', Buffer.from('pixels')), ch('IEND', Buffer.alloc(0))]));
  const p = Buffer.from(stripImageMeta(png)); ok(!p.includes('SECRET') && p.equals(Buffer.concat([sig, ch('IHDR', Buffer.alloc(13)), ch('IDAT', Buffer.from('pixels')), ch('IEND', Buffer.alloc(0))])), 'PNG 글 청크 제거');
  const res = { header: 'h', bins: { a: { bytes: jpg } } }; const blocks = [{ objects: [{ res }, { res }] }, { text: 'x' }];
  const c = stripBinsMeta(blocks); ok(c[0].objects[0].res === c[0].objects[1].res && c[0].objects[0].res !== res && res.bins.a.bytes === jpg && c[1] === blocks[1], '원본 자원은 그대로'); }

// 가져온 학회의 바탕틀 역할 지정 검사
{ const src = fs.readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function sanitizeTplRoles'), src.indexOf('function sanitizeJournal'));
  const fmt = src.slice(src.indexOf('const FMT_NUM'), src.indexOf('const sanitizeTemplates'));
  const f = new Function('RESERVED_ID', 'GENERIC_FORMAT', `${fmt}\n${fn}\nreturn sanitizeTplRoles;`)(/^(__proto__|constructor|prototype)$/, null);
  const got = f({ body: { para: 6, sec: 1 }, footnote: { style: '각주' }, h1: { like: 'body' }, ref: { format: { size: 9, font: '바탕', indent: -20 } }, title: { para: -1, style: 'x'.repeat(5000), format: { font: 'x'.repeat(5000) } }, constructor: { para: 1 } });
  ok(got.title && !('para' in got.title) && !('style' in got.title) && !got.title.format.font && !Object.hasOwn(got, 'constructor') && got.body.sec === 1 && got.footnote.style === '각주' && got.ref.format.indent === -20, `역할 검사 ${JSON.stringify(got)}`);
  const canon = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
  const bad = []; for (const j of JOURNALS) if (j.template && canon(f(j.template.roles)) !== canon(j.template.roles || {})) bad.push(j.id);
  ok(!bad.length, `내장 학회의 역할 지정은 바뀌지 않음 (${bad.slice(0, 5)})`); }

console.log(`방어 점검 ${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
