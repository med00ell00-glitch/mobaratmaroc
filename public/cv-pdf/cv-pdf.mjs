/* إنشاء ملف PDF من ورقة الـ CV داخل المتصفح، بلا نافذة طباعة وبلا سيرفر.
 *
 * كنقراو البلاصة ديال كل عنصر من الصفحة (DOM) وكنرسموه فالـ PDF:
 * الكتابة كتبقى كتابة حقيقية (كتتنسخ وكتتقلب)، والأشكال vector.
 * الحروف العربية كيتركبو بـ HarfBuzz (رخصة MIT)، نفس المحرك ديال Chrome.
 */
import * as hb from './harfbuzz.mjs';

const PAGE_W = 794, PAGE_H = 1123, PT = 595.28 / PAGE_W;
const FILES = { plex: 'ibm-plex-sans-arabic', cairo: 'cairo', amiri: 'amiri' };

const n = (v) => { const s = (Math.round(v * 1000) / 1000).toString(); return s.indexOf('e') >= 0 ? '0' : s; };
const hex4 = (v) => v.toString(16).padStart(4, '0').toUpperCase();
const utf16 = (s) => Array.from({ length: s.length }, (_, i) => hex4(s.charCodeAt(i))).join('');
const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);

function concat(list) {
  const out = new Uint8Array(list.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const b of list) { out.set(b, p); p += b.length; }
  return out;
}

