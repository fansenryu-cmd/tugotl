// 반투명 PNG → 흰 바탕에 합성한 불투명 PNG.
// 한글은 투명도가 있는 PNG를 표 칸·바탕에 넣으면 투명한 곳을 검게 그린다(hangeul-gosu 목록). 원고의 그림은 흰 종이 위에 놓이므로
// 미리 흰 바탕과 합성해 두면 보이는 모습은 같고 한글에서도 검게 나오지 않는다.
// 다루는 것: 팔레트+tRNS(팔레트 색만 합성), 회색·RGB의 알파(8·16비트), 회색·RGB의 tRNS 색 키(8·16비트). 비월(interlace) PNG·4비트 이하 회색 키는 그대로 둔다.

const SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MAX_PX = 40e6;   // 이보다 큰 그림은 손대지 않는다(메모리)
const MAX_RAW = 96 * 1024 * 1024;   // 필터 줄을 포함한 해제 바이트 상한(16비트 RGBA 대형 그림은 그대로 둔다)

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(type, data) { let c = 0xffffffff; for (const b of type) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); for (const b of data) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

function chunks(b) {
  const out = []; let i = 8;
  while (i + 12 <= b.length) {
    const len = u32(b, i); const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    if (i + 12 + len > b.length) return null;
    out.push({ type, data: b.subarray(i + 8, i + 8 + len) }); i += 12 + len;
    if (type === 'IEND') break;
  }
  return out;
}
function chunkBytes(type, data) {
  const t = new TextEncoder().encode(type); const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer); dv.setUint32(0, data.length); out.set(t, 4); out.set(data, 8); dv.setUint32(8 + data.length, crc32(t, data));
  return out;
}
function assemble(list) {
  const parts = [Uint8Array.from(SIG), ...list.map((c) => chunkBytes(c.type, c.data))];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function zlib(bytes, Ctor) {
  const s = new Blob([bytes]).stream().pipeThrough(new Ctor('deflate'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
// IDAT 풀기 — 나오는 바이트를 세다가 want를 넘으면 그 자리에서 멈춘다(선언 크기는 작고 IDAT만 거대한 PNG). 모자라거나 넘치면 null
async function inflateExact(bytes, want) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(want); let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      if (n + value.length > want) { await reader.cancel().catch(() => {}); return null; }
      out.set(value, n); n += value.length;
    }
  } catch { return null; }
  return n === want ? out : null;
}
const blend = (c, a, max) => Math.round((c * a + max * (max - a)) / max);   // 흰 바탕 위 합성(같은 비트 깊이)

// bytes(Uint8Array) → 합성한 PNG, 바꿀 것이 없거나 다루지 않는 꼴이면 원래 bytes
export async function flattenPng(bytes) {
  try {
    if (!bytes || bytes.length < 33 || SIG.some((v, i) => bytes[i] !== v)) return bytes;
    const list = chunks(bytes); if (!list || list[0]?.type !== 'IHDR') return bytes;
    const ih = list[0].data; if (ih.length !== 13) return bytes;
    const w = u32(ih, 0), h = u32(ih, 4), depth = ih[8], ct = ih[9], interlace = ih[12];
    if (!w || !h) return bytes;
    const trns = list.find((c) => c.type === 'tRNS');
    if (ct === 3) {   // 팔레트: 팔레트 색만 합성하고 tRNS를 뺀다
      if (!trns) return bytes;
      const plte = list.find((c) => c.type === 'PLTE'); if (!plte) return bytes;
      const p = Uint8Array.from(plte.data);
      for (let k = 0; k * 3 + 2 < p.length; k++) { const a = k < trns.data.length ? trns.data[k] : 255; for (let j = 0; j < 3; j++) p[k * 3 + j] = blend(p[k * 3 + j], a, 255); }
      return assemble(list.filter((c) => c.type !== 'tRNS').map((c) => (c.type === 'PLTE' ? { type: 'PLTE', data: p } : c)));
    }
    const hasAlpha = ct === 4 || ct === 6;
    if (!hasAlpha && !trns) return bytes;
    if (interlace || (depth !== 8 && depth !== 16) || w * h > MAX_PX || typeof DecompressionStream === 'undefined') return bytes;
    const chans = { 0: 1, 2: 3, 4: 2, 6: 4 }[ct]; if (!chans) return bytes;
    const bps = depth / 8; const bpp = chans * bps; const stride = w * bpp;
    if (h * (stride + 1) > MAX_RAW) return bytes;
    const oc0 = ct === 0 || ct === 4 ? 1 : 3; if (trns && !hasAlpha && trns.data.length < oc0 * 2) return bytes;   // 짧은 tRNS(손상)는 손대지 않는다
    const idat = list.filter((c) => c.type === 'IDAT'); const zl = new Uint8Array(idat.reduce((a, c) => a + c.data.length, 0)); { let o = 0; for (const c of idat) { zl.set(c.data, o); o += c.data.length; } }
    const raw = await inflateExact(zl, h * (stride + 1)); if (!raw) return bytes;   // 길이가 정확히 맞아야 한다
    // 줄마다 필터 되돌리기
    const px = new Uint8Array(h * stride);
    for (let y = 0; y < h; y++) {
      const f = raw[y * (stride + 1)]; if (f > 4) return bytes; const src = y * (stride + 1) + 1; const dst = y * stride;   // 필터 번호는 0~4
      for (let x = 0; x < stride; x++) {
        const a = x >= bpp ? px[dst + x - bpp] : 0; const b = y ? px[dst - stride + x] : 0; const c = x >= bpp && y ? px[dst - stride + x - bpp] : 0;
        let v = raw[src + x];
        if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
        else if (f === 4) { const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        px[dst + x] = v & 0xff;
      }
    }
    const gray = ct === 0 || ct === 4; const oc = gray ? 1 : 3;   // 결과: 8비트 회색 또는 RGB, 알파 없음
    const key = trns && !hasAlpha ? Array.from({ length: oc }, (_, k) => (trns.data[k * 2] << 8) | trns.data[k * 2 + 1]) : null;
    const max = depth === 16 ? 65535 : 255;
    const sample = (i) => (depth === 16 ? (px[i] << 8) | px[i + 1] : px[i]);
    const out = new Uint8Array(h * (w * oc + 1));
    for (let y = 0; y < h; y++) {
      const o = y * (w * oc + 1);   // 필터 0
      for (let x = 0; x < w; x++) {
        const base = y * stride + x * bpp; const vals = []; for (let k = 0; k < chans; k++) vals.push(sample(base + k * bps));
        let alpha = hasAlpha ? vals[chans - 1] : max;
        if (key && vals.slice(0, oc).every((v, k) => v === key[k])) alpha = 0;
        for (let k = 0; k < oc; k++) { const v = blend(vals[k], alpha, max); out[o + 1 + x * oc + k] = depth === 16 ? v >> 8 : v; }
      }
    }
    const nih = Uint8Array.from(ih); nih[8] = 8; nih[9] = gray ? 0 : 2; nih[12] = 0;
    const z = await zlib(out, CompressionStream);
    const keep = list.filter((c) => /^(pHYs|sRGB|gAMA|cHRM|iCCP)$/.test(c.type));
    return assemble([{ type: 'IHDR', data: nih }, ...keep, { type: 'IDAT', data: z }, { type: 'IEND', data: new Uint8Array(0) }]);
  } catch { return bytes; }
}

// 그림 파일 표({ id: { href|path, type, bytes } })의 PNG를 제자리에서 합성
export async function flattenBins(bins) {
  const done = new Map();   // 같은 그림을 여러 번 참조해도 합성은 한 번만
  for (const b of Object.values(bins || {})) {
    if (!b || !b.bytes || !(/png/i.test(b.type || '') || /\.png$/i.test(b.href || b.path || ''))) continue;
    const src = b.bytes; if (!done.has(src)) done.set(src, await flattenPng(src));
    b.bytes = done.get(src);
  }
  return bins;
}
