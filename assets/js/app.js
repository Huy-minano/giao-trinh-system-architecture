/*
 * app.js — vỏ giao diện của Learning Portal.
 *
 * Mỗi trang chỉ cần:
 *   <body data-page="chapter|assessment|capstone|home|syllabus|glossary|references"
 *         data-root="../../"   (đường dẫn tương đối về thư mục gốc)
 *         data-id="2.9">        (mã mục, với trang chương/kiểm tra)
 *     <article id="content" class="doc"> … nội dung … </article>
 *   và nạp: theme-init.js (head), curriculum.js, search-index.js, mermaid (CDN), app.js.
 *
 * app.js dựng header, sidebar, breadcrumb, TOC, chân chương (đánh dấu hoàn thành,
 * chương trước/sau), tìm kiếm, theme, tiến độ, quiz, nút copy và render Mermaid.
 * Không phụ thuộc thư viện nào ngoài Mermaid; chạy được cả khi mở bằng file://.
 */
(function () {
  "use strict";

  var C = window.CURRICULUM;
  if (!C) { console.error("Không tìm thấy CURRICULUM — kiểm tra assets/js/curriculum.js"); return; }

  var body = document.body;
  var ROOT = body.getAttribute("data-root") || "";
  var PAGE = body.getAttribute("data-page") || "home";
  var params = new URLSearchParams(location.search);
  var CUR_ID = body.getAttribute("data-id") || params.get("id") || null;
  var CUR = CUR_ID ? C.byId[CUR_ID] : null;

  /* ------------------------------------------------------------------ */
  /* Trạng thái học tập (LocalStorage)                                   */
  /* ------------------------------------------------------------------ */
  var KEY = C.meta.storageKey;
  var state = (function () {
    var def = { completed: {}, open: {}, theme: null, last: null };
    try { return Object.assign(def, JSON.parse(localStorage.getItem(KEY) || "{}")); }
    catch (e) { return def; }
  })();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn("Không lưu được tiến độ vào LocalStorage:", e); }
  }
  function isDone(id) { return !!state.completed[id]; }

  /* ------------------------------------------------------------------ */
  /* Tiện ích                                                            */
  /* ------------------------------------------------------------------ */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function partOf(it) { return it && it.partId ? C.parts.filter(function (p) { return p.id === it.partId; })[0] : null; }
  function urlOf(it) {
    if (!it) return ROOT + "index.html";
    return it.status === "written" ? ROOT + it.file : ROOT + "syllabus.html?id=" + encodeURIComponent(it.id);
  }
  function fullTitle(it) {
    if (it.kind === "chapter") return "Chương " + it.id + " · " + it.title;
    return it.title;
  }
  /* Bỏ dấu tiếng Việt nhưng giữ nguyên độ dài chuỗi để vị trí khớp với bản gốc. */
  function fold(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i], m = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      if (c === "đ" || c === "Đ") m = "d";
      out += m.length === 1 ? m : c.toLowerCase().slice(0, 1) || c;
    }
    return out;
  }
  function slug(s) {
    return fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "muc";
  }
  /* Tự liên kết các mã chương dạng “2.9”, “5.18” trong một đoạn text đã escape. */
  function linkIds(htmlText) {
    return htmlText.replace(/\b([1-8])\.(\d{1,2})\b/g, function (m) {
      var it = C.byId[m];
      return it ? '<a href="' + urlOf(it) + '" title="' + esc(it.title) + '">' + m + "</a>" : m;
    });
  }
  var icons = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    search: '<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };

  /* ------------------------------------------------------------------ */
  /* Header: tên, tìm kiếm, tiến độ, theme                               */
  /* ------------------------------------------------------------------ */
  function buildHeader() {
    var bar = h('<div class="reading-progress" aria-hidden="true"></div>');
    var header = h(
      '<header class="app-header">' +
      '<button class="icon-btn" id="sidebar-toggle" aria-label="Mở hoặc đóng danh sách chương" aria-controls="sidebar" aria-expanded="false">' + icons.menu + "</button>" +
      '<a class="brand" href="' + ROOT + 'index.html">' + esc(C.meta.shortTitle) + "<small>" + esc(C.meta.title) + "</small></a>" +
      '<div class="search" role="search">' + icons.search +
      '<input id="search-input" type="search" placeholder="Tìm kiếm nội dung…  ( / )" autocomplete="off" aria-label="Tìm kiếm nội dung" aria-controls="search-results">' +
      '<div id="search-results" class="search-results" role="listbox" hidden></div></div>' +
      '<div class="progress-meter" title="Số chương đã hoàn thành trên tổng số chương"><span id="progress-text"></span><div class="bar"><div id="progress-bar"></div></div></div>' +
      '<button class="icon-btn" id="theme-toggle" aria-label="Chuyển chế độ sáng/tối"></button>' +
      "</header>"
    );
    body.insertBefore(header, body.firstChild);
    body.insertBefore(bar, body.firstChild);

    var tbtn = document.getElementById("theme-toggle");
    function paintThemeBtn() {
      var dark = document.documentElement.getAttribute("data-theme") === "dark";
      tbtn.innerHTML = dark ? icons.sun : icons.moon;
      tbtn.title = dark ? "Chuyển sang Light Mode" : "Chuyển sang Dark Mode";
    }
    paintThemeBtn();
    tbtn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      state.theme = next; save(); paintThemeBtn();
      renderMermaid(); // vẽ lại sơ đồ theo theme mới
    });

    var tog = document.getElementById("sidebar-toggle");
    tog.addEventListener("click", function () {
      var open = !body.classList.contains("sidebar-open");
      body.classList.toggle("sidebar-open", open);
      tog.setAttribute("aria-expanded", String(open));
    });

    window.addEventListener("scroll", function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + "%";
    }, { passive: true });
  }

  function updateProgress() {
    var total = C.chapters.length;
    var done = C.chapters.filter(function (c) { return isDone(c.id); }).length;
    var t = document.getElementById("progress-text");
    var b = document.getElementById("progress-bar");
    if (t) t.textContent = done + "/" + total + " chương";
    if (b) b.style.width = (done / total * 100) + "%";
    document.querySelectorAll("[data-part-count]").forEach(function (el) {
      var p = C.parts.filter(function (x) { return x.id === el.getAttribute("data-part-count"); })[0];
      var d = p.chapters.filter(function (c) { return isDone(c.id); }).length;
      el.textContent = d + "/" + p.chapters.length;
    });
    document.querySelectorAll(".sb-item[data-id]").forEach(function (a) {
      var id = a.getAttribute("data-id");
      a.classList.toggle("is-done", isDone(id));
      var m = a.querySelector(".mark");
      var it = C.byId[id];
      if (m) m.textContent = isDone(id) ? "✓" : (it.status === "written" ? "●" : "○");
    });
  }

  /* ------------------------------------------------------------------ */
  /* Sidebar                                                             */
  /* ------------------------------------------------------------------ */
  function sbItem(it) {
    var cls = "sb-item" + (it.status === "written" ? "" : " is-planned") + (CUR && CUR.id === it.id ? " is-current" : "");
    var num = it.kind === "chapter" ? it.id : (it.kind === "assessment" ? "✎" : "★");
    return '<li><a class="' + cls + '" data-id="' + it.id + '" href="' + urlOf(it) + '"' +
      (it.status === "written" ? "" : ' title="Chưa biên soạn — xem đề cương"') + ">" +
      '<span class="mark"></span><span class="num">' + num + '</span><span class="t">' + esc(it.title) + "</span></a></li>";
  }
  function buildSidebar() {
    var nav = h('<nav class="sidebar" id="sidebar" aria-label="Danh sách phần và chương"></nav>');
    var cur = function (p) { return PAGE === p ? " is-current" : ""; };
    var html = '<div class="sb-links">' +
      '<a class="' + cur("home") + '" href="' + ROOT + 'index.html">Tổng quan chương trình</a>' +
      '<a class="' + cur("glossary") + '" href="' + ROOT + 'glossary.html">Bảng thuật ngữ</a>' +
      '<a class="' + cur("references") + '" href="' + ROOT + 'references.html">Tài liệu tham khảo</a></div>';
    var curPart = CUR ? CUR.partId : null;
    C.parts.forEach(function (p) {
      var open = state.open[p.id] != null ? state.open[p.id] : false;
      if (p.id === curPart) open = true;
      html += '<section class="sb-part" data-part="' + p.id + '" data-open="' + open + '">' +
        '<button class="sb-part-head" aria-expanded="' + open + '" aria-controls="sb-' + p.id + '">' +
        '<span class="roman">' + p.roman + '</span><span class="t">' + esc(p.title) + '</span>' +
        '<span class="count" data-part-count="' + p.id + '"></span><span class="chev">▶</span></button>' +
        '<ol id="sb-' + p.id + '">' + p.chapters.map(sbItem).join("") + sbItem(p.assessment) + "</ol></section>";
    });
    html += '<ol style="list-style:none;padding:0;margin:8px 0 0">' + sbItem(C.capstone) + "</ol>";
    html += '<div class="sb-legend">✓ đã hoàn thành &nbsp;·&nbsp; ● đã biên soạn &nbsp;·&nbsp; ○ mới có đề cương</div>';
    nav.innerHTML = html;

    nav.addEventListener("click", function (e) {
      var head = e.target.closest(".sb-part-head");
      if (!head) return;
      var sec = head.parentElement, open = sec.getAttribute("data-open") !== "true";
      sec.setAttribute("data-open", String(open));
      head.setAttribute("aria-expanded", String(open));
      state.open[sec.getAttribute("data-part")] = open; save();
    });
    return nav;
  }

  /* ------------------------------------------------------------------ */
  /* Khung trang, breadcrumb, TOC, chân chương                           */
  /* ------------------------------------------------------------------ */
  function buildLayout() {
    var content = document.getElementById("content");
    if (!content) { content = h('<article id="content" class="doc"></article>'); body.appendChild(content); }
    var layout = h('<div class="layout"></div>');
    var main = h('<main class="main" id="main"></main>');
    var toc = h('<aside class="toc" aria-label="Mục lục của trang"></aside>');
    var scrim = h('<div class="scrim" aria-hidden="true"></div>');
    scrim.addEventListener("click", function () { body.classList.remove("sidebar-open"); });
    content.parentNode.insertBefore(layout, content);
    layout.appendChild(buildSidebar());
    layout.appendChild(main);
    layout.appendChild(toc);
    main.appendChild(buildBreadcrumb());
    main.appendChild(content);
    body.appendChild(scrim);
    return { main: main, content: content, toc: toc };
  }

  function buildBreadcrumb() {
    var crumbs = ['<a href="' + ROOT + 'index.html">Giáo trình</a>'];
    var p = partOf(CUR);
    if (p) crumbs.push('<a href="' + urlOf(p.chapters[0]) + '">Phần ' + p.roman + " · " + esc(p.title) + "</a>");
    if (CUR) crumbs.push("<span>" + esc(CUR.kind === "chapter" ? CUR.id + " " + CUR.title : CUR.title) + "</span>");
    else if (PAGE === "glossary") crumbs.push("<span>Bảng thuật ngữ</span>");
    else if (PAGE === "references") crumbs.push("<span>Tài liệu tham khảo</span>");
    else if (PAGE === "home") crumbs.push("<span>Tổng quan</span>");
    return h('<nav class="breadcrumb" aria-label="Breadcrumb">' + crumbs.join('<span class="sep">›</span>') + "</nav>");
  }

  function buildToc(content, toc) {
    // Bỏ qua tiêu đề nằm trong thẻ/khối trình bày (thẻ phần học, mạch kiến thức) hoặc có data-toc="skip"
    var heads = Array.prototype.slice.call(content.querySelectorAll("h2, h3")).filter(function (el) {
      return !el.closest('.part-card, .thread, [data-toc="skip"]');
    });
    var used = {};
    heads.forEach(function (el) {
      if (!el.id) { var s = slug(el.textContent); while (used[s] || document.getElementById(s)) s += "-1"; el.id = s; }
      used[el.id] = true;
    });
    if (heads.length < 2) { body.classList.add("no-toc"); return; }
    var list = heads.map(function (el) {
      return '<li class="lvl-' + el.tagName.slice(1) + '"><a href="#' + el.id + '">' + esc(el.textContent) + "</a></li>";
    }).join("");
    toc.innerHTML = "<h2>Trong trang này</h2><ol>" + list + "</ol>";
    var inline = h('<details class="toc-inline"><summary>Mục lục trang</summary><ol>' +
      heads.filter(function (e) { return e.tagName === "H2"; }).map(function (el) {
        return '<li><a href="#' + el.id + '">' + esc(el.textContent) + "</a></li>";
      }).join("") + "</ol></details>");
    var h1 = content.querySelector("h1");
    var anchor = h1 ? (h1.nextElementSibling && h1.nextElementSibling.classList.contains("doc-meta") ? h1.nextElementSibling : h1) : null;
    if (anchor) anchor.after(inline); else content.prepend(inline);

    /* Scrollspy */
    var links = {};
    toc.querySelectorAll("a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    if (!("IntersectionObserver" in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var first = heads.filter(function (el) { return visible[el.id]; })[0];
      if (!first) return;
      Object.keys(links).forEach(function (k) { links[k].classList.toggle("active", k === first.id); });
    }, { rootMargin: "-" + 64 + "px 0px -60% 0px" });
    heads.forEach(function (el) { io.observe(el); });
  }

  function buildFooter(main) {
    if (!CUR) return;
    var foot = h('<footer class="chapter-footer"></footer>');
    if (CUR.status === "written") {
      var box = h('<div class="complete-box"><p>Hoàn thành khi bạn đã tự trả lời Knowledge Check và làm Practical Exercise trước khi xem lời giải.</p>' +
        '<button class="btn" id="mark-complete" aria-pressed="false"></button></div>');
      var btn = box.querySelector("button");
      var paint = function () {
        var d = isDone(CUR.id);
        btn.textContent = d ? "✓ Đã hoàn thành" : "Đánh dấu hoàn thành";
        btn.classList.toggle("is-done", d);
        btn.setAttribute("aria-pressed", String(d));
      };
      btn.addEventListener("click", function () {
        if (isDone(CUR.id)) delete state.completed[CUR.id];
        else state.completed[CUR.id] = new Date().toISOString();
        save(); paint(); updateProgress();
      });
      paint();
      foot.appendChild(box);
    }
    var prev = C.items[CUR.index - 1], next = C.items[CUR.index + 1];
    var pager = '<nav class="pager" aria-label="Điều hướng chương">';
    if (prev) pager += '<a class="prev" href="' + urlOf(prev) + '"><span class="dir">← Trước</span><span class="ttl">' + esc(fullTitle(prev)) + "</span></a>";
    if (next) pager += '<a class="next" href="' + urlOf(next) + '"><span class="dir">Tiếp theo →</span><span class="ttl">' + esc(fullTitle(next)) + "</span></a>";
    pager += "</nav>";
    foot.appendChild(h(pager));
    main.appendChild(foot);
  }

  /* ------------------------------------------------------------------ */
  /* Thành phần trong nội dung: callout, quiz, copy                      */
  /* ------------------------------------------------------------------ */
  var KIND_LABEL = {
    foundation: "Kiến thức nền tảng", principle: "Nguyên lý kiến trúc", practice: "Best practice",
    opinion: "Kinh nghiệm / quan điểm", context: "Phụ thuộc bối cảnh", misconception: "Hiểu nhầm phổ biến",
    term: "Thuật ngữ", note: "Ghi chú", "case": "Case study · Enterprise AI Platform"
  };
  function enhanceContent(content) {
    content.querySelectorAll(".callout[data-kind]").forEach(function (el) {
      if (el.querySelector(":scope > .callout-label")) return;
      var label = KIND_LABEL[el.getAttribute("data-kind")] || "Ghi chú";
      el.insertBefore(h('<span class="callout-label">' + esc(label) + "</span>"), el.firstChild);
    });

    content.querySelectorAll(".answers").forEach(function (sec) {
      var ds = sec.querySelectorAll("details.answer");
      if (!ds.length) return;
      var tb = h('<div class="answers-toolbar"><button class="btn">Mở tất cả đáp án</button></div>');
      var b = tb.querySelector("button");
      b.addEventListener("click", function () {
        var anyClosed = Array.prototype.some.call(ds, function (d) { return !d.open; });
        ds.forEach(function (d) { d.open = anyClosed; });
        b.textContent = anyClosed ? "Đóng tất cả đáp án" : "Mở tất cả đáp án";
      });
      var hd = sec.querySelector("h2, h3, h4");
      if (hd) hd.after(tb); else sec.prepend(tb);
    });

    content.querySelectorAll("pre > code").forEach(function (code) {
      var pre = code.parentElement;
      if (pre.classList.contains("mermaid") || pre.parentElement.classList.contains("code-block")) return;
      var wrap = h('<div class="code-block"></div>');
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var btn = h('<button class="copy-btn" type="button" aria-label="Sao chép code">Sao chép</button>');
      btn.addEventListener("click", function () {
        copyText(code.innerText).then(function () {
          btn.textContent = "Đã chép ✓"; btn.classList.add("copied");
          setTimeout(function () { btn.textContent = "Sao chép"; btn.classList.remove("copied"); }, 1600);
        }, function () { btn.textContent = "Lỗi sao chép"; });
      });
      wrap.appendChild(btn);
    });

    content.querySelectorAll('a[href^="http"]').forEach(function (a) {
      a.target = "_blank"; a.rel = "noopener noreferrer";
    });
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Mermaid                                                             */
  /* ------------------------------------------------------------------ */
  var mermaidSeq = 0;
  function renderMermaid() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".mermaid"));
    if (!nodes.length) return Promise.resolve();
    nodes.forEach(function (n) { if (n.__src == null) n.__src = n.innerHTML; });
    if (!window.mermaid) {
      nodes.forEach(function (n) {
        n.classList.add("mermaid-offline");
        n.textContent = n.__src.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
        if (!n.nextElementSibling || !n.nextElementSibling.classList.contains("mermaid-note")) {
          n.after(h('<div class="mermaid-note">Không tải được Mermaid (cần kết nối Internet tới cdn.jsdelivr.net). Đang hiển thị mã nguồn sơ đồ.</div>'));
        }
      });
      return Promise.resolve();
    }
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    window.mermaid.initialize({
      startOnLoad: false, securityLevel: "strict", theme: dark ? "dark" : "default",
      fontFamily: getComputedStyle(body).fontFamily, flowchart: { htmlLabels: true, curve: "basis" }
    });
    nodes.forEach(function (n) {
      n.removeAttribute("data-processed");
      n.classList.remove("mermaid-error");
      n.innerHTML = n.__src;
      if (!n.id) n.id = "mmd-" + (++mermaidSeq);
    });
    return window.mermaid.run({ nodes: nodes, suppressErrors: true }).then(function () {
      nodes.forEach(function (n) {
        if (!n.querySelector("svg")) {
          n.classList.add("mermaid-error");
          n.textContent = "⚠ Sơ đồ lỗi cú pháp — mã nguồn:\n\n" + n.__src.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&amp;/g, "&");
        }
      });
    }).catch(function (e) { console.error("Mermaid:", e); });
  }

  /* ------------------------------------------------------------------ */
  /* Tìm kiếm                                                            */
  /* ------------------------------------------------------------------ */
  var searchDocs = null;
  function buildSearchDocs() {
    var docs = [], seen = {};
    var idx = (window.SEARCH_INDEX && window.SEARCH_INDEX.docs) || [];
    idx.forEach(function (d) {
      seen[d.id] = true;
      docs.push({ title: d.title, section: d.section || "", text: d.text || "", url: ROOT + d.url });
    });
    C.items.forEach(function (it) {
      var label = fullTitle(it);
      var text = [it.question].concat(it.topics, it.caseStudy ? ["Case study: " + it.caseStudy] : []).join(" · ");
      docs.push({
        title: label,
        section: it.status === "written" ? "Đề cương chương" : "Đề cương (chưa biên soạn)",
        text: text, url: urlOf(it), boost: 2
      });
    });
    docs.forEach(function (d) { d.ft = fold(d.title); d.fs = fold(d.section); d.fx = fold(d.text); });
    return docs;
  }
  function highlight(text, terms) {
    var ft = fold(text), marks = [];
    terms.forEach(function (t) {
      var i = ft.indexOf(t);
      while (i !== -1 && t) { marks.push([i, i + t.length]); i = ft.indexOf(t, i + t.length); }
    });
    if (!marks.length) return esc(text);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = "", pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      out += esc(text.slice(pos, m[0])) + "<mark>" + esc(text.slice(m[0], m[1])) + "</mark>";
      pos = m[1];
    });
    return out + esc(text.slice(pos));
  }
  function snippet(d, terms) {
    var i = -1;
    terms.forEach(function (t) { var j = d.fx.indexOf(t); if (j !== -1 && (i === -1 || j < i)) i = j; });
    if (i === -1) return highlight(d.text.slice(0, 150), terms) + (d.text.length > 150 ? "…" : "");
    var s = Math.max(0, i - 60), e = Math.min(d.text.length, i + 110);
    return (s > 0 ? "…" : "") + highlight(d.text.slice(s, e), terms) + (e < d.text.length ? "…" : "");
  }
  function runSearch(q) {
    if (!searchDocs) searchDocs = buildSearchDocs();
    var terms = fold(q).split(/\s+/).filter(function (t) { return t.length > 0; });
    if (!terms.length) return [];
    var res = [];
    searchDocs.forEach(function (d) {
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], inT = d.ft.indexOf(t) !== -1, inS = d.fs.indexOf(t) !== -1, inX = d.fx.indexOf(t) !== -1;
        if (!inT && !inS && !inX) return;
        score += (inT ? 6 : 0) + (inS ? 3 : 0) + (inX ? 1 : 0);
      }
      res.push({ d: d, score: score + (d.boost || 0) });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, 14).map(function (r) {
      return { url: r.d.url, title: highlight(r.d.title, terms), section: esc(r.d.section), snip: snippet(r.d, terms) };
    });
  }
  function bindSearch() {
    var input = document.getElementById("search-input");
    var box = document.getElementById("search-results");
    var active = -1, timer = null;
    function close() { box.hidden = true; active = -1; }
    function paint(results, q) {
      if (!q.trim()) { close(); return; }
      box.innerHTML = results.length ? results.map(function (r, i) {
        return '<a role="option" href="' + r.url + '" data-i="' + i + '"><div class="sr-title">' + r.title +
          '</div><div class="sr-section">' + r.section + '</div><div class="sr-snippet">' + r.snip + "</div></a>";
      }).join("") : '<div class="sr-empty">Không tìm thấy kết quả cho “' + esc(q) + "”.</div>";
      box.hidden = false; active = -1;
    }
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { paint(runSearch(input.value), input.value); }, 90);
    });
    input.addEventListener("keydown", function (e) {
      var links = box.querySelectorAll("a");
      if (e.key === "Escape") { close(); input.blur(); return; }
      if (!links.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
        links[active].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        e.preventDefault();
        location.href = links[active >= 0 ? active : 0].getAttribute("href");
      }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) close(); });
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
      if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
        e.preventDefault(); input.focus(); input.select();
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Trang tổng quan                                                     */
  /* ------------------------------------------------------------------ */
  function mid(id) { return "n" + id.replace(/\./g, "_"); }
  function renderHome(content) {
    var slot = function (name) { return content.querySelector('[data-render="' + name + '"]'); };

    var cont = slot("continue");
    if (cont) {
      var last = state.last && C.byId[state.last];
      var firstUndone = C.items.filter(function (i) { return !isDone(i.id); })[0] || C.items[0];
      var target = last || firstUndone;
      cont.innerHTML = '<a class="btn btn-primary" href="' + urlOf(target) + '">' +
        (last ? "Tiếp tục: " : "Bắt đầu: ") + esc(fullTitle(target)) + "</a>" +
        '<a class="btn" href="#cau-truc">Xem cấu trúc 8 phần</a><a class="btn" href="#ke-hoach">Kế hoạch biên soạn</a>';
    }

    var stats = slot("stats");
    if (stats) {
      var written = C.chapters.filter(function (c) { return c.status === "written"; }).length;
      var done = C.chapters.filter(function (c) { return isDone(c.id); }).length;
      stats.innerHTML =
        '<div class="stat"><b>8</b><span>phần học</span></div>' +
        '<div class="stat"><b>' + C.chapters.length + '</b><span>chương</span></div>' +
        '<div class="stat"><b>' + written + "/" + C.chapters.length + '</b><span>chương đã biên soạn</span></div>' +
        '<div class="stat"><b>' + done + '</b><span>chương bạn đã hoàn thành</span></div>';
    }

    var pg = slot("parts");
    if (pg) {
      pg.innerHTML = C.parts.map(function (p) {
        var d = p.chapters.filter(function (c) { return isDone(c.id); }).length;
        var w = p.chapters.filter(function (c) { return c.status === "written"; }).length;
        return '<div class="part-card"><h3><span class="roman">' + p.roman + "</span>" + esc(p.title) + "</h3>" +
          "<p><em>" + esc(p.vi) + "</em></p><p>" + esc(p.goal) + "</p>" +
          '<div class="mini-bar" title="Tiến độ học"><div style="width:' + (d / p.chapters.length * 100) + '%"></div></div>' +
          '<div class="meta"><span>' + p.chapters.length + " chương · đã biên soạn " + w + '</span><a href="' + urlOf(p.chapters[0]) + '">Vào phần học →</a></div></div>';
      }).join("");
    }

    var evo = slot("evolution");
    if (evo) {
      evo.innerHTML = '<table><thead><tr><th style="width:90px">Phần</th><th>Mốc tiến hóa của Enterprise AI Platform</th><th style="width:28%">Ví dụ đối chiếu</th></tr></thead><tbody>' +
        C.parts.map(function (p) {
          return "<tr><td><b>" + p.roman + "</b></td><td>" + esc(p.milestone) + "</td><td>" + esc(p.examples) + "</td></tr>";
        }).join("") + "</tbody></table>";
    }

    var th = slot("threads");
    if (th) {
      th.innerHTML = C.threads.map(function (t) {
        var nodes = t.path.map(function (id) {
          var it = C.byId[id];
          return "  " + mid(id) + '["' + id + " " + it.title.replace(/"/g, "'") + '"]';
        }).join("\n");
        var edges = t.path.slice(1).map(function (id, i) { return "  " + mid(t.path[i]) + " --> " + mid(id); }).join("\n");
        var src = "flowchart LR\n" + nodes + "\n" + edges;
        return '<div class="thread"><h3>' + esc(t.t) + "</h3><p>" + esc(t.d) + "</p>" +
          '<figure class="diagram"><pre class="mermaid">' + esc(src) + "</pre></figure>" +
          '<ul class="chips">' + t.path.map(function (id) {
            return '<li><a href="' + urlOf(C.byId[id]) + '">' + id + " " + esc(C.byId[id].title) + "</a></li>";
          }).join("") + "</ul></div>";
      }).join("");
    }

    var plan = slot("plan");
    if (plan) {
      var rows = C.batches.map(function (b) {
        var its = b.ids.map(function (id) { return C.byId[id]; });
        var st = its.every(function (i) { return i.status === "written"; }) ? '<span class="badge ok">Đã xong</span>' : '<span class="badge">Chưa</span>';
        var p = b.partId ? C.parts.filter(function (x) { return x.id === b.partId; })[0] : null;
        return "<tr><td>Đợt " + b.no + "</td><td>" + (p ? "Phần " + p.roman : "Đồ án") + "</td><td>" +
          its.map(function (i) { return '<a href="' + urlOf(i) + '">' + esc(fullTitle(i)) + "</a>" + (i.heavy ? ' <span class="badge accent">nặng</span>' : ""); }).join("<br>") +
          (b.note ? '<br><small>' + esc(b.note) + "</small>" : "") + "</td><td>" + st + "</td></tr>";
      }).join("");
      plan.innerHTML = '<table class="batch-table"><thead><tr><th>Đợt</th><th>Phần</th><th>Nội dung</th><th>Trạng thái</th></tr></thead><tbody>' + rows + "</tbody></table>";
    }
  }

  /* ------------------------------------------------------------------ */
  /* Trang đề cương (syllabus.html?id=…)                                 */
  /* ------------------------------------------------------------------ */
  var SECTIONS = ["Learning Objectives", "Overview", "Core Concepts", "Architecture Visualization", "Practical Examples",
    "Advantages and Disadvantages", "Trade-off Analysis", "Common Mistakes", "Knowledge Check (có đáp án riêng)",
    "Practical Exercise (có lời giải tham khảo)", "Chapter Summary", "Tài liệu tham khảo của chương"];
  function renderSyllabus(content) {
    if (!CUR) {
      content.innerHTML = "<h1>Không tìm thấy mục</h1><p>Mã “" + esc(CUR_ID || "") + '” không có trong giáo trình. <a href="' + ROOT + 'index.html">Về trang tổng quan</a>.</p>';
      return;
    }
    document.title = fullTitle(CUR) + " — Đề cương · " + C.meta.shortTitle;
    var p = partOf(CUR);
    var html = "<h1>" + esc(fullTitle(CUR)) + "</h1>" +
      '<p class="doc-meta">' + (p ? "Phần " + p.roman + " · " + esc(p.title) + " · " : "") +
      "Đợt biên soạn " + CUR.batch + " · " +
      (CUR.status === "written" ? '<a class="badge ok" href="' + ROOT + CUR.file + '">Đã biên soạn — đọc chương</a>' : '<span class="badge">Mới có đề cương</span>') + "</p>";
    if (CUR.status !== "written") {
      html += '<div class="syllabus-note">Đây là <b>đề cương</b> của mục này (Giai đoạn 1). Nội dung đầy đủ sẽ được biên soạn ở đợt ' +
        CUR.batch + " của Giai đoạn 2. Đề cương cho biết chương phải trả lời câu hỏi nào, bắt buộc giảng những gì và ranh giới với các chương khác.</div>";
    }
    html += '<h2 id="cau-hoi">Câu hỏi trọng tâm</h2><p class="lead">' + esc(CUR.question) + "</p>";
    html += '<h2 id="noi-dung">' + (CUR.kind === "capstone" ? "Sản phẩm phải nộp" : CUR.kind === "assessment" ? "Phạm vi kiểm tra" : "Nội dung cốt lõi bắt buộc") + "</h2>" +
      '<ul class="topic-list">' + CUR.topics.map(function (t) { return "<li>" + linkIds(esc(t)) + "</li>"; }).join("") + "</ul>";
    if (CUR.scope) html += '<h2 id="ranh-gioi">Ranh giới phạm vi</h2><p>' + linkIds(esc(CUR.scope)) + "</p>";
    if (CUR.caseStudy) html += '<h2 id="case-study">Điểm chạm với case study</h2><div class="callout" data-kind="case"><p>' + linkIds(esc(CUR.caseStudy)) + "</p></div>";

    html += '<h2 id="quan-he">Quan hệ kiến thức</h2>';
    var chip = function (id) { var it = C.byId[id]; return '<li><a href="' + urlOf(it) + '">' + esc(fullTitle(it)) + "</a></li>"; };
    html += "<p><b>Cần học trước:</b></p>" + (CUR.pre.length ? '<ul class="chips">' + CUR.pre.map(chip).join("") + "</ul>" : "<p>Không có — đây là điểm khởi đầu.</p>");
    html += "<p><b>Là nền tảng cho:</b></p>" + (CUR.dependents.length ? '<ul class="chips">' + CUR.dependents.map(chip).join("") + "</ul>" : "<p>—</p>");
    if (CUR.pre.length || CUR.dependents.length) {
      var lines = ["flowchart LR", "  " + mid(CUR.id) + '["' + (CUR.kind === "chapter" ? CUR.id + " " : "") + CUR.title.replace(/"/g, "'") + '"]', "  style " + mid(CUR.id) + " stroke-width:3px"];
      CUR.pre.forEach(function (id) { lines.push("  " + mid(id) + '["' + id + " " + C.byId[id].title.replace(/"/g, "'") + '"] --> ' + mid(CUR.id)); });
      CUR.dependents.forEach(function (id) { lines.push("  " + mid(CUR.id) + " --> " + mid(id) + '["' + id + " " + C.byId[id].title.replace(/"/g, "'") + '"]'); });
      html += '<figure class="diagram"><pre class="mermaid">' + esc(lines.join("\n")) + '</pre><figcaption>Bên trái: kiến thức tiên quyết. Bên phải: các mục dùng kiến thức của mục này.</figcaption></figure>';
    }
    if (CUR.kind === "chapter") {
      html += '<h2 id="cau-truc">Cấu trúc bắt buộc khi biên soạn</h2><ol>' + SECTIONS.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
    }
    content.innerHTML = html;
  }

  /* ------------------------------------------------------------------ */
  /* Bảng thuật ngữ (từ search-index.js)                                 */
  /* ------------------------------------------------------------------ */
  function renderGlossary(content) {
    var slot = content.querySelector('[data-render="glossary"]');
    if (!slot) return;
    var terms = ((window.SEARCH_INDEX && window.SEARCH_INDEX.terms) || []).slice();
    if (!terms.length) {
      slot.innerHTML = '<div class="syllabus-note">Chưa có thuật ngữ nào. Bảng này được tạo tự động từ các khối <code>&lt;aside class="callout" data-kind="term"&gt;</code> trong những chương đã biên soạn, mỗi khi chạy <code>node tools/build-search-index.mjs</code>.</div>';
      return;
    }
    terms.sort(function (a, b) { return a.en.localeCompare(b.en, "en", { sensitivity: "base" }); });
    slot.innerHTML = '<p><input type="search" id="glossary-filter" placeholder="Lọc thuật ngữ…" style="width:100%;max-width:360px;height:34px;padding:0 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg-soft);color:var(--text)"></p>' +
      '<table id="glossary-table"><thead><tr><th>Thuật ngữ (EN)</th><th>Tiếng Việt</th><th>Định nghĩa ngắn</th><th>Chương</th></tr></thead><tbody>' +
      terms.map(function (t) {
        return '<tr data-f="' + esc(fold(t.en + " " + t.vi + " " + t.def)) + '"><td><b>' + esc(t.en) + "</b></td><td>" + esc(t.vi) + "</td><td>" + esc(t.def) +
          '</td><td><a href="' + ROOT + t.url + '">' + esc(t.chapter) + "</a></td></tr>";
      }).join("") + "</tbody></table>";
    var f = document.getElementById("glossary-filter");
    f.addEventListener("input", function () {
      var q = fold(f.value.trim());
      slot.querySelectorAll("tbody tr").forEach(function (tr) { tr.hidden = q && tr.getAttribute("data-f").indexOf(q) === -1; });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Khởi động                                                           */
  /* ------------------------------------------------------------------ */
  function init() {
    buildHeader();
    var L = buildLayout();
    if (PAGE === "home") renderHome(L.content);
    if (PAGE === "syllabus") renderSyllabus(L.content);
    if (PAGE === "glossary") { body.classList.add("no-toc"); renderGlossary(L.content); }
    if (CUR && (PAGE === "chapter" || PAGE === "assessment" || PAGE === "capstone" || PAGE === "syllabus")) {
      state.last = CUR.id; save();
    }
    if (CUR && PAGE !== "syllabus" && !document.title) document.title = fullTitle(CUR) + " — " + C.meta.shortTitle;
    enhanceContent(L.content);
    buildToc(L.content, L.toc);
    buildFooter(L.main);
    bindSearch();
    updateProgress();
    renderMermaid().then(function () {
      if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
    });
    var curLink = document.querySelector(".sb-item.is-current");
    var sb = document.getElementById("sidebar");
    if (curLink && sb) sb.scrollTop = Math.max(0, curLink.offsetTop - sb.clientHeight / 2);
    window.addEventListener("storage", function (e) {
      if (e.key !== KEY) return;
      try { Object.assign(state, JSON.parse(e.newValue || "{}")); updateProgress(); } catch (err) { /* bỏ qua */ }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
