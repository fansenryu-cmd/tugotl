// 개인정보 검사: 저장소에 올라가는 글 파일에 계좌번호·휴대전화 번호 꼴이 있으면 멈춘다(빌드가 부른다). node tools/pii_check.mjs
// 찾은 값은 화면에 찍지 않고 파일·줄·종류만 알린다. 학회 유선 전화(02-… 등)는 대상이 아니다
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BANK = '(?:은행|뱅크|농협|신협|수협|우체국|새마을금고|계좌(?:\\s*번호)?|예금주)';
const NUM = '(?<![\\d-])(?=(?:\\d[\\s-]{0,3}){10})(?:\\d{2,6}(?:\\s?-\\s?\\d{2,7}){1,4}|\\d{10,16})(?!\\d)';   // 숫자가 모두 10자리 이상(날짜·쪽 범위는 아님)
const RULES = [
  ['휴대전화', /(?<![\d.])\(?01[016789]\)?[-. ·]{0,2}\d{3,4}[-. ·]?\d{4}(?!\d)/],
  ['계좌', new RegExp(`${BANK}[^\\n\\d]{0,14}${NUM}|${NUM}[^\\n\\d]{0,10}${BANK}`)],
];
// 번들 안에서는 한글이 \uXXXX로 적힌다 — 글자로 되돌려 본다
const plain = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
export function findPii(text) {
  const out = []; const lines = plain(text).split('\n');
  lines.forEach((l, i) => { if (l.length > 1e6) return; for (const [kind, re] of RULES) if (re.test(l)) out.push({ line: i + 1, kind }); });   // 100만 자 넘는 줄은 base64로 넣은 파일(바탕틀·그림·WASM)
  return out;
}
export function checkRepo(root) {
  const files = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, maxBuffer: 1 << 26 }).toString('utf8').split('\0');
  const hits = [];
  for (const f of new Set(files)) {
    if (!/\.(m?js|cjs|md|html|css|json|txt|csv|ya?ml|webmanifest)$/i.test(f)) continue;
    const p = path.join(root, f); if (!fs.existsSync(p)) continue;
    for (const h of findPii(fs.readFileSync(p, 'utf8'))) hits.push(`${f}:${h.line} ${h.kind} 꼴`);
  }
  return hits;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // 규칙 자체 시험(지어낸 번호는 조각을 이어 만든다 — 이 파일이 스스로 걸리지 않게)
  const d = (...a) => a.join('-');
  const yes = [`문의 ${d('010', '0000', '0000')}`, `${'010'}${'00000000'} 문자`, `가상은행 ${d('000', '000000', '00000')} (홍길동)`, `계좌번호: ${'0'.repeat(13)}`, `${d('0000', '00', '0000000')} 가상뱅크`, `\\uC740\\uD589 ${d('000', '000000', '00000')}`];
  const no = ['Tel. 02-000-0000', 'ISSN 1234-5678', 'doi 10.1007/s00000-020-00000-0', '계좌는 학회 공지 참조', '심사료 6만원, 2026-10-13 개정', '은행나무, 2019, 12-34쪽'];
  const bad = [...yes.filter((s) => !findPii(s).length), ...no.filter((s) => findPii(s).length)];
  if (bad.length) { console.log(`규칙 시험 실패 ${bad.length}건`); process.exit(1); }
  const hits = checkRepo(fileURLToPath(new URL('..', import.meta.url)));
  console.log(hits.length ? hits.join('\n') : '개인정보 꼴 없음(규칙 시험 12건 통과)'); process.exit(hits.length ? 1 : 0);
}
