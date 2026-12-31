/* ملفات Word و Excel ديال الجداول: كيتصاوبو داخل المتصفح بلا مكتبة وبلا سيرفر.
 * Excel فيه المعادلات الحقيقية والمبيانات كتتبدل ملي كتتبدل الأرقام. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./table-model'), require('./table-chart'), require('./doc-word'));
  else root.TableFiles = factory(root.TableModel, root.TableChart, root.DocWord);
})(typeof self !== 'undefined' ? self : this, function (M, Chart, DocWord) {
  'use strict';

  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var PKG = 'http://schemas.openxmlformats.org/package/2006/', CT = 'application/vnd.openxmlformats-officedocument.', A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  var FONT = { plex: 'Arial', cairo: 'Arial', amiri: 'Times New Roman' };
  var PADY = [2, 5, 11];
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rels(list) { return XML + '<Relationships xmlns="' + PKG + 'relationships">' + list.map(function (r, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + (r[0].indexOf('http') ? REL + '/' + r[0] : r[0]) + '" Target="' + r[1] + '"/>'; }).join('') + '</Relationships>'; }
  function core(st) { return XML + '<cp:coreProperties xmlns:cp="' + PKG + 'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc(st.title) + '</dc:title><dc:language>' + (st.lang === 'fr' ? 'fr-FR' : 'ar-MA') + '</dc:language></cp:coreProperties>'; }
  var CORE = PKG + 'relationships/metadata/core-properties';
  var hex = function (c) { return c.slice(1).toUpperCase(); };
  var mark = function (x) { return x.k === 'chk' ? (x.t === 'v' ? '✓' : '✗') : x.t; };
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }

  // كل بلاصة فالشبكة: الخانة ديالها، ولا التكملة ديال خانة مدموجة من فوق
  function matrix(rows, C) {
    var g = rows.map(function () { return []; });
    rows.forEach(function (row, i) {
      row.forEach(function (x) { for (var a = i; a < Math.min(rows.length, i + x.rs); a++) for (var c = x.c; c < x.c + x.cs; c++) g[a][c] = { x: x, top: a === i, first: c === x.c, last: a === Math.min(rows.length, i + x.rs) - 1 }; });
    });
    return g;
  }
  function textRows(x, wpx, fs) { // تقدير عدد الأسطر داخل الخانة
    var per = Math.max(2, (wpx - 14) / (fs * .55));
    return mark(x).split('\n').reduce(function (n, s) { return n + Math.max(1, Math.ceil(Array.from(s).length / per)); }, 0);
  }

  /* ==================== Word ==================== */
  function docx(st, images, bh) { // bh: ارتفاع كل سطر (px) ملي الأسطر كتعمر الورقة
    var ar = st.lang !== 'fr', land = st.ori === 'l', cx = M.compute(st), v = M.view(st, cx), px = land ? 1027 : 698, W = px * 15, wd = M.widths(st, px, v), pics = [];
    var run = function (s, o) {
      return M.runs(s, st.lang).map(function (r) {
        var rtl = ar && !r.l;
        return r.s.split('\n').map(function (p, i) {
          return '<w:r><w:rPr>' + (o.sym ? '<w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:eastAsia="Segoe UI Symbol" w:cs="Segoe UI Symbol"/>' : '') + (o.b ? '<w:b/><w:bCs/>' : '') + (o.c ? '<w:color w:val="' + hex(o.c) + '"/>' : '') +
            '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' + (rtl ? '<w:rtl/>' : '') + '</w:rPr>' + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + (ar && r.l && /[^A-Za-z\d]/.test(p) ? '\u200e' : '') + esc(p) + '</w:t></w:r>';
        }).join('');
      }).join('');
    };
    var sz = function (p) { return Math.max(12, Math.round(p * 1.5)); };
    var JC = { s: 'left', c: 'center', e: 'right' };
    var para = function (s, o) {
      return '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') + (ar ? '<w:bidi/>' : '') + '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) + '" w:line="' + (o.line || 252) + '" w:lineRule="auto"/><w:jc w:val="' + JC[o.al || 's'] + '"/></w:pPr>' + (o.raw || (s ? run(s, o) : '')) + '</w:p>';
    };
    var bd = function (n, b) { return b ? '<w:' + n + ' w:val="single" w:sz="' + (b[1] > 1 ? 12 : 4) + '" w:space="0" w:color="' + hex(b[0]) + '"/>' : '<w:' + n + ' w:val="nil"/>'; };
    function table(view, w, fs, dens, rh) {
      var rows = view.head.concat(view.body, view.foot), nh = view.head.length, C = w.length, g = matrix(rows, C), used = 0;
      var ws = w.map(function (p, i) { var x = i === C - 1 ? W - used : Math.round(W * p / 100); used += x; return x; });
      var a = g[0][0].x, z = g[0][C - 1].x, bot = g[rows.length - 1][0].x, pad = PADY[dens] * 15;
      return '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + W + '" w:type="dxa"/><w:tblBorders>' + bd('top', a.tp) + bd('left', a.s) + bd('bottom', bot.bt) + bd('right', z.e) + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="' + pad + '" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="' + pad + '" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
        ws.map(function (x) { return '<w:gridCol w:w="' + x + '"/>'; }).join('') + '</w:tblGrid>' + g.map(function (row, i) {
          var out = '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + Math.round((rh && i >= nh && rh[i - nh] ? Math.max(12, rh[i - nh] - 44 / rh.length) : fs * 1.5 + 2 * PADY[dens]) * 15) + '" w:hRule="atLeast"/>' + (i < nh ? '<w:tblHeader/>' : '') + '</w:trPr>';
          for (var c = 0; c < C;) {
            var k = row[c], x = k.x, tw = 0; for (var j = c; j < c + x.cs; j++) tw += ws[j];
            var up = i ? g[i - 1][c].x : null, before = c ? row[c - 1].x.e : null;
            out += '<w:tc><w:tcPr><w:tcW w:w="' + tw + '" w:type="dxa"/>' + (x.cs > 1 ? '<w:gridSpan w:val="' + x.cs + '"/>' : '') + (x.rs > 1 ? '<w:vMerge' + (k.top ? ' w:val="restart"' : '') + '/>' : '') +
              '<w:tcBorders>' + bd('top', k.top ? x.tp || (up && up.bt) : null) + bd('left', c ? before : x.s) + bd('bottom', k.last ? x.bt : null) + bd('right', x.e) + '</w:tcBorders>' +
              (x.bg ? '<w:shd w:val="clear" w:color="auto" w:fill="' + hex(x.bg) + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' +
              para(k.top ? mark(x) : '', { b: x.b, c: x.fg, al: x.al, sz: sz(fs), sym: x.k === 'chk', keep: i < nh || (view.foot.length && i >= rows.length - view.foot.length - 1 && i < rows.length - 1) }) + '</w:tc>';
            c += x.cs;
          }
          return out + '</w:tr>';
        }).join('') + '</w:tbl>';
    }
    var gap = function (n) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + n + '" w:lineRule="exact"/></w:pPr></w:p>'; }, t = st.fs;
    var body = lines(st.org).map(function (s) { return para(s, { b: 1, sz: sz(t) }); }).join('');
    if (st.title) body += para(st.title, { b: 1, al: 'c', sz: sz(t * 1.55), before: 160, after: 80, keep: 1, c: M.dark(st.color) });
    lines(st.sub).forEach(function (s) { body += para(s, { al: 'c', sz: sz(t * 1.05), after: 40, keep: 1 }); });
    body += gap(140) + table(v, wd.w, wd.fs, st.dens, bh);
    var sv = M.statsView(st, cx); if (sv) body += gap(300) + table(sv, sv.w, Math.min(t, 13), 1);
    var half = null;
    var picture = function (p) {
      var n = pics.push(p), ew = Math.round(p.w * 9525), eh = Math.round(p.h * 9525);
      return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + ew + '" cy="' + eh + '"/><wp:docPr id="' + n + '" name="Graphique ' + n + '" descr="' + esc(p.alt || '') + '"/><a:graphic xmlns:a="' + A + '"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + n + '" name="graphique' + n + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdP' + n + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + ew + '" cy="' + eh + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
    };
    st.charts.forEach(function (ch, i) {
      var p = images && images[i];
      // جوج مبيانات صغار ورا بعض: فنفس السطر
      if (p) { if (ch.size === 's' && half) { body = body.replace(half, function () { return half.replace('</w:p>', picture(p) + '</w:p>'); }); half = null; } else { var q = para('', { al: 'c', before: 240, after: 60, raw: picture(p) }); body += q; half = ch.size === 's' ? q : null; } }
      if (ch.m === 'cnt' && ch.tbl) { var fq = M.freqView(st, ch, cx); if (fq) { body += gap(160) + table(fq, fq.w, Math.min(t, 13), 1); half = null; } }
    });
    lines(st.note).forEach(function (s, i) { body += para(s, { sz: sz(t * .93), before: i ? 0 : 200, after: 20 }); });
    if (st.signs.length) {
      var sw = Math.floor(W / Math.max(st.signs.length, 2)), cells = st.signs.length === 1 ? ['', st.signs[0]] : st.signs;
      body += gap(360) + '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + W + '" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + cells.map(function () { return '<w:gridCol w:w="' + sw + '"/>'; }).join('') + '</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="1200" w:hRule="atLeast"/></w:trPr>' +
        cells.map(function (s) { return '<w:tc><w:tcPr><w:tcW w:w="' + sw + '" w:type="dxa"/></w:tcPr>' + para(s, { b: 1, al: 'c', sz: sz(t) }) + '</w:tc>'; }).join('') + '</w:tr></w:tbl>';
    }
    body += gap(20);
    var NS = ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="' + REL + '" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"', f = FONT[st.font] || 'Arial', wm = CT + 'wordprocessingml.';
    var files = [
      ['[Content_Types].xml', XML + '<Types xmlns="' + PKG + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="' + wm + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + wm + 'styles+xml"/><Override PartName="/word/footer1.xml" ContentType="' + wm + 'footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
      ['_rels/.rels', rels([['officeDocument', 'word/document.xml'], [CORE, 'docProps/core.xml']])],
      ['docProps/core.xml', core(st)],
      ['word/_rels/document.xml.rels', rels([['styles', 'styles.xml'], ['footer', 'footer1.xml']]).replace('</Relationships>', pics.map(function (_, i) { return '<Relationship Id="rIdP' + (i + 1) + '" Type="' + REL + '/image" Target="media/image' + (i + 1) + '.png"/>'; }).join('') + '</Relationships>')],
      ['word/styles.xml', XML + '<w:styles' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + f + '" w:hAnsi="' + f + '" w:eastAsia="' + f + '" w:cs="' + f + '"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="fr-FR" w:bidi="ar-MA"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>'],
      ['word/footer1.xml', XML + '<w:ftr' + NS + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + (st.pageNo ? '<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>' : '') + '</w:p></w:ftr>'],
      ['word/document.xml', XML + '<w:document' + NS + '><w:body>' + body + '<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz ' + (land ? 'w:w="16838" w:h="11906" w:orient="landscape"' : 'w:w="11906" w:h="16838"') + '/><w:pgMar w:top="720" w:right="717" w:bottom="720" w:left="717" w:header="360" w:footer="360" w:gutter="0"/>' + (ar ? '<w:bidi/>' : '') + '</w:sectPr></w:body></w:document>']
    ];
    pics.forEach(function (p, i) { files.push(['word/media/image' + (i + 1) + '.png', p.png]); });
    return DocWord.zip(files);
  }

  /* ==================== Excel ==================== */
  function letter(c) { return (c > 25 ? String.fromCharCode(64 + Math.floor(c / 26)) : '') + String.fromCharCode(65 + c % 26); }
  function Styles(font) {
    var fonts = [], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'], borders = [], fmts = [], xfs = [];
    var put = function (a, x) { var i = a.indexOf(x); return i < 0 ? a.push(x) - 1 : i; };
    this.get = function (o) {
      var f = put(fonts, '<font>' + (o.b ? '<b/>' : '') + '<sz val="' + (o.sz || 11) + '"/><color rgb="FF' + hex(o.fg || '#111827') + '"/><name val="' + (o.sym ? 'Segoe UI Symbol' : font) + '"/></font>');
      var l = o.bg ? put(fills, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + hex(o.bg) + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
      var side = function (n, b) { return b ? '<' + n + ' style="' + (b[1] > 1 ? 'medium' : 'thin') + '"><color rgb="FF' + hex(b[0]) + '"/></' + n + '>' : '<' + n + '/>'; };
      var B = o.bd || {}, d = put(borders, '<border>' + side('left', B.l) + side('right', B.r) + side('top', B.t) + side('bottom', B.b) + '<diagonal/></border>');
      var n = 0; if (o.fmt) n = o.fmt === '#,##0' ? 3 : o.fmt === '#,##0.00' ? 4 : o.fmt === '0%' ? 9 : o.fmt === '0.00%' ? 10 : 164 + put(fmts, o.fmt);
      return put(xfs, '<xf numFmtId="' + n + '" fontId="' + f + '" fillId="' + l + '" borderId="' + d + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="' + (o.al || 'general') + '" vertical="center"' + (o.nowrap ? '' : ' wrapText="1"') + (o.rtl ? ' readingOrder="2"' : o.ltr ? ' readingOrder="1"' : '') + '/></xf>');
    };
    this.get({ nowrap: 1 });
    this.xml = function () {
      var list = function (n, a) { return '<' + n + ' count="' + a.length + '">' + a.join('') + '</' + n + '>'; };
      return XML + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + (fmts.length ? list('numFmts', fmts.map(function (x, i) { return '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + esc(x) + '"/>'; })) : '') +
        list('fonts', fonts) + list('fills', fills) + list('borders', borders) + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' + list('cellXfs', xfs) + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    };
  }
  function numFormat(values, unit, dec) {
    var pct = unit === '%', p = values.filter(function (v) { return v != null; }).map(function (v) { return pct ? v * 100 : v; });
    var d = dec != null ? dec : p.reduce(function (m, v) { var s = String(M.round(v, 2)), i = s.indexOf('.'); return Math.max(m, i < 0 ? 0 : s.length - i - 1); }, 0);
    if (!pct && dec == null && !d && p.every(function (v) { return Math.abs(v) < 1000; })) return '';
    return (pct ? '0' : '#,##0') + (d ? '.' + '0'.repeat(d) : '') + (pct ? '%' : '');
  }
  function serial(iso) { var m = iso.split('-'); return Math.round(Date.UTC(+m[0], m[1] - 1, +m[2]) / 864e5) + 25569; }

  function xlsx(st, bh) {
    var ar = st.lang !== 'fr', cx = M.compute(st), v = M.view(st, cx), S = new Styles(FONT[st.font] || 'Arial'), C = st.cols.length, land = st.ori === 'l';
    var px = Math.max(land ? 1027 : 698, C * 70), wd = M.widths(st, px, v), pt = function (p) { return Math.round(p * 1.5) / 2; }, AL = ar ? { s: 'right', c: 'center', e: 'left' } : { s: 'left', c: 'center', e: 'right' };
    var NAME = ar ? ['الجدول', 'الإحصائيات'] : ['Tableau', 'Statistiques'];
    function Sheet() { this.rows = []; this.merges = []; }
    Sheet.prototype.put = function (r, c, xml, ht) { var w = this.rows[r] = this.rows[r] || { c: [], h: 0 }; if (xml) w.c[c] = xml; if (ht) w.h = Math.max(w.h, ht); };
    Sheet.prototype.xml = function () { return this.rows.map(function (w, r) { return w ? '<row r="' + (r + 1) + '"' + (w.h ? ' ht="' + w.h.toFixed(1) + '" customHeight="1"' : '') + '>' + w.c.map(function (x) { return x || ''; }).join('') + '</row>' : ''; }).join(''); };
    // خانة: نص، رقم، ولا معادلة مع النتيجة المحسوبة
    var cell = function (r, c, s, o) {
      var a = ' r="' + letter(c) + (r + 1) + '" s="' + s + '"';
      if (o.f) return typeof o.v === 'number' ? '<c' + a + '><f>' + esc(o.f) + '</f><v>' + o.v + '</v></c>' : '<c' + a + ' t="str"><f>' + esc(o.f) + '</f><v>' + esc(o.t || '') + '</v></c>';
      if (typeof o.v === 'number') return '<c' + a + '><v>' + o.v + '</v></c>';
      return o.t ? '<c' + a + ' t="inlineStr"><is><t xml:space="preserve">' + esc(o.t) + '</t></is></c>' : '<c' + a + '/>';
    };
    var main = new Sheet(), R = 0, LH = function (p) { return p * 1.5 * .75; };
    var banner = function (s, o, h) { // سطر ممتد على عرض الجدول
      main.put(R, 0, cell(R, 0, S.get(Object.assign({ rtl: ar }, o)), { t: s }), h); if (C > 1) main.merges.push('A' + (R + 1) + ':' + letter(C - 1) + (R + 1)); R++;
    };
    lines(st.org).forEach(function (s) { banner(s, { b: 1, sz: pt(st.fs), al: AL.s }, LH(st.fs) + 3); });
    if (st.title) banner(st.title, { b: 1, sz: pt(st.fs * 1.55), al: 'center', fg: M.dark(st.color) }, LH(st.fs * 1.55) * Math.max(1, Math.ceil(st.title.length * st.fs * .9 / px)) + 10);
    lines(st.sub).forEach(function (s) { banner(s, { sz: pt(st.fs * 1.05), al: 'center' }, LH(st.fs) + 4); });
    if (R) { main.put(R, 0, '', 9); R++; }

    var H0 = R, B0 = H0 + v.head.length, RN = st.rows.length, ref = function (r, c) { return letter(c) + (B0 + r + 1); }, range = function (c, abs) { var d = abs ? '$' : ''; return letter(c) + d + (B0 + 1) + ':' + letter(c) + d + (B0 + RN); };
    var fmtOf = st.cols.map(function (col, c) { return M.isNum(col) ? numFormat(cx.column(c), col.unit, col.dec) : ''; });
    var fullRows = function (c) { var n = 0; if (!c) st.mg.forEach(function (m) { if (m.c === 0 && m.cs === C && C > 1 && st.rows[m.r][0].v.trim()) n++; }); return n; };
    function rowFormula(r, col) {
      var of = col.of.map(function (i) { return cx.idx[i]; }).filter(function (i) { return i != null; }), a = of.map(function (c) { return ref(r, c); }), L = a.join(',');
      if (!a.length) return '';
      switch (col.op) {
        case 'sum': return 'IF(COUNT(' + L + ')=0,"",SUM(' + L + '))';
        case 'avg': return 'IF(COUNT(' + L + ')=0,"",AVERAGE(' + L + '))';
        case 'mul': return 'IF(COUNT(' + L + ')<' + a.length + ',"",PRODUCT(' + L + '))';
        case 'sub': return 'IF(COUNT(' + L + ')=0,"",' + a.map(function (x) { return 'N(' + x + ')'; }).join('-') + ')';
        case 'div': return a.length < 2 ? '' : 'IF(COUNT(' + L + ')<2,"",IF(' + a[1] + '=0,"",' + a[0] + '/' + a[1] + '))';
        case 'pct': return 'IF(COUNT(' + a[0] + ')=0,"",IF(SUM(' + range(of[0], 1) + ')=0,"",' + a[0] + '/SUM(' + range(of[0], 1) + ')))';
        case 'run': return 'IF(COUNT(' + L + ')=0,"",' + of.map(function (c) { return 'SUM(' + letter(c) + '$' + (B0 + 1) + ':' + ref(r, c) + ')'; }).join('-') + ')';
        case 'yes': case 'no': return 'IF(COUNTA(' + L + ')=0,"",' + a.map(function (x) { return 'COUNTIF(' + x + ',"' + (col.op === 'yes' ? '✓' : '✗') + '")'; }).join('+') + ')';
      }
      return '';
    }
    var sumAt = {}, taxAt = {};
    function footFormula(x, row) {
      var c = x.col, g = range(c), col = st.cols[c];
      switch (x.fn) {
        case 'sum': sumAt[c] = letter(c) + (row + 1); return 'SUM(' + g + ')';
        case 'avg': return 'IFERROR(AVERAGE(' + g + '),"")';
        case 'min': case 'max': return 'IF(COUNT(' + g + ')=0,"",' + x.fn.toUpperCase() + '(' + g + '))';
        case 'count': return M.isNum(col) ? 'COUNT(' + g + ')' : col.t === 'check' ? 'COUNTIF(' + g + ',"✓")' : 'COUNTA(' + g + ')' + (fullRows(c) ? '-' + fullRows(c) : '');
        case 'wavg': var w = cx.idx[col.by]; return w == null ? '' : 'IFERROR(SUMPRODUCT(--ISNUMBER(' + range(w) + '),' + g + ',' + range(w) + ')/SUMPRODUCT(--ISNUMBER(' + g + '),' + range(w) + '),"")';
        case 'tax': taxAt[c] = letter(c) + (row + 1); return 'ROUND(' + sumAt[c] + '*' + st.tva + '/100,2)';
        case 'ttc': return sumAt[c] + '+' + taxAt[c];
      }
      return '';
    }
    // كيرسم جدول كامل فورقة: main ولا الإحصائيات
    function grid(sheet, view, at, fs, dens, wpx, give) {
      var rows = view.head.concat(view.body, view.foot), n = wpx.length, g = matrix(rows, n);
      var kind0 = function (i) { return view === v && bh && bh[i - view.head.length] ? Math.min(400, bh[i - view.head.length] * .705 * (px + 5 * C) / (land ? 1027 : 698)) : 0; };
      g.forEach(function (row, i) {
        var h = 1;
        row.forEach(function (k, c) {
          var x = k.x, kind = i < view.head.length ? 'head' : i < view.head.length + view.body.length ? 'body' : 'foot', o = k.top && k.first ? give(x, kind, at + i, c) : { t: '' };
          var prev = c ? row[c - 1].x.e : x.s, up = i ? g[i - 1][c].x.bt : null, start = k.first ? prev : null, end = c === x.c + x.cs - 1 ? x.e : null;
          var bd = { t: k.top ? x.tp || up : null, b: k.last ? x.bt : null, l: ar ? end : start, r: ar ? start : end };
          var ru = M.runs(x.t, st.lang), solo = x.k === 'num' || (ru.length === 1 && !!ru[0].l); // رقم ولا توقيت: من اليسار لليمين
          var al = x.al === 's' && (o.num || x.k === 'num') ? AL.s : AL[x.al];
          sheet.put(at + i, c, cell(at + i, c, S.get({ b: x.b, fg: x.fg, bg: x.bg, bd: bd, al: al, sz: pt(fs), fmt: o.fmt, sym: x.k === 'chk', rtl: ar && !solo, ltr: solo }), o));
          if (k.top && k.first) {
            var w = 0; for (var j = c; j < c + x.cs; j++) w += wpx[j];
            if (x.rs === 1) h = Math.max(h, textRows(x, w, fs));
            if (x.rs > 1 || x.cs > 1) sheet.merges.push(letter(c) + (at + i + 1) + ':' + letter(c + x.cs - 1) + (at + i + x.rs));
          }
        });
        sheet.put(at + i, 0, '', kind0(i) || Math.min(400, (h * fs * 1.5 + 2 * PADY[dens] + 3) * .75));
      });
      return at + rows.length;
    }
    var wpx = wd.w.map(function (p) { return p / 100 * px; });
    R = grid(main, v, H0, wd.fs, st.dens, wpx, function (x, kind, row, c) {
      if (kind === 'head') return { t: x.t };
      if (kind === 'foot') {
        if (!x.fn) return { t: x.t };
        var col = st.cols[x.col], fm = x.fn === 'count' ? '' : x.fn === 'sum' && fmtOf[x.col] === '' ? numFormat([x.v], col.unit, col.dec) : /avg/.test(x.fn) ? numFormat([x.v], col.unit, col.dec) : /tax|ttc/.test(x.fn) ? numFormat([x.v], col.unit, col.dec) : fmtOf[x.col];
        if (x.pre) fm = '"' + x.pre.replace(/"/g, '') + '"' + (fm || '0.##');
        return { f: footFormula(x, row), v: x.v == null ? '' : x.v, fmt: fm, num: 1 };
      }
      var k = st.cols[c];
      if (cx.full[x.r]) return { t: x.t };
      if (k.t === 'calc') return { f: rowFormula(x.r, k), v: x.v == null ? '' : x.v, fmt: fmtOf[c], num: 1 };
      if (x.v != null) return { v: x.v, fmt: k.t === 'num' ? fmtOf[c] : '', num: 1 };
      if (k.t === 'date' && M.parseDate(st.rows[x.r][c].v)) return { v: serial(st.rows[x.r][c].v), fmt: 'dd/mm/yyyy', num: 1 };
      return { t: mark(x) };
    });
    var charts = [], stats = new Sheet(), SR = 0, q = function (i) { return "'" + NAME[i] + "'!"; };
    var sv = M.statsView(st, cx), SW = [170, 95, 95, 95, 95, 105, 95, 95];
    if (sv) {
      var sc = M.statCols(st), FX = { n: 'COUNT', sum: 'SUM', avg: 'AVERAGE', med: 'MEDIAN', sd: 'STDEV', min: 'MIN', max: 'MAX' };
      SR = grid(stats, sv, 0, 14, 1, SW, function (x, kind, row, c) {
        if (kind === 'head' || !c) return { t: x.t };
        var col = sc[x.r], key = M.STATS[c - 1], g = q(0) + range(cx.idx[col.id]);
        return { f: key === 'n' ? 'COUNT(' + g + ')' : 'IFERROR(' + FX[key] + '(' + g + '),"-")', v: x.v == null ? '' : x.v, t: x.t, fmt: key === 'n' ? '' : numFormat([x.v], col.unit, null), num: 1 };
      }) + 2;
    }
    var abs = function (i, c, r1, r2) { return q(i) + '$' + letter(c) + '$' + (r1 + 1) + (r2 == null ? '' : ':$' + letter(c) + '$' + (r2 + 1)); };
    st.charts.forEach(function (ch) {
      var d = M.chartData(st, ch, cx); if (!d) return;
      var N = d.cats.length, rs = d.rows, direct = rs && !d.folded && rs[N - 1] - rs[0] === N - 1 && !(d.x >= 0 && st.mg.some(function (m) { return d.x >= m.c && d.x < m.c + m.cs; }));
      if (direct) {
        charts.push({ ch: ch, d: d, cat: d.x >= 0 ? abs(0, d.x, B0 + rs[0], B0 + rs[N - 1]) : '', ser: d.series.map(function (s) { return { name: '', val: abs(0, s.c, B0 + rs[0], B0 + rs[N - 1]) }; }) });
        return;
      }
      // الأعداد ولا البيانات المجموعة: كيتكتبو فالورقة الثانية والمبيان كيقرا منها
      var fq = d.cnt && !d.folded ? M.freqView(st, ch, cx) : null, top = SR, xi = ch.x ? cx.idx[ch.x] : -1, live = fq && st.cols[xi].t === 'text';
      if (fq) {
        var dd = M.chartData(st, { t: 'bar', m: 'cnt', x: ch.x }, cx); d = Object.assign({}, d, { cats: dd.cats, series: dd.series }); N = d.cats.length;
        SR = grid(stats, fq, SR, 14, 1, SW.slice(0, 3), function (x, kind, row, c) {
          if (kind === 'head' || !c) return { t: x.t };
          var L = letter(c), a = top + 2, z = top + 1 + N;
          if (c === 1) return { f: kind === 'foot' ? 'SUM(B' + a + ':B' + z + ')' : live ? 'SUMPRODUCT(--(TRIM(' + q(0) + range(xi).replace(/[A-Z]+/g, '$$$&') + ')=A' + (row + 1) + '))' : '', v: x.v, num: 1 };
          return { f: kind === 'foot' ? 'SUM(' + L + a + ':' + L + z + ')' : 'B' + (row + 1) + '/SUM(B$' + a + ':B$' + z + ')', v: x.v, fmt: '0.0%', num: 1 };
        }) + 2;
      } else {
        var hd = S.get({ b: 1, al: 'center', bg: M.mix(st.color, .14), rtl: ar }), tx = S.get({ rtl: ar });
        stats.put(SR, 0, cell(SR, 0, hd, { t: ch.n || '-' })); d.series.forEach(function (s, j) { stats.put(SR, j + 1, cell(SR, j + 1, hd, { t: s.n })); });
        d.cats.forEach(function (c, i) { stats.put(SR + 1 + i, 0, cell(SR + 1 + i, 0, tx, { t: c })); d.series.forEach(function (s, j) { stats.put(SR + 1 + i, j + 1, cell(SR + 1 + i, j + 1, S.get({ fmt: numFormat(s.v, s.col.unit, s.col.dec) }), { v: s.v[i] == null ? '' : s.v[i] })); }); });
        SR += N + 3;
      }
      charts.push({ ch: ch, d: d, cat: abs(1, 0, top + 1, top + N), ser: d.series.map(function (_, j) { return { name: '', val: abs(1, j + 1, top + 1, top + N) }; }) });
    });
    // تحت الجدول: المبيانات، الملاحظة، الإمضاء
    var draw = '', y = R + 1, spare = -1;
    charts.forEach(function (c, i) {
      var small = c.ch.size === 's', w = Math.round((small ? px / 2 - 8 : px) * .98), h = small ? 290 : 350, col = 0, row = y;
      if (small && spare >= 0) { row = spare; var acc = 0; while (col < C - 1 && acc + wpx[col] / 2 < px / 2) acc += wpx[col++]; spare = -1; } else { y += Math.ceil(h / 20) + 1; spare = small ? row : -1; }
      draw += '<xdr:oneCellAnchor><xdr:from><xdr:col>' + col + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + row + '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="' + w * 9525 + '" cy="' + h * 9525 + '"/><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (i + 2) + '" name="Graphique ' + (i + 1) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId' + (i + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>';
    });
    R = charts.length ? y + 1 : R + 1;
    lines(st.note).forEach(function (s) { banner(s, { sz: pt(st.fs * .93), al: AL.s }, LH(st.fs) * Math.max(1, Math.ceil(s.length * st.fs * .55 / px)) + 3); });
    if (st.signs.length) { R++; st.signs.forEach(function (s, i) { var c = st.signs.length === 1 ? C - 1 : Math.round(i * (C - 1) / (st.signs.length - 1)); main.put(R, c, cell(R, c, S.get({ b: 1, al: 'center', sz: pt(st.fs), rtl: ar }), { t: s }), LH(st.fs) * 2); }); }

    var NS = ' xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + REL + '"', two = SR > 0, sm = CT + 'spreadsheetml.';
    var sheetXml = function (sh, ws, first) {
      return XML + '<worksheet' + NS + '><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView' + (ar ? ' rightToLeft="1"' : '') + (first ? ' tabSelected="1"' : '') + ' showGridLines="' + (first ? 0 : 1) + '" workbookViewId="0">' + (first && RN > 12 && B0 < 9 && v.head.length ? '<pane ySplit="' + B0 + '" topLeftCell="A' + (B0 + 1) + '" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>' +
        ws.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (w / 7 + .7).toFixed(2) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + sh.xml() + '</sheetData>' + (sh.merges.length ? '<mergeCells count="' + sh.merges.length + '">' + sh.merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
        '<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (land && first ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>' + (st.pageNo ? '<headerFooter><oddFooter>&amp;C&amp;P</oddFooter></headerFooter>' : '') + (first && charts.length ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
    };
    var ov = function (p, t) { return '<Override PartName="' + p + '" ContentType="' + t + '"/>'; };
    var files = [
      ['[Content_Types].xml', XML + '<Types xmlns="' + PKG + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + ov('/xl/workbook.xml', sm + 'sheet.main+xml') + ov('/xl/worksheets/sheet1.xml', sm + 'worksheet+xml') + (two ? ov('/xl/worksheets/sheet2.xml', sm + 'worksheet+xml') : '') + ov('/xl/styles.xml', sm + 'styles+xml') +
        (charts.length ? ov('/xl/drawings/drawing1.xml', CT + 'drawing+xml') : '') + charts.map(function (_, i) { return ov('/xl/charts/chart' + (i + 1) + '.xml', CT + 'drawingml.chart+xml'); }).join('') + ov('/docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml') + '</Types>'],
      ['_rels/.rels', rels([['officeDocument', 'xl/workbook.xml'], [CORE, 'docProps/core.xml']])],
      ['docProps/core.xml', core(st)],
      ['xl/workbook.xml', XML + '<workbook' + NS + '><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + NAME.slice(0, two ? 2 : 1).map(function (s, i) { return '<sheet name="' + s + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' + (v.head.length ? '<definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">' + q(0) + '$' + (H0 + 1) + ':$' + B0 + '</definedName></definedNames>' : '') + '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', rels([['worksheet', 'worksheets/sheet1.xml']].concat(two ? [['worksheet', 'worksheets/sheet2.xml']] : [], [['styles', 'styles.xml']]))],
      ['xl/worksheets/sheet1.xml', sheetXml(main, wpx, 1)]
    ];
    if (two) files.push(['xl/worksheets/sheet2.xml', sheetXml(stats, SW, 0)]);
    files.push(['xl/styles.xml', S.xml()]);
    if (charts.length) {
      files.push(['xl/worksheets/_rels/sheet1.xml.rels', rels([['drawing', '../drawings/drawing1.xml']])]);
      files.push(['xl/drawings/drawing1.xml', XML + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="' + A + '" xmlns:r="' + REL + '">' + draw + '</xdr:wsDr>']);
      files.push(['xl/drawings/_rels/drawing1.xml.rels', rels(charts.map(function (_, i) { return ['chart', '../charts/chart' + (i + 1) + '.xml']; }))]);
      charts.forEach(function (c, i) { files.push(['xl/charts/chart' + (i + 1) + '.xml', chartXml(st, c)]); });
    }
    return DocWord.zip(files);
  }

  /* مبيان لشريحة PowerPoint: XML ديالو + ملف Excel صغير فيه الأرقام، باش "تعديل البيانات" يخدم.
   * st: جدول فيه عمود الأسماء ثم عمود لكل سلسلة. fs: تكبير الكتابة */
  function slideChart(st, ch, fs) {
    var d = M.chartData(st, ch); if (!d) return null;
    var N = st.rows.length, q = "'" + (st.lang === 'fr' ? 'Tableau' : 'الجدول') + "'!", col = function (c) { return q + '$' + letter(c) + '$2:$' + letter(c) + '$' + (N + 1); };
    if (d.folded) { // الدائرة: كنكتبو غير اللي كيبان فيها
      var u = st.cols[1].unit; st = Object.assign({}, st, { cols: st.cols.slice(0, 2), rows: d.cats.map(function (c, i) { return [M.cell(c), M.cell(String(u === '%' ? M.clean(d.series[0].v[i] * 100) : d.series[0].v[i]))]; }) }); N = d.cats.length;
    }
    return { xml: chartXml(st, { ch: ch, d: d, cat: col(0), ser: d.series.map(function (_, i) { return { val: col(i + 1) }; }), ext: 1 }, fs), xlsx: xlsx(st) };
  }

  function chartXml(st, c, k) {
    k = k || 1;
    var ch = c.ch, d = c.d, ar = st.lang !== 'fr', t = ch.t, pie = t === 'pie' || t === 'donut', bar = t === 'bar' || t === 'hbar' || t === 'stack', N = d.cats.length;
    var fill = function (h) { return '<a:solidFill><a:srgbClr val="' + hex(h) + '"/></a:solidFill>'; }, txt = function (s, b, h) { return '<a:defRPr sz="' + Math.round(s * k) + '" b="' + (b ? 1 : 0) + '">' + fill(h || '#1f2937') + '</a:defRPr>'; };
    var fmt = numFormat([].concat.apply([], d.series.map(function (s) { return s.v; })), d.series[0].col.unit, d.series[0].col.dec) || 'General';
    var lbl = ch.vals ? '<c:dLbls><c:numFmt formatCode="' + (pie ? '0%' : esc(fmt)) + '" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' + (pie || k > 1 ? '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + txt(1000, 1, pie ? '#ffffff' : '') + '</a:pPr><a:endParaRPr lang="fr-FR"/></a:p></c:txPr>' : '') + (t === 'bar' || t === 'hbar' ? '<c:dLblPos val="outEnd"/>' : t === 'line' ? '<c:dLblPos val="t"/>' : '') + '<c:showLegendKey val="0"/><c:showVal val="' + (pie ? 0 : 1) + '"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="' + (pie ? 1 : 0) + '"/><c:showBubbleSize val="0"/></c:dLbls>' : '';
    if (t === 'area' || (t === 'line' && d.series.length > 1)) lbl = '';
    var ser = d.series.map(function (s, i) {
      var col = Chart.colorOf(st, ch, i, d.series.length), pts = function (a, tag) { return '<c:ptCount val="' + a.length + '"/>' + a.map(function (v, j) { return v == null || v === '' ? '' : '<c:pt idx="' + j + '"><c:v>' + esc(v) + '</c:v></c:pt>'; }).join(''); };
      var sp = pie ? '' : t === 'line' ? '<c:spPr><a:ln w="28575" cap="rnd">' + fill(col) + '<a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="7"/><c:spPr>' + fill(col) + '<a:ln w="9525">' + fill('#ffffff') + '</a:ln></c:spPr></c:marker>'
        : '<c:spPr>' + (t === 'area' ? '<a:solidFill><a:srgbClr val="' + hex(col) + '"><a:alpha val="25000"/></a:srgbClr></a:solidFill><a:ln w="28575">' + fill(col) + '</a:ln>' : fill(col)) + '</c:spPr>';
      return '<c:ser><c:idx val="' + i + '"/><c:order val="' + i + '"/><c:tx><c:v>' + esc(s.n) + '</c:v></c:tx>' + sp + (bar ? '<c:invertIfNegative val="0"/>' : '') +
        (pie ? s.v.map(function (_, j) { return '<c:dPt><c:idx val="' + j + '"/><c:bubble3D val="0"/><c:spPr>' + fill(Chart.colorOf(st, ch, j, N)) + '<a:ln w="19050">' + fill('#ffffff') + '</a:ln></c:spPr></c:dPt>'; }).join('') : '') + lbl +
        (c.cat ? '<c:cat><c:strRef><c:f>' + esc(c.cat) + '</c:f><c:strCache>' + pts(d.cats) + '</c:strCache></c:strRef></c:cat>' : '') +
        '<c:val><c:numRef><c:f>' + esc(c.ser[i].val) + '</c:f><c:numCache><c:formatCode>' + esc(fmt) + '</c:formatCode>' + pts(s.v) + '</c:numCache></c:numRef></c:val>' + (t === 'line' ? '<c:smooth val="0"/>' : '') + '</c:ser>';
    }).join('');
    var ax = '<c:axId val="111"/><c:axId val="222"/>', plot;
    if (t === 'pie') plot = '<c:pieChart><c:varyColors val="1"/>' + ser + '<c:firstSliceAng val="0"/></c:pieChart>';
    else if (t === 'donut') plot = '<c:doughnutChart><c:varyColors val="1"/>' + ser + '<c:firstSliceAng val="0"/><c:holeSize val="58"/></c:doughnutChart>';
    else if (t === 'line') plot = '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + ser + '<c:marker val="1"/>' + ax + '</c:lineChart>';
    else if (t === 'area') plot = '<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>' + ser + ax + '</c:areaChart>';
    else plot = '<c:barChart><c:barDir val="' + (t === 'hbar' ? 'bar' : 'col') + '"/><c:grouping val="' + (t === 'stack' ? 'stacked' : 'clustered') + '"/><c:varyColors val="0"/>' + ser + '<c:gapWidth val="60"/>' + (t === 'stack' ? '<c:overlap val="100"/>' : '') + ax + '</c:barChart>';
    if (!pie) {
      var hb = t === 'hbar', o = function (r) { return '<c:scaling><c:orientation val="' + (r ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/>'; }, tp = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + txt(900) + '</a:pPr><a:endParaRPr lang="fr-FR"/></a:p></c:txPr>';
      plot += '<c:catAx><c:axId val="111"/>' + o(hb || ar) + '<c:axPos val="' + (hb ? (ar ? 'r' : 'l') : 'b') + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln w="9525">' + fill('#aab3ba') + '</a:ln></c:spPr>' + tp + '<c:crossAx val="222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="1"/></c:catAx>' +
        '<c:valAx><c:axId val="222"/>' + o(hb && ar) + '<c:axPos val="' + (hb ? 'b' : ar ? 'r' : 'l') + '"/><c:majorGridlines><c:spPr><a:ln w="9525">' + fill('#e3e7ea') + '</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="' + (/%$/.test(fmt) ? '0%' : fmt === 'General' ? fmt : '#,##0.##'.slice(0, 5)) + '" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>' + tp + '<c:crossAx val="111"/><c:crosses val="' + (hb ? 'max' : 'autoZero') + '"/><c:crossBetween val="' + (t === 'area' ? 'midCat' : 'between') + '"/></c:valAx>';
    }
    return XML + '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="' + A + '" xmlns:r="' + REL + '"><c:roundedCorners val="0"/><c:chart>' +
      (ch.n ? '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + txt(1300, 1) + '</a:pPr><a:r><a:rPr lang="' + (ar ? 'ar-MA' : 'fr-FR') + '" sz="' + Math.round(1300 * k) + '" b="1">' + fill('#1f2937') + '</a:rPr><a:t>' + esc(ch.n) + '</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>' : '') + '<c:autoTitleDeleted val="' + (ch.n ? 0 : 1) + '"/><c:plotArea><c:layout/>' + plot + '</c:plotArea>' +
      (pie || d.series.length > 1 ? '<c:legend><c:legendPos val="' + (pie ? (ar ? 'l' : 'r') : 't') + '"/><c:overlay val="0"/>' + (k > 1 ? '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr>' + txt(950) + '</a:pPr><a:endParaRPr lang="fr-FR"/></a:p></c:txPr>' : '') + '</c:legend>' : '') + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr>' + fill('#ffffff') + '<a:ln><a:noFill/></a:ln></c:spPr>' + (c.ext ? '<c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData>' : '') + '</c:chartSpace>';
  }

  return { docx: docx, xlsx: xlsx, slideChart: slideChart, rels: rels, esc: esc, XLSX: CT + 'spreadsheetml.sheet', DOCX: CT + 'wordprocessingml.document' };
});
