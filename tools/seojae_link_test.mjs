// 서재 연계 시험(2026-12-20): node tools/seojae_link_test.mjs
// 1) 각주 규칙 내보내기(tools/footnote_rules.mjs): 300곳, 실제 낫표만 칸에, keep은 예시에서 읽은 단위
// 2) 서재 문헌 목록(parseLibrary)과 정오표 대조(buildErrata opts.library)
import { footnoteRules } from './footnote_rules.mjs';
import { parseLibrary, buildErrata } from '../src/errata.js';
import { JOURNALS } from '../src/journals.js';

let pass = 0; let fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗', msg); } };

// ── 1) 각주 규칙 ──
const R = footnoteRules('test');
ok(R.format === 'tugotl-footnote-rules' && R.journals.length === JOURNALS.length, `학회 ${R.journals.length}곳`);
const MARKS = new Set(['「', '｢', '『', '\u{F0854}', '<', '〈', '《', '≪', '“', '‘']);
ok(R.journals.every((j) => (!j.marks.paper || MARKS.has(j.marks.paper.open)) && (!j.marks.book || MARKS.has(j.marks.book.open))), '낫표 칸에는 실제 기호만(설명 글의 첫 글자를 넣지 않음)');
ok(R.journals.every((j) => j.marks.text && typeof j.marks.text.paper === 'string'), '원래 설명 글도 함께');
ok(R.journals.every((j) => j.pageUnit !== 'keep' ? j.pageUnitResolved === j.pageUnit : (j.pageUnitResolved === null || ['쪽', '면', 'p.', 'pp.'].includes(j.pageUnitResolved))), 'keep이 아니면 그대로, keep이면 예시에서 읽은 단위나 null');
ok(R.journals.some((j) => j.marks.book && j.marks.book.hangulPua && j.marks.book.close === '\u{F0855}'), '한양 반각 겹낫표 학회는 hangulPua로 표시');
const kl = R.journals.find((j) => j.id === 'klnc'); ok(kl && kl.marks.paper.open === '「' && kl.pageUnitResolved === 'pp.', 'klnc: 「 」·pp.');
ok(JSON.parse(JSON.stringify(R)).journals.length === JOURNALS.length, 'JSON으로 왕복');

// ── 2) 문헌 목록 읽기 ──
const good = JSON.stringify({ format: 'seojae-references', version: 1, items: [{ text: '김철수, 「웹소설 장르의 형성 연구」, 『대중서사연구』 20, 대중서사학회, 2021.' }, { text: '박영희, 『장르문학의 이해』, 가상출판사, 2019.' }, { text: '짧음' }, 'Smith, John. Genre Theory. Oxford UP, 2018.'] });
const L = parseLibrary(good);
ok(L.items.length === 3, `짧은 항목은 빼고 3건(${L.items.length})`);
ok(parseLibrary(JSON.stringify(['홍길동, 「글자열 시험」, 『학보』 1, 2020.'])).items.length === 1, '글 배열도 읽음');
for (const [bad, why] of [['{', 'JSON 아님'], [JSON.stringify({ format: 'other', items: [] }), '다른 형식'], [JSON.stringify({ x: 1 }), 'items 없음'], [JSON.stringify({ items: [1, 2] }), '읽을 문헌 없음'], ['"' + 'a'.repeat(6 * 1024 * 1024) + '"', '5 MB 넘음']]) {
  let threw = false; try { parseLibrary(bad); } catch { threw = true; } ok(threw, `거부: ${why}`);
}
const ctl = parseLibrary(JSON.stringify({ items: [{ text: '홍길동,\u0000 「제어\u0007문자」, 『학보』 1, 2020.' }] })).items[0].text; ok(!/[\u0000-\u001f]/.test(ctl), '제어 문자 제거');

