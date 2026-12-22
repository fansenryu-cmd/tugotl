// 익명화(심사용 원고) — 저자·소속 문단을 빼고, 그래도 남은 이름·소속으로 보이는 줄을 찾는다. 규칙만 쓴다(AI 없음).
// 원고 유실 금지: 제목일 수 있는 줄은 빼지 않고 남긴 뒤 저장 전에 알린다(app.js가 묻는다).

const AUTHOR = /^(author|affiliation|authorEn)$/;
const EN_TAIL = /영문 제목부/;                     // structure.js: 참고문헌과 Abstract 사이의 영문 제목·저자
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const ORG = '(?:대학교|대학원|대학|연구소|연구원|연구회|학과|학부|교육원|사범대|초등학교|중학교|고등학교|University|Univ\\.|Institute|Department|Dept\\.|College|School of)';
const POST = '(?:교수|강사|연구원|박사\\s*과정|석사\\s*과정|과정\\s*수료|박사|박사후\\s*과정|대학원생|재학|교사|Professor|Lecturer|Researcher|Instructor|Fellow|Ph\\.?\\s?D\\.?|Candidate|Student)';
// 줄이 직위로 끝나거나(‘가상대학교 국어국문학과 교수’) 기관 이름만 있는 꼴. 글 속의 ‘대학 교수의 역할’은 걸리지 않게 줄 끝에 맞춘다
const AFFIL = new RegExp(`${ORG}[^.。!?]{0,50}${POST}\\s*[)）\\].,*＊]*$|${POST},?\\s[^.。!?]{0,50}(?:University|Institute|College)\\b[^.]{0,20}[)）.]*$|^[*＊†‡(（\\s]*\\S{2,12}대학교(?:\\s*\\S{1,15}(?:학과|학부|대학원|대학|과))?\\s*[)）.*＊]*$|^[*＊†‡(（\\s]*(?:[A-Z][A-Za-z]+\\s){1,3}University\\s*[)）.*＊]*$`, 'i');
const ROLE_WORD = /(?:교신|제\s*[1-9일이삼]|주|공동|책임)\s*저자|\b(?:corresponding|first|lead|co-?)\s*-?\s*author\b/i;
const MAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/;
const SENTENCE = /(?:다|까|요|죠)\s*[.．。?!]?\s*$/;

