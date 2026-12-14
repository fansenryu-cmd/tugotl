// 입력 방어·결과 손상 시험(2026-12-14 세 팀 검수 반영): node tools/hardening_test.mjs
// 일부러 만든 원고(압축 크기를 속인 DOCX, 짝 없는 태그, IDAT 폭탄 PNG, 범위 밖 문자 참조, 내부 자리표시자를 쓴 글, 어긋난 세로 합치기 표 …)가
// 탭을 멈추거나 결과를 조용히 깨뜨리지 않는지 본다. 시간 제한은 넉넉히(느린 PC) 잡되 제곱 시간이면 넘도록.
import fs from 'node:fs';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, buildToc, reorderSections, applyBlanks, applySubstitutions } from '../src/structure.js';
import { buildErrata } from '../src/errata.js';
import { JOURNALS } from '../src/journals.js';
import { lintHwpx } from '../src/hwpxlint.js';
import { flattenPng } from '../src/pngflat.js';
import { hwpxToDocx } from '../src/hwpx2docx.js';
import { decodeEntities, cleanXmlText } from '../src/xmlchar.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const timed = async (fn) => { const t = performance.now(); let r, err = null; try { r = await fn(); } catch (e) { err = e; } return { r, err, ms: performance.now() - t }; };

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const p = (t) => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`;
async function docx(bodyXml, { rels = '', media = {}, rawDoc = null } = {}) {
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`);
  for (const [k, v] of Object.entries(media)) z.file(k, v);
  z.file('word/document.xml', rawDoc ?? `<?xml version="1.0" encoding="UTF-8"?><w:document ${W}><w:body>${bodyXml}<w:sectPr/></w:body></w:document>`);
  return new Uint8Array(await z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }));
}
const tpl = (j) => (j.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${j.template.file}.hwp`, import.meta.url))) : null);
async function convert(parsed, id) {
  const j = JOURNALS.find((x) => x.id === id);
  let blocks = recognize(parsed.paragraphs, j); blocks = buildToc(blocks, j).blocks; blocks = reorderSections(blocks, j).blocks; blocks = applyBlanks(blocks, j).blocks;
  return buildDocument({ journal: j, templateBytes: tpl(j), blocks });
}
const sectionXml = async (hwpx) => { const z = await JSZip.loadAsync(hwpx); return (await Promise.all(Object.keys(z.files).filter((n) => /^Contents\/section\d+\.xml$/.test(n)).map((n) => z.file(n).async('string')))).join(''); };

// ── 압축 크기를 속인 DOCX: 중앙 디렉터리·지역 머리의 ‘풀린 크기’를 1 KB로 고쳐도 실제로 푼 바이트로 거부한다 ──
{
  const big = await docx('', { rawDoc: `<?xml version="1.0"?><w:document ${W}><w:body>${p('가')}${' '.repeat(60 * 1024 * 1024)}</w:body></w:document>` });
  const b = Buffer.from(big); const name = Buffer.from('word/document.xml');
  for (let i = 0; i + 46 < b.length; i++) {
    if (b.readUInt32LE(i) === 0x02014b50 && b.subarray(i + 46, i + 46 + name.length).equals(name)) b.writeUInt32LE(1024, i + 24);   // 중앙 디렉터리
    if (b.readUInt32LE(i) === 0x04034b50 && b.subarray(i + 30, i + 30 + name.length).equals(name)) b.writeUInt32LE(1024, i + 22);   // 지역 머리
  }
  const t = await timed(() => parseManuscript('폭탄.docx', new Uint8Array(b)));
  ok(t.err && /MB를 넘어|크기/.test(t.err.message), `크기를 속인 DOCX를 실제 크기로 거부(${t.err ? t.err.message.slice(0, 60) : '통과됨'})`);
}

// ── 짝 없는 < 와 닫히지 않은 태그가 많아도 금방 끝난다(제곱 시간 없음) ──
{
  const lt = await docx('', { rawDoc: `<?xml version="1.0"?><w:document ${W}><w:body>${p('가')}${'<a'.repeat(400000)}</w:body></w:document>` });
  const t1 = await timed(() => parseManuscript('짝없는꺾쇠.docx', lt));
  ok(t1.ms < 20000, `짝 없는 < 40만 개: ${Math.round(t1.ms)} ms`);
  const del = await docx(`${p('가')}${'<w:del w:id="1">'.repeat(200000)}${p('나')}`);
  const t2 = await timed(() => parseManuscript('닫힘없는삭제.docx', del));
  ok(t2.ms < 20000, `닫는 태그 없는 <w:del> 20만 개: ${Math.round(t2.ms)} ms${t2.err ? ` (거부: ${t2.err.message.slice(0, 40)})` : ''}`);
}

// ── 범위 밖 문자 참조·XML 금지 글자 ──
{
  const d = await docx(p('앞&#x110000;뒤 &#xFFFE;끝 &#38;amp; &#99999999999;'));
  const t = await timed(() => parseManuscript('문자참조.docx', d));
  const txt = t.r ? t.r.paragraphs.map((x) => x.text).join('') : '';
  ok(!t.err && /앞�뒤/.test(txt), `범위 밖 문자 참조로 멈추지 않음(${t.err ? t.err.message.slice(0, 40) : txt})`);
  ok(txt.includes('&amp;'), `&#38;amp; 는 한 번만 풀림(${txt})`);
  ok(decodeEntities('&#x1F600;&lt;') === '😀<' && cleanXmlText('a\u0001￾b\uD800c𠀀') === 'abc𠀀', '공용 글자 정리(보조평면은 남김)');
}