// ── 3) 정오표 대조 ──
const j = JOURNALS.find((x) => x.id === 'koli');
const mk = () => [
  { role: 'body', text: '본문', footnotes: [
    { offset: 0, text: '김철수, 「웹소설 장르의 형성 연구」, 『대중서사연구』 20, 대중서사학회, 2021, 12쪽.' },
    { offset: 1, text: '이몽룡, 「없는 문헌의 연구」, 『가상학보』 3, 2020, 5쪽.' },
    { offset: 2, text: '박영희, 『장르문학의 이해』, 가상출판사, 2019, 30쪽.' }] },
  { role: 'refHead', text: '참고문헌' },
  { role: 'ref', text: '박영희, 『장르문학의 이해』, 가상출판사, 2018.' },
];
const e0 = buildErrata(mk(), j);
ok(e0.summary.library === 0 && e0.notes[0].status === 'noref', '서재 목록 없이: 김철수 인용은 참고문헌에 없음');
const e1 = buildErrata(mk(), j, { library: L.items });
ok(e1.summary.library === 3, `서재 기록 3건과 대조(${e1.summary.library})`);
ok(e1.notes[0].status === 'noref' && /서재 기록에 있음/.test(e1.notes[0].issues.join(' ')) && e1.notes[0].lib, '참고문헌에 없지만 서재에 있는 인용은 넣을 항목을 알려 줌');
ok(e1.notes[1].status === 'noref' && !/서재/.test(e1.notes[1].issues.join(' ')), '서재에도 없는 인용은 전처럼');
const ref = e1.refs.find((x) => /박영희/.test(x.text));
ok(ref && /서재 기록과 연도 다름\(서재 2019\)/.test(ref.issues.join(' ')), `참고문헌 연도가 서재와 다르면 알림(${ref && ref.issues.join(' | ')})`);
ok(e1.summary.libHints >= 2, `서재로 찾은 항목 ${e1.summary.libHints}`);
const typo = [{ role: 'body', text: '본문', footnotes: [{ offset: 0, text: '김철수, 「웹소설 장르의 형성 연구」, 『대중서사연구』 20, 대중서사학회, 2021, 12쪽.' }] }, { role: 'ref', text: '김철수, 「웹소설 장르의 헝성 연구」, 『대중서사연구』 20, 대중서사학회, 2021.' }];
const e2 = buildErrata(typo, j, { library: L.items });
ok(/제목 글자가 서재 기록과 다름/.test(e2.refs[0].issues.join(' ')), '참고문헌 제목 오자를 서재 기록으로 찾음');
const sub = [{ role: 'body', text: '본문', footnotes: [{ offset: 0, text: '김철수, 「웹소설 장르의 형성 연구」, 『대중서사연구』 20, 대중서사학회, 2021, 12쪽.' }] }, { role: 'ref', text: '김철수, 「웹소설 장르의 형성 연구 : 2010년대를 중심으로」, 『대중서사연구』 20, 대중서사학회, 2021.' }];
ok(!/서재/.test(buildErrata(sub, j, { library: L.items }).refs[0].issues.join(' ')), '부제만 다른 것은 오자로 보지 않음');

// ── 4) 낫표 없는 서양 서지(서재 12-21 내보내기 꼴)와 제목 뒤 연도 ──
const W = parseLibrary(JSON.stringify({ format: 'seojae-references', version: 1, items: [{ text: 'Raymond Williams, Marxism and Literature, Oxford University Press, 1977.' }, { text: 'Stuart Hall, “Encoding/Decoding”, Culture, Media, Language, 1980, pp.128-138.' }] })).items;
const kj = JOURNALS.find((x) => x.id === 'klnc');
const one = (fn, ref) => buildErrata([{ role: 'body', text: '본문', footnotes: fn ? [{ offset: 0, text: fn }] : [] }, { role: 'refHead', text: '참고문헌' }, { role: 'ref', text: ref || '홍길동, 「무관한 글」, 『학보』 1, 2020.' }], kj, { library: W });
for (const fn of ['Raymond Williams, Marxism and Literature, Oxford University Press, 1977, p.45.', 'Raymond Williams, 『Marxism and Literature』, Oxford University Press, 1977, p.45.', 'Stuart Hall, “Encoding/Decoding”, Culture, Media, Language, 1980, p.130.', 'Stuart Hall, 「Encoding/Decoding」, 『Culture, Media, Language』, 1980, p.130.'])
  ok(/서재 기록에 있음/.test(one(fn).notes[0].issues.join(' ')), `서양 각주를 서재 기록으로 찾음: ${fn.slice(0, 40)}`);
ok(/연도 다름\(서재 1977\)/.test(one(null, 'Raymond Williams, Marxism and Literature, Oxford University Press, 1978.').refs[0].issues.join(' ')), '서양 책 참고문헌 연도 다름(제목 뒤 연도)');
ok(/연도 다름\(서재 1980\)/.test(one(null, 'Stuart Hall, “Encoding/Decoding”, Culture, Media, Language, 1981, pp.128-138.').refs[0].issues.join(' ')), '서양 논문 참고문헌 연도 다름');
ok(!one(null, 'Stuart Hall, “Encoding/Decoding”, Culture, Media, Language, 1980, pp.128-138.').refs[0].issues.length, '서양 논문이 서재와 같으면 알림 없음');
const yr = buildErrata([{ role: 'body', text: '본문', footnotes: [{ offset: 0, text: '김철수, 「가상 장르의 형성 연구」, 『가상학보』 29(2), 가상학회, 2023, 81쪽.' }] }, { role: 'refHead', text: '참고문헌' }, { role: 'ref', text: '김철수, 「가상 장르의 형성 연구 : 부제를 중심으로」, 『다른학보』 70, 다른학회, 2022.' }], kj);
ok(/같은 제목 항목과 연도 다름\(참고문헌 2022\)/.test(yr.notes[0].issues.join(' ')), `각주와 참고문헌의 연도 차이를 알림(${yr.notes[0].issues.join(' | ')})`);

console.log(`seojae_link_test: ${pass} 통과, ${fail} 실패`);
process.exit(fail ? 1 : 0);