const ORGLINE = new RegExp(ORG, 'i');
const orgOnly = (t) => ORGLINE.test(t) && !/[(（]/.test(t) && (!/^[A-Z][A-Za-z'’-]+,\s*[A-Z]/.test(t) || new RegExp(`^${POST}`, 'i').test(t));   // 이름 없이 소속만 적은 줄
const EN_NAMES = /^[A-Z][A-Za-z'’-]+,?(?:\s[A-Z][A-Za-z'’.-]*){1,2}(?:(?:\s*[,·&]\s*|\s+and\s+)[A-Z][A-Za-z'’-]+,?(?:\s[A-Z][A-Za-z'’.-]*){1,2})*\s*[*＊]*$/;
// 영문 제목부의 저자 줄 가운데 이름이 확실한 꼴(쉼표 이름·괄호 소속·기관 낱말). 두 낱말뿐인 줄은 제목 둘째 줄일 수 있다
const sureEn = (t) => /^[A-Z][A-Za-z'’-]+,\s*[A-Z]/.test(t) || /[(（]/.test(t) || /[a-z]-[a-z]/i.test(t) || new RegExp(`${ORG}|${POST}`, 'i').test(t);

// 뺀 저자 줄에서 이름을 뽑는다: 국문 세 글자 이상(두 글자는 보통 낱말과 겹친다), 영문은 두 낱말 이름 통째로
function namesOf(b) {
  const t = clean(b.text); const out = [];
  if (b.role === 'author') { const bare = t.replace(/[(（][^)）]*[)）]/g, ' ').replace(/[*＊†‡\d]/g, ' ');
    if (/^\s*[가-힣](?:\s[가-힣]){2,4}\s*$/.test(bare)) out.push(bare.replace(/\s/g, '')); else for (const m of bare.matchAll(/[가-힣]{3,5}/g)) out.push(m[0]); }
  if (b.role === 'authorEn') { const bare = clean(t.replace(/[(（].*$/, '').replace(/[*＊†‡\d]/g, ' ')); if (!new RegExp(`${ORG}|${POST}`, 'i').test(bare) && /^[A-Z][A-Za-z'’-]+,?\s+[A-Z][A-Za-z'’ -]+$/.test(bare)) out.push(bare); }
  return out;
}
const objectText = (b) => (b.objects || []).map((o) => clean((o.xml || '').replace(/<\/hp:p>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))).filter(Boolean);

// blocks → { blocks(뺀 문단은 role 'skip'), dropped, left: [{ where, text, why }] }
export function dropAuthors(source) {
  const blocks = source.map((b) => ({ ...b }));
  // 자동 인식된 ‘이름 형태’가 연달아 둘 이상이면 앞의 것은 두 줄 제목일 수 있다 — 삭제하지 않고 남긴 뒤 알린다
  const doubt = new Set(); let prev = null;
  for (const b of blocks) {
    const nameLike = b.auto && ((b.role === 'author' && /이름 형태/.test(b.reason || '')) || (b.role === 'authorEn' && EN_TAIL.test(b.reason || '')));
    if (nameLike && prev && prev.role === b.role && !orgOnly(clean(b.text)) && !(b.role === 'authorEn' && sureEn(clean(prev.text)))) doubt.add(prev);   // 다음 줄이 소속이면 앞줄은 이름이다
    prev = nameLike ? b : (b.role === 'blank' && prev && prev.role === 'authorEn' ? prev : null);
  }
  const sure = (b) => {
    if (!AUTHOR.test(b.role)) return false;
    if (!b.auto) return true;                       // 이용자가 직접 지정
    if (doubt.has(b)) return false;
    if (b.role === 'affiliation') return !(/이름 뒤/.test(b.reason || '') && SENTENCE.test(clean(b.text)));   // 이름 뒤 줄이라도 문장으로 끝나면 본문 첫머리일 수 있다
    return /이름 형태|영문 이름|영문 제목부/.test(b.reason || '');
  };
  const names = new Set(); let dropped = 0;
  const out = blocks.map((b) => { if (!sure(b)) return b; dropped++; for (const n of namesOf(b)) names.add(n); return { ...b, role: 'skip' }; });
  return { blocks: out, dropped, left: findAuthorLeft(out, [...names]) };
}

// 남은 줄 찾기. names: 뺀 저자 이름(본문·각주·참고문헌에 다시 나오는지 본다)
export function findAuthorLeft(blocks, names = []) {
  const left = []; const nameRe = names.length ? new RegExp(`(?<![가-힣A-Za-z])(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z])`) : null;
  const why = (t, max) => { const line = t.length <= max && !SENTENCE.test(t) && !/[『「《〈]/.test(t);
    return MAIL.test(t) ? '전자우편 주소' : line && ROLE_WORD.test(t) ? '저자 표시' : line && AFFIL.test(t) ? '소속·직위 꼴' : nameRe && nameRe.test(t) ? '뺀 저자와 같은 이름' : null; };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]; if (b.role === 'skip' || b.role === 'blank') continue;
    const t = clean(b.text);
    if (/^(titleEn2|subtitleEn2)$/.test(b.role) && EN_TAIL.test(b.reason || '') && EN_NAMES.test(t)) {   // 영문 제목 없이 이름부터 적었거나 이름을 ‘and’로 이은 줄이 제목으로 잡힌 꼴
      const next = blocks.slice(i + 1).find((x) => x.role !== 'blank');
      if (b.role === 'subtitleEn2' || (next && EN_TAIL.test(next.reason || '') && ORGLINE.test(clean(next.text)))) { left.push({ where: '영문 제목부', text: t, why: '이름일 수 있음' }); continue; }
    }
    if (AUTHOR.test(b.role)) left.push({ where: '저자·소속 줄', text: t, why: '제목일 수도 있어 남김' });
    else if (t) { const w = why(t, /^(ref|title|subtitle|h[1-4]|toc|caption)$/.test(b.role) ? 0 : 120); if (w) left.push({ where: b.role === 'ref' ? '참고문헌' : '본문', text: t, why: w }); }
    for (const f of b.footnotes || []) { const x = clean(f.text); const w = x && why(x, 200); if (w) left.push({ where: '각주', text: x, why: w }); }
    for (const x of objectText(b)) { const w = why(x, 200); if (w) left.push({ where: '표', text: x, why: w }); }
  }
  return left;
}
// 화면에 보일 목록: 줄마다 한 줄, 각주·참고문헌에 이름만 다시 나온 것(자기 인용일 수 있다)은 수로 묶는다. 글이 들어가므로 로그에는 쓰지 않는다
export function leftSummary(left) {
  const cite = left.filter((x) => x.why === '뺀 저자와 같은 이름' && /각주|참고문헌/.test(x.where));
  const lines = left.filter((x) => !cite.includes(x)).map((x) => `${x.where}: ${x.text.length > 60 ? x.text.slice(0, 60) + '…' : x.text} (${x.why})`);
  if (cite.length) lines.push(`각주·참고문헌 ${cite.length}곳에 뺀 저자와 같은 이름(자기 인용이면 투고 규정에 따라 가리세요)`);
  return lines;
}
