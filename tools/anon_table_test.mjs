// 익명화에 남는 이름·소속(2026-12-22)과 칸 수가 들쑥날쑥한 Word 표 시험: node tools/anon_table_test.mjs [시험용 docx를 쓸 폴더]
// 원고는 모두 지어낸 것이다
import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { initEngine, buildDocument } from '../src/engine.js';
import { parseManuscript } from '../src/parse.js';
import { recognize, applyBlanks } from '../src/structure.js';
import { dropAuthors, leftSummary } from '../src/anon.js';
import { finalizeBlocks, convertManuscript } from '../src/convert.js';
import { JOURNALS } from '../src/journals.js';
import { lintHwpx } from '../src/hwpxlint.js';

await initEngine(fs.readFileSync(new URL('../node_modules/@rhwp/core/rhwp_bg.wasm', import.meta.url)));
let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };
const j = JOURNALS.find((x) => x.id === 'klnc');

// ── 1. 익명화
const long = '이 문단은 시험을 위해 지어낸 본문이다. 소설의 서술자는 여러 겹의 목소리를 지니며, 그 목소리는 장면마다 다른 거리에서 들려온다. 여기서는 그 거리의 변화를 살피고 뜻을 헤아린다. 대학 교수의 역할도 잠깐 언급한다.';
const para = (text, footnotes = []) => ({ text, runs: [{ text }], footnotes });
const run = (lines) => { const b = recognize(lines.map((x) => (typeof x === 'string' ? para(x) : x)), j); const d = dropAuthors(b); return { b, d, kept: d.blocks.filter((x) => x.role !== 'skip' && x.role !== 'blank').map((x) => x.text), left: leftSummary(d.left) }; };
const tail = ['Ⅰ. 서론', long, 'Ⅱ. 결론', long, '참고문헌', '나가상, 「지어낸 논문」, 『가상학보』 3, 가상학회, 2019, 1-20쪽.'];
{
  const r = run(['가상 소설의 서술 거리', '홍길동', '한국대학교 국어국문학과 교수', ...tail, 'Narrative Distance in an Imaginary Novel', 'Hong, Gildong (Hankuk University)', 'Abstract', 'This paper is an invented abstract for a test and it says nothing about any real work.']);
  ok(!r.kept.some((t) => /홍길동|한국대학교|Hong|Hankuk/.test(t)), '감사에서 나온 두 자리(이름 뒤 소속·참고문헌 뒤 영문 저자)가 빠짐');
  ok(r.d.dropped === 3 && !r.left.length, `뺀 문단 3, 남은 줄 없음 (${r.d.dropped}, ${r.left.length})`);
  ok(r.kept.includes('가상 소설의 서술 거리') && r.kept.includes('Narrative Distance in an Imaginary Novel') && r.kept.length === r.b.filter((x) => x.role !== 'blank').length - 3, '제목·본문은 그대로');
}
{
  const r = run(['가상 소설의 서술 거리', '홍길동', '한국대학교', ...tail, 'Narrative Distance', 'Hong Gildong', 'Hankuk National University', 'Abstract', 'This is an invented abstract.']);
  ok(!r.kept.some((t) => /홍길동|Hong|Hankuk/.test(t)), '영문 이름과 소속이 두 줄로 나뉜 꼴도 빠짐');
}
{
  const a = run(['가상 소설의 서술 거리', '홍길동', ...tail, 'Hong Gildong', 'Hankuk University', 'Abstract', 'This is an invented abstract.']);
  const b = run(['가상 소설의 서술 거리', '홍길동', ...tail, 'A Study of Distance', 'Hong Gildong and Kim Gasang', 'Abstract', 'This is an invented abstract.']);
  ok(a.left.some((x) => x.includes('Hong Gildong')) && b.left.some((x) => x.includes('Kim Gasang')) && b.left.length === 1, '제목으로 잡힌 영문 이름 줄도 알림');
}
{ // 제목 둘째 줄일 수 있는 줄은 빼지 않고 알린다
  const r = run(['가상 소설의', '서술 거리', '홍길동', '한국대학교 교수', ...tail, 'Narrative Distance and', 'Modern Fiction', 'Hong Gildong', 'Abstract', 'This is an invented abstract.']);
  ok(r.kept.includes('Modern Fiction') && !r.kept.includes('Hong Gildong') && r.left.some((x) => x.includes('Modern Fiction')), '두 낱말 영문 제목 줄은 남기고 알림');
}
{
  const r = run(['가상 소설의 서술 거리', '홍길동', '한국대학교 교수 제도의 역사를 다룬 글이다.', ...tail]);
  ok(r.kept.includes('한국대학교 교수 제도의 역사를 다룬 글이다.'), '이름 뒤라도 문장으로 끝나는 줄은 빼지 않음');
}
{
  const r = run(['가상 소설의', '서술거리', '홍길동(한국대학교)', ...tail, 'Narrative Distance and', 'Modern Fiction', 'Hong, Gildong (Hankuk University)', 'Abstract', 'This is an invented abstract.']);
  ok(r.kept.includes('서술거리') && r.kept.includes('Modern Fiction') && r.d.dropped === 2 && r.left.length === 2, `소속이 괄호로 붙은 이름 앞의 제목 줄은 남기고 알림 (${r.d.dropped}, ${r.left.length})`);
}
{ // 각주·본문·참고문헌·표에 남은 것
  const r = run([para('가상 소설의 서술 거리', [{ text: '* 한국대학교 국어국문학과 교수', offset: 3 }]), '홍길동', 'Ⅰ. 서론', para(long, [{ text: '홍길동, 「지어낸 앞 논문」, 『가상학보』 2, 2018, 3쪽.', offset: 5 }, { text: '이 점은 대학 교수들의 증언에서도 확인된다.', offset: 9 }]), '교신저자: 김가상, someone@example.com',
    { ...para(''), objects: [{ xml: '<hp:tbl><hp:p><hp:run><hp:t>한국대학교 교육학과 강사</hp:t></hp:run></hp:p></hp:tbl>', info: {} }] }, long, '참고문헌', '홍길동, 「지어낸 앞 논문」, 『가상학보』 2, 가상학회, 2018, 1-20쪽.', '나가상, 『지어낸 책』, 한국대학교 출판부, 2019.']);
  const has = (re) => r.left.some((x) => re.test(x));
  ok(has(/^각주: \* 한국대학교 국어국문학과 교수/), '제목 각주의 소속'); ok(has(/^본문: 교신저자.*전자우편/), '본문의 전자우편'); ok(has(/^표: 한국대학교 교육학과 강사/), '표 안 소속');
  ok(has(/^각주·참고문헌 2곳에 뺀 저자와 같은 이름/), `자기 인용은 수로 묶음 (${r.left.at(-1)})`); ok(r.left.length === 4, `그 밖에는 걸리지 않음 (${r.left.length})`);
}
{
  const r = run(['초등학교 교사의 수업 전문성', '홍길동', 'Ⅰ. 대학 교수', long, '1. 대학원생 교사', long, '참고문헌', '나가상, 『대학 교수』, 한국대학교출판부, 2019.']);
  ok(!r.left.length, `제목·장 제목·참고문헌의 ‘교사·교수’는 걸리지 않음 (${r.left.join(' / ')})`);
}
{ // 공개 전 감사(12-22): 소속이 아닌 줄을 지우면 안 된다
  for (const line of ['University Students in Colonial Fiction', 'A Study on College Novels of the 1930s', '대학 교육의 위기와 문학', '식민지 대학과 박사 지식인', '대학 사회의 풍경', 'The Institute Novel and Its Readers', 'University of the People in Modern Fiction', '식민지시대 대학과 교수', '경성제국대학 학생', 'Research Background']) {
    const r = run(['가상 소설의 서술 거리', '홍길동', line, ...tail]);
    ok(r.kept.includes(line), `소속이 아닌 줄은 남김: ${line}`);
  }
  for (const line of ['한국대학교', '한국대학교 국어국문학과', '한국대 국문과 강사', '(한국대학교 국어국문학과 박사과정 수료)', '한국대학교 인문학연구소 연구교수, hong@example.com', 'Hankuk University', 'Professor, Dept. of Korean Literature, Hankuk University', 'Hankuk National University, Lecturer', 'Hankuk University of Foreign Studies', 'Korea National University of Education', 'Jane Doe (Seoul National University)', '1Department of English, Hankuk University', 'Dept. of Korean Literature, Hankuk University', 'Hong Gildong, Hankuk University', 'University of Seoul', '한국대학교 국어교육과']) {
    const r = run(['가상 소설의 서술 거리', '홍길동', line, ...tail]);
    ok(!r.kept.includes(line) && r.d.out.includes(line), `소속 줄은 빼고 뺀 줄 목록에: ${line}`);
  }
}
{ const r = run(['가상 소설의 서술 거리', '홍길동', '가상고등학교 교사', ...tail]); ok(r.left.some((x) => x.includes('가상고등학교 교사')), '소속으로 인식되지 않은 짧은 줄은 알림'); }
{ // 국문 제목·이름·영문 제목·이름의 네 가지 차례
  const en = 'Narrative Distance in an Imaginary Novel';
  for (const head of [['가상 소설의 서술 거리', '홍길동', en, 'Hong Gildong'], ['가상 소설의 서술 거리', en, '홍길동', 'Hong Gildong'], ['가상 소설의 서술 거리', en, 'Hong Gildong', '홍길동'], ['가상 소설의 서술 거리', '홍길동', '한국대학교', en, 'Hong, Gildong']]) {
    const r = run([...head, ...tail]); const name = head.find((x) => /Hong/.test(x));
    ok(r.kept.includes(en) && (!r.kept.includes(name) || r.left.some((x) => x.includes(name))), `앞부분 영문 이름은 빠지거나 알림 (${head.join(' / ')} → ${r.left.join(' / ')})`);
    ok(!r.kept.includes('홍길동'), '국문 이름은 빠짐');
  }
  const r = run(['가상 소설의 서술 거리', '홍길동', ...tail, 'Abstract', en, 'HONG Gildong', 'Hankuk Univ.', 'This paper is an invented abstract for a test, and it says nothing about any real work. It is long enough to be a paragraph of its own.']);
  for (const n of ['HONG Gildong', 'Hankuk Univ.']) ok(!r.kept.includes(n) || r.left.some((x) => x.includes(n)), `Abstract 아래 ${n}: 빠지거나 알림`);
  ok(!r.left.some((x) => x.includes(en) || x.includes('invented abstract')), '영문 제목·초록은 걸리지 않음');
}
{ // 익명이 아닐 때 영문 소속은 제목 아래 그대로(본문으로 밀리지 않음)
  for (const line of ['Hankuk University of Foreign Studies', 'Jane Doe (Seoul National University)', '1Department of English, Hankuk University', 'Dept. of Korean Literature, Hankuk University']) ok(recognize(['가상 소설의 서술 거리', '홍길동', line, ...tail].map((x) => para(x)), j)[2].role === 'affiliation', `보통 변환의 영문 소속 역할: ${line}`);
  const b = recognize(['가상 소설의 서술 거리', '홍길동', '1. Introduction', 'Research Background', ...tail].map((x) => para(x)), j); ok(![b[2], b[3]].some((x) => /^(titleEn|authorEn)$/.test(x.role)), '장 제목과 다음 줄은 영문 제목·이름으로 옮기지 않음');
  const r = run(['가상 소설의 서술 거리', '홍길동, 이상', 'Ⅰ. 서론', long, '필자 이상', long]); ok(r.left.some((x) => /필자 이상/.test(x)), '세 글자 이름과 함께 적은 두 글자 이름');
}
{ const big = 'aB3.'.repeat(25000); const t0 = Date.now(); run(['가상 소설의 서술 거리', '홍길동', 'Ⅰ. 서론', big, long]); ok(Date.now() - t0 < 3000, `긴 글자 덩어리도 빠르게 (${Date.now() - t0} ms)`); }
{ // 두 글자 이름
  const r = run(['가상 소설의 서술 거리', '이상', 'Ⅰ. 서론', '이 장은 이상 사회를 다룬다. 이상 네 가지 까닭으로 서술자의 거리는 달라지며, 그 뜻은 장면마다 새로 헤아려야 한다. 지어낸 본문이다.', '필자: 이상', '참고문헌', '이상, 「지어낸 앞 논문」, 『가상학보』 2, 가상학회, 2018, 1-20쪽.']);
  ok(r.left.some((x) => /필자: 이상/.test(x)) && r.left.some((x) => /참고문헌 1곳/.test(x)) && r.left.length === 2, `두 글자 이름은 짧은 줄·인용 첫머리에서 알림 (${r.left.join(' / ')})`);
}
{ // 로그에 이름이 없고, 그림에 숨은 원본 파일 이름도 빠진다
  const lines = ['가상 소설의 서술 거리', '홍길동', '나가상', ...tail].map((x) => para(x)); lines.splice(4, 0, { ...para(''), objects: [{ kind: 'picture', xml: '<hp:pic><hp:shapeComment>그림입니다. 원본 그림의 이름: 홍길동_그림1.jpg</hp:shapeComment></hp:pic>', info: {} }] });
  const opt = { cite: 'keep', reorder: false, keepSourceBlanks: false, dropAuthor: true, errata: false, toc: false }; const f = finalizeBlocks(recognize(lines, j), j, opt);
  ok(!JSON.stringify(f.blocks.filter((b) => b.objects)).includes('홍길동'), '그림의 원본 파일 이름'); ok(finalizeBlocks(recognize(lines, j), j, { ...opt, dropAuthor: false }).blocks.some((b) => b.objects?.[0].xml.includes('홍길동_그림1')), '익명이 아니면 그대로');
  const m = { name: '홍길동.hwp', parsed: { format: 'HWP', warnings: [], counts: {}, paragraphs: [] } }; const r = await convertManuscript({ m, blocks: recognize(['가상 소설의 서술 거리', '홍길동', '나가상', ...tail].map((x) => para(x)), j), journal: j, templateBytes: null, options: opt }); r.doc.free();
  ok(!/홍길동/.test(r.logText) && r.authorLeft.length >= 1 && r.authorOut.length === 1, `이름이 남아도 로그에는 없음 (${r.authorLeft.length}·${r.authorOut.length})`);
}
{ const b = recognize([para('가상 소설의 서술 거리'), para('어떤 짧은 줄 하나 더'), para('Ⅰ. 서론'), para(long)], j); b[1].role = 'author'; b[1].auto = false; ok(dropAuthors(b).blocks[1].role === 'skip' && b[1].role === 'author', '이용자가 지정한 저자는 빼고, 원본 블록은 바꾸지 않음'); }

