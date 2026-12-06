// Interactive, lightweight Mac preview of Mighty Markdown. Progressive enhancement:
// the static screenshot inside #frame stays in place when JavaScript is unavailable.
(function () {
  "use strict";
  var frame = document.getElementById("frame");
  if (!frame) return;

  var WELCOME = [
    "# A clearer view.", "",
    "A quiet place for your Markdown. Read the big picture, find the small details, and keep your thoughts moving.", "",
    "## Made for reading", "",
    "Good tools leave room for the work. Mighty Markdown gives your documents a comfortable measure, generous spacing, and a familiar home on your Mac.", "",
    "Use the **outline** to move between ideas. The **minimap** on the right shows where you are in the document. Click or drag anywhere on it to jump to another section.", "",
    "> The document takes the stage. Everything else stays within reach.", "",
    "## From thought to text", "",
    "Switch to **Edit** to work directly in Markdown, or choose **Split** to watch your words take shape beside the source. Both panes follow the same part of the document.", "",
    "- Native text selection and copy",
    "- Familiar undo, redo, and find",
    "- Files that belong to you",
    "- A workspace that follows your system appearance", "",
    "### Your everyday shortcuts", "",
    "| Action | Shortcut |", "| --- | --- |", "| Read | ⌘1 |", "| Edit | ⌘2 |", "| Split | ⌘3 |",
    "| Find in focused pane | ⌘F |", "| Focus mode | ⇧⌘F |", "| Toggle minimap | ⇧⌘M |", "| Save | ⌘S |", "",
    "## A little structure goes a long way", "",
    "Markdown keeps the source simple and the result expressive. Use headings to shape your thinking, lists to collect it, and code to make it concrete.", "",
    "```swift", "struct Thought {", "    let title: String", "    let words: [String]", "", "    var isReady: Bool {",
    "        !words.isEmpty", "    }", "}", "```", "",
    "Start with a sentence. Give it a heading. The outline grows with your document.", "",
    "### Small things, well considered", "",
    "1. Open a file from Finder or the File menu.", "2. Choose the reading width that feels right.", "3. Use focus mode when you need a little less around you.", "",
    "Text and code fonts, text size, and reading width live in **Settings**. Your preferences are remembered across windows.", "",
    "## Keep the original", "",
    "Your document stays a plain UTF-8 Markdown file. No account, no import process, no proprietary storage format.", "",
    "- [x] Read and edit Markdown", "- [x] Navigate with the outline", "- [x] Jump through the minimap", "- [ ] Write your next idea", "",
    "---", "", "Built for the Mac. Room to grow."
  ].join("\n");

  var MODES = {
    read: "Read: one comfortable column, with your outline and minimap close at hand.",
    edit: "Edit: work directly in Markdown, with undo, redo and find. Try typing in the source.",
    split: "Split: source and preview side by side. Both panes follow the same part of your document."
  };

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  function inline(s) {
    var codes = [];
    s = esc(s).replace(/`([^`]+)`/g, function (_, c) { codes.push(c); return "\u0000" + (codes.length - 1) + "\u0000"; });
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
         .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
         .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="mm-link">$1</span>');
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return "<code>" + codes[+i] + "</code>"; });
  }

  // Minimal Markdown to HTML. Every block records the source line it starts on.
  function render(src) {
    var lines = src.split("\n"), out = [], i = 0, m;
    function at(n) { return ' data-line="' + n + '"'; }
    while (i < lines.length) {
      var l = lines[i], start = i;
      if (!l.trim()) { i++; continue; }
      if ((m = /^```(\w*)/.exec(l))) {
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        out.push("<pre" + at(start) + "><code>" + esc(code.join("\n")) + "</code></pre>");
      } else if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) {
        out.push("<h" + m[1].length + at(start) + ">" + inline(m[2]) + "</h" + m[1].length + ">"); i++;
      } else if (/^---+\s*$/.test(l)) {
        out.push("<hr" + at(start) + ">"); i++;
      } else if (/^>\s?/.test(l)) {
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
        out.push("<blockquote" + at(start) + "><p>" + inline(q.join(" ")) + "</p></blockquote>");
      } else if (/^\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        var rows = [];
        function cells(r) { return r.replace(/^\||\|\s*$/g, "").split("|").map(function (c) { return c.trim(); }); }
        var head = cells(l); i += 2;
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
        out.push("<table" + at(start) + "><thead><tr>" + head.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>");
      } else if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
        var ordered = /^\s*\d+\./.test(l), items = [];
        while (i < lines.length && (ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/).test(lines[i])) {
          var t = lines[i++].replace(ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/, ""), task = /^\[([ xX])\]\s+(.*)$/.exec(t);
          items.push(task
            ? '<li class="task"><span class="box' + (task[1] === " " ? "" : " on") + '" aria-hidden="true"></span>' + inline(task[2]) + "</li>"
            : "<li>" + inline(t) + "</li>");
        }
        var tag = ordered ? "ol" : "ul";
        out.push("<" + tag + at(start) + ">" + items.join("") + "</" + tag + ">");
      } else {
        var p = [];
        while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|---+\s*$|\s*[-*]\s+|\s*\d+\.\s+|\|)/.test(lines[i])) p.push(lines[i++]);
        if (!p.length) { p.push(lines[i++]); }
        out.push("<p" + at(start) + ">" + inline(p.join(" ")) + "</p>");
      }
    }
    return out.join("");
  }

  function highlightLine(line, inFence) {
    var e = esc(line);
    if (/^```/.test(line)) return '<span class="t-fence">' + e + "</span>";
    if (inFence) return '<span class="t-code">' + e + "</span>";
    if (/^#{1,3}\s/.test(line)) return '<span class="t-h">' + e + "</span>";
    if (/^>/.test(line)) return '<span class="t-q">' + e + "</span>";
    if (/^---+\s*$/.test(line) || /^\|[\s:|-]+\|\s*$/.test(line)) return '<span class="t-q">' + e + "</span>";
    return e.replace(/(\*\*[^*]+\*\*)/g, '<span class="t-b">$1</span>').replace(/(`[^`]+`)/g, '<span class="t-c">$1</span>');
  }

  // ---------- build the window ----------
  var fallback = frame.innerHTML;
  frame.classList.add("mm-live");
  frame.innerHTML =
    '<div class="mm-win" data-mode="split" role="group" aria-label="Interactive preview of Mighty Markdown on macOS">' +
      '<div class="mm-titlebar"><span class="mm-lights" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<span class="mm-title">Welcome.md</span>' +
        '<div class="mm-seg" role="group" aria-label="Mode">' +
          '<button type="button" data-m="read">Read</button><button type="button" data-m="edit">Edit</button><button type="button" data-m="split">Split</button></div>' +
        '<span class="mm-tools" aria-hidden="true">Aa</span></div>' +
      '<div class="mm-body">' +
        '<nav class="mm-side" aria-label="Outline"><div class="mm-app"><b>Mighty Markdown</b><small>A clearer view.</small></div>' +
          '<input class="mm-filter" type="search" placeholder="Filter headings" aria-label="Filter headings" autocomplete="off">' +
          '<p class="mm-cap">On this page</p><ol class="mm-outline"></ol><p class="mm-local">Local Markdown file</p></nav>' +
        '<div class="mm-main"><div class="mm-panes">' +
          '<section class="mm-pane mm-src"><header><span>Markdown</span><span aria-hidden="true">&lt;/&gt;</span></header>' +
            '<div class="mm-scroll"><div class="mm-edwrap"><pre class="mm-hl" aria-hidden="true"></pre>' +
            '<textarea class="mm-ta" spellcheck="false" aria-label="Markdown source. Edit it and the preview updates."></textarea></div></div></section>' +
          '<section class="mm-pane mm-prev"><header><span>Preview</span><span aria-hidden="true">&#9783;</span></header>' +
            '<div class="mm-scroll mm-doc" tabindex="0" aria-label="Rendered preview"></div></section>' +
        '</div><div class="mm-map" aria-hidden="true"><div class="mm-lines"></div><div class="mm-view"></div></div></div></div>' +
      '<div class="mm-foot"><span class="mm-stats"></span><span class="mm-pos"></span></div>' +
    '</div>';

  var win = frame.querySelector(".mm-win"), ta = frame.querySelector(".mm-ta"), hl = frame.querySelector(".mm-hl"),
      doc = frame.querySelector(".mm-doc"), srcScroll = frame.querySelector(".mm-src .mm-scroll"),
      outline = frame.querySelector(".mm-outline"), filter = frame.querySelector(".mm-filter"),
      map = frame.querySelector(".mm-map"), mapLines = frame.querySelector(".mm-lines"), mapView = frame.querySelector(".mm-view"),
      stats = frame.querySelector(".mm-stats"), pos = frame.querySelector(".mm-pos"),
      segBtns = frame.querySelectorAll("[data-m]"), outer = document.querySelectorAll("[data-mode]"),
      caption = document.getElementById("shot-caption");
  var mode = "split", heads = [], activeLine = 0, syncing = false;

  function primary() { return mode === "read" ? doc : srcScroll; }

  function update() {
    var src = ta.value, lines = src.split("\n"), fence = false;
    hl.innerHTML = lines.map(function (ln, n) {
      var f = /^```/.test(ln), h = highlightLine(ln, fence && !f);
      if (f) fence = !fence;
      return '<div data-l="' + n + '">' + (h || "&#8203;") + "</div>";
    }).join("");
    doc.innerHTML = render(src);
    heads = [];
    var fenced = false;
    lines.forEach(function (ln, n) {
      if (/^```/.test(ln)) fenced = !fenced;
      var m = !fenced && /^(#{1,3})\s+(.*)$/.exec(ln);
      if (m) heads.push({ line: n, level: m[1].length, text: m[2].replace(/[*`]/g, "") });
    });
    drawOutline(); drawMap(); stat(); sync();
  }

  function drawOutline() {
    var q = filter.value.trim().toLowerCase(), n = 0;
    outline.innerHTML = heads.map(function (h, i) {
      n++;
      if (q && h.text.toLowerCase().indexOf(q) < 0) return "";
      return '<li><button type="button" data-i="' + i + '" class="lv' + h.level + (h.line === activeLine ? " on" : "") + '"><span>' +
        (n < 10 ? "0" : "") + n + "</span>" + esc(h.text) + "</button></li>";
    }).join("");
  }

  function drawMap() {
    var lines = ta.value.split("\n"), fence = false;
    mapLines.innerHTML = lines.map(function (ln) {
      if (/^```/.test(ln)) fence = !fence;
      if (!ln.trim()) return '<i class="gap"></i>';
      var cls = /^#{1,3}\s/.test(ln) && !fence ? "h" : "";
      return '<i class="' + cls + '" style="width:' + Math.max(14, Math.min(100, ln.length * 1.6)) + '%"></i>';
    }).join("");
  }

  function words() { var t = ta.value.trim(); return t ? t.split(/\s+/).length : 0; }
  function stat() {
    var w = words();
    stats.textContent = w + " words · " + Math.max(1, Math.round(w / 220)) + " min read";
    pos.textContent = "Line " + (curLine() + 1) + " of " + ta.value.split("\n").length + " · UTF-8";
  }
  function curLine() {
    if (mode !== "read" && document.activeElement === ta) return ta.value.slice(0, ta.selectionStart).split("\n").length - 1;
    return topLine();
  }

  function lineTop(n) { var d = hl.children[n]; return d ? d.offsetTop : 0; }
  function topLine() {
    var y = srcScroll.scrollTop, lo = 0, hi = hl.children.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (lineTop(mid) <= y + 16) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function blockFor(line) {
    var bs = doc.querySelectorAll("[data-line]"), best = null;
    for (var i = 0; i < bs.length; i++) { if (+bs[i].getAttribute("data-line") <= line) best = bs[i]; else break; }
    return best;
  }

  function sync() { // keep the minimap, the active heading and the other pane in step
    var p = primary();
    if (mode === "split" && !syncing) {
      var b = blockFor(topLine());
      if (b) doc.scrollTop = b.offsetTop - 20;
    }
    var h = p.scrollHeight || 1;
    mapView.style.top = (p.scrollTop / h * 100) + "%";
    mapView.style.height = Math.min(100, p.clientHeight / h * 100) + "%";
    var line = mode === "read" ? (function () {
      var bs = doc.querySelectorAll("[data-line]"), cur = 0;
      for (var i = 0; i < bs.length; i++) { if (bs[i].offsetTop - doc.scrollTop <= 40) cur = +bs[i].getAttribute("data-line"); else break; }
      return cur;
    })() : topLine();
    var act = 0; heads.forEach(function (hd, i) { if (hd.line <= line) act = i; });
    var al = heads.length ? heads[act].line : -1;
    if (al !== activeLine) { activeLine = al; drawOutline(); }
    if (document.activeElement !== ta) stat();
  }

  function jump(line) {
    if (mode === "read") {
      var b = blockFor(line); if (b) doc.scrollTo({ top: b.offsetTop - 20, behavior: "smooth" });
    } else {
      srcScroll.scrollTo({ top: Math.max(0, lineTop(line) - 12), behavior: "smooth" });
    }
  }

  function setMode(m) {
    if (!MODES[m]) return;
    var top = topLine();
    mode = m; win.setAttribute("data-mode", m);
    segBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-m") === m)); });
    outer.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === m)); });
    if (caption) caption.textContent = MODES[m];
    requestAnimationFrame(function () { jump2(top); sync(); });
  }
  function jump2(line) {
    if (mode === "read") { var b = blockFor(line); if (b) doc.scrollTop = b.offsetTop - 20; }
    else srcScroll.scrollTop = Math.max(0, lineTop(line));
  }

  // ---------- events ----------
  ta.addEventListener("input", update);
  ["keyup", "click", "select"].forEach(function (e) { ta.addEventListener(e, stat); });
  ta.addEventListener("focus", stat); ta.addEventListener("blur", stat);
  srcScroll.addEventListener("scroll", function () { if (mode !== "read") sync(); });
  doc.addEventListener("scroll", function () { if (mode === "read") sync(); });
  filter.addEventListener("input", drawOutline);
  outline.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (b) jump(heads[+b.getAttribute("data-i")].line);
  });
  segBtns.forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-m")); }); });
  outer.forEach(function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); }); });

  function mapTo(e) {
    var r = map.getBoundingClientRect(), p = primary(), f = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    p.scrollTop = f * p.scrollHeight - p.clientHeight / 2;
  }
  var dragging = false;
  map.addEventListener("pointerdown", function (e) { dragging = true; map.setPointerCapture(e.pointerId); mapTo(e); });
  map.addEventListener("pointermove", function (e) { if (dragging) mapTo(e); });
  map.addEventListener("pointerup", function () { dragging = false; });

  // ⌘1/⌘2/⌘3 (Ctrl elsewhere), only while the preview is in view or focused.
  document.addEventListener("keydown", function (e) {
    if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || !/^[123]$/.test(e.key)) return;
    if (!win.contains(document.activeElement)) return;
    e.preventDefault(); setMode(["read", "edit", "split"][+e.key - 1]);
  });

  ta.value = WELCOME;
  update(); setMode("split");
  frame.setAttribute("data-fallback", "1");
  frame._fallback = fallback;
  document.documentElement.classList.add("mm-ready");
})();
