// Word 수식·개체 유실 알림 시험(2026-12-22 재감사 T03·T02): node tools/word_loss_test.mjs [시험용 docx를 쓸 폴더]
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, applyBlanks } from '../src/structure.js';
import { JOURNALS } from '../src/journals.js';
import { lintHwpx } from '../src/hwpxlint.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const t = (s) => `<w:r><w:t xml:space="preserve">${s}</w:t></w:r>`;
const math = '<m:oMath><m:r><w:rPr><w:rFonts w:ascii="Cambria Math"/></w:rPr><m:t>x=y+1</m:t></m:r></m:oMath>';
const ole = (id) => `<w:r><w:object><v:shape id="s"><v:imagedata r:id="rId9"/></v:shape><o:OLEObject Type="Embed" ProgID="${id}" ShapeID="s" r:id="rId10"/></w:object></w:r>`;
const p = (x) => `<w:p>${x}</w:p>`;
async function docx(body, footnotes = '') {
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>');
  z.file('word/document.xml', `<?xml version="1.0"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`);
  if (footnotes) z.file('word/footnotes.xml', `<?xml version="1.0"?><w:footnotes ${W}>${footnotes}</w:footnotes>`);
  return new Uint8Array(await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }));
}
const cell = (x) => `<w:tc><w:tcPr><w:tcW w:w="4000" w:type="dxa"/></w:tcPr>${p(x)}</w:tc>`;
const body = [
  p(t('가상 원고의 제목')), p(t('Ⅰ. 서론')),
  p(t('식은 ') + math + t(' 이다. 이 문장은 지어낸 본문으로 수식의 자리를 보기 위한 것이다.')),
  p(`<m:oMathPara>${math}${math}</m:oMathPara>`),
  p(t('옛 편집기 식 ') + ole('Equation.DSMT4') + t(' 과 엑셀 ') + ole('Excel.Sheet.12') + t(' 이 든 문단이다. 역시 지어낸 본문이다.')),
  p(t('지운 식') + `<w:del w:id="1">${math}</w:del>` + t('은 세지 않는다. 각주가 있다.') + '<w:r><w:footnoteReference w:id="2"/></w:r>'),
  `<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="4000"/><w:gridCol w:w="4000"/></w:tblGrid><w:tr>${cell(t('칸 '))}${cell(math)}</w:tr></w:tbl>`,
  p(t('마지막 문단이다.')),
].join('');
const file = await docx(body, `<w:footnote w:id="2">${p(t('각주 속 ') + math + t(' 식'))}</w:footnote>`);
if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], 'word_loss.docx'), file);
const d = await parseManuscript('수식.docx', file); const tx = d.paragraphs.map((x) => x.text);
ok(tx.some((x) => x.startsWith('식은 [수식] 이다.')), '문장 속 수식 자리에 [수식]');
ok(tx.includes('[수식][수식]'), '수식만 있는 문단: 식마다 표시 하나');
ok(tx.some((x) => x.startsWith('옛 편집기 식 [수식] 과 엑셀 [개체] 이')), 'w:object: 수식 편집기는 [수식], 그 밖은 [개체]');
ok(tx.some((x) => x.startsWith('지운 식은 세지')), '변경 추적으로 지운 수식은 표시하지 않음');
ok(d.paragraphs.some((x) => x.footnotes.some((f) => f.text === '각주 속 [수식] 식')), '각주 속 수식');
ok(JSON.stringify(d.paragraphs.find((x) => x.objects)?.objects).includes('[수식]'), '표 칸 속 수식');
ok(d.counts.equationsLost === 6 && d.counts.objectsLost === 7, `개수: 수식 6·모두 7 (${d.counts.equationsLost}·${d.counts.objectsLost})`);
ok(d.warnings.some((w) => /수식 6개는 옮기지 못해/.test(w)) && d.warnings.some((w) => /개체\(엑셀 표 등\) 1개/.test(w)), '경고 두 줄');
for (const id of ['klnc', 'koli']) {
  const j = JOURNALS.find((x) => x.id === id); let b = recognize(d.paragraphs, j);
  ok(b.find((x) => x.text === '[수식][수식]')?.role === 'body', `${id}: 수식만 있는 문단은 본문으로`);
  b = applyBlanks(b, j).blocks;
  const r = await buildDocument({ journal: j, templateBytes: j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null, blocks: b });
  const z = await JSZip.loadAsync(r.hwpx); const xml = (await Promise.all(Object.keys(z.files).filter((n) => /section\d+\.xml$/.test(n)).map((n) => z.file(n).async('string')))).join('');
  ok((xml.match(/\[수식\]/g) || []).length === 6 && xml.includes('[개체]'), `${id}: 저장 파일에 [수식] 6·[개체] 1 (${(xml.match(/\[수식\]/g) || []).length})`);
  const l = await lintHwpx(r.hwpx); ok(!l.errors.length, `${id}: 구조 오류 없음 ${l.errors.slice(0, 2)}`); r.doc?.free?.();
}
const plain = await parseManuscript('보통.docx', await docx(p(t('수식이 없는 [수식] 글'))));
ok(plain.counts.objectsLost === 0 && !plain.warnings.length && plain.paragraphs[0].text === '수식이 없는 [수식] 글', '수식 없는 원고는 그대로, 경고 없음');
console.log(`word_loss_test: ${pass} 통과, ${fail} 실패`); process.exit(fail ? 1 : 0);
