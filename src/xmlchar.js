// XML 1.0 글자 정리 — 원고에서 온 글을 XML 문서(HWPX·DOCX)에 넣기 전에 쓴다.
// XML 1.0이 허용하지 않는 글자(탭·줄바꿈·CR 밖의 제어 문자, U+FFFE·U+FFFF, 짝 없는 대리 문자)는 한글·Word가 파일을 거부하게 만든다.
// 정상 보조평면 글자(한자 확장, 옛 한글 사설영역 겹낫표 U+F0854 등)는 그대로 둔다.
const BAD = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
export const cleanXmlText = (s) => String(s ?? '').replace(BAD, '');

// 숫자 문자 참조(&#…;)의 코드포인트 → 글자. 범위 밖(> U+10FFFF)·대리 문자·XML 금지 글자는 U+FFFD로(String.fromCodePoint가 RangeError로 원고 전체를 멈추지 않게)
export function codePointChar(n) {
  if (!Number.isFinite(n) || n < 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff) || n === 0xfffe || n === 0xffff || (n < 0x20 && n !== 9 && n !== 10 && n !== 13)) return '\ufffd';
  return String.fromCodePoint(n);
}

// XML 글자 데이터의 엔티티를 한 번에 푼다(&#38;amp; 를 & 로 두 번 풀지 않게). 알 수 없는 이름 엔티티는 그대로 둔다
const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
export const decodeEntities = (s) => String(s ?? '').replace(/&(#[xX][0-9a-fA-F]{1,8}|#\d{1,10}|[A-Za-z]{2,8});/g, (m, e) => (e[0] === '#' ? codePointChar(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m));
