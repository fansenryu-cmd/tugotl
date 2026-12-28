// 원고 한 편을 학회 양식으로 바꾸는 순서 — 화면의 ‘적용’과 일괄 변환이 같은 길을 쓴다(DOM·전역 상태 없음)
import { CITE_STYLES, restyleCitations } from './cite.js';
import { buildErrata } from './errata.js';
import { buildDocument } from './engine.js';
import { lintHwpx } from './hwpxlint.js';
import { dropAuthors, leftSummary } from './anon.js';
import { stripBinsMeta } from './imgmeta.js';
import { reorderSections, buildToc, applyBlanks, applySubstitutions, checklist } from './structure.js';

export function finalizeBlocks(source, j, o, library = null) {
  const notes = []; let authorLeft = [], authorOut = [];
  let blocks = source.map((b) => ({ ...b }));
  if (o.dropAuthor) {
    // 익명화: 확실히 인식됐거나 이용자가 직접 지정한 저자·소속만 뺀다. 제목일 수 있어 남긴 줄과 본문·각주에 남은 이름·소속은 화면에 보이고 저장 전에 묻는다(anon.js)
    const d = dropAuthors(blocks); blocks = d.blocks; authorLeft = d.left; authorOut = d.out;   // 로그(notes)에는 뺀 글도 남은 글도 적지 않는다(로그도 익명이어야 한다)
    if (d.dropped) notes.push(`저자·소속 ${d.dropped}개 문단 제외(익명화) — 제목의 일부가 섞였으면 구조 표에서 역할을 고치세요`);
    notes.push('익명화: 결과 파일 이름·Word 문서 속성·로그에는 원고 파일 이름을 넣지 않음. 각주·감사의 글·그림 속 이름과 소속, 원고 파일 자체의 문서 정보는 직접 확인하세요');
    notes.push('익명화: JPEG·PNG 그림의 촬영·작성자 정보(EXIF·XMP 등)는 지움. 그 밖의 그림·OLE 개체에 든 정보는 직접 확인하세요');
    if (authorLeft.length) notes.push(`이름·소속으로 보이는 곳 ${authorLeft.length}곳이 남아 있음 — 미리보기 위의 목록을 보고 구조 표에서 역할을 고치거나 원고에서 지우세요`);
  }
  if (o.dropAuthor) blocks = blocks.map((b) => (b.objects?.length ? { ...b, objects: b.objects.map((x) => (x.xml ? { ...x, xml: x.xml.replace(/<hp:shapeComment\b[^>]*\/>|<hp:shapeComment\b[^>]*>[\s\S]*?<\/hp:shapeComment>/g, '') } : x)) } : b));   // 그림에 숨은 설명(‘원본 그림의 이름: 홍길동_그림1.jpg’)도 뺀다
  if (o.dropAuthor) blocks = stripBinsMeta(blocks);
  if (o.toc !== false) { const t = buildToc(blocks, j); if (t.added) { blocks = t.blocks; notes.push(`목차(‘${t.label}’) ${t.added}항목을 장 제목에서 생성 — 원고에 목차가 없고 학회 체재에 목차가 있음`); } }
  if (o.reorder) { const r = reorderSections(blocks, j); blocks = r.blocks; if (r.changed) notes.push(`체재 순서 재배열: ${r.from.join(' → ')} ⇒ ${r.to.join(' → ')}`); }
  let subst = []; let cite = null; let errata = null;
  if (o.cite !== 'keep') {
    const unit = j.footnote?.pageUnit || 'keep';
    const sub = applySubstitutions(blocks, j, { pageUnit: unit === 'pp.' ? 'p.' : unit, marks: 'keep' });
    blocks = sub.blocks; subst = sub.changes; if (subst.length) notes.push(`쪽수 표기 치환 ${subst.reduce((a, c) => a + (c.n || 1), 0)}곳 (${[...new Set(subst.map((c) => c.where))].join(', ')})`);
    if (o.errata) errata = buildErrata(blocks, j, { library });   // 서지 변환 앞에서 대조한다(APA는 낫표가 없어 변환 뒤에는 키를 못 뽑는다). 붉은 표시(flag)는 변환 뒤에도 남는다
    if (o.cite === 'apa' || o.cite === 'chicago') { cite = restyleCitations(blocks, o.cite); blocks = cite.blocks;
      if (errata) { errata.refs.forEach((r) => { r.text = (blocks[r.bi].text || '').trim(); }); let k = 0; for (const b of blocks) for (const f of [...(b.footnotes || [])].sort((a, c) => (a.offset ?? 0) - (c.offset ?? 0))) errata.notes[k++].text = f.text || ''; } /* 미리보기 말풍선이 변환된 글과 맞도록 */ notes.push(`서지 표기 ${CITE_STYLES.find((s) => s.id === o.cite).label} 양식으로 ${cite.converted}곳 변환${cite.unrecognized ? `, 인식 못 한 ${cite.unrecognized}곳은 원고대로` : ''}`); }
  } else notes.push('서지·쪽수 표기는 원고 그대로 둠');
  if (o.errata && !errata) errata = buildErrata(blocks, j, { library });
  if (errata) { const s = errata.summary; notes.push(`정오표: 각주 ${s.footnotes}개 중 참고문헌에 없는 인용 ${s.noRef}, 양식 어긋남 ${s.formatBad} · 참고문헌 ${s.refs}개 중 인용되지 않음 ${s.uncited}, 양식 어긋남 ${s.refFormatBad}`); }
  const bl = applyBlanks(blocks, j, { keepSourceBlanks: o.keepSourceBlanks });
  blocks = bl.blocks; if (bl.dropped) notes.push(`원고의 빈 줄 ${bl.dropped}개 제거`); if (bl.inserted) notes.push(`학회 규칙에 따른 빈 줄 ${bl.inserted}개 삽입`);
  if (j.pageBreakBefore) for (const b of blocks) if (j.pageBreakBefore.includes(b.role)) b.pageBreakBefore = true;
  return { blocks, notes, subst, cite, errata, authorLeft, authorOut };
}
// m: { name, parsed }, blocks: 역할이 정해진 문단. 결과에는 저장 전 점검(lint)·남은 이름(authorLeft)·정오표·확인 목록·로그가 붙는다. doc 은 부른 쪽이 푼다(free)
export async function convertManuscript({ m, blocks: source, journal: j, templateBytes, options, library = null }) {
  const anon = !!options.dropAuthor;
  const { blocks, notes, subst, cite, errata, authorLeft, authorOut } = finalizeBlocks(source, j, options, library);
  const res = await buildDocument({ journal: j, templateBytes, blocks });
  let lint = []; try { lint = (await lintHwpx(res.hwpx)).errors; } catch (e) { console.warn(e); lint = ['저장 파일의 구조를 점검하지 못함']; }   // 저장 전 점검: 한글이 못 열거나 표가 어긋나는 꼴
  res.steps.unshift(...(m.parsed.warnings || []).map((w) => ({ t: 0, msg: `원고 읽기: ${w}`, kind: 'warn' })));
  res.meta = { name: m.name, journalId: j.id, journal: j.journal, anon };   // 저장 이름은 이 결과를 만든 입력으로
  res.steps.unshift({ t: 0, msg: `원고 ${anon ? '(익명화 — 파일 이름 숨김)' : `‘${m.name}’`} (${m.parsed.format}) → ${j.journal} (${j.society})`, kind: 'info' });
  res.steps.push(...lint.map((x) => ({ t: res.elapsed, msg: `저장 파일 구조 점검: ${x}`, kind: 'warn' })));
  res.lint = lint; res.authorLeft = leftSummary(authorLeft); res.authorOut = authorOut;
  res.blocks = blocks; res.checklist = checklist(blocks, j).map((c) => (anon && c.warn && /^익명화 확인/.test(c.text) ? { ...c, text: '익명화 확인: 저자로 보이는 줄이 남아 있음 — 결과 위의 목록을 보세요' } : c));   // 확인 목록은 로그에도 들어가므로 이름을 적지 않는다
  res.notes = notes; res.subst = subst; res.cite = cite; res.errata = errata;
  const roles = {}; for (const b of blocks) if (b.role !== 'blank' && b.role !== 'skip') roles[b.role] = (roles[b.role] || 0) + 1; res.stats = { ...(res.stats || {}), roles };
  res.logText = [`투고틀 변환 로그 — ${new Date().toLocaleString('ko-KR')}`, ...notes.map((n) => `· ${n}`), ...res.steps.map((s) => `[${String(s.t).padStart(5)} ms] ${s.kind === 'warn' ? '△ ' : ''}${s.msg}`), '', '투고 전 확인:', ...res.checklist.map((c) => `${c.ok ? '●' : (c.warn ? '▲' : '○')} ${c.text}`)].join('\n');
  return res;
}
// 정오표 붉은 표시: 산출물 글자색으로 들어가므로 저장 파일에도 남는다 — 수를 알리고, 붉은 표시를 뺀 사본으로도 저장할 수 있게 한다
export const redCount = (r) => ((r && r.stats && r.stats.red) ? (r.stats.red.paras || 0) + (r.stats.red.footnotes || 0) : 0);
export const redText = (r) => { const x = (r && r.stats && r.stats.red) || {}; return `붉은 글자 ${redCount(r)}곳${x.paras && x.footnotes ? `(참고문헌 ${x.paras} · 각주 ${x.footnotes})` : x.paras ? '(참고문헌)' : '(각주)'}`; };
export const stripRed = (blocks) => blocks.map((b) => { const c = { ...b }; delete c.flag; if (b.footnotes) c.footnotes = b.footnotes.map((f) => { const g = { ...f }; delete g.flag; return g; }); return c; });
