// HWPX 구조 점검 시험: node tools/hwpx_lint_test.mjs
// 1) 지어낸 DOCX(세로 합치기로 한 줄이 통째로 덮인 표, 표 속 표, 칸 안 반투명 PNG)를 학회 양식 몇 곳으로 변환해 산출 HWPX에 구조 오류가 없는지
// 2) 점검기가 일부러 깨뜨린 표(칸 없는 줄·rowCnt 불일치·빈 자리·겹침)를 잡는지
// 3) 반투명 PNG가 흰 바탕 합성으로 알파 없는 PNG가 되는지(팔레트+tRNS 포함)
import fs from 'node:fs';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, buildToc, reorderSections, applyBlanks } from '../src/structure.js';
import { JOURNALS } from '../src/journals.js';
import { lintHwpx, lintSectionXml } from '../src/hwpxlint.js';
import { flattenPng } from '../src/pngflat.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };

// ── PNG 만들기(시험용) ──
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (bytes) => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.from(type, 'latin1'); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
const deflate = async (b) => Buffer.from(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
async function png(w, h, ct, pixel, extra = []) {   // pixel(x, y) → 바이트 배열(한 화소)
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ct;
  const rows = []; for (let y = 0; y < h; y++) { rows.push(0); for (let x = 0; x < w; x++) rows.push(...pixel(x, y)); }
  return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ih), ...extra, chunk('IDAT', await deflate(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))]));
}
const inflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
async function pngInfo(b) {   // { ct, first: 첫 화소 바이트들, trns }
  let i = 8; let ct = null; let trns = false; const idat = [];
  while (i < b.length) { const len = (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0; const type = String.fromCharCode(...b.subarray(i + 4, i + 8)); const d = b.subarray(i + 8, i + 8 + len); if (type === 'IHDR') ct = d[9]; if (type === 'tRNS') trns = true; if (type === 'IDAT') idat.push(d); i += 12 + len; }
  const raw = await inflate(Buffer.concat(idat)); return { ct, trns, first: [...raw.subarray(1, 5)] };
}

// ── 3) PNG 합성 ──
{
  const rgba = await png(2, 2, 6, () => [255, 0, 0, 128]);
  const f = await pngInfo(await flattenPng(rgba));
  ok(f.ct === 2 && !f.trns, `RGBA → RGB (ct ${f.ct})`);
  ok(f.first[0] === 255 && Math.abs(f.first[1] - 127) <= 1 && Math.abs(f.first[2] - 127) <= 1, `반투명 빨강이 흰 바탕과 합성(${f.first.slice(0, 3)})`);
  const clear = await pngInfo(await flattenPng(await png(1, 1, 6, () => [0, 0, 0, 0])));
  ok(clear.first.slice(0, 3).every((v) => v === 255), `완전 투명은 흰색(${clear.first.slice(0, 3)})`);
  const ga = await pngInfo(await flattenPng(await png(1, 1, 4, () => [0, 0])));
  ok(ga.ct === 0 && ga.first[0] === 255, `회색+알파 → 회색, 투명은 흰색(ct ${ga.ct}, ${ga.first[0]})`);
  const pal = await flattenPng(await png(1, 1, 3, () => [0], [chunk('PLTE', Buffer.from([0, 0, 0])), chunk('tRNS', Buffer.from([0]))]));
  const pi = await pngInfo(pal); const plte = Buffer.from(pal).indexOf('PLTE');
  ok(pi.ct === 3 && !pi.trns && pal[plte + 4] === 255, '팔레트+tRNS → 팔레트 색 흰 바탕 합성, tRNS 없음');
  const rgb = await png(1, 1, 2, () => [1, 2, 3]);
  ok(await flattenPng(rgb) === rgb, '불투명 PNG는 그대로');
  const notPng = new Uint8Array([1, 2, 3]); ok(await flattenPng(notPng) === notPng, 'PNG가 아니면 그대로');
}

// ── 2) 점검기가 깨진 표를 잡는지 ──
{
  const tc = (c, r, cs = 1, rs = 1, w = 10000) => `<hp:tc><hp:subList><hp:p/></hp:subList><hp:cellAddr colAddr="${c}" rowAddr="${r}"/><hp:cellSpan colSpan="${cs}" rowSpan="${rs}"/><hp:cellSz width="${w}" height="1000"/></hp:tc>`;
  const tbl = (rc, cc, body, w = 20000) => `<hp:tbl rowCnt="${rc}" colCnt="${cc}"><hp:sz width="${w}" height="2000"/>${body}</hp:tbl>`;
  const good = lintSectionXml(tbl(2, 2, `<hp:tr>${tc(0, 0)}${tc(1, 0, 1, 2)}</hp:tr><hp:tr>${tc(0, 1)}</hp:tr>`), { textWidth: 40000 });
  ok(!good.errors.length && !good.warnings.length, `맞는 표는 오류 없음(${good.errors.concat(good.warnings)})`);
  ok(lintSectionXml(tbl(2, 1, `<hp:tr>${tc(0, 0, 1, 2)}</hp:tr><hp:tr></hp:tr>`), { textWidth: 40000 }).errors.some((e) => /칸 없는 줄/.test(e)), '칸 없는 줄을 잡음');
  ok(lintSectionXml(tbl(3, 1, `<hp:tr>${tc(0, 0)}</hp:tr><hp:tr>${tc(0, 1)}</hp:tr>`), { textWidth: 40000 }).errors.some((e) => /rowCnt/.test(e)), 'rowCnt 불일치를 잡음');
  ok(lintSectionXml(tbl(1, 3, `<hp:tr>${tc(0, 0)}${tc(1, 0)}</hp:tr>`), { textWidth: 40000 }).errors.some((e) => /비는 자리/.test(e)), '빈 자리를 잡음');
  ok(lintSectionXml(tbl(1, 2, `<hp:tr>${tc(0, 0, 2)}${tc(1, 0)}</hp:tr>`), { textWidth: 40000 }).errors.some((e) => /겹침/.test(e)), '겹친 칸을 잡음');
  ok(lintSectionXml(tbl(1, 1, `<hp:tr>${tc(0, 0, 1, 1, 1000)}</hp:tr>`, 1000), { textWidth: 40000 }).warnings.some((e) => /6 mm/.test(e)), '6 mm 미만 칸 경고');
  ok(lintSectionXml(tbl(1, 1, `<hp:tr>${tc(0, 0, 1, 1, 50000)}</hp:tr>`, 50000), { textWidth: 40000 }).warnings.some((e) => /판면/.test(e)), '판면보다 넓은 표 경고');
  const nested = lintSectionXml(tbl(1, 1, `<hp:tr><hp:tc><hp:subList><hp:p>${tbl(1, 1, `<hp:tr>${tc(0, 0, 1, 1, 30000)}</hp:tr>`, 30000)}</hp:p></hp:subList><hp:cellAddr colAddr="0" rowAddr="0"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="20000" height="1000"/></hp:tc></hp:tr>`), { textWidth: 40000 });
  ok(!nested.errors.length && nested.warnings.some((e) => /표 속 표/.test(e)), `표 속 표: 바깥 표 오류 없음·칸보다 넓은 속 표 경고(${nested.errors})`);
}

// ── 1) 지어낸 DOCX 변환 ──
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const p = (t) => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
const cell = (inner, vm) => `<w:tc><w:tcPr><w:tcW w:w="2000" w:type="dxa"/>${vm ? `<w:vMerge${vm === 'restart' ? ' w:val="restart"' : ''}/>` : ''}</w:tcPr>${inner || '<w:p/>'}</w:tc>`;
const grid = (n) => `<w:tblGrid>${'<w:gridCol w:w="2000"/>'.repeat(n)}</w:tblGrid>`;
const borders = '<w:tblPr><w:tblBorders><w:top w:val="single"/><w:bottom w:val="single"/><w:insideH w:val="single"/><w:insideV w:val="single"/></w:tblBorders></w:tblPr>';
const drawing = '<w:r><w:drawing><wp:inline><wp:extent cx="914400" cy="914400"/><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rIdImg"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
const tblVm = `<w:tbl>${borders}${grid(3)}<w:tr>${cell(p('가'), 'restart')}${cell(p('나'), 'restart')}${cell(p('다'), 'restart')}</w:tr><w:tr>${cell('', 'continue')}${cell('', 'continue')}${cell('', 'continue')}</w:tr><w:tr>${cell(p('라'))}${cell(p('마'))}${cell(p('바'))}</w:tr></w:tbl>`;
const tblNested = `<w:tbl>${borders}${grid(2)}<w:tr>${cell(`<w:tbl>${borders}${grid(2)}<w:tr>${cell(p('안1'))}${cell(p('안2'))}</w:tr></w:tbl><w:p/>`)}${cell(p('밖'))}</w:tr></w:tbl>`;
const tblPic = `<w:tbl>${borders}${grid(1)}<w:tr>${cell(`<w:p>${drawing}</w:p>`)}</w:tr></w:tbl>`;
const body = [p('표 구조 시험 원고'), p('홍길동'), p('1. 서론'), p('본문 문단입니다. 표가 이어집니다.'), p('<표 1> 세로 합치기'), tblVm, p('본문 둘째 문단입니다.'), p('<표 2> 표 속 표'), tblNested, p('<표 3> 그림 칸'), tblPic, p('2. 결론'), p('끝 문단입니다.')].join('');
const zip = new JSZip();
zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/img.png"/></Relationships>');
zip.file('word/media/img.png', await png(4, 4, 6, (x) => [0, 0, 255, x * 60]));
zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`);
const docx = new Uint8Array(await zip.generateAsync({ type: 'uint8array' }));
const parsed = await parseManuscript('표시험.docx', docx);
const tblXml = parsed.paragraphs.flatMap((x) => x.objects || []).filter((o) => o.tag === 'tbl').map((o) => o.xml);
ok(tblXml.length === 3, `DOCX 표 3개를 읽음(${tblXml.length})`);
ok(tblXml[0] && !/<hp:tr><\/hp:tr>/.test(tblXml[0]) && /rowCnt="2"/.test(tblXml[0]), `세로 합치기로 덮인 줄을 빼고 2줄(${(/rowCnt="(\d+)"/.exec(tblXml[0] || '') || [])[1]})`);
ok(tblXml[0] && (tblXml[0].match(/rowSpan="1"/g) || []).length === 6, '덮던 칸의 세로 칸 수를 1로 다시 매김');
const tpl = (j) => (j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null);
const ids = ['kfdc', 'ksbda', 'kdrama', 'koli', 'cs4k'].filter((id) => JOURNALS.some((j) => j.id === id));
for (const id of ids) {
  const j = JOURNALS.find((x) => x.id === id);
  let blocks = recognize(parsed.paragraphs, j); blocks = buildToc(blocks, j).blocks; blocks = reorderSections(blocks, j).blocks; blocks = applyBlanks(blocks, j).blocks;
  const res = await buildDocument({ journal: j, templateBytes: tpl(j), blocks });
  const lint = await lintHwpx(res.hwpx);
  const z = await JSZip.loadAsync(res.hwpx); const secs = await Promise.all(Object.keys(z.files).filter((n) => /^Contents\/section\d+\.xml$/.test(n)).map((n) => z.file(n).async('string')));
  const outTbl = secs.join('').match(/<hp:tbl\b/g)?.length || 0;
  ok(!lint.errors.length, `${id}: 구조 오류 없음${lint.errors.length ? ' — ' + lint.errors.slice(0, 3).join(' / ') : ''}`);
  ok(outTbl >= 4, `${id}: 표 4개(속 표 포함) 이상 옮김(${outTbl})`);
  const pngs = Object.keys(z.files).filter((n) => /^BinData\/.*\.png$/i.test(n));
  const infos = await Promise.all(pngs.map(async (n) => pngInfo(await z.file(n).async('uint8array'))));
  ok(pngs.length >= 1 && infos.every((f) => f.ct !== 6 && f.ct !== 4 && !f.trns), `${id}: 칸 안 그림 PNG에 투명도 없음(${infos.map((f) => f.ct)})`);
  if (lint.warnings.length) console.log(`  · ${id} 경고: ${lint.warnings.join(' / ')}`);
}
console.log(`\nHWPX 구조 점검 ${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
