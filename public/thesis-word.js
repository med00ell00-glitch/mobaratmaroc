/* ملف Word ديال البحث: أنماط حقيقية (Titre 1, 2, 3)، ترقيم أوتوماتيكي، فهرس كيتحدث، وأقسام بترقيم مختلف للصفحات.
 * مكتوب بلا مكتبة. الأجزاء جايين من thesis-model.js، والضغط (zip) من doc-word.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./doc-word'));
  else root.ThesisWord = factory(root.DocWord);
})(typeof self !== 'undefined' ? self : this, function (DocWord) {
  'use strict';

  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var NS = ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  var FONT = { plex: 'Arial', amiri: 'Times New Roman' }, W = 9071; // A4 ناقص 2.5 سم من كل جهة
  var LTR = /[A-Za-zÀ-ɏ0-9+](?:[A-Za-zÀ-ɏ0-9 .,:;\/@+_'’°%&#=?~()-]*[A-Za-zÀ-ɏ0-9%])?/g, AR = /[\u0600-\u06FF]/;
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* نص ==> أجزاء: ar = الفقرة من اليمين. الحروف اللاتينية والأرقام كتبقى من اليسار */
  function split(t, ar) {
    var out = [], at = 0, m, re = ar ? new RegExp(LTR.source, 'g') : /[\u0600-\u06FF](?:[\u0600-\u06FF\s،؛]*[\u0600-\u06FF])?/g;
    while ((m = re.exec(t))) { if (m.index > at) out.push([t.slice(at, m.index), ar]); out.push([m[0], !ar]); at = m.index + m[0].length; }
    if (at < t.length) out.push([t.slice(at), ar]);
    return out;
  }
  // st: b غليظ، i مائل، sz نصف نقطة، color، rs نمط
  function run(t, ar, st) {
    st = st || {};
    return split(String(t), ar).map(function (r) {
      return '<w:r><w:rPr>' + (st.rs ? '<w:rStyle w:val="' + st.rs + '"/>' : '') + (st.b ? '<w:b/><w:bCs/>' : '') + (st.i ? '<w:i/><w:iCs/>' : '') + (st.color ? '<w:color w:val="' + st.color + '"/>' : '') +
        (st.sz ? '<w:sz w:val="' + st.sz + '"/><w:szCs w:val="' + st.sz + '"/>' : '') + (r[1] ? '<w:rtl/>' : '') + '</w:rPr><w:t xml:space="preserve">' + (ar && !r[1] && /[^A-Za-z\d]/.test(r[0]) ? '\u200e' : '') + esc(r[0]) + '</w:t></w:r>';
    }).join('');
  }
  var fld = function (code, inner) {
    return '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' + esc(code) + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' + inner + '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
  };
  var bookmark = function (id, inner) { var n = id.replace(/\D/g, '') * 1 + (/^h/.test(id) ? 0 : /^tab/.test(id) ? 1000 : 2000); return '<w:bookmarkStart w:id="' + n + '" w:name="_Toc9' + (10000000 + n) + '"/>' + inner + '<w:bookmarkEnd w:id="' + n + '"/>'; };
  var anchor = function (id) { return /"(_Toc\d+)"/.exec(bookmark(id, ''))[1]; };

  /* الصورة ديال الشعار: data URL (PNG) ==> بايتات */
  function bytes(u) { var s = atob(u.split(',')[1]), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

  /* ---------- الفقرات ---------- */
  function make(doc, st, pageOf) {
    var ar = st.lang === 'ar', col = st.color.replace('#', '').toUpperCase(), media = [], rels = [];
    pageOf = pageOf || function () { return ''; };
    // o: s نمط، jc، before/after/line، keep، lang، x زيادات
    function p(inner, o) {
      o = o || {};
      var other = o.lang && (o.lang === 'ar') !== ar;
      return '<w:p><w:pPr>' + (o.s ? '<w:pStyle w:val="' + o.s + '"/>' : '') + (o.keep ? '<w:keepNext/>' : '') + (o.bdr || '') + (o.shd || '') +
        (other ? '<w:bidi w:val="' + (o.lang === 'ar' ? 1 : 0) + '"/>' : '') +
        (o.before !== undefined || o.after !== undefined || o.line ? '<w:spacing' + (o.before !== undefined ? ' w:before="' + o.before + '"' : '') + (o.after !== undefined ? ' w:after="' + o.after + '"' : '') + (o.line ? ' w:line="' + o.line + '" w:lineRule="auto"' : '') + '/>' : '') +
        (o.ind || '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + (o.sect || '') + '</w:pPr>' + inner + '</w:p>';
    }
    var rtl = function (o) { return o && o.lang ? o.lang === 'ar' : ar; };
    var cell = function (w, inner, o) { o = o || {}; return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + '</w:tcPr>' + inner + '</w:tc>'; };
    function table(ws, rows, border, center) {
      var tot = ws.reduce(function (a, b) { return a + b; }, 0);
      return '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + tot + '" w:type="dxa"/>' + (center ? '<w:jc w:val="center"/>' : '') +
        (border ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="8A9590"/>'; }).join('') + '</w:tblBorders>' : '') +
        '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + ws.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' +
        rows.map(function (r) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + r.join('') + '</w:tr>'; }).join('') + '</w:tbl>';
    }
    // فقرة بلا مسافات زايدة: الغلاف والجداول
    var tight = function (t, o) { o = o || {}; return p(run(t, ar, o), { s: 'Tight', jc: o.jc, before: o.before || 0, after: o.after === undefined ? 40 : o.after, keep: o.keep, bdr: o.bdr, shd: o.shd, ind: o.ind }); };

    function picture(url, w, h) {
      var n = media.length + 1, k = Math.min(150 / w, 72 / h), cx = Math.round(w * k * 12700), cy = Math.round(h * k * 12700); // pt ==> EMU
      media.push(['word/media/logo' + n + '.png', bytes(url)]);
      rels.push('<Relationship Id="rIdImg' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo' + n + '.png"/>');
      return '<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + n + '" name="Logo ' + n + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + n + '" name="logo' + n + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg' + n + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    }

    /* ---------- الغلاف ---------- */
    var gapP = function (pt) { return pt > 0 ? '<w:p><w:pPr><w:pStyle w:val="Tight"/><w:spacing w:before="0" w:after="0" w:line="' + Math.max(20, pt * 20) + '" w:lineRule="exact"/></w:pPr></w:p>' : ''; };
    var cover = doc.cover.map(function (b) {
      var at = Math.round(b.before * 20);
      if (b.k === 'line') return tight(b.t, { sz: Math.round(b.sz * 2), b: b.b, color: b.c ? col : '', jc: 'center', before: at });
      if (b.k === 'title') {
        var line = function (s) { return '<w:' + s + ' w:val="single" w:sz="18" w:space="10" w:color="' + col + '"/>'; }, band = st.look === 'band', rules = st.look === 'lines';
        var o = { sz: b.sz * 2, b: 1, color: band ? 'FFFFFF' : col, jc: 'center', shd: band ? '<w:shd w:val="clear" w:color="auto" w:fill="' + col + '"/>' : '', ind: '<w:ind w:left="284" w:right="284"/>' };
        // الحدود كيتجمعو بين فقرتين متتابعتين إلا كانو بحال بحال
        o.bdr = rules ? '<w:pBdr>' + line('top') + line('bottom') + '</w:pBdr>' : band ? '<w:pBdr>' + ['top', 'left', 'bottom', 'right'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="' + (s === 'top' || s === 'bottom' ? 12 : 4) + '" w:color="' + col + '"/>'; }).join('') + '</w:pBdr>' : '';
        return gapP(b.before) + tight(b.t, Object.assign({}, o, { after: 0 })) + (b.sub ? tight(b.sub, Object.assign({}, o, { sz: 30, b: 0, after: 0 })) : '');
      }
      if (b.k === 'two') {
        var side = function (G) { return G.map(function (g, j) { return g.map(function (t, i) { return tight(t, { b: !i, sz: i ? 28 : 26, color: i ? '' : col, before: !i && j ? 120 : 0 }); }).join(''); }).join('') || tight('', {}); };
        return gapP(b.before) + (b.a.length && b.b.length ? table([W / 2 | 0, W / 2 | 0], [[cell(W / 2 | 0, side(b.a)), cell(W / 2 | 0, side(b.b))]]) : side(b.a.length ? b.a : b.b));
      }
      if (b.k === 'jury') return gapP(5) + table([4600, 3400], b.rows.map(function (r) { return [cell(4600, tight(r[0], { sz: 25 })), cell(3400, tight(r[1], { sz: 25 }))]; }), 0, 1);
      if (b.k === 'logos') return b.L.length > 1 ? table([W / 2 | 0, W / 2 | 0], [b.L.map(function (l, i) { return cell(W / 2 | 0, p(picture(l.u, l.w, l.h), { s: 'Tight', jc: i ? 'right' : 'left' })); })]) : p(picture(b.L[0].u, b.L[0].w, b.L[0].h), { s: 'Tight', jc: 'center' });
      return '';
    }).join('');

    /* ---------- الأجزاء ---------- */
    var toc = function (code, items, s, num) {
      var hasX = items.map(function (b) {
        var no = pageOf(b.id), t = b.k === 'cap' ? b.w + ' ' + b.n + (ar ? ': ' : ' : ') + b.t : (b.n ? b.n + ' ' : '') + b.t;
        return [s || 'TOC' + (b.d + 1), '<w:hyperlink w:anchor="' + anchor(b.id) + '" w:history="1">' + run(t, ar) + '<w:r><w:tab/></w:r>' + fld('PAGEREF ' + anchor(b.id) + ' \\h', run(no, ar)) + '</w:hyperlink>'];
      }), n = hasX.length;
      if (!n) return p('', {});
      var open = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' + esc(code) + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>';
      return hasX.map(function (x, i) { return p((i ? '' : open) + x[1] + (i === n - 1 ? '<w:r><w:fldChar w:fldCharType="end"/></w:r>' : ''), { s: x[0] }); }).join('');
    };
    var SEQ = { tab: ar ? 'جدول' : 'Tableau', fig: ar ? 'شكل' : 'Figure' };
    function block(b) {
      var R = rtl(b);
      switch (b.k) {
        case 'fh': return p(run(b.t, R), { s: 'FrontTitle', lang: b.lang });
        case 'h': return p(bookmark(b.id, run(b.t, ar)), { s: b.n ? 'Heading' + (b.d + 1) : 'HeadingFree' });
        case 'h2x': return p(run(b.t, ar), { s: 'AnnexTitle' });
        case 'p': return p((b.b ? run(b.b, R, { b: 1 }) : '') + run(b.t, R, b.e ? { rs: 'Guide' } : 0), { lang: b.lang, s: b.hang ? 'Bibliography' : '', jc: b.c ? 'center' : '' });
        case 'src': return p(run(b.t, ar, { rs: 'Guide' }), { s: 'Source' });
        case 'cap': return p(bookmark(b.id, run(b.w + ' ', ar) + fld('SEQ ' + SEQ[b.of] + ' \\* ARABIC', run(String(b.n), ar)) + run(ar ? ': ' : ' : ', ar) + run(b.t, ar)), { s: 'Caption', keep: b.of === 'tab' });
        case 'table': var w = Math.floor(W / b.head.length); return table(b.head.map(function () { return w; }), [b.head].concat(b.rows).map(function (r, i) { return r.map(function (c) { return cell(w, p(run(c, ar, { b: !i }), { s: 'Tight', before: 60, after: 60, jc: 'center', keep: 1 }), { fill: i ? '' : 'E9EDF2' }); }); }), 1);
        case 'fig': return p('', { s: 'Tight', after: 200, keep: 1 }) + '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="6200" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + ['top', 'left', 'bottom', 'right'].map(function (s) { return '<w:' + s + ' w:val="dashed" w:sz="6" w:space="0" w:color="9AA5B1"/>'; }).join('') + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="6200"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="1900" w:hRule="atLeast"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="6200" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + p(run(b.t, ar, { rs: 'Guide' }), { s: 'Tight', jc: 'center', keep: 1 }) + '</w:tc></w:tr></w:tbl>';
        case 'toc': return toc('TOC \\o "1-' + b.max + '" \\h \\z \\u', b.items);
        case 'caps': return toc('TOC \\h \\z \\c "' + SEQ[b.of] + '"', b.items, 'TableofFigures');
        case 'abb': return b.rows.length ? table([2200, W - 2200], b.rows.map(function (r) { return [cell(2200, tight(r[0], { b: 1, sz: st.size * 2, after: 80 })), cell(W - 2200, tight(r[1], { sz: st.size * 2, after: 80 }))]; })) + p('', {}) : p(run(b.e, ar, { rs: 'Guide' }), {});
      }
      return '';
    }

    /* ---------- الأقسام: الغلاف بلا رقم، الأولى بالحروف، والمتن من 1 ---------- */
    var g = st.bind ? 567 : 0;
    var sect = function (o) {
      return '<w:sectPr>' + (o.refs || '') + '<w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="' + (1417 - (g ? 283 : 0)) + '" w:bottom="1417" w:left="' + (1417 - (g ? 283 : 0)) + '" w:header="709" w:footer="709" w:gutter="' + g + '"/>' +
        (o.frame ? '<w:pgBorders w:offsetFrom="page">' + ['top', 'left', 'bottom', 'right'].map(function (s) { return '<w:' + s + ' w:val="thinThickSmallGap" w:sz="24" w:space="24" w:color="' + col + '"/>'; }).join('') + '</w:pgBorders>' : '') +
        (o.num ? '<w:pgNumType w:fmt="' + o.num + '" w:start="1"/>' : '') + (ar ? '<w:bidi/>' : '') + (ar && g ? '<w:rtlGutter/>' : '') + '</w:sectPr>';
    };
    var endSect = function (o) { return '<w:p><w:pPr><w:pStyle w:val="Tight"/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>' + sect(o) + '</w:pPr></w:p>'; };
    var foot = '<w:footerReference w:type="default" r:id="rIdF1"/>';
    var body = cover + endSect({ frame: st.look === 'frame' }) +
      doc.front.map(block).join('') + endSect({ refs: '<w:headerReference w:type="default" r:id="rIdH0"/>' + foot, num: ar ? 'arabicAbjad' : 'lowerRoman' }) +
      doc.body.map(block).join('') + sect({ refs: '<w:headerReference w:type="default" r:id="rIdH1"/>' + foot, num: 'decimal' });

    /* ---------- الأنماط ---------- */
    var f = FONT[st.font] || FONT.amiri, sz = st.size * 2, bidi = ar ? '<w:bidi/>' : '', line = Math.round(st.line * 240);
    var hasParts = doc.body.some(function (b) { return b.l === 0; });
    var style = function (id, name, o) {
      return '<w:style w:type="paragraph" w:styleId="' + id + '"' + (o.def ? ' w:default="1"' : '') + (o.custom ? ' w:customStyle="1"' : '') + '><w:name w:val="' + name + '"/>' + (o.based === undefined ? '<w:basedOn w:val="Normal"/>' : o.based) + (o.next ? '<w:next w:val="' + o.next + '"/>' : '') + (o.ui ? '<w:uiPriority w:val="' + o.ui + '"/>' : '') + (o.q === 0 ? '' : '<w:qFormat/>') +
        '<w:pPr>' + (o.p || '') + '</w:pPr><w:rPr>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.b === 0 ? '<w:b w:val="0"/><w:bCs w:val="0"/>' : '') + (o.i ? '<w:i/><w:iCs/>' : '') + (o.c ? '<w:color w:val="' + o.c + '"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '') + '</w:rPr></w:style>';
    };
    var sp = function (a, b, l) { return '<w:spacing w:before="' + a + '" w:after="' + b + '" w:line="' + (l || 240) + '" w:lineRule="auto"/>'; };
    var np = function (l) { return '<w:numPr><w:ilvl w:val="' + l + '"/><w:numId w:val="1"/></w:numPr>'; }, lv = function (n) { return '<w:outlineLvl w:val="' + n + '"/>'; };
    var big = function (n) { return hasParts ? n < 2 : n < 1; }; // القسم والفصل كيبداو فصفحة جديدة
    var hs = hasParts ? [sz + 16, sz + 12, sz + 6, sz + 2] : [sz + 12, sz + 6, sz + 2, sz];
    var styles = '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:eastAsia="' + f + '" w:cs="' + f + '"/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/><w:lang w:val="fr-FR" w:eastAsia="fr-FR" w:bidi="ar-MA"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>' +
      style('Normal', 'Normal', { def: 1, based: '', p: bidi + sp(0, 140, line) + '<w:jc w:val="both"/>' }) +
      [0, 1, 2, 3].map(function (n) { return style('Heading' + (n + 1), 'heading ' + (n + 1), { ui: 9, next: 'Normal', b: 1, c: n < 3 ? col : '', sz: hs[n], p: '<w:keepNext/><w:keepLines/>' + (big(n) ? '<w:pageBreakBefore/>' : '') + np(n) + sp(big(n) ? 0 : 320, big(n) ? 320 : 160) + '<w:jc w:val="' + (hasParts && !n ? 'center' : 'left') + '"/>' + lv(n) }); }).join('') +
      style('HeadingFree', ar ? 'عنوان بدون ترقيم' : 'Titre sans numéro', { custom: 1, next: 'Normal', b: 1, c: col, sz: hs[0], p: '<w:keepNext/><w:keepLines/><w:pageBreakBefore/>' + sp(0, 320) + '<w:jc w:val="left"/>' + lv(0) }) +
      style('FrontTitle', ar ? 'عنوان الصفحات الأولى' : 'Titre pages préliminaires', { custom: 1, next: 'Normal', b: 1, c: col, sz: hs[0], p: '<w:keepNext/><w:pageBreakBefore/>' + sp(0, 320) + '<w:jc w:val="center"/>' }) +
      style('AnnexTitle', ar ? 'عنوان الملحق' : 'Titre annexe', { custom: 1, next: 'Normal', b: 1, sz: sz + 4, p: '<w:keepNext/>' + sp(240, 160) + '<w:jc w:val="left"/>' }) +
      style('Tight', ar ? 'نص الجداول والغلاف' : 'Texte de tableau', { custom: 1, p: sp(0, 40) + '<w:jc w:val="left"/>' }) +
      style('Caption', 'caption', { ui: 35, next: 'Normal', b: 1, sz: Math.max(20, sz - 2), p: sp(200, 100) + '<w:jc w:val="center"/>' }) +
      style('Source', ar ? 'مصدر الجدول أو الشكل' : 'Source', { custom: 1, sz: 20, p: sp(80, 280) + '<w:jc w:val="center"/>' }) +
      style('Bibliography', 'Bibliography', { ui: 37, p: sp(0, 140, 276) + '<w:ind w:left="567" w:hanging="567"/><w:jc w:val="left"/>' }) +
      [0, 1, 2, 3].map(function (n) { return style('TOC' + (n + 1), 'toc ' + (n + 1), { ui: 39, q: 0, b: n ? undefined : 1, p: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + W + '"/></w:tabs>' + sp(n ? 40 : 120, 40, 264) + '<w:ind w:left="' + n * 300 + '" w:right="400"/><w:jc w:val="left"/>' }); }).join('') +
      style('TableofFigures', 'table of figures', { ui: 99, q: 0, p: '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + W + '"/></w:tabs>' + sp(60, 60, 264) + '<w:ind w:right="400"/><w:jc w:val="left"/>' }) +
      style('Header', 'header', { ui: 99, q: 0, sz: 19, p: '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="' + col + '"/></w:pBdr>' + sp(0, 0) + '<w:jc w:val="center"/>' }) +
      style('Footer', 'footer', { ui: 99, q: 0, sz: 21, p: sp(0, 0) + '<w:jc w:val="center"/>' }) +
      style('FootnoteText', 'footnote text', { ui: 99, q: 0, sz: 20, p: sp(0, 40) + '<w:jc w:val="both"/>' }) +
      '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>' +
      '<w:style w:type="character" w:styleId="FootnoteReference"><w:name w:val="footnote reference"/><w:uiPriority w:val="99"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>' +
      '<w:style w:type="character" w:customStyle="1" w:styleId="Guide"><w:name w:val="' + (ar ? 'إرشاد (يحذف)' : 'Aide (à supprimer)') + '"/><w:qFormat/><w:rPr><w:color w:val="7A8794"/></w:rPr></w:style>';
    // مستويات الترقيم: القسم (إن وجد)، الفصل، 1.1، 1.1.1
    var K = ar ? ['القسم', 'الفصل'] : ['Partie', 'Chapitre'], end = ar ? ':' : ' :', a = hasParts ? 1 : 0;
    var fmt = (hasParts ? [K[0] + ' %1' + end] : []).concat([K[1] + ' %' + (a + 1) + end, '%' + (a + 1) + '.%' + (a + 2), '%' + (a + 1) + '.%' + (a + 2) + '.%' + (a + 3)]);
    if (!hasParts) fmt.push('%1.%2.%3.%4');
    var numbering = '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="multilevel"/>' + fmt.map(function (t, i) {
      return '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:pStyle w:val="Heading' + (i + 1) + '"/><w:suff w:val="nothing"/><w:lvlText w:val="' + t + (ar ? '\u200f \u200f' : ' ') + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="0" w:firstLine="0"/></w:pPr></w:lvl>';
    }).join('') + '</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>';

    var rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', pk = 'application/vnd.openxmlformats-package.';
    var over = function (n, t) { return '<Override PartName="/' + n + '" ContentType="' + t + '"/>'; };
    return DocWord.zip([
      ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="' + pk + 'relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>' +
        over('word/document.xml', ct + 'document.main+xml') + over('word/styles.xml', ct + 'styles+xml') + over('word/numbering.xml', ct + 'numbering+xml') + over('word/settings.xml', ct + 'settings+xml') + over('word/header0.xml', ct + 'header+xml') + over('word/header1.xml', ct + 'header+xml') + over('word/footer1.xml', ct + 'footer+xml') + over('docProps/core.xml', pk + 'core-properties+xml') + '</Types>'],
      ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
      ['docProps/core.xml', XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc(doc.short) + '</dc:title><dc:language>' + (ar ? 'ar-MA' : 'fr-FR') + '</dc:language></cp:coreProperties>'],
      ['word/_rels/document.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + rel + 'numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="' + rel + 'settings" Target="settings.xml"/><Relationship Id="rIdH0" Type="' + rel + 'header" Target="header0.xml"/><Relationship Id="rIdH1" Type="' + rel + 'header" Target="header1.xml"/><Relationship Id="rIdF1" Type="' + rel + 'footer" Target="footer1.xml"/>' + rels.join('') + '</Relationships>'],
      ['word/styles.xml', XML + '<w:styles' + NS + '>' + styles + '</w:styles>'],
      ['word/numbering.xml', XML + '<w:numbering' + NS + '>' + numbering + '</w:numbering>'],
      ['word/settings.xml', XML + '<w:settings' + NS + '><w:zoom w:percent="100"/><w:defaultTabStop w:val="708"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>'],
      ['word/header0.xml', XML + '<w:hdr' + NS + '>' + p('', { s: 'Tight' }) + '</w:hdr>'],
      ['word/header1.xml', XML + '<w:hdr' + NS + '>' + (doc.short ? p(run(doc.short, ar), { s: 'Header' }) : p('', { s: 'Tight' })) + '</w:hdr>'],
      ['word/footer1.xml', XML + '<w:ftr' + NS + '>' + p(fld('PAGE', '<w:r><w:t>1</w:t></w:r>'), { s: 'Footer' }) + '</w:ftr>'],
      ['word/document.xml', XML + '<w:document' + NS + '><w:body>' + body + '</w:body></w:document>']
    ].concat(media));
  }

  /* لائحة المراجع بوحدها فملف Word: items = [[{t, i}]] */
  function list(title, items, o) {
    var ar = o.lang === 'ar', f = FONT[o.font] || FONT.amiri;
    var para = function (parts) {
      var r = AR.test(parts.map(function (x) { return x.t; }).join('').slice(0, 40));
      return '<w:p><w:pPr>' + (r ? '<w:bidi/>' : '') + '<w:spacing w:after="160" w:line="300" w:lineRule="auto"/><w:ind w:left="567" w:hanging="567"/><w:jc w:val="left"/></w:pPr>' + parts.map(function (x) { return run(x.t, r, { i: x.i }); }).join('') + '</w:p>';
    };
    var rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    return DocWord.zip([
      ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + ct + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + ct + 'styles+xml"/></Types>'],
      ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/_rels/document.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'styles" Target="styles.xml"/></Relationships>'],
      ['word/styles.xml', XML + '<w:styles' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:eastAsia="' + f + '" w:cs="' + f + '"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="fr-FR" w:bidi="ar-MA"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>'],
      ['word/document.xml', XML + '<w:document' + NS + '><w:body><w:p><w:pPr>' + (ar ? '<w:bidi/>' : '') + '<w:spacing w:after="280"/><w:jc w:val="center"/></w:pPr>' + run(title, ar, { b: 1, sz: 36 }) + '</w:p>' + items.map(para).join('') + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="709" w:footer="709" w:gutter="0"/>' + (ar ? '<w:bidi/>' : '') + '</w:sectPr></w:body></w:document>']
    ]);
  }
  return { make: make, list: list, MIME: DocWord.MIME };
});
