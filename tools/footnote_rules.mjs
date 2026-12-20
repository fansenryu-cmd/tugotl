// 각주 규칙 내보내기 — 다른 앱(서재 등)이 읽기 쉽게 학회별 각주 규칙만 기계용 칸으로 정리한다.
// journals.js 의 marks 는 사람이 읽는 설명 글이고 pageUnit 'keep'은 ‘원고 표기 그대로’라, 바로 읽으면 틀리기 쉽다.
// 여기서 실제 낫표 글자와 학회 예시에서 읽은 쪽 단위를 따로 칸으로 뽑는다. 빌드 때 dist/tugotl_footnote_rules.json 으로 쓴다.
// 단독 실행: node tools/footnote_rules.mjs [출력 파일]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JOURNALS } from '../src/journals.js';

const PAIRS = { '「': '」', '｢': '｣', '『': '』', '\u{F0854}': '\u{F0855}', '<': '>', '〈': '〉', '《': '》', '≪': '≫', '“': '”', '‘': '’' };
const OPENERS = Object.keys(PAIRS);
// 설명 글·예시에서 처음 나오는 여는 기호(설명 글은 맨 앞 기호만, 예시는 처음 나오는 것)
const leadMark = (s) => { const c = Array.from(String(s || '').trim())[0]; return OPENERS.includes(c) ? c : null; };
const firstIn = (s, set) => { for (const c of Array.from(String(s || ''))) if (set.includes(c)) return c; return null; };
const pair = (o) => (o ? { open: o, close: PAIRS[o], hangulPua: o === '\u{F0854}' } : null);
// 학회 각주 예시에서 쪽 단위: ‘00~00쪽’ ‘○면’ ‘p.’ ‘pp.’
const unitFromExample = (ex) => { const s = String(ex || ''); if (/\d\s*쪽|○\s*쪽|00\s*쪽/.test(s)) return '쪽'; if (/\d\s*면|○\s*면|00\s*면/.test(s)) return '면'; if (/\bpp\.\s*/.test(s)) return 'pp.'; if (/\bp\.\s*/.test(s)) return 'p.'; return null; };

export function footnoteRules(version) {
  return {
    format: 'tugotl-footnote-rules', version: 1, tugotl: version, journals: JOURNALS.map((j) => {
      const fn = j.footnote || {}; const mk = j.marks || {}; const ex = fn.example || '';
      const paper = leadMark(mk.paper) || firstIn(ex, ['「', '｢']);
      const book = leadMark(mk.book) || firstIn(ex, ['『', '\u{F0854}']);
      const declared = fn.pageUnit || null;
      return {
        id: j.id, society: j.society || '', journal: j.journal || '',
        pageUnit: declared,                                          // 학회 데이터 그대로('쪽'|'면'|'p.'|'pp.'|'keep')
        pageUnitResolved: declared && declared !== 'keep' ? declared : unitFromExample(ex),   // keep이면 예시에서 읽은 단위, 못 읽으면 null(쓰는 쪽 기본값)
        pageRange: fn.pageRange || null, pageRangeLatin: fn.pageRangeLatin || null, pageRangeRefLatin: fn.pageRangeRefLatin || null,
        marks: { paper: pair(paper), book: pair(book), text: { paper: mk.paper || '', book: mk.book || '', work: mk.work || '' } },   // paper·book은 실제 낫표(못 찾으면 null), text는 원래 설명 글
        example: ex, rules: Array.isArray(fn.rules) ? fn.rules : [],
      };
    }),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2] || 'dist/tugotl_footnote_rules.json';
  const ver = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  fs.writeFileSync(out, JSON.stringify(footnoteRules(ver), null, 1));
  console.log(`각주 규칙 ${JOURNALS.length}곳 → ${out}`);
}