// ── 2. 들쑥날쑥한 표
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const wp = (x) => `<w:p><w:r><w:t xml:space="preserve">${x}</w:t></w:r></w:p>`;
const tc = (x, { span = 1, vm = '' } = {}) => `<w:tc><w:tcPr><w:tcW w:w="${2400 * span}" w:type="dxa"/>${span > 1 ? `<w:gridSpan w:val="${span}"/>` : ''}${vm ? `<w:vMerge${vm === 'restart' ? ' w:val="restart"' : ''}/>` : ''}</w:tcPr>${wp(x)}</w:tc>`;
const tr = (cells, pr = '') => `<w:tr>${pr ? `<w:trPr>${pr}</w:trPr>` : ''}${cells}</w:tr>`;
const B = '<w:gridBefore w:val="1"/><w:wBefore w:w="2400" w:type="dxa"/>'; const A = '<w:gridAfter w:val="1"/><w:wAfter w:w="2400" w:type="dxa"/>';
const table = (rows, n = 3) => `<w:tbl><w:tblPr><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${'<w:gridCol w:w="2400"/>'.repeat(n)}</w:tblGrid>${rows}</w:tbl>`;
const row3 = tr(tc('가') + tc('나') + tc('다'));
const CASES = {
  '정상 표': [table(row3 + row3), 6, 0], 'gridBefore': [table(row3 + tr(tc('라') + tc('마'), B)), 5, 1], 'gridAfter': [table(row3 + tr(tc('라') + tc('마'), A)), 5, 1],
  '앞뒤 모두': [table(row3 + tr(tc('라'), B + A)), 4, 2], '표시 없이 짧은 줄': [table(row3 + tr(tc('라'))), 4, 1],
  '세로 합치기와 함께': [table(tr(tc('가', { vm: 'restart' }) + tc('나') + tc('다')) + tr(tc('', { vm: 'go' }) + tc('마'), A) + tr(tc('바') + tc('사'), B)), 6, 2],
  '모든 줄이 안 쓰는 격자 열': [table(row3 + row3, 5), 6, 0], '첫 줄이 짧음': [table(tr(tc('제목', { span: 2 }), A) + row3), 4, 1],
};
const docx = async (body) => { const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/document.xml', `<?xml version="1.0"?><w:document ${W}><w:body>${body}<w:sectPr/></w:body></w:document>`); return new Uint8Array(await z.generateAsync({ type: 'uint8array' })); };
for (const [name, [t, texts, gaps]] of Object.entries(CASES)) for (const id of ['klnc', 'koli']) {
  const jj = JOURNALS.find((x) => x.id === id); const file = await docx(wp('가상 표 원고') + wp('Ⅰ. 서론') + wp(long) + t + wp(long));
  if (process.argv[2] && id === 'klnc') fs.writeFileSync(path.join(process.argv[2], `표_${name}.docx`), file);
  const d = await parseManuscript('표.docx', file); const b = applyBlanks(recognize(d.paragraphs, jj), jj).blocks;
  const r = await buildDocument({ journal: jj, templateBytes: jj.template ? new Uint8Array(fs.readFileSync(new URL(`../templates/${jj.template.file}.hwp`, import.meta.url))) : null, blocks: b });
  const l = await lintHwpx(r.hwpx); ok(!l.errors.length && l.tables >= 1, `${name} ${id}: 구조 오류 없음 ${l.errors.slice(0, 2)}`);
  if (process.argv[2] && id === 'klnc') fs.writeFileSync(path.join(process.argv[2], `표_${name}.hwpx`), r.hwpx);
  const z = await JSZip.loadAsync(r.hwpx); const xml = await z.file('Contents/section0.xml').async('string'); const tb = [...xml.matchAll(/<hp:tbl\b[\s\S]*?<\/hp:tbl>/g)].map((m) => m[0]).find((x) => /[가나다라]<\/hp:t>|제목<\/hp:t>/.test(x)) || '';
  const cells = [...tb.matchAll(/<hp:tc\b[\s\S]*?<\/hp:tc>/g)].map((m) => m[0]); const full = cells.filter((c) => /<hp:t>[^<]+<\/hp:t>/.test(c)).length;
  ok(full === texts && cells.length - full === gaps, `${name} ${id}: 글 있는 칸 ${texts}·빈 칸 ${gaps} (${full}·${cells.length - full})`);
  r.doc?.free?.();
}
console.log(`anon_table_test: ${pass} 통과, ${fail} 실패`); process.exit(fail ? 1 : 0);
