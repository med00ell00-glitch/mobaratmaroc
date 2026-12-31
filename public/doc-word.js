/* ملف Word (.docx) حقيقي كيتصاوب داخل المتصفح، بلا مكتبة وبلا سيرفر.
 * docx = ملف zip فيه XML. كنكتبو الجوج هنا. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./doc-models'));
  else root.DocWord = factory(root.DocModels);
})(typeof self !== 'undefined' ? self : this, function (DocModels) {
  'use strict';

  var W = 9638; // عرض الكتابة: A4 ناقص 2 سم من كل جهة (twips)
  var FONT = { plex: 'Arial', amiri: 'Times New Roman' };
  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var NS = ' xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- zip (بلا ضغط) ---------- */
  var table = null;
  function crc(b) {
    if (!table) {
      table = new Uint32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
    }
    var r = 0xFFFFFFFF;
    for (var i = 0; i < b.length; i++) r = table[(r ^ b[i]) & 255] ^ (r >>> 8);
    return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], dir = [], pos = 0;
    var rec = function (sig, len, f) { // رأس محلي (30) ولا رأس الفهرس (46)
      var v = new DataView(new ArrayBuffer(len)), o = len === 46 ? 2 : 0;
      v.setUint32(0, sig, true);
      if (o) v.setUint16(4, 20, true);
      v.setUint16(4 + o, 20, true); v.setUint16(6 + o, 0x0800, true);
      v.setUint16(12 + o, 0x21, true); // تاريخ ثابت: 1980-01-01
      v.setUint32(14 + o, f.crc, true); v.setUint32(18 + o, f.data.length, true); v.setUint32(22 + o, f.data.length, true);
      v.setUint16(26 + o, f.name.length, true);
      if (o) v.setUint32(42, f.at, true);
      return new Uint8Array(v.buffer);
    };
    files.forEach(function (x) {
      var f = { name: enc.encode(x[0]), data: typeof x[1] === 'string' ? enc.encode(x[1]) : x[1], at: pos };
      f.crc = crc(f.data);
      parts.push(rec(0x04034B50, 30, f), f.name, f.data);
      pos += 30 + f.name.length + f.data.length;
      dir.push(rec(0x02014B50, 46, f), f.name);
    });
    var size = dir.reduce(function (a, b) { return a + b.length; }, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, size, true); end.setUint32(16, pos, true);
    var all = parts.concat(dir, [new Uint8Array(end.buffer)]), out = new Uint8Array(pos + size + 22), p = 0;
    all.forEach(function (b) { out.set(b, p); p += b.length; });
    return out;
  }

  /* ---------- النص ---------- */
  function make(blocks, opt) {
    var ar = opt.lang !== 'fr';
    var K = 1; // تصغير: نسختان فورقة وحدة
    var z = function (v) { return Math.round(v * K); };
    // \u200e: باش "06 11 22" ولا "08:00 - 10:00" ما يتقلبوش وسط السطر العربي
    function text(t, st) {
      st = st || {};
      return DocModels.runs(t, opt.lang).map(function (r) {
        var rtl = ar && !r.l;
        return '<w:r><w:rPr>' + (st.b ? '<w:b/><w:bCs/>' : '') + (st.sz || K !== 1 ? '<w:sz w:val="' + z(st.sz || 24) + '"/><w:szCs w:val="' + z(st.sz || 24) + '"/>' : '') +
          (rtl ? '<w:rtl/>' : '') + '</w:rPr><w:t xml:space="preserve">' + (ar && r.l && /[^A-Za-z\d]/.test(r.s) ? '\u200e' : '') + esc(r.s) + '</w:t></w:r>';
      }).join('');
    }
    // ف Word، "left" فالفقرة العربية هي البداية (يعني اليمين)
    function para(t, st) {
      st = st || {};
      return '<w:p><w:pPr>' + (st.keep ? '<w:keepNext/>' : '') +
        (st.num ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="' + st.num + '"/></w:numPr>' : '') +
        (st.box ? '<w:pBdr>' + ['top', 'left', 'bottom', 'right'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="8" w:space="' + (s === 'top' || s === 'bottom' ? 3 : 8) + '" w:color="374151"/>'; }).join('') + '</w:pBdr>' : '') +
        (ar ? '<w:bidi/>' : '') +
        '<w:spacing w:before="' + z(st.before || 0) + '" w:after="' + z(st.after === undefined ? 120 : st.after) + '" w:line="' + (K < 1 ? 250 : st.line || 300) + '" w:lineRule="auto"/>' +
        (st.box ? '<w:ind w:left="3000" w:right="3000"/>' : st.ind ? '<w:ind w:firstLine="' + st.ind + '"/>' : '') +
        '<w:jc w:val="' + (st.jc || 'left') + '"/></w:pPr>' + text(t, st) + '</w:p>';
    }
    function lines(L, st) {
      return L.length ? L.map(function (x) { return para(x.t, { b: x.b, jc: st.jc, after: st.after === undefined ? 20 : st.after, sz: x.s ? 22 : st.sz, keep: st.keep }); }).join('') : para('', {});
    }
    function tableXml(widths, rows, o) {
      var ws = widths.map(function (p) { return Math.round(W * p / 100); });
      return '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + W + '" w:type="dxa"/>' +
        (o.border ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="8A9590"/>'; }).join('') + '</w:tblBorders>' : '') +
        '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="' + (o.border ? 100 : 0) + '" w:type="dxa"/><w:right w:w="' + (o.border ? 100 : 0) + '" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
        '<w:tblGrid>' + ws.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' +
        rows.map(function (r, i) {
          return '<w:tr><w:trPr><w:cantSplit/>' + (o.tall && i ? '<w:trHeight w:val="' + z(o.tall) + '" w:hRule="atLeast"/>' : '') + (o.head && !i ? '<w:tblHeader/>' : '') + '</w:trPr>' +
            r.map(function (c, j) {
              return '<w:tc><w:tcPr><w:tcW w:w="' + ws[j] + '" w:type="dxa"/>' + (o.head && (!i || (o.foot && i === rows.length - 1)) ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2F0"/>' : '') + (o.border ? '<w:vAlign w:val="center"/>' : '') + '</w:tcPr>' + c + '</w:tc>';
            }).join('') + '</w:tr>';
        }).join('') + '</w:tbl>';
    }
    var gap = function (n) { return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + Math.max(20, z(n)) + '" w:lineRule="exact"/></w:pPr></w:p>'; };
    // نصف ورقة: خانة فجدول بلا حدود، باش خط القص يجي فوسط الورقة
    var half = function (list, h, cut) {
      K = 0.78; var x = list.map(block).join(''); K = 1;
      return '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + h + '" w:hRule="atLeast"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="' + W + '" w:type="dxa"/>' + (cut ? '<w:tcBorders><w:bottom w:val="dashed" w:sz="8" w:space="0" w:color="8A9590"/></w:tcBorders>' : '') + '</w:tcPr>' + (cut ? '' : gap(300)) + x + '</w:tc></w:tr>';
    };
    var halves = blocks.some(function (b) { return b.k === 'halves'; });

    var block = function (b) {
      switch (b.k) {
        case 'two': return tableXml([62, 38], [[lines(b.a, {}), lines(b.b, { jc: 'right' })]], {}) + gap(200);
        case 'to': return gap(120) + lines(b.lines, { jc: 'center', after: 40, sz: 26 }) + gap(200);
        case 'tag': return para(b.t, { jc: 'center', sz: 20, after: 60 });
        case 'brk': return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr><w:r><w:br w:type="page"/></w:r></w:p>';
        case 'halves': return '<w:tbl><w:tblPr>' + (ar ? '<w:bidiVisual/>' : '') + '<w:tblW w:w="' + W + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid><w:gridCol w:w="' + W + '"/></w:tblGrid>' + half(b.a, 7919, 1) + half(b.b, 7600) + '</w:tbl>' + gap(20);
        case 'title': return para(b.t, { b: 1, box: b.box, jc: 'center', sz: 36, before: 200, after: b.sub ? 60 : 240, keep: 1 }) + (b.sub ? para(b.sub, { b: 1, jc: 'center', sz: 26, after: 240 }) : '');
        case 'subj': return b.rows.map(function (r) { return para(r[0] + ' ' + r[1], { b: 1, after: 60 }); }).join('') + gap(160);
        case 'p': return para(b.t, { jc: 'both', ind: b.i ? 454 : 0, after: 140, line: 340 });
        case 'h': return para(b.t, { b: 1, before: 160, after: 80, keep: 1, sz: b.s ? 22 : 26 });
        case 'ul': case 'ol': return b.items.map(function (t) { return para(t, { num: b.k === 'ul' ? 1 : 2, after: 60, sz: b.s ? 22 : 0 }); }).join('');
        case 'kv': return tableXml([32, 68], b.rows.map(function (r) { return [para(r[0], { b: 1, after: 50 }), para(r[1], { after: 50 })]; }), {}) + gap(160);
        case 'table': return tableXml(b.w, [b.head].concat(b.rows).map(function (r, i) {
          return r.map(function (c, j) { return para(c, { b: !i || (b.foot && i === b.rows.length), before: 50, after: 50, line: 260, jc: !i || (b.w[j] <= 12) ? 'center' : 'left' }); });
        }), { border: 1, head: 1, foot: b.foot, tall: b.tall ? 560 : 420 }) + gap(200);
        case 'sign': return gap(400) + (b.cols.length === 1 ? tableXml([50, 50], [[para('', {}), lines(b.cols[0], { jc: 'center', after: 60, keep: 1 })]], {})
          : tableXml([50, 50], [b.cols.map(function (c) { return lines(c, { jc: 'center', after: 60, keep: 1 }); })], {})) + gap(900);
      }
      return '';
    };
    var body = blocks.map(block).join('');

    var font = FONT[opt.font] || FONT.plex, loc = ar ? 'ar-MA' : 'fr-FR';
    var num = function (id, fmt, txt) {
      return '<w:abstractNum w:abstractNumId="' + id + '"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="' + fmt + '"/><w:lvlText w:val="' + txt + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="567" w:hanging="340"/></w:pPr></w:lvl></w:abstractNum>';
    };
    var rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    return zip([
      ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + ct + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + ct + 'styles+xml"/><Override PartName="/word/numbering.xml" ContentType="' + ct + 'numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
      ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
      ['docProps/core.xml', XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc(opt.title || '') + '</dc:title><dc:language>' + loc + '</dc:language></cp:coreProperties>'],
      ['word/_rels/document.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + rel + 'styles" Target="styles.xml"/><Relationship Id="rId2" Type="' + rel + 'numbering" Target="numbering.xml"/></Relationships>'],
      ['word/styles.xml', XML + '<w:styles' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + font + '" w:hAnsi="' + font + '" w:eastAsia="' + font + '" w:cs="' + font + '"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="fr-FR" w:bidi="ar-MA"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>'],
      ['word/numbering.xml', XML + '<w:numbering' + NS + '>' + num(0, 'bullet', '•') + num(1, 'decimal', '%1.') + '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>'],
      ['word/document.xml', XML + '<w:document' + NS + '><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="' + (halves ? 500 : 1134) + '" w:right="1134" w:bottom="' + (halves ? 500 : 1134) + '" w:left="1134" w:header="' + (halves ? 300 : 567) + '" w:footer="' + (halves ? 300 : 567) + '" w:gutter="0"/>' + (ar ? '<w:bidi/>' : '') + '</w:sectPr></w:body></w:document>']
    ]);
  }

  return { make: make, zip: zip, MIME: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
});
