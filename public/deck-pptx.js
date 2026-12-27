/* ملف PowerPoint (.pptx) حقيقي كيتصاوب داخل المتصفح، بلا مكتبة وبلا سيرفر.
 * كل نص كيتعدل، المبيانات والجداول ديال PowerPoint بصح، والتصميم فالـ layouts
 * باش أي شريحة جديدة كتزاد ف PowerPoint تجي بنفس الشكل. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./deck-layout'), require('./table-model'), require('./table-files'), require('./doc-word'));
  else root.DeckPptx = factory(root.DeckLayout, root.TableModel, root.TableFiles, root.DocWord);
})(typeof self !== 'undefined' ? self : this, function (D, M, F, DocWord) {
  'use strict';

  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', A = 'http://schemas.openxmlformats.org/drawingml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  var NS = ' xmlns:a="' + A + '" xmlns:r="' + R + '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  var CT = 'application/vnd.openxmlformats-officedocument.presentationml.', FONT = { plex: 'Arial', amiri: 'Times New Roman' };
  var esc = F.esc, rels = F.rels, emu = function (v) { return Math.round(v * 9525); };
  var LAYS = ['cover', 'body', 'title', 'plate'];

  function make(st, ms, opt) {
    var ar = st.lang !== 'fr', lang = ar ? 'ar-MA' : 'fr-FR', font = FONT[st.font] || 'Arial', P = D.palette(st), AL = ar ? { s: 'r', c: 'ctr', e: 'l' } : { s: 'l', c: 'ctr', e: 'r' };
    var files = [], media = {}, charts = 0;
    // ألوان الثيم: إلا بدلها ف PowerPoint كيتبدل العرض كامل
    var TH = {}; [[P.bg, 'bg1'], [P.ink, 'tx1'], [P.mut, 'tx2'], [P.card, 'bg2'], [P.acc2, 'accent2'], [P.acc, 'accent1']].forEach(function (x) { TH[x[0]] = x[1]; });
    var color = function (c, op) { var in_ = op && op < 1 ? '<a:alpha val="' + Math.round(op * 1e5) + '"/>' : ''; return TH[c] ? '<a:schemeClr val="' + TH[c] + '">' + in_ + '</a:schemeClr>' : '<a:srgbClr val="' + c.slice(1).toUpperCase() + '">' + in_ + '</a:srgbClr>'; };
    var fill = function (c, op) { return '<a:solidFill>' + color(c, op) + '</a:solidFill>'; };
    var xfrm = function (e, t) { t = t || 'a:xfrm'; return '<' + t + (e.flip ? ' flipH="1"' : '') + '><a:off x="' + emu(e.x) + '" y="' + emu(e.y) + '"/><a:ext cx="' + emu(e.w) + '" cy="' + emu(e.h) + '"/></' + t + '>'; };
    var sz = function (z) { return Math.max(100, Math.round(z * 7.5) * 10); };
    var ltr = function (t) { return ar ? M.runs(t, 'ar').map(function (r) { return r.l && /[^A-Za-z\d]/.test(r.s) ? '\u200e' + r.s : r.s; }).join('') : t; };
    var rpr = function (tag, z, b, c, extra) { return '<a:' + tag + ' lang="' + lang + '"' + (z ? ' sz="' + sz(z) + '"' : '') + ' b="' + (b ? 1 : 0) + '" dirty="0">' + (c ? fill(c) : '') + (extra || '') + '</a:' + tag + '>'; };
    function paras(e) {
      return e.ps.map(function (p, i) {
        var z = e.z * (p.k || 1), ind = emu(e.z * .95), c = p.g ? M.mix(p.c || e.c, .66, P.bg) : p.c || e.c;
        var pp = '<a:pPr' + (p.bu ? ' marL="' + (ind + emu(p.ind || 0)) + '" indent="-' + ind + '"' : ' marL="0" indent="0"') + ' algn="' + (p.left ? 'l' : AL[e.al]) + '"' + (ar ? ' rtl="' + (p.ltr && (p.left || !p.bu) ? 0 : 1) + '"' : '') + '><a:lnSpc><a:spcPct val="' + (e.lh ? 95000 : 105000) + '"/></a:lnSpc><a:spcBef><a:spcPts val="' + (i && p.gap ? sz(p.gap * e.z) : 0) + '"/></a:spcBef>' +
          (p.bu ? '<a:buClr>' + color(p.bc) + '</a:buClr><a:buFont typeface="Arial"/><a:buChar char="' + p.bu + '"/>' : '<a:buNone/>') + '</a:pPr>';
        var run = e.ph === 'num' ? '<a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum">' + rpr('rPr', z, p.b, c) + '<a:t>' + esc(p.t) + '</a:t></a:fld>' : '<a:r>' + rpr('rPr', z, p.b, c) + '<a:t>' + esc(p.ltr ? p.t : ltr(p.t)) + '</a:t></a:r>';
        return '<a:p>' + pp + run + '</a:p>';
      }).join('');
    }
    var PH = { title: 'type="title"', ctitle: 'type="ctrTitle"', body: 'type="body" idx="1"', num: 'type="sldNum" sz="quarter" idx="12"', ftr: 'type="ftr" sz="quarter" idx="11"' };
    var bodyPr = function (e) { return '<a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0"' + (ar ? ' rtlCol="1"' : '') + ' anchor="' + { t: 't', m: 'ctr', b: 'b' }[e.va || 't'] + '"><a:normAutofit/></a:bodyPr>'; };

    /* الأشكال ديال شريحة وحدة ==> XML. rel: كيزيد العلاقة (صورة، مبيان) وكيرجع الرقم */
    function shapes(els, rel) {
      var id = 1;
      return els.map(function (e) {
        id++;
        var nm = function (s) { return '<p:cNvPr id="' + id + '" name="' + s + ' ' + id + '"' + (e.alt ? ' descr="' + esc(e.alt) + '"' : '') + '/>'; };
        var geom = function (g, av) { return '<a:prstGeom prst="' + g + '"><a:avLst>' + (av || '') + '</a:avLst></a:prstGeom>'; };
        var sp = function (g, av, f, ln) { return '<p:sp><p:nvSpPr>' + nm('Forme') + '<p:cNvSpPr/><p:nvPr userDrawn="' + (e.d ? 1 : 0) + '"/></p:nvSpPr><p:spPr>' + xfrm(e) + geom(g, av) + f + '<a:ln' + ln + '</a:ln></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="' + lang + '"/></a:p></p:txBody></p:sp>'; };
        var none = '><a:noFill/>';
        switch (e.k) {
          case 'rect': return e.r ? sp('roundRect', '<a:gd name="adj" fmla="val ' + Math.min(50000, Math.round(e.r / Math.min(e.w, e.h) * 1e5)) + '"/>', fill(e.fill, e.op), e.line ? ' w="19050">' + fill(e.line) + (e.dash ? '<a:prstDash val="dash"/>' : '') : none) : sp('rect', '', fill(e.fill, e.op), none);
          case 'oval': return sp('ellipse', '', fill(e.fill, e.op), none);
          case 'frame': return sp('rect', '', '<a:noFill/>', ' w="' + emu(e.lw) + '">' + fill(e.fill));
          case 'arrow': e.flip = ar; return sp('homePlate', '<a:gd name="adj" fmla="val ' + Math.round(26 / e.h * 1e5) + '"/>', fill(e.fill), none);
          case 'text':
            return '<p:sp><p:nvSpPr>' + nm(e.ph === 'title' || e.ph === 'ctitle' ? 'Titre' : 'Texte') + '<p:cNvSpPr' + (e.ph ? '><a:spLocks noGrp="1"/></p:cNvSpPr>' : ' txBox="1"/>') + '<p:nvPr>' + (e.ph ? '<p:ph ' + PH[e.ph] + '/>' : '') + '</p:nvPr></p:nvSpPr><p:spPr>' + xfrm(e) + (e.ph ? '' : geom('rect') + '<a:noFill/>') + '</p:spPr><p:txBody>' + bodyPr(e) + '<a:lstStyle/>' + paras(e) + '</p:txBody></p:sp>';
          case 'img': return '<p:pic><p:nvPicPr>' + nm('Image') + '<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="' + rel('image', picture(e.src)) + '"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>' + xfrm(e) + geom('rect') + '</p:spPr></p:pic>';
          case 'chart':
            var c = F.slideChart(e.cs.st, e.cs.ch, 1.45); if (!c) return '';
            charts++;
            files.push(['ppt/charts/chart' + charts + '.xml', c.xml], ['ppt/embeddings/donnees' + charts + '.xlsx', c.xlsx], ['ppt/charts/_rels/chart' + charts + '.xml.rels', rels([['package', '../embeddings/donnees' + charts + '.xlsx']])]);
            return frame(nm('Graphique'), '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="' + rel('chart', '../charts/chart' + charts + '.xml') + '"/></a:graphicData>');
          case 'table':
            // الأعمدة كنقلبوها بيدينا فالعربية: tblPr rtl ما كيفهموهش كل البرامج
            var turn = function (a) { return ar ? a.slice().reverse() : a; };
            var ln = function (t, on) { return '<a:' + t + (on ? ' w="9525">' + fill(e.line) : ' w="0"><a:noFill/>') + '</a:' + t + '>'; };
            return frame(nm('Tableau'), '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"/><a:tblGrid>' + turn(e.ws).map(function (w) { return '<a:gridCol w="' + emu(w) + '"/>'; }).join('') + '</a:tblGrid>' + e.G.map(function (r, i) {
              return '<a:tr h="' + emu(e.hs[i]) + '">' + turn(r).map(function (t) {
                var tc = i ? e.c : e.hi;
                return '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p><a:pPr algn="' + (!i || /^[\d\s.,%٪+-]+$/.test(t) ? 'ctr' : AL.s) + '"' + (ar ? ' rtl="1"' : '') + '/>' + (t ? '<a:r>' + rpr('rPr', e.z, !i, tc) + '<a:t>' + esc(ltr(t)) + '</a:t></a:r>' : rpr('endParaRPr', e.z, !i, tc)) + '</a:p></a:txBody><a:tcPr marL="' + emu(13) + '" marR="' + emu(13) + '" marT="' + emu(3) + '" marB="' + emu(3) + '" anchor="ctr">' + ln('lnL') + ln('lnR') + ln('lnT', i) + ln('lnB', 1) + fill(i ? (i % 2 ? e.odd : e.even) : e.hc) + '</a:tcPr></a:tc>';
              }).join('') + '</a:tr>';
            }).join('') + '</a:tbl></a:graphicData>');
        }
        return '';
        function frame(name, data) { return '<p:graphicFrame><p:nvGraphicFramePr>' + name + '<p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' + xfrm(e, 'p:xfrm') + '<a:graphic>' + data + '</a:graphic></p:graphicFrame>'; }
      }).join('');
    }
    function picture(src) {
      if (!media[src]) {
        var i = Object.keys(media).length + 1, bin = atob(src.slice(src.indexOf(',') + 1)), b = new Uint8Array(bin.length);
        for (var j = 0; j < b.length; j++) b[j] = bin.charCodeAt(j);
        media[src] = '../media/image' + i + '.jpeg'; files.push(['ppt/media/image' + i + '.jpeg', b]);
      }
      return media[src];
    }
    var TREE = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
    var MAP = '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>';

    /* الشرائح */
    var note = 0, over = [];
    st.slides.forEach(function (s, i) {
      var L = D.build(st, i, ms), n = i + 1, rl = [['slideLayout', '../slideLayouts/slideLayout' + (LAYS.indexOf(L.lay === 'body' && !L.els.some(function (e) { return e.ph === 'body'; }) ? 'title' : L.lay) + 1) + '.xml']];
      var tree = shapes(L.els.filter(function (e) { return !e.d; }), function (t, to) { rl.push([t, to]); return 'rId' + rl.length; });
      if (L.over) over.push(n);
      var nt = D.clean(s.v.notes || '').trim();
      if (nt) {
        note++;
        rl.push(['notesSlide', '../notesSlides/notesSlide' + note + '.xml']);
        files.push(['ppt/notesSlides/notesSlide' + note + '.xml', XML + '<p:notes' + NS + '><p:cSld><p:spTree>' + TREE + notesShapes(nt) + '</p:spTree></p:cSld>' + MAP + '</p:notes>'], ['ppt/notesSlides/_rels/notesSlide' + note + '.xml.rels', rels([['notesMaster', '../notesMasters/notesMaster1.xml'], ['slide', '../slides/slide' + n + '.xml']])]);
      }
      files.push(['ppt/slides/slide' + n + '.xml', XML + '<p:sld' + NS + '><p:cSld><p:spTree>' + TREE + tree + '</p:spTree></p:cSld>' + MAP + '</p:sld>'], ['ppt/slides/_rels/slide' + n + '.xml.rels', rels(rl)]);
    });
    function notesShapes(t) {
      return '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Image"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>' +
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>' +
        t.split('\n').map(function (l) { return '<a:p><a:pPr algn="' + AL.s + '"' + (ar ? ' rtl="1"' : '') + '/>' + (l ? '<a:r><a:rPr lang="' + lang + '" dirty="0"/><a:t>' + esc(ltr(l)) + '</a:t></a:r>' : '') + '</a:p>'; }).join('') + '</p:txBody></p:sp>';
    }

    /* الـ master والـ layouts: التزيين + بلايص العنوان والنص */
    var X = Object.assign({}, st, { bare: 0, num: 1, foot: 'x', slides: [{ t: 'cover', v: { title: 'x', org: 'x' } }, { t: 'list', v: { title: 'x', items: 'x' } }, { t: 'list', v: { title: 'x', items: 'x' } }, { t: 'section', v: { title: 'x' } }] });
    var hold = { title: ar ? 'العنوان' : 'Titre', ctitle: ar ? 'العنوان' : 'Titre', body: ar ? 'النص' : 'Texte' }, decor = X.slides.map(function (s, i) { return D.build(X, i, ms); });
    decor[2].els = decor[2].els.filter(function (e) { return e.ph !== 'body'; });
    var layEls = function (L) { return L.els.filter(function (e) { return e.d || e.ph; }).map(function (e) { if (e.d) return e; return Object.assign({}, e, { z: { title: 40, ctitle: 54, body: 30 }[e.ph] || e.z, ps: e.ps.map(function (p) { return Object.assign({}, p, { t: e.ph === 'num' ? '‹N°›' : hold[e.ph] || '' }); }) }); }); };
    var bgOf = function (c) { return '<p:bg><p:bgPr>' + fill(c) + '<a:effectLst/></p:bgPr></p:bg>'; };
    var LN = ar ? ['غلاف', 'عنوان ونص', 'عنوان فقط', 'فاصل'] : ['Couverture', 'Titre et texte', 'Titre seul', 'Intercalaire'], LT = ['title', 'obj', 'titleOnly', 'secHead'];
    decor.forEach(function (L, i) {
      files.push(['ppt/slideLayouts/slideLayout' + (i + 1) + '.xml', XML + '<p:sldLayout' + NS + ' type="' + LT[i] + '" preserve="1"><p:cSld name="' + LN[i] + '">' + bgOf(L.bg) + '<p:spTree>' + TREE + shapes(layEls(L)) + '</p:spTree></p:cSld>' + MAP + '</p:sldLayout>'], ['ppt/slideLayouts/_rels/slideLayout' + (i + 1) + '.xml.rels', rels([['slideMaster', '../slideMasters/slideMaster1.xml']])]);
    });
    var lvl = function (i, z, c, b, bu) { return '<a:lvl' + i + 'pPr marL="' + (bu ? i * 270000 : 0) + '" indent="' + (bu ? -270000 : 0) + '" algn="' + AL.s + '" defTabSz="914400" rtl="' + (ar ? 1 : 0) + '" eaLnBrk="1" latinLnBrk="0" hangingPunct="1"><a:lnSpc><a:spcPct val="105000"/></a:lnSpc><a:spcBef><a:spcPts val="' + (bu ? 800 : 0) + '"/></a:spcBef>' + (bu ? '<a:buClr>' + color(P.ac) + '</a:buClr><a:buFont typeface="Arial"/><a:buChar char="•"/>' : '<a:buNone/>') + '<a:defRPr sz="' + z + '" b="' + b + '" kern="1200">' + fill(c) + '<a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl' + i + 'pPr>'; };
    var five = function (f) { return [1, 2, 3, 4, 5].map(f).join(''); }, CMAP = 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"';
    var mEls = layEls(decor[1]).filter(function (e) { return !e.d; });
    files.push(['ppt/slideMasters/slideMaster1.xml', XML + '<p:sldMaster' + NS + '><p:cSld>' + bgOf(P.bg) + '<p:spTree>' + TREE + shapes(mEls) + '</p:spTree></p:cSld><p:clrMap ' + CMAP + '/><p:sldLayoutIdLst>' + LAYS.map(function (_, i) { return '<p:sldLayoutId id="' + (2147483649 + i) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</p:sldLayoutIdLst><p:txStyles><p:titleStyle>' + lvl(1, 3000, P.title, 1) + '</p:titleStyle><p:bodyStyle>' + five(function (i) { return lvl(i, 2400 - i * 200, P.ink, 0, 1); }) + '</p:bodyStyle><p:otherStyle>' + lvl(1, 1800, P.ink, 0) + '</p:otherStyle></p:txStyles></p:sldMaster>'],
      ['ppt/slideMasters/_rels/slideMaster1.xml.rels', rels(LAYS.map(function (_, i) { return ['slideLayout', '../slideLayouts/slideLayout' + (i + 1) + '.xml']; }).concat([['theme', '../theme/theme1.xml']]))],
      ['ppt/theme/theme1.xml', theme(P)]);
    function theme(q) {
      var h = function (c) { return '<a:srgbClr val="' + c.slice(1).toUpperCase() + '"/>'; }, acc = [q.acc, q.acc2, '#257de0', '#f47230', '#00b894', '#6a4ce2'], ln = '<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>', fl = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', ef = '<a:effectStyle><a:effectLst/></a:effectStyle>', fo = '<a:latin typeface="' + font + '"/><a:ea typeface=""/><a:cs typeface="' + font + '"/>';
      return XML + '<a:theme xmlns:a="' + A + '" name="Mobaratmaroc"><a:themeElements><a:clrScheme name="Mobaratmaroc"><a:dk1>' + h(q.ink) + '</a:dk1><a:lt1>' + h(q.bg) + '</a:lt1><a:dk2>' + h(q.mut) + '</a:dk2><a:lt2>' + h(q.card) + '</a:lt2>' + acc.map(function (c, i) { return '<a:accent' + (i + 1) + '>' + h(c) + '</a:accent' + (i + 1) + '>'; }).join('') + '<a:hlink>' + h(q.ac) + '</a:hlink><a:folHlink>' + h(q.mut) + '</a:folHlink></a:clrScheme><a:fontScheme name="Mobaratmaroc"><a:majorFont>' + fo + '</a:majorFont><a:minorFont>' + fo + '</a:minorFont></a:fontScheme><a:fmtScheme name="Office"><a:fillStyleLst>' + fl + fl + fl + '</a:fillStyleLst><a:lnStyleLst>' + ln + ln + ln + '</a:lnStyleLst><a:effectStyleLst>' + ef + ef + ef + '</a:effectStyleLst><a:bgFillStyleLst>' + fl + fl + fl + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
    }
    if (note) {
      files.push(['ppt/notesMasters/notesMaster1.xml', XML + '<p:notesMaster' + NS + '><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>' + TREE +
        '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Image"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="1143000"/><a:ext cx="5486400" cy="3086100"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln w="12700"><a:solidFill><a:srgbClr val="808080"/></a:solidFill></a:ln></p:spPr></p:sp>' +
        '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="1"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="4400550"/><a:ext cx="5486400" cy="3600450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="' + lang + '"/></a:p></p:txBody></p:sp></p:spTree></p:cSld><p:clrMap ' + CMAP + '/><p:notesStyle><a:lvl1pPr algn="' + AL.s + '" rtl="' + (ar ? 1 : 0) + '"><a:defRPr sz="1400"><a:solidFill><a:srgbClr val="111827"/></a:solidFill><a:latin typeface="+mn-lt"/><a:ea typeface="+mn-ea"/><a:cs typeface="+mn-cs"/></a:defRPr></a:lvl1pPr></p:notesStyle></p:notesMaster>'],
        ['ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([['theme', '../theme/theme2.xml']])], ['ppt/theme/theme2.xml', theme(Object.assign({}, P, { bg: '#ffffff', ink: '#111827' }))]);
    }

    var N = st.slides.length, pr = [['slideMaster', 'slideMasters/slideMaster1.xml']].concat(st.slides.map(function (_, i) { return ['slide', 'slides/slide' + (i + 1) + '.xml']; }), [['presProps', 'presProps.xml'], ['viewProps', 'viewProps.xml'], ['theme', 'theme/theme1.xml'], ['tableStyles', 'tableStyles.xml']], note ? [['notesMaster', 'notesMasters/notesMaster1.xml']] : []);
    var ov = function (p, t) { return '<Override PartName="/' + p + '" ContentType="' + t + '"/>'; }, KIND = [[/^ppt\/slides\/slide/, CT + 'slide+xml'], [/^ppt\/slideLayouts\/slideL/, CT + 'slideLayout+xml'], [/^ppt\/slideMasters\/slideM/, CT + 'slideMaster+xml'], [/^ppt\/notesSlides\/notes/, CT + 'notesSlide+xml'], [/^ppt\/notesMasters\/notes/, CT + 'notesMaster+xml'], [/^ppt\/theme\//, 'application/vnd.openxmlformats-officedocument.theme+xml'], [/^ppt\/charts\/chart/, 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml']];
    files.push(['ppt/presentation.xml', XML + '<p:presentation' + NS + (ar ? ' rtl="1"' : '') + ' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' + (note ? '<p:notesMasterIdLst><p:notesMasterId r:id="rId' + pr.length + '"/></p:notesMasterIdLst>' : '') + '<p:sldIdLst>' + st.slides.map(function (_, i) { return '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 2) + '"/>'; }).join('') + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle>' + lvl(1, 1800, P.ink, 0) + '</p:defaultTextStyle></p:presentation>'],
      ['ppt/_rels/presentation.xml.rels', rels(pr)],
      ['ppt/presProps.xml', XML + '<p:presentationPr' + NS + '/>'], ['ppt/viewProps.xml', XML + '<p:viewPr' + NS + '/>'], ['ppt/tableStyles.xml', XML + '<a:tblStyleLst xmlns:a="' + A + '" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>'],
      ['docProps/core.xml', XML + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + esc((opt && opt.title) || '') + '</dc:title><dc:language>' + lang + '</dc:language></cp:coreProperties>'],
      ['_rels/.rels', rels([['officeDocument', 'ppt/presentation.xml'], ['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml']])]);
    var types = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="xlsx" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>' +
      ov('ppt/presentation.xml', CT + 'presentation.main+xml') + ov('ppt/presProps.xml', CT + 'presProps+xml') + ov('ppt/viewProps.xml', CT + 'viewProps+xml') + ov('ppt/tableStyles.xml', CT + 'tableStyles+xml') + ov('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml') +
      files.map(function (f) { var k = KIND.filter(function (q) { return q[0].test(f[0]); })[0]; return k ? ov(f[0], k[1]) : ''; }).join('') + '</Types>';
    return { data: DocWord.zip([['[Content_Types].xml', types]].concat(files)), slides: N, over: over };
  }

  return { make: make, MIME: CT + 'presentation' };
});