// ── 같은 그림을 관계 ID 여럿이 가리킴: 파일 경로마다 한 번만 푼다 · ‘../’ 경로 ──
{
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = (bytes) => { let c = 0xffffffff; for (const x of bytes) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  globalThis.__chunk = (type, data) => { const t = Buffer.from(type, 'latin1'); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, c]); };
}
const chunk = globalThis.__chunk;
const deflate = async (b) => Buffer.from(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ihdr = (w, h, depth, ct) => { const b = Buffer.alloc(13); b.writeUInt32BE(w, 0); b.writeUInt32BE(h, 4); b[8] = depth; b[9] = ct; return b; };
const rgbaPng = async () => new Uint8Array(Buffer.concat([SIG, chunk('IHDR', ihdr(1, 1, 8, 6)), chunk('IDAT', await deflate(Buffer.from([0, 255, 0, 0, 128]))), chunk('IEND', Buffer.alloc(0))]));
{
  const img = await rgbaPng(); const N = 300;
  const rels = Array.from({ length: N }, (_, i) => `<Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${i % 2 ? '../word/media/a.png' : 'media/a.png'}"/>`).join('');
  const draw = (i) => `<w:r><w:drawing><wp:inline><wp:extent cx="91440" cy="91440"/><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="rId${i}"/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  const d = await docx(`${p('그림 시험')}<w:p>${Array.from({ length: N }, (_, i) => draw(i)).join('')}</w:p>`, { rels, media: { 'word/media/a.png': img } });
  const t = await timed(() => parseManuscript('같은그림.docx', d));
  ok(!t.err && t.r.counts.pictures === N && !t.r.counts.objectsLost, `같은 그림 ${N}번 참조·‘../’ 경로 모두 읽음(그림 ${t.r?.counts.pictures}, 잃음 ${t.r?.counts.objectsLost}${t.err ? ', ' + t.err.message : ''})`);
}

// ── PNG 합성: IDAT 폭탄·IHDR 0·짧은 tRNS·잘못된 필터 ──
{
  const bomb = new Uint8Array(Buffer.concat([SIG, chunk('IHDR', ihdr(1, 1, 8, 6)), chunk('IDAT', await deflate(Buffer.alloc(64 * 1024 * 1024))), chunk('IEND', Buffer.alloc(0))]));
  const t = await timed(() => flattenPng(bomb));
  ok(t.r === bomb && t.ms < 15000, `IDAT 폭탄(1×1에 64 MB)은 그대로 두고 멈춤(${Math.round(t.ms)} ms)`);
  const zero = new Uint8Array(Buffer.concat([SIG, chunk('IHDR', ihdr(0, 5, 8, 6)), chunk('IDAT', await deflate(Buffer.alloc(4))), chunk('IEND', Buffer.alloc(0))]));
  ok(await flattenPng(zero) === zero, '폭 0 PNG는 그대로');
  const shortT = new Uint8Array(Buffer.concat([SIG, chunk('IHDR', ihdr(1, 1, 8, 0)), chunk('tRNS', Buffer.from([0])), chunk('IDAT', await deflate(Buffer.from([0, 0]))), chunk('IEND', Buffer.alloc(0))]));
  ok(await flattenPng(shortT) === shortT, '짧은 tRNS(손상)는 그대로');
  const badF = new Uint8Array(Buffer.concat([SIG, chunk('IHDR', ihdr(1, 1, 8, 6)), chunk('IDAT', await deflate(Buffer.from([9, 1, 2, 3, 4]))), chunk('IEND', Buffer.alloc(0))]));
  ok(await flattenPng(badF) === badF, '필터 번호 9(손상)는 그대로');
  ok((await flattenPng(await rgbaPng())) !== null, '정상 RGBA는 합성');
}

// ── 어긋난 세로 합치기·터무니없는 격자 값 ──
{
  const cell = (inner, pr = '') => `<w:tc><w:tcPr><w:tcW w:w="2000" w:type="dxa"/>${pr}</w:tcPr>${inner}</w:tc>`;
  const orphan = `<w:tbl><w:tblGrid><w:gridCol w:w="2000"/><w:gridCol w:w="2000"/></w:tblGrid><w:tr>${cell(p('고아이어짐'), '<w:vMerge/>')}${cell(p('옆칸'))}</w:tr><w:tr>${cell(p('아래1'))}${cell(p('아래2'))}</w:tr></w:tbl>`;
  const wide = `<w:tbl><w:tblGrid><w:gridCol w:w="auto"/></w:tblGrid><w:tr><w:trPr><w:gridBefore w:val="99999999"/><w:trHeight w:val="auto"/></w:trPr>${cell(p('큰격자'), '<w:gridSpan w:val="2147483647"/>')}</w:tr></w:tbl>`;
  const mism = `<w:tbl><w:tblGrid><w:gridCol w:w="2000"/><w:gridCol w:w="2000"/></w:tblGrid><w:tr>${cell(p('위1'), '<w:vMerge w:val="restart"/>')}${cell(p('위2'), '<w:vMerge w:val="restart"/>')}</w:tr><w:tr>${cell(p('아래넓음'), '<w:gridSpan w:val="2"/><w:vMerge/>')}</w:tr></w:tbl>`;
  const d = await docx([p('표 격자 시험'), p('1. 서론'), p('본문'), orphan, p('본문 둘'), wide, p('본문 셋'), mism, p('끝')].join(''));
  const t = await timed(() => parseManuscript('격자.docx', d));
  ok(!t.err && t.ms < 10000, `터무니없는 격자 값에 멈추지 않음(${Math.round(t.ms)} ms${t.err ? ', ' + t.err.message : ''})`);
  const xmls = t.r ? t.r.paragraphs.flatMap((x) => x.objects || []).filter((o) => o.tag === 'tbl').map((o) => o.xml) : [];
  ok(xmls.some((x) => x.includes('고아이어짐')), '위 칸 없는 이어진 칸의 글을 버리지 않음');
  ok(xmls.some((x) => x.includes('아래넓음')), '너비가 어긋난 이어진 칸의 글을 버리지 않음');
  ok(xmls.every((x) => !/NaN/.test(x)), '격자 수치에 NaN 없음');
  if (t.r) { const res = await convert(t.r, 'kfdc'); const lint = await lintHwpx(res.hwpx); ok(!lint.errors.length, `격자 시험 원고 변환 결과 구조 오류 없음${lint.errors.length ? ' — ' + lint.errors.slice(0, 2).join(' / ') : ''}`); }
}

// ── 원고 글에 내부 자리표시자: 2단 바꿈 학회에서도 글이 그대로, 변환이 멈추지 않음 ──
{
  const text = ['내부 표지 시험 원고', '홍길동', '1. 서론', '이 시스템은 @KEEP0@ 문자열과 @@COLPR@@ 그리고 <tg:colpr/> 를 보존해야 한다. paraPrIDRef="0" 도 글이다.', '2. 본론', '본문 둘째 문단입니다.'].join('\n');
  const parsed = await parseManuscript('표지.txt', new TextEncoder().encode(text));
  for (const id of ['kiid', 'ksdc', 'kfdc'].filter((x) => JOURNALS.some((j) => j.id === x))) {
    const t = await timed(() => convert(parsed, id));
    const sec = t.r ? await sectionXml(t.r.hwpx) : '';
    ok(!t.err && sec.includes('@KEEP0@') && sec.includes('@@COLPR@@') && sec.includes('&lt;tg:colpr/&gt;') && !/<tg:colpr\/>/.test(sec) && /paraPrIDRef=(?:"|&quot;)0(?:"|&quot;) 도 글이다/.test(sec), `${id}: 원고 글의 내부 표지 모양 글자를 그대로 둠${t.err ? ' — ' + t.err.message.slice(0, 60) : ''}`);
  }
}

// ── Word 저장: 보조평면 글자가 16K 경계에 걸려도 UTF-8이 깨지지 않음 ──
{
  const lines = ['보조평면 시험 원고', '홍길동', '1. 서론']; for (let k = 0; k < 60; k++) lines.push(`${'가'.repeat(k % 7)}𠀀󰡔『한자 확장』󰡕😀 ${'나다'.repeat(200)} 𠀀`);
  const parsed = await parseManuscript('보조평면.txt', new TextEncoder().encode(lines.join('\n')));
  const res = await convert(parsed, 'kfdc');
  const d = await hwpxToDocx(res.hwpx, { title: '' });
  const z = await JSZip.loadAsync(d.bytes); let good = true;
  for (const n of ['word/document.xml', 'word/footnotes.xml', 'docProps/core.xml']) { try { new TextDecoder('utf-8', { fatal: true }).decode(await z.file(n).async('uint8array')); } catch { good = false; } }
  const docXml = await z.file('word/document.xml').async('string');
  ok(good && (docXml.match(/𠀀/gu) || []).length === 120, `Word 저장 XML이 올바른 UTF-8이고 보조평면 글자를 모두 지님(${(docXml.match(/𠀀/gu) || []).length}/120)`);
  ok(/<dc:title><\/dc:title>/.test(await z.file('docProps/core.xml').async('string')), '익명화용 빈 제목이면 문서 속성 제목도 비움');
}

// ── 텍스트 원고: 같은 긴 각주를 수없이 참조·닫는 ] 없는 ‘[^’ 반복 ──
{
  const amp = `본문${'[^a]'.repeat(5000)}\n\n[^a]: ${'긴 각주 '.repeat(1000)}`;
  const t = await timed(() => parseManuscript('각주증폭.txt', new TextEncoder().encode(amp)));
  ok(t.err && /펼친 글/.test(t.err.message) && t.ms < 10000, `각주 참조 증폭을 거부(${t.err ? t.err.message.slice(0, 40) : '통과됨'}, ${Math.round(t.ms)} ms)`);
  const few = `본문[^a] 둘[^a]\n\n[^a]: 같은 각주`;
  const r = await parseManuscript('각주둘.txt', new TextEncoder().encode(few));
  ok(r.paragraphs[0].footnotes.length === 2 && r.paragraphs[0].footnotes[1].text.includes('같은 각주'), '같은 각주 두 번 참조는 두 각주로');
  const t2 = await timed(() => parseManuscript('대괄호.txt', new TextEncoder().encode('[^'.repeat(200000))));
  ok(t2.ms < 10000, `닫는 ] 없는 ‘[^’ 20만 번: ${Math.round(t2.ms)} ms`);
}

// ── 쪽수 치환: 아주 긴 숫자열도 제곱 메모리 없이 ──
{
  const j = JOURNALS.find((x) => x.footnote?.pageUnit === '쪽') || JOURNALS[0];
  const blocks = [{ role: 'body', text: '본문', runs: [], footnotes: [{ offset: 2, text: `홍길동, 『가상 책』, 가상출판, 2020, pp.${'1'.repeat(20000)}-${'2'.repeat(20000)}.` }] }];
  const t = await timed(() => applySubstitutions(blocks, j, { pageUnit: j.footnote?.pageUnit || 'keep', marks: 'keep' }));
  ok(!t.err && t.ms < 10000, `긴 쪽수 숫자열 치환(${Math.round(t.ms)} ms${t.err ? ', ' + t.err.message : ''})`);
}

// ── 정오표 검색 링크: 제목만, 제목을 못 뽑으면 링크 없음 ──
{
  const j = JOURNALS.find((x) => x.id === 'koli') || JOURNALS[0];
  const blocks = [
    { role: 'body', text: '본문 문장', runs: [], footnotes: [{ offset: 1, text: '홍길동, 「미공개 연구의 가설과 실험 결과」, 『가상학보』 3, 2026, 1쪽.' }, { offset: 2, text: '이 문장은 서지 없이 비공개 실험 내용을 길게 설명하는 각주입니다.' }] },
    { role: 'refHead', text: '참고문헌', runs: [] },
    { role: 'ref', text: '김철수, 「다른 논문」, 『다른학보』 1, 2020.', runs: [] },
  ];
  const e = buildErrata(blocks, j);
  const n1 = e.notes[0]; const n2 = e.notes[1];
  ok(n1 && n1.links && n1.links.query === '미공개 연구의 가설과 실험 결과' && !decodeURIComponent(n1.links.scholar).includes('홍길동'), `각주 검색어는 제목만(${n1?.links?.query})`);
  ok(!n2 || !n2.links, '제목을 못 뽑은 각주는 검색 링크 없음(원문을 대신 넣지 않음)');
  ok(e.refs[0] && e.refs[0].links && e.refs[0].links.query === '다른 논문', `참고문헌 검색어도 제목만(${e.refs[0]?.links?.query})`);
}

console.log(`\n입력 방어·결과 손상 시험 ${pass}/${pass + fail} 통과`);
process.exit(fail ? 1 : 0);