async function deflate(data) {
  if (typeof CompressionStream === 'undefined') return null;
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/* ---------- كتابة ملف PDF ---------- */
class Pdf {
  constructor() { this.objs = []; }
  ref() { this.objs.push(null); return this.objs.length; }
  set(id, body) { this.objs[id - 1] = typeof body === 'string' ? bytes(body) : body; return id; }
  add(body) { return this.set(this.ref(), body); }
  async stream(data, dict = '', compress = true) {
    const raw = typeof data === 'string' ? bytes(data) : data;
    const z = compress ? await deflate(raw) : null;
    const body = z || raw;
    return this.add(concat([bytes(`<<${dict}${z ? '/Filter/FlateDecode' : ''}/Length ${body.length}>>\nstream\n`), body, bytes('\nendstream')]));
  }
  build(root, info) {
    const parts = [bytes('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n')], at = [];
    let pos = parts[0].length;
    const push = (b) => { parts.push(b); pos += b.length; };
    this.objs.forEach((o, i) => { at.push(pos); push(concat([bytes(`${i + 1} 0 obj\n`), o, bytes('\nendobj\n')])); });
    const start = pos;
    push(bytes(`xref\n0 ${at.length + 1}\n0000000000 65535 f \n` + at.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('') +
      `trailer\n<</Size ${at.length + 1}/Root ${root} 0 R/Info ${info} 0 R>>\nstartxref\n${start}\n%%EOF`));
    return concat(parts);
  }
}

/* ---------- الخطوط ---------- */
const fontCache = {};
function loadFont(key, script, weight) {
  const name = `${FILES[key] || FILES.plex}-${script}-${weight}-normal`;
  if (!fontCache[name]) {
    fontCache[name] = fetch(`/cv-pdf/fonts/${name}.ttf`).then((r) => {
      if (!r.ok) throw new Error('font ' + r.status);
      return r.arrayBuffer();
    }).then((buf) => {
      const face = new hb.Face(new hb.Blob(buf));
      const font = new hb.Font(face);
      font.setScale(1000, 1000);
      const dv = new DataView(buf), tables = {};
      for (let i = 0; i < dv.getUint16(4); i++) {
        const p = 12 + i * 16;
        tables[String.fromCharCode(...new Uint8Array(buf, p, 4))] = { off: dv.getUint32(p + 8), len: dv.getUint32(p + 12) };
      }
      const upm = dv.getUint16(tables.head.off + 18);
      return {
        name, buf, dv, tables, font, upm,
        chars: new Set(face.collectUnicodes()),
        asc: dv.getInt16(tables.hhea.off + 4) / upm, desc: dv.getInt16(tables.hhea.off + 6) / upm
      };
    }).catch((e) => { delete fontCache[name]; throw e; });
  }
  return fontCache[name];
}

// كل (حرف مرسوم + النص ديالو) كياخد رقم خاص، باش النسخ والبحث فالـ PDF يعطيو النص الصحيح
class UsedFont {
  constructor(data, res) { this.d = data; this.res = res; this.cids = new Map(); this.list = [{ gid: 0, text: '' }]; }
  cid(gid, text) {
    const k = gid + '|' + text;
    if (!this.cids.has(k)) { this.cids.set(k, this.list.length); this.list.push({ gid, text }); }
    return this.cids.get(k);
  }
  width(gid) {
    const { dv, tables, upm } = this.d, nh = dv.getUint16(tables.hhea.off + 34);
    return dv.getUint16(tables.hmtx.off + Math.min(gid, nh - 1) * 4) * 1000 / upm;
  }
  // كنخليو فالملف غير الحروف المستعملة
  subset() {
    const { buf, dv, tables } = this.d, long = dv.getInt16(tables.head.off + 50) === 1;
    const total = dv.getUint16(tables.maxp.off + 4), src = new Uint8Array(buf);
    const loc = (g) => tables.glyf.off + (long ? dv.getUint32(tables.loca.off + g * 4) : dv.getUint16(tables.loca.off + g * 2) * 2);
    const keep = new Set([0]), todo = this.list.map((x) => x.gid);
    while (todo.length) {
      const g = todo.pop();
      if (keep.has(g) && g !== 0) continue;
      keep.add(g);
      const a = loc(g);
      if (loc(g + 1) - a < 10 || dv.getInt16(a) >= 0) continue;
      let p = a + 10, flags;
      do { // حرف مركب من حروف أخرى
        flags = dv.getUint16(p); const sub = dv.getUint16(p + 2);
        if (!keep.has(sub)) todo.push(sub);
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      } while (flags & 0x20);
    }
    const loca = new DataView(new ArrayBuffer((total + 1) * 4)), glyf = [];
    let pos = 0;
    for (let g = 0; g < total; g++) {
      loca.setUint32(g * 4, pos);
      if (!keep.has(g)) continue;
      const data = src.subarray(loc(g), loc(g + 1)), pad = (4 - data.length % 4) % 4;
      glyf.push(data, new Uint8Array(pad)); pos += data.length + pad;
    }
    loca.setUint32(total * 4, pos);
    const cut = (t) => src.slice(tables[t].off, tables[t].off + tables[t].len);
    const head = cut('head'); new DataView(head.buffer).setInt16(50, 1);
    const out = { glyf: concat(glyf), head, loca: new Uint8Array(loca.buffer) };
    ['cvt ', 'fpgm', 'hhea', 'hmtx', 'maxp', 'prep'].forEach((t) => { if (tables[t]) out[t] = cut(t); });
    const tags = Object.keys(out).sort(), dir = new DataView(new ArrayBuffer(12 + tags.length * 16));
    const pow = Math.floor(Math.log2(tags.length));
    dir.setUint32(0, 0x10000); dir.setUint16(4, tags.length); dir.setUint16(6, 16 << pow); dir.setUint16(8, pow); dir.setUint16(10, tags.length * 16 - (16 << pow));
    const chunks = []; let off = dir.byteLength;
    tags.forEach((t, i) => {
      const data = out[t], padded = new Uint8Array(data.length + (4 - data.length % 4) % 4);
      padded.set(data);
      const pv = new DataView(padded.buffer); let sum = 0;
      for (let j = 0; j < padded.length; j += 4) sum = (sum + pv.getUint32(j)) >>> 0;
      const p = 12 + i * 16;
      for (let j = 0; j < 4; j++) dir.setUint8(p + j, t.charCodeAt(j));
      dir.setUint32(p + 4, sum); dir.setUint32(p + 8, off); dir.setUint32(p + 12, data.length);
      chunks.push(padded); off += padded.length;
    });
    return concat([new Uint8Array(dir.buffer), ...chunks]);
  }
  async write(pdf) {
    const ttf = this.subset(), { dv, tables, upm, asc, desc } = this.d;
    const file = await pdf.stream(ttf, `/Length1 ${ttf.length}`);
    const ps = 'MMCVAA+' + this.d.name.replace(/-normal$/, '').replace(/[^A-Za-z0-9-]/g, '');
    const box = [36, 38, 40, 42].map((o) => Math.round(dv.getInt16(tables.head.off + o) * 1000 / upm)).join(' ');
    const fd = pdf.add(`<</Type/FontDescriptor/FontName/${ps}/Flags 4/FontBBox[${box}]/ItalicAngle 0/Ascent ${Math.round(asc * 1000)}/Descent ${Math.round(desc * 1000)}/CapHeight 700/StemV 80/FontFile2 ${file} 0 R>>`);
    const map = new Uint8Array(this.list.length * 2);
    this.list.forEach((x, i) => { map[i * 2] = x.gid >> 8; map[i * 2 + 1] = x.gid & 255; });
    const gidMap = await pdf.stream(map);
    const cidFont = pdf.add(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${ps}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${fd} 0 R/W[0[${this.list.map((x) => n(this.width(x.gid))).join(' ')}]]/CIDToGIDMap ${gidMap} 0 R>>`);
    const rows = this.list.map((x, i) => (x.text ? `<${hex4(i)}><${utf16(x.text)}>` : '')).filter(Boolean);
    let cmap = '/CIDInit/ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><FFFF>\nendcodespacerange\n';
    for (let i = 0; i < rows.length; i += 100) { const r = rows.slice(i, i + 100); cmap += `${r.length} beginbfchar\n${r.join('\n')}\nendbfchar\n`; }
    const uni = await pdf.stream(cmap + 'endcmap\nCMapName currentdict/CMap defineresource pop\nend\nend');
    return pdf.add(`<</Type/Font/Subtype/Type0/BaseFont/${ps}/Encoding/Identity-H/DescendantFonts[${cidFont} 0 R]/ToUnicode ${uni} 0 R>>`);
  }
}

/* ---------- قراءة CSS ---------- */
function color(s) {
  let m = /^rgba?\(([^)]+)\)/.exec(s);
  if (m) { const v = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat); return [v[0] / 255, v[1] / 255, v[2] / 255, v[3] === undefined ? 1 : v[3]]; }
  m = /^color\(srgb ([^)]+)\)/.exec(s);
  if (m) { const v = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); return [v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]]; }
  return s === 'transparent' ? [0, 0, 0, 0] : [0, 0, 0, 1];
}
function splitTop(s) {
  const out = []; let depth = 0, cur = '';
  for (const c of s) { if (c === '(') depth++; if (c === ')') depth--; if (c === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += c; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const px = (s) => parseFloat(s) || 0;

/* ---------- مسارات SVG (الأيقونات) ---------- */
function svgPath(d) {
  const tok = d.match(/[a-zA-Z]|-?(?:\d+\.\d*|\.\d+|\d+)(?:e-?\d+)?/g) || [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, c2 = null, cmd = '', out = '';
  // أعلام القوس كيقدرو يكونو لاصقين: "0 0 1" ولا "001"
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), bx = rel ? x : 0, by = rel ? y : 0;
    let ctrl = null;
    if (C === 'M') { x = sx = bx + num(); y = sy = by + num(); out += `${n(x)} ${n(y)} m\n`; cmd = rel ? 'l' : 'L'; }
    else if (C === 'L') { x = bx + num(); y = by + num(); out += `${n(x)} ${n(y)} l\n`; }
    else if (C === 'H') { x = bx + num(); out += `${n(x)} ${n(y)} l\n`; }
    else if (C === 'V') { y = by + num(); out += `${n(x)} ${n(y)} l\n`; }
    else if (C === 'C' || C === 'S') {
      let x1 = x, y1 = y;
      if (C === 'C') { x1 = bx + num(); y1 = by + num(); } else if (c2) { x1 = 2 * x - c2[0]; y1 = 2 * y - c2[1]; }
      const x2 = bx + num(), y2 = by + num(); x = bx + num(); y = by + num(); ctrl = [x2, y2];
      out += `${[x1, y1, x2, y2, x, y].map(n).join(' ')} c\n`;
    } else if (C === 'A') {
      const rx = num(), ry = num(), rot = num(), large = num(), sweep = num(), ex = bx + num(), ey = by + num();
      out += arc(x, y, rx, ry, rot, large, sweep, ex, ey); x = ex; y = ey;
    } else if (C === 'Z') { out += 'h\n'; x = sx; y = sy; }
    else throw new Error('svg ' + cmd);
    c2 = ctrl;
  }
  return out;
}
function arc(x1, y1, rx, ry, rot, large, sweep, x2, y2) {
  if (rot) throw new Error('svg arc');
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return `${n(x2)} ${n(y2)} l\n`;
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, lam = dx * dx / (rx * rx) + dy * dy / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const den = rx * rx * dy * dy + ry * ry * dx * dx;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - den) / den));
  const cxp = k * rx * dy / ry, cyp = -k * ry * dx / rx, cx = cxp + (x1 + x2) / 2, cy = cyp + (y1 + y2) / 2;
  let a = Math.atan2((dy - cyp) / ry, (dx - cxp) / rx), da = Math.atan2((-dy - cyp) / ry, (-dx - cxp) / rx) - a;
  if (sweep && da < 0) da += 2 * Math.PI; if (!sweep && da > 0) da -= 2 * Math.PI;
  const seg = Math.ceil(Math.abs(da) / (Math.PI / 2)), st = da / seg, t = 4 / 3 * Math.tan(st / 4);
  let out = '';
  for (let i = 0; i < seg; i++, a += st) {
    const b = a + st, p = (u, v) => [cx + rx * u, cy + ry * v];
    out += [...p(Math.cos(a) - t * Math.sin(a), Math.sin(a) + t * Math.cos(a)), ...p(Math.cos(b) + t * Math.sin(b), Math.sin(b) - t * Math.cos(b)), ...p(Math.cos(b), Math.sin(b))].map(n).join(' ') + ' c\n';
  }
  return out;
}
function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  if (r <= 0.05) return `${n(x)} ${n(y)} ${n(w)} ${n(h)} re\n`;
  const k = r * 0.4477;
  return `${n(x + r)} ${n(y)} m\n${n(x + w - r)} ${n(y)} l\n${[x + w - k, y, x + w, y + k, x + w, y + r].map(n).join(' ')} c\n` +
    `${n(x + w)} ${n(y + h - r)} l\n${[x + w, y + h - k, x + w - k, y + h, x + w - r, y + h].map(n).join(' ')} c\n` +
    `${n(x + r)} ${n(y + h)} l\n${[x + k, y + h, x, y + h - k, x, y + h - r].map(n).join(' ')} c\n` +
    `${n(x)} ${n(y + r)} l\n${[x, y + k, x + k, y, x + r, y].map(n).join(' ')} c\nh\n`;
}

/* ---------- الرسم ---------- */
class Painter {
  constructor(sheet, fontKey, pages, pageH) {
    this.pageH = pageH;
    this.sheet = sheet; this.fontKey = fontKey; this.o = sheet.getBoundingClientRect();
    this.pages = Array.from({ length: pages }, () => []);
    this.fonts = {}; this.used = {}; this.alphas = new Map(); this.shadings = []; this.images = [];
  }
  async load() {
    await Promise.all(['arabic', 'latin'].flatMap((s) => [400, 700].map(async (w) => { this.fonts[s + w] = await loadFont(this.fontKey, s, w); })));
  }
  // كنزيدو الرسم فكل صفحة كيقيسها
  emit(y, h, op) {
    if (this.hold) { this.hold.push([y, h, op]); return; }
    const H = this.pageH;
    if (this.only >= 0) { this.pages[this.only].push(op); return; } // شريحة: ما كتخرجش لصفحة أخرى
    this.pages.forEach((ops, i) => { if (y + h > i * H + 0.01 && y < (i + 1) * H - 0.01) ops.push(op); });
  }
  gs(a) {
    if (a >= 0.999) return '';
    const k = a.toFixed(3);
    if (!this.alphas.has(k)) this.alphas.set(k, 'A' + this.alphas.size);
    return `/${this.alphas.get(k)} gs\n`;
  }
  fill(path, c, alpha, y, h, rule = 'f') {
    const a = c[3] * alpha;
    if (a > 0.002) this.emit(y, h, `q\n${this.gs(a)}${c.slice(0, 3).map(n).join(' ')} rg\n${path}${rule}\nQ`);
  }
  box(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left - this.o.left, y: r.top - this.o.top, w: r.width, h: r.height };
  }

  walk(el, alpha) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    alpha *= parseFloat(cs.opacity);
    if (el.dataset && el.dataset.page) this.only = +el.dataset.page;
    if (el.localName === 'table') this.lines = [];
    if (el.localName === 'svg') return this.svg(el, cs, alpha);
    this.decor(el, cs, alpha);
    if (cs.display === 'list-item') this.marker(el, cs, alpha);
    for (const c of el.childNodes) {
      if (c.nodeType === 3) this.text(c, cs, alpha);
      else if (c.nodeType === 1) this.walk(c, alpha);
    }
    // حدود الجدول فالآخر، باش خلفية الخانة اللي حداها ما تغطيهاش
    if (el.localName === 'table') { const L = this.lines; this.lines = null; L.forEach((o) => this.emit(...o)); }
  }

  decor(el, cs, alpha) {
    if (cs.display === 'inline' && !el.classList.contains('ps')) return;
    let b = this.box(el);
    if (!b.w || !b.h) return;
    const m = /^matrix\(([^)]+)\)/.exec(cs.transform);
    const mt = m && m[1].split(',').map(parseFloat);
    const rs = cs.borderTopLeftRadius;
    if (mt && Math.abs(mt[1]) > 0.001) { // معين صغير دائر 45 درجة
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, w = el.offsetWidth, h = el.offsetHeight;
      const c = color(cs.backgroundColor);
      this.emit(b.y, b.h, `q\n${this.gs(alpha)}${c.slice(0, 3).map(n).join(' ')} rg\n${mt.slice(0, 4).map(n).join(' ')} ${n(cx)} ${n(cy)} cm\n${roundRect(-w / 2, -h / 2, w, h, px(rs))}f\nQ`);
      return;
    }
    const rad = rs.indexOf('%') > 0 ? px(rs) / 100 * Math.min(b.w, b.h) : px(rs);
    const bw = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(px);
    if (cs.boxShadow !== 'none') {
      for (const s of splitTop(cs.boxShadow).reverse()) { // غير الدوائر بلا ضباب
        const c = /^(?:rgba?|color)\([^)]*\)/.exec(s), v = s.replace(c ? c[0] : '', '').trim().split(/\s+/).map(px);
        if (!c || v[2] || !v[3]) continue;
        const e = v[3];
        this.fill(roundRect(b.x - e, b.y - e, b.w + 2 * e, b.h + 2 * e, rad ? rad + e : 0), color(c[0]), alpha, b.y - e, b.h + 2 * e);
      }
    }
    const poly = /^polygon\((.+)\)$/.exec(cs.clipPath);
    const bg = color(cs.backgroundColor);
    if (poly) {
      const pts = splitTop(poly[1]).map((p) => p.split(/\s+/).map((v, i) => (v.endsWith('%') ? px(v) / 100 * (i ? b.h : b.w) : px(v))));
      this.fill(pts.map((p, i) => `${n(b.x + p[0])} ${n(b.y + p[1])} ${i ? 'l' : 'm'}\n`).join('') + 'h\n', bg, alpha, b.y, b.h);
      return;
    }
    if (bg[3]) this.fill(roundRect(b.x, b.y, b.w, b.h, rad), bg, alpha, b.y, b.h);
    if (cs.backgroundImage !== 'none') this.bgImage(cs.backgroundImage, b);
    if (el.localName === 'img') this.photo(el, b, rad, bw[0]);
    const solid = ['Top', 'Right', 'Bottom', 'Left'].map((s) => cs[`border${s}Style`] === 'solid');
    if (!bw.some((w, i) => w && solid[i])) return;
    const bc = ['Top', 'Right', 'Bottom', 'Left'].map((s) => color(cs[`border${s}Color`]));
    if (this.lines) this.hold = this.lines;
    if (bw.every((w) => w === bw[0]) && solid.every(Boolean)) {
      const w = bw[0];
      this.fill(roundRect(b.x, b.y, b.w, b.h, rad) + roundRect(b.x + w, b.y + w, b.w - 2 * w, b.h - 2 * w, Math.max(0, rad - w)), bc[0], alpha, b.y, b.h, 'f*');
    } else {
      const R = [[b.x, b.y, b.w, bw[0]], [b.x + b.w - bw[1], b.y, bw[1], b.h], [b.x, b.y + b.h - bw[2], b.w, bw[2]], [b.x, b.y, bw[3], b.h]];
      R.forEach((r, i) => { if (bw[i] && solid[i]) this.fill(roundRect(...r, 0), bc[i], alpha, r[1], r[3]); });
    }
    this.hold = null;
  }

  bgImage(img, b) {
    if (/^url\(/.test(img)) { // شريط الزخرفة
      let p = '';
      for (let x = 0; x < b.w; x += 26) {
        const cx = b.x + x + 13, cy = b.y + 13, d = 6 * Math.SQRT2;
        p += roundRect(cx - 6, cy - 6, 12, 12, 0) + `${n(cx - d)} ${n(cy)} m\n${n(cx)} ${n(cy - d)} l\n${n(cx + d)} ${n(cy)} l\n${n(cx)} ${n(cy + d)} l\nh\n` + roundRect(cx - 2.4, cy - 2.4, 4.8, 4.8, 2.4);
      }
      this.emit(b.y, b.h, `q\n${roundRect(b.x, b.y, b.w, b.h, 0)}W n\n${this.gs(0.75)}1 1 1 RG 1.2 w\n${p}S\nQ`);
      return;
    }
    const g = /^(repeating-)?linear-gradient\((.+)\)$/.exec(img);
    if (!g) return;
    let parts = splitTop(g[2]), deg = 180;
    if (/deg$/.test(parts[0])) deg = px(parts.shift()); else if (/^to /.test(parts[0])) parts.shift();
    const stops = parts.map((s) => { const c = /^(?:rgba?|color)\([^)]*\)|^transparent/.exec(s)[0]; return { c: color(c), pos: s.slice(c.length).trim() }; });
    if (g[1]) { // خط متقطع
      const on = px(stops[0].pos.split(/\s+/).pop()) || px(stops[1].pos), all = px(stops[stops.length - 1].pos.split(/\s+/).pop());
      let p = '';
      for (let x = 0; x < b.w; x += all) p += roundRect(b.x + x, b.y, Math.min(on, b.w - x), b.h, 0);
      this.fill(p, stops[0].c, 1, b.y, b.h);
      return;
    }
    const f = (a, c) => `<</FunctionType 2/Domain[0 1]/C0[${a.slice(0, 3).map(n).join(' ')}]/C1[${c.slice(0, 3).map(n).join(' ')}]/N 1>>`;
    const fns = stops.slice(1).map((s, i) => f(stops[i].c, s.c)), k = fns.length;
    const fn = k === 1 ? fns[0] : `<</FunctionType 3/Domain[0 1]/Functions[${fns.join('')}]/Bounds[${fns.slice(1).map((_, i) => n((i + 1) / k)).join(' ')}]/Encode[${fns.map(() => '0 1').join(' ')}]>>`;
    const co = deg === 90 ? [b.x, b.y, b.x + b.w, b.y] : [b.x, b.y, b.x, b.y + b.h];
    this.shadings.push(`<</ShadingType 2/ColorSpace/DeviceRGB/Coords[${co.map(n).join(' ')}]/Function ${fn}/Extend[true true]>>`);
    this.emit(b.y, b.h, `q\n${roundRect(b.x, b.y, b.w, b.h, 0)}W n\n/S${this.shadings.length - 1} sh\nQ`);
  }

  photo(el, b, rad, bw) {
    const m = /^data:image\/jpeg;base64,(.+)$/.exec(el.src);
    if (!m || !el.naturalWidth) return;
    const iw = el.naturalWidth, ih = el.naturalHeight, x = b.x + bw, y = b.y + bw, w = b.w - 2 * bw, h = b.h - 2 * bw;
    this.images.push({ data: bytes(atob(m[1])), w: iw, h: ih, dict: '/ColorSpace/DeviceRGB/Filter/DCTDecode', raw: true });
    const k = Math.max(w / iw, h / ih), dw = iw * k, dh = ih * k;
    this.emit(y, h, `q\n${roundRect(x, y, w, h, Math.max(0, rad - bw))}W n\n${n(dw)} 0 0 ${n(-dh)} ${n(x + (w - dw) / 2)} ${n(y + (h + dh) / 2)} cm\n/I${this.images.length - 1} Do\nQ`);
  }

  svg(el, cs, alpha) {
    const b = this.box(el), c = color(cs.fill === 'currentcolor' ? cs.color : cs.fill), k = b.w / 24;
    if (!b.w) return;
    if (el.classList.contains('ch')) return this.chart(el, b, alpha);
    const p = Array.from(el.querySelectorAll('path'), (x) => svgPath(x.getAttribute('d'))).join('');
    this.emit(b.y, b.h, `q\n${this.gs(c[3] * alpha)}${c.slice(0, 3).map(n).join(' ')} rg\n${n(k)} 0 0 ${n(k)} ${n(b.x)} ${n(b.y)} cm\n${p}f\nQ`);
  }

  // مبيان: كل مسار بلونو وخطو (صانع الجداول)
  chart(el, b, alpha) {
    const ops = Array.from(el.querySelectorAll('path'), (p) => {
      const at = (k) => p.getAttribute(k), rgb = (h) => [1, 3, 5].map((i) => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(' ');
      const fill = at('fill') !== 'none', stroke = at('stroke');
      return `q\n${this.gs(alpha * (parseFloat(at('fill-opacity')) || 1))}${fill ? rgb(at('fill')) + ' rg\n' : ''}${stroke ? `${rgb(stroke)} RG ${n(px(at('stroke-width')))} w 1 j ${fill ? 0 : 1} J\n` : ''}${svgPath(at('d'))}${fill ? (stroke ? 'B' : 'f') : 'S'}\nQ`;
    }).join('\n');
    const k = b.w / (px((el.getAttribute('viewBox') || '').split(' ')[2]) || b.w); // الشرائح كتكبر المبيان
    this.emit(b.y, b.h, `q\n${n(k)} 0 0 ${n(k)} ${n(b.x)} ${n(b.y)} cm\n${ops}\nQ`);
  }

  marker(el, cs, alpha) {
    if (cs.listStyleType !== 'disc') return;
    const b = this.box(el), fs = px(cs.fontSize), r = fs * 0.195, lh = px(cs.lineHeight) || fs * 1.55;
    const x = cs.direction === 'rtl' ? b.x + b.w + fs * 0.62 : b.x - fs * 0.62, y = b.y + lh / 2 + fs * 0.04;
    this.fill(roundRect(x - r, y - r, 2 * r, 2 * r, r), color(cs.color), alpha, y - r, 2 * r);
  }

  text(node, cs, alpha) {
    const str = node.data;
    if (!str.trim()) return;
    const w = parseInt(cs.fontWeight, 10) >= 600 ? 700 : 400, ar = this.fonts['arabic' + w], la = this.fonts['latin' + w];
    const isAr = (cp) => (cp >= 0x600 && cp <= 0x6FF) || (cp >= 0x750 && cp <= 0x77F) || (cp >= 0x870 && cp <= 0x8FF) || (cp >= 0xFB50 && cp <= 0xFEFC);
    const fontOf = (cp) => (isAr(cp) && ar.chars.has(cp) ? ar : la.chars.has(cp) ? la : ar.chars.has(cp) ? ar : null);
    const range = document.createRange();
    const rect = (a, b) => {
      range.setStart(node, a); range.setEnd(node, b);
      const rs = Array.from(range.getClientRects()).filter((r) => r.width > 0.01);
      return rs.length ? rs : null;
    };
    // النوع: S فراغ، R عربي، L لاتيني وأرقام، N رموز (واحد بواحد)، X حرف ما كاينش فالخط
    const chars = [];
    for (let i = 0; i < str.length;) {
      const cp = str.codePointAt(i), len = cp > 0xFFFF ? 2 : 1, ch = str.substr(i, len);
      let t;
      if (/\s/.test(ch)) t = 'S';
      else if (cp === 0x200D || (cp >= 0xFE00 && cp <= 0xFE0F)) t = chars.length ? chars[chars.length - 1].t : 'N';
      else if (cp >= 0x200B && cp <= 0x200F) { i += len; continue; }
      else if (!fontOf(cp)) t = 'X';
      else if (/\p{M}/u.test(ch) && chars.length) t = chars[chars.length - 1].t;
      else if ((cp >= 0x660 && cp <= 0x669) || (cp >= 0x6F0 && cp <= 0x6F9)) t = 'L';
      else if (isAr(cp)) t = 'R';
      else if (/[\p{L}\p{N}]/u.test(ch)) t = 'L';
      else t = 'N';
      chars.push({ i, len, t, f: t === 'X' ? null : fontOf(cp) });
      i += len;
    }
    const toks = [];
    for (const c of chars) {
      const p = toks[toks.length - 1], mark = /\p{M}/u.test(str.substr(c.i, c.len));
      if (p && p.end === c.i && p.t === c.t && (p.f === c.f || mark) && c.t !== 'S' && (c.t !== 'N' || mark)) p.end += c.len;
      else toks.push({ t: c.t, f: c.f, a: c.i, end: c.i + c.len });
    }
    const draw = (t) => {
      const rs = rect(t.a, t.end);
      if (!rs) return;
      // كلمة طويلة تقسمات على سطرين
      if (rs.length > 1 && t.end - t.a > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 2) {
        let a = t.a, top = null;
        for (let i = t.a; i < t.end; i++) {
          const r = rect(i, i + 1); if (!r) continue;
          if (top !== null && Math.abs(r[0].top - top) > 2) { draw({ ...t, a, end: i }); a = i; }
          top = r[0].top;
        }
        if (a > t.a) draw({ ...t, a });
        return;
      }
      const r = { left: Math.min(...rs.map((q) => q.left)), right: Math.max(...rs.map((q) => q.right)), top: rs[0].top, height: rs[0].height };
      let rtl = t.t === 'R';
      if (t.t === 'N') { // اتجاه القوس كنعرفوه من بلاصة الحرف اللي حداه
        const nb = t.end < str.length && rect(t.end, t.end + 1), pb = t.a > 0 && rect(t.a - 1, t.a);
        if (nb && Math.abs(nb[0].top - r.top) < 3) rtl = nb[0].left < r.left - 0.01;
        else if (pb && Math.abs(pb[0].top - r.top) < 3) rtl = pb[0].left > r.left + 0.01;
        else rtl = cs.direction === 'rtl';
      }
      let s = str.slice(t.a, t.end);
      if (cs.textTransform === 'uppercase') s = s.toLocaleUpperCase();
      if (t.t === 'X') this.raster(s, r, cs, alpha);
      else this.word(t.t === 'S' ? ' ' : s, t.t === 'S' ? la : t.f, r, rtl, cs, alpha, la.asc);
    };
    toks.forEach(draw);
    // فراغ ما كيبانش فالآخر، باش البرامج اللي كتقرا الـ PDF ما تلصقش الإيميل مع المدينة
    const last = toks[toks.length - 1], e = last.t !== 'S' && rect(last.a, last.end);
    if (e) { const x = cs.direction === 'rtl' ? e[0].left : e[0].right; this.word(' ', la, { left: x, right: x, top: e[0].top, height: e[0].height }, false, cs, alpha, la.asc); }
  }

  word(s, f, r, rtl, cs, alpha, asc) {
    const fs = px(cs.fontSize), ls = px(cs.letterSpacing);
    const buf = new hb.Buffer();
    buf.addText(s);
    buf.guessSegmentProperties();
    buf.setDirection(rtl ? hb.Direction.RTL : hb.Direction.LTR);
    hb.shape(f.font, buf, ls ? ['liga', 'clig'].map((t) => new hb.Feature(t, 0)) : undefined);
    const gi = buf.getGlyphInfos(), gp = buf.getGlyphPositions();
    if (!gi.length) return;
    if (!this.used[f.name]) this.used[f.name] = new UsedFont(f, 'F' + Object.keys(this.used).length);
    const uf = this.used[f.name];
    const starts = Array.from(new Set(gi.map((g) => g.cluster))).sort((a, b) => a - b);
    const textOf = {}; starts.forEach((c, i) => { textOf[c] = s.slice(c, starts[i + 1]); });
    const w = gp.reduce((a, p) => a + p.xAdvance, 0) * fs / 1000, W = r.right - r.left;
    // الفرق مع القياس ديال المتصفح: كيتفرق بين الحروف ولا بتمديد خفيف
    const gap = ls ? (W - w) / starts.length : 0, sx = ls || w < 0.01 || W < 0.01 ? 1 : W / w;
    const x0 = r.left - this.o.left, y0 = r.top - this.o.top + Math.round(asc * fs);
    let x = 0, prev = null, ops = '';
    const done = new Set();
    gi.forEach((g, i) => {
      if (prev !== null && g.cluster !== prev) x += gap;
      prev = g.cluster;
      const p = gp[i];
      // النص كيتعلق بالحرف الأصلي ماشي بالنقط اللي فوقو
      const base = !done.has(g.cluster) && (p.xAdvance > 0 || !gi.some((q, j) => q.cluster === g.cluster && gp[j].xAdvance > 0));
      if (base) done.add(g.cluster);
      const cid = uf.cid(g.codepoint, base ? textOf[g.cluster] : '');
      ops += `${n(sx)} 0 0 -1 ${n(x0 + (x + p.xOffset * fs / 1000) * sx)} ${n(y0 - p.yOffset * fs / 1000)} Tm\n<${hex4(cid)}> Tj\n`;
      x += p.xAdvance * fs / 1000;
    });
    const c = color(cs.color), top = r.top - this.o.top, i = Math.max(0, Math.min(this.pages.length - 1, Math.floor((top + r.height / 2) / this.pageH)));
    this.pages[i].push(`q\n${this.gs(c[3] * alpha)}${c.slice(0, 3).map(n).join(' ')} rg\nBT\n/${uf.res} ${n(fs)} Tf\n${ops}ET\nQ`);
  }

  // رموز ما كايناش فالخطوط (إيموجي، حروف أخرى): كنرسموها كصورة صغيرة
  raster(s, r, cs, alpha) {
    const k = 4, w = Math.ceil(r.right - r.left) + 4, h = Math.ceil(r.height) + 4;
    const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
    const g = cv.getContext('2d'); g.scale(k, k);
    g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'alphabetic'; g.direction = 'ltr';
    g.fillText(s, 2, 2 + Math.round(this.fonts.latin400.asc * px(cs.fontSize)));
    const d = g.getImageData(0, 0, cv.width, cv.height).data, rgb = new Uint8Array(cv.width * cv.height * 3), a = new Uint8Array(cv.width * cv.height);
    for (let i = 0; i < a.length; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; a[i] = d[i * 4 + 3]; }
    this.images.push({ data: rgb, mask: a, w: cv.width, h: cv.height, dict: '/ColorSpace/DeviceRGB' });
    const y = r.top - this.o.top - 2;
    this.emit(y, h, `q\n${this.gs(alpha)}${n(w)} 0 0 ${n(-h)} ${n(r.left - this.o.left - 2)} ${n(y + h)} cm\n/I${this.images.length - 1} Do\nQ`);
  }
}

// ::before و ::after ما عندهمش بلاصة نقدرو نقراوها: كنعوضوهم بعناصر حقيقية بنفس الشكل
const PS_PROPS = ['position', 'top', 'left', 'right', 'bottom', 'display', 'flexGrow', 'flexShrink', 'flexBasis', 'width', 'height', 'boxSizing',
  'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'backgroundColor', 'backgroundImage', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderTopLeftRadius', 'clipPath', 'transform', 'color', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight'];
function flatten(sheet) {
  const todo = [];
  for (const el of sheet.querySelectorAll('*')) {
    for (const which of ['::before', '::after']) {
      const cs = getComputedStyle(el, which);
      if (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none') continue;
      const st = {}; PS_PROPS.forEach((p) => { st[p] = cs[p]; });
      if (cs.display === 'inline') st.width = st.height = 'auto';
      todo.push([el, which, cs.content.replace(/^["']|["']$/g, ''), st]);
    }
  }
  sheet.classList.add('flat');
  for (const [el, which, txt, st] of todo) {
    const p = document.createElement('mm-p');
    p.className = 'ps'; p.textContent = txt; Object.assign(p.style, st);
    if (which === '::before') el.prepend(p); else el.append(p);
  }
}

/* sheet: ورقة ظاهرة فالصفحة بلا تصغير (794px، ولا 1123px إلا كانت بالعرض: opt.land).
 * opt.size: [العرض، الطول] بالبيكسل لقياس آخر (الشرائح 1280×720) */
export async function makePdf(sheet, opt) {
  const z = opt.size, k = z ? 0.75 : PT;
  const pageH = z ? z[1] : opt.land ? PAGE_W : PAGE_H, box = z ? `${n(z[0] * k)} ${n(z[1] * k)}` : opt.land ? '841.89 595.28' : '595.28 841.89';
  const painter = new Painter(sheet, opt.font, opt.pages, pageH);
  await painter.load();
  flatten(sheet);
  painter.o = sheet.getBoundingClientRect();
  painter.walk(sheet.querySelector('.pg'), 1);

  const pdf = new Pdf(), root = pdf.ref(), tree = pdf.ref();
  const fonts = [], gs = [], xo = [], sh = [], kids = [];
  for (const f of Object.values(painter.used)) fonts.push(`/${f.res} ${await f.write(pdf)} 0 R`);
  painter.alphas.forEach((name, a) => gs.push(`/${name}<</ca ${n(+a)}/CA ${n(+a)}>>`));
  painter.shadings.forEach((s, i) => sh.push(`/S${i} ${pdf.add(s)} 0 R`));
  for (let i = 0; i < painter.images.length; i++) {
    const im = painter.images[i], size = `/Type/XObject/Subtype/Image/Width ${im.w}/Height ${im.h}/BitsPerComponent 8`;
    const mask = im.mask ? `/SMask ${await pdf.stream(im.mask, size + '/ColorSpace/DeviceGray')} 0 R` : '';
    xo.push(`/I${i} ${await pdf.stream(im.data, size + im.dict + mask, !im.raw)} 0 R`);
  }
  const res = pdf.add(`<</Font<<${fonts.join('')}>>/ExtGState<<${gs.join('')}>>/XObject<<${xo.join('')}>>/Shading<<${sh.join('')}>>>>`);
  for (let i = 0; i < painter.pages.length; i++) {
    const body = await pdf.stream(`${k.toFixed(6)} 0 0 ${(-k).toFixed(6)} 0 ${((i + 1) * pageH * k).toFixed(3)} cm\n${painter.pages[i].join('\n')}`);
    kids.push(pdf.add(`<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${box}]/Resources ${res} 0 R/Contents ${body} 0 R>>`));
  }
  pdf.set(tree, `<</Type/Pages/Count ${kids.length}/Kids[${kids.map((k) => k + ' 0 R').join(' ')}]>>`);
  pdf.set(root, `<</Type/Catalog/Pages ${tree} 0 R/Lang(${opt.lang === 'fr' ? 'fr-MA' : 'ar-MA'})/ViewerPreferences<</DisplayDocTitle true${opt.lang === 'fr' ? '' : '/Direction/R2L'}>>>>`);
  const info = pdf.add(`<</Title<FEFF${utf16(opt.title || 'CV')}>/Creator(Mobaratmaroc)>>`);
  return pdf.build(root, info);
}
