// 익명 저장용 — JPEG·PNG 그림 파일에 든 촬영·작성자 정보(EXIF·XMP·IPTC·주석·글 청크)를 뺀다. 화소는 그대로다.
// 모르는 꼴이거나 깨진 파일은 손대지 않고 그대로 돌려준다.
const join = (parts) => { const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

// EXIF 회전 값(1~8). 지우면 사진이 돌아가 보일 수 있어 이 값만 남긴다
function orientationOf(s) {   // s: APP1 조각(FF E1 길이 'Exif\0\0' TIFF…)
  if (s.length < 18 || String.fromCharCode(...s.subarray(4, 8)) !== 'Exif') return 1;
  const t = s.subarray(10); const le = t[0] === 0x49;
  const u16 = (i) => (le ? t[i] | (t[i + 1] << 8) : (t[i] << 8) | t[i + 1]);
  const u32 = (i) => (le ? (u16(i) | (u16(i + 2) << 16)) >>> 0 : ((u16(i) << 16) | u16(i + 2)) >>> 0);
  const ifd = u32(4); if (ifd + 2 > t.length) return 1;
  for (let k = 0; k < u16(ifd); k++) { const e = ifd + 2 + k * 12; if (e + 12 > t.length) break; if (u16(e) === 0x0112) { const v = u16(e + 8); return v >= 1 && v <= 8 ? v : 1; } }
  return 1;
}
const orientationSegment = (v) => Uint8Array.from([0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, v, 0, 0, 0, 0, 0, 0]);

function stripJpeg(b) {
  const parts = [b.subarray(0, 2)]; let i = 2; let turned = 1;
  while (i + 1 < b.length) {
    if (b[i] !== 0xff || b[i + 1] === 0) { i++; continue; }   // 조각 사이의 군더더기는 해독기처럼 건너뛴다(여기서 멈추면 정보가 든 원본이 그대로 나간다)
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }   // 채움 바이트
    if (m === 0xd9) { parts.push(b.subarray(i, i + 2)); if (turned !== 1) parts.splice(1, 0, orientationSegment(turned)); return join(parts); }   // EOI 뒤(덧붙은 보조 사진과 그 EXIF)는 버린다
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { parts.push(b.subarray(i, i + 2)); i += 2; continue; }
    if (i + 4 > b.length) return b;
    let end = i + 2 + ((b[i + 2] << 8) | b[i + 3]); if (end > b.length) return b;
    const seg = b.subarray(i, end);
    // APP0(JFIF)·APP2 색 프로파일·APP14(Adobe 색 변환)는 그림을 그리는 데 필요하다. 그 밖의 APPn과 주석은 버린다
    const icc = m === 0xe2 && String.fromCharCode(...seg.subarray(4, 15)) === 'ICC_PROFILE';
    const drop = m === 0xfe || (m >= 0xe1 && m <= 0xef && !icc && m !== 0xee);
    if (m === 0xe1 && turned === 1) turned = orientationOf(seg);
    if (m === 0xda) { while (end + 1 < b.length && !(b[end] === 0xff && b[end + 1] !== 0 && !(b[end + 1] >= 0xd0 && b[end + 1] <= 0xd7))) end++; if (end + 1 >= b.length) end = b.length; parts.push(b.subarray(i, end)); }
    else if (!drop) parts.push(seg);
    i = end;
  }
  if (turned !== 1) parts.splice(1, 0, orientationSegment(turned));
  return join(parts);
}

function stripPng(b) {
  const parts = [b.subarray(0, 8)]; let i = 8;
  while (i + 12 <= b.length) {
    const len = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; const end = i + 12 + len; if (end > b.length) return b;
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    if (!/^(tEXt|zTXt|iTXt|eXIf|tIME)$/.test(type)) parts.push(b.subarray(i, end));
    i = end; if (type === 'IEND') return join(parts);
  }
  return b;
}

export function stripImageMeta(b) {
  if (!b || b.length < 12) return b;
  if (b[0] === 0xff && b[1] === 0xd8) return stripJpeg(b);
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return stripPng(b);
  return b;
}

// 블록의 개체가 가리키는 원고 자원(res.bins)을 정보 뺀 사본으로 바꾼다 — 원본은 그대로 둔다(익명화를 끄고 다시 변환할 수 있게)
export function stripBinsMeta(blocks) {
  const seen = new Map();
  const clean = (res) => {
    if (!seen.has(res)) seen.set(res, { ...res, bins: Object.fromEntries(Object.entries(res.bins || {}).map(([k, v]) => [k, v && v.bytes ? { ...v, bytes: stripImageMeta(v.bytes) } : v])) });
    return seen.get(res);
  };
  return blocks.map((b) => (b.objects?.length ? { ...b, objects: b.objects.map((o) => (o.res ? { ...o, res: clean(o.res) } : o)) } : b));
}
