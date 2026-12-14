(function () {
  var KEY = "trustdraft.desk.v1";
  var OWNERS = ["Maya Chen", "Jordan Hale", "Priya Shah", "Unassigned"];
  var SAMPLE_PASTE = [
    "Do you encrypt customer data at rest?",
    "Is multi-factor authentication required for your team?",
    "Do you use customer data to train AI models?",
    "Where is customer data stored?",
    "What is the charter of the board risk committee?"
  ].join("\n");

  var state = loadState();
  var ui = freshUi();
  var lastView = "";

  function freshUi() {
    return {
      menuOpen: false,
      libraryQuery: "",
      importProspect: "",
      importName: "",
      importDue: "",
      importText: "",
      importRows: null,
      importError: "",
      editor: null,
      editorError: "",
      confirmReset: false,
      commentDraft: "",
      commentAuthor: "Maya Chen"
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return TRUSTDRAFT_SEED.seed();
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.library) || !Array.isArray(data.questionnaires) || !data.company) {
        return TRUSTDRAFT_SEED.seed();
      }
      return data;
    } catch (err) {
      return TRUSTDRAFT_SEED.seed();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      toast("This browser blocked local storage, so the latest edit was not saved.");
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8);
  }

  function todayIso() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function formatDate(iso) {
    if (!iso) return "—";
    var parts = String(iso).slice(0, 10).split("-");
    var dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    if (isNaN(dt.getTime())) return escapeHtml(iso);
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }

  function formatWhen(iso) {
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function daysUntil(iso) {
    var then = Date.parse(String(iso).slice(0, 10) + "T00:00:00Z");
    if (isNaN(then)) return 0;
    var now = new Date();
    var start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Math.round((then - start) / 86400000);
  }

  function duePhrase(iso) {
    var days = daysUntil(iso);
    if (days < 0) return "Overdue by " + Math.abs(days) + (Math.abs(days) === 1 ? " day" : " days");
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
    return "Due in " + days + " days";
  }

  function isStale(iso) {
    var then = Date.parse(String(iso || "") + "T00:00:00Z");
    if (isNaN(then)) return false;
    return (Date.now() - then) / 86400000 > 180;
  }

  function bandOf(q) {
    if (!q.sourceId || q.confidence < 48) return "low";
    if (q.confidence < 75) return "medium";
    return "high";
  }

  function statusLabel(status) {
    if (status === "approved") return "Approved";
    if (status === "needs_review") return "Needs review";
    return "Draft";
  }

  function statusClass(status) {
    if (status === "approved") return "pill-high";
    if (status === "needs_review") return "pill-medium";
    return "pill-teal";
  }

  function pill(band, text) {
    var safe = band === "high" || band === "medium" || band === "low" ? band : "neutral";
    var cls = safe === "neutral" ? "pill-neutral" : "pill-" + safe;
    return '<span class="pill ' + cls + '">' + escapeHtml(text) + "</span>";
  }

  function awaitingCount(qn) {
    return qn.questions.filter(function (q) { return q.status === "needs_review"; }).length;
  }

  function approvedCount(qn) {
    return qn.questions.filter(function (q) { return q.status === "approved"; }).length;
  }

  function highCount(qn) {
    return qn.questions.filter(function (q) { return bandOf(q) === "high"; }).length;
  }

  function autoPercent(qn) {
    if (!qn.questions.length) return 0;
    return Math.round((100 * highCount(qn)) / qn.questions.length);
  }

  function isOpen(qn) {
    return qn.questions.some(function (q) { return q.status !== "approved"; });
  }

  function findQuestionnaire(id) {
    return state.questionnaires.find(function (qn) { return qn.id === id; }) || null;
  }

  function findLibrary(id) {
    return state.library.find(function (item) { return item.id === id; }) || null;
  }

  function parseRoute() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    var parts = raw.split("/").filter(Boolean).map(function (part) {
      try { return decodeURIComponent(part); } catch (err) { return part; }
    });
    if (!parts.length) return { name: "dashboard", id: "", qid: "", key: "dashboard" };
    if (parts[0] === "q" && parts[1]) {
      var print = parts[2] === "print";
      return {
        name: print ? "print" : "question",
        id: parts[1],
        qid: print ? "" : (parts[2] || ""),
        key: "q:" + parts[1] + ":" + (parts[2] || "")
      };
    }
    var known = { dashboard: 1, import: 1, library: 1, evidence: 1, trust: 1 };
    var name = known[parts[0]] ? parts[0] : "dashboard";
    return { name: name, id: "", qid: "", key: name };
  }

  function groupQuestions(questions) {
    var groups = [];
    var index = {};
    questions.forEach(function (q) {
      if (!index[q.section]) {
        index[q.section] = [];
        groups.push({ section: q.section, items: index[q.section] });
      }
      index[q.section].push(q);
    });
    return groups;
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function slug(value) {
    return String(value || "questionnaire").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "questionnaire";
  }

  function questionnaireCsv(qn) {
    var header = ["Section", "Question", "Answer", "Confidence", "Band", "Cited source", "Status", "Owner", "Sample"];
    var rows = [header].concat(qn.questions.map(function (q) {
      return [
        q.section,
        q.text,
        q.draft,
        String(q.confidence),
        bandOf(q),
        q.sourceTitle || "",
        statusLabel(q.status),
        q.owner || "",
        "Sample data — Example Co"
      ];
    }));
    return "\uFEFF" + rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
  }

  function toast(message) {
    var node = document.getElementById("toast");
    if (!node) return;
    node.hidden = false;
    node.textContent = message;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { node.hidden = true; }, 3200);
  }

  function logo() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#f6f1e7"/><path fill="#0e332e" d="M8.8 8.2h8.6L23 13.2V23a1.6 1.6 0 0 1-1.6 1.6H10.4A1.6 1.6 0 0 1 8.8 23V9.8c0-.9.7-1.6 1.6-1.6Z"/><path d="M17.2 8.4V13H22.6" fill="none" stroke="#f6f1e7" stroke-width="1.3"/><path d="M11.3 18.7l2.4 2.4 5.1-5.5" fill="none" stroke="#b8431f" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function banner() {
    return '<p class="banner">Sample data. Example Co and every prospect, question, policy, and answer in this desk are fictional.</p>';
  }

  function shell(title, actions, body) {
    var route = parseRoute();
    var openCount = state.questionnaires.filter(isOpen).length;
    var nav = [
      ["dashboard", "Dashboard", "#/"],
      ["import", "Import questionnaire", "#/import"],
      ["library", "Answer library", "#/library"],
      ["evidence", "Evidence", "#/evidence"],
      ["trust", "Trust Center", "#/trust"]
    ].map(function (item) {
      var current = route.name === item[0] || (item[0] === "dashboard" && route.name === "question") || (item[0] === "dashboard" && route.name === "print");
      var mark = item[0] === route.name ? ' aria-current="page"' : "";
      if (item[0] === "dashboard" && (route.name === "question" || route.name === "print")) mark = "";
      return '<a href="' + item[2] + '"' + mark + ">" + item[1] + (item[0] === "dashboard" ? '<span class="count">' + openCount + "</span>" : "") + "</a>";
    }).join("");

    var qs = state.questionnaires.map(function (qn) {
      var current = route.id === qn.id ? ' aria-current="page"' : "";
      var wait = awaitingCount(qn);
      return '<a href="#/q/' + encodeURIComponent(qn.id) + '"' + current + "><span>" + escapeHtml(qn.prospect) + '</span><span class="count">' + wait + "</span></a>";
    }).join("");

    return (
      '<div class="app-shell' + (ui.menuOpen ? " nav-open" : "") + '">' +
        '<button class="scrim" type="button" data-action="menu-close" aria-label="Close menu"></button>' +
        '<aside class="sidebar" id="sidebar">' +
          '<a class="brand" href="#/">' + logo() + "Trust<em>Draft</em></a>" +
          '<p class="side-label">Desk</p>' +
          '<nav class="side-nav" aria-label="Desk">' + nav + "</nav>" +
          '<p class="side-label">Questionnaires <span class="hint" style="letter-spacing:0;text-transform:none;color:#b7d5cc">· sample</span></p>' +
          '<nav class="side-qs" aria-label="Questionnaires">' + qs + "</nav>" +
          '<div class="sidebar-foot">' +
            "<p><strong>Example Co</strong><br>Fictional company · sample desk</p>" +
            '<a href="../index.html">Marketing site</a>' +
            '<a href="../privacy.html">Privacy</a>' +
            '<button class="btn btn-small" type="button" data-action="reset-open">Reset sample data</button>' +
          "</div>" +
        "</aside>" +
        '<div class="main-col">' +
          '<header class="topbar">' +
            '<div>' +
              '<button class="btn btn-ghost btn-small menu-btn" type="button" data-action="menu" aria-expanded="' + (ui.menuOpen ? "true" : "false") + '" aria-controls="sidebar">Menu</button>' +
              "<h1>" + title + "</h1>" +
            "</div>" +
            '<div class="top-actions no-print">' + (actions || "") + "</div>" +
          "</header>" +
          '<main class="content" id="main">' + banner() + body + "</main>" +
        "</div>" +
      "</div>" + modal()
    );
  }

  function modal() {
    if (ui.confirmReset) {
      return (
        '<dialog id="modal" aria-labelledby="reset-title">' +
          '<form class="dialog-body" id="reset-form">' +
            '<h2 id="reset-title">Reset sample data?</h2>' +
            "<p>This replaces questionnaires, the answer library, evidence, and comments in this browser with the original Example Co sample. Waitlist entries on the marketing page stay as they are.</p>" +
            '<div class="dialog-actions">' +
              '<button class="btn btn-danger" type="submit">Reset sample data</button>' +
              '<button class="btn btn-ghost" type="button" data-action="reset-cancel">Cancel</button>' +
            "</div>" +
          "</form>" +
        "</dialog>"
      );
    }
    if (!ui.editor) return "";
    var editor = ui.editor;
    var options = OWNERS.map(function (name) {
      return '<option' + (name === editor.owner ? " selected" : "") + ">" + escapeHtml(name) + "</option>";
    }).join("");
    var evidenceOptions = state.evidence.map(function (doc) {
      return "<option value=\"" + escapeHtml(doc.name) + "\"></option>";
    }).join("");
    return (
      '<dialog id="modal" aria-labelledby="editor-title">' +
        '<form class="dialog-body" id="library-form">' +
          '<h2 id="editor-title">' + (editor.id ? "Edit approved answer" : "Add approved answer") + "</h2>" +
          '<p class="hint">Sample library entry. Saved only in this browser.</p>' +
          (ui.editorError ? '<p class="field-error" role="alert">' + escapeHtml(ui.editorError) + "</p>" : "") +
          '<div class="field"><label for="lib-question">Canonical question</label><textarea id="lib-question" name="question" required>' + escapeHtml(editor.question) + "</textarea></div>" +
          '<div class="field"><label for="lib-answer">Approved answer</label><textarea id="lib-answer" name="answer" required>' + escapeHtml(editor.answer) + "</textarea></div>" +
          '<div class="field"><label for="lib-tags">Tags</label><input id="lib-tags" name="tags" value="' + escapeHtml(editor.tags) + '"><p class="hint">Comma-separated. Used when a new questionnaire is matched.</p></div>' +
          '<div class="field"><label for="lib-source">Cited evidence</label><input id="lib-source" name="sourceTitle" list="evidence-names" value="' + escapeHtml(editor.sourceTitle) + '"><datalist id="evidence-names">' + evidenceOptions + "</datalist></div>" +
          '<div class="actions">' +
            '<div class="field"><label for="lib-owner">Owner</label><select id="lib-owner" name="owner">' + options + "</select></div>" +
            '<div class="field"><label for="lib-reviewed">Last reviewed</label><input id="lib-reviewed" name="lastReviewed" type="date" value="' + escapeHtml(editor.lastReviewed) + '" required></div>' +
          "</div>" +
          '<div class="dialog-actions">' +
            '<button class="btn btn-primary" type="submit">Save answer</button>' +
            '<button class="btn btn-ghost" type="button" data-action="editor-close">Cancel</button>' +
            (editor.id ? '<button class="btn btn-danger" type="button" data-action="editor-delete">Delete</button>' : "") +
          "</div>" +
        "</form>" +
      "</dialog>"
    );
  }

  function dashboard() {
    var open = state.questionnaires.filter(isOpen);
    var review = state.questionnaires.reduce(function (sum, qn) { return sum + awaitingCount(qn); }, 0);
    var basis = open.length ? open : state.questionnaires;
    var avg = basis.length ? Math.round(basis.reduce(function (sum, qn) { return sum + autoPercent(qn); }, 0) / basis.length) : 0;
    var next = open.slice().sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); })[0];
    var cards = state.questionnaires.map(function (qn) {
      var approved = approvedCount(qn);
      var total = qn.questions.length;
      var pct = total ? Math.round((100 * approved) / total) : 0;
      var first = qn.questions[0];
      return (
        '<article class="q-card">' +
          "<div>" +
            pill("neutral", "Sample prospect") +
            "<h2>" + escapeHtml(qn.prospect) + "</h2>" +
            '<p class="q-meta">' + escapeHtml(qn.name) + " · " + escapeHtml(qn.product || state.company.product) + "</p>" +
            '<div class="bar" aria-hidden="true"><span style="width:' + pct + '%"></span></div>' +
          "</div>" +
          '<dl class="metrics">' +
            "<div><dt>Due</dt><dd>" + formatDate(qn.due) + "</dd><dd>" + escapeHtml(duePhrase(qn.due)) + "</dd></div>" +
            "<div><dt>Approved</dt><dd>" + approved + " of " + total + "</dd></div>" +
            "<div><dt>High-confidence drafts</dt><dd>" + autoPercent(qn) + "%</dd></div>" +
            "<div><dt>Awaiting review</dt><dd>" + awaitingCount(qn) + "</dd></div>" +
          "</dl>" +
          '<a class="btn btn-secondary" href="#/q/' + encodeURIComponent(qn.id) + "/" + encodeURIComponent(first ? first.id : "") + '">Open</a>' +
        "</article>"
      );
    }).join("");

    var body =
      '<dl class="stats">' +
        '<div class="stat"><dt>Open questionnaires</dt><dd id="stat-open">' + open.length + "</dd></div>" +
        '<div class="stat"><dt>Next due</dt><dd id="stat-due">' + (next ? formatDate(next.due) : "—") + (next ? "<small> " + escapeHtml(duePhrase(next.due)) + "</small>" : "") + "</dd></div>" +
        '<div class="stat"><dt>High-confidence drafts</dt><dd id="stat-auto">' + avg + "%</dd></div>" +
        '<div class="stat"><dt>Awaiting review</dt><dd id="stat-review">' + review + "</dd></div>" +
      "</dl>" +
      '<div class="stack" id="questionnaire-list">' + (cards || "<p>No questionnaires in this desk.</p>") + "</div>";
    return shell("Open questionnaires", '<a class="btn btn-primary" href="#/import">Import questionnaire</a>', body);
  }

  function questionView(route) {
    var qn = findQuestionnaire(route.id);
    if (!qn) return shell("Questionnaire", "", "<p>That sample questionnaire is not in this browser. <a href=\"#/\">Back to the desk</a>.</p>");
    var selected = qn.questions.find(function (q) { return q.id === route.qid; }) || qn.questions[0];
    var groups = groupQuestions(qn.questions).map(function (group) {
      var items = group.items.map(function (q) {
        var current = selected && q.id === selected.id ? ' aria-current="true"' : "";
        return (
          '<a class="q-item" href="#/q/' + encodeURIComponent(qn.id) + "/" + encodeURIComponent(q.id) + '"' + current + ">" +
            '<span class="q-item-text">' + escapeHtml(q.text) + "</span>" +
            '<span class="row-pills">' + pill(bandOf(q), bandOf(q) === "low" ? "Low" : bandOf(q) === "medium" ? "Medium" : "High") +
            pill(q.status === "approved" ? "high" : q.status === "needs_review" ? "medium" : "neutral", statusLabel(q.status)) + "</span>" +
          "</a>"
        );
      }).join("");
      return '<section class="section-block"><h3>' + escapeHtml(group.section) + "</h3>" + items + "</section>";
    }).join("");

    var detail = "<p>This questionnaire has no questions.</p>";
    if (selected) {
      var lib = selected.sourceId ? findLibrary(selected.sourceId) : null;
      var stale = lib && isStale(lib.lastReviewed);
      var low = bandOf(selected) === "low";
      var edited = selected.approvedText && selected.draft !== selected.approvedText;
      var owners = OWNERS.map(function (name) {
        return '<option' + (name === selected.owner ? " selected" : "") + ">" + escapeHtml(name) + "</option>";
      }).join("");
      var comments = (selected.comments || []).map(function (c) {
        return "<li><p><strong>" + escapeHtml(c.author) + "</strong> · " + escapeHtml(formatWhen(c.at)) + "</p><p>" + escapeHtml(c.text) + "</p></li>";
      }).join("");
      var authors = OWNERS.filter(function (name) { return name !== "Unassigned"; }).map(function (name) {
        return '<option' + (name === ui.commentAuthor ? " selected" : "") + ">" + escapeHtml(name) + "</option>";
      }).join("");
      detail =
        "<h2>" + escapeHtml(selected.text) + "</h2>" +
        '<div class="row-pills">' +
          '<span class="pill ' + statusClass(selected.status) + '" id="status-badge">' + escapeHtml(statusLabel(selected.status)) + "</span>" +
          pill(bandOf(selected), (bandOf(selected) === "high" ? "High" : bandOf(selected) === "medium" ? "Medium" : "Low") + " · " + selected.confidence) +
          pill("neutral", "Sample") +
        "</div>" +
        (low ? '<p class="callout">This draft is a weak match. Assign an owner and write the answer from evidence before it is sent.</p>' : "") +
        (stale ? '<p class="callout warn">Stale source — last reviewed ' + formatDate(lib.lastReviewed) + ". Confirm it before you approve.</p>" : "") +
        (edited ? '<p class="callout warn">Edited after an earlier approval. Approve again before you send it.</p>' : "") +
        '<article class="source-card">' +
          '<p class="eyebrow">Cited source</p>' +
          (selected.sourceTitle
            ? "<p><strong>" + escapeHtml(selected.sourceTitle) + "</strong></p>" +
              (selected.libraryQuestion ? "<p>Matched approved answer: “" + escapeHtml(selected.libraryQuestion) + "”</p>" : "") +
              (lib ? "<p class=\"hint\">Owner " + escapeHtml(lib.owner) + " · last reviewed " + formatDate(lib.lastReviewed) + (stale ? " · stale" : "") + "</p>" : "") +
              '<p><a href="#/library">Open the answer library</a></p>'
            : "<p>No close source in the Answer Library. The wording below is a placeholder, not an approved claim.</p>") +
        "</article>" +
        '<div class="answer-box field"><label for="answer-text">Draft answer</label><textarea id="answer-text">' + escapeHtml(selected.draft || "") + "</textarea></div>" +
        '<div class="actions">' +
          '<button class="btn btn-primary" type="button" id="approve-btn" data-action="approve">Approve answer</button>' +
          '<div class="field"><label for="owner-select">Assign owner</label><select id="owner-select">' + owners + "</select></div>" +
        "</div>" +
        '<section class="panel"><h3>Comments</h3>' +
          ((selected.comments || []).length ? '<ol class="comments">' + comments + "</ol>" : '<p class="hint">No comments yet.</p>') +
          '<form class="comment-form" id="comment-form">' +
            '<div class="field"><label for="comment-author">Comment as</label><select id="comment-author">' + authors + "</select></div>" +
            '<div class="field"><label for="comment-text">Comment</label><textarea id="comment-text">' + escapeHtml(ui.commentDraft) + "</textarea></div>" +
            '<button class="btn btn-secondary btn-small" type="submit">Add comment</button>' +
          "</form>" +
        "</section>";
    }

    var actions =
      '<button class="btn btn-secondary" type="button" id="export-csv" data-action="export-csv">Export CSV</button>' +
      '<a class="btn btn-ghost" href="#/q/' + encodeURIComponent(qn.id) + '/print">Print-friendly view</a>';
    var body = '<div class="workspace"><nav class="q-list" aria-label="Questions">' + groups + "</nav><article class=\"detail\">" + detail + "</article></div>";
    var title = escapeHtml(qn.prospect);
    return shell(title, actions, '<p class="q-meta no-print" style="margin-top:-8px">' + escapeHtml(qn.name) + " · due " + formatDate(qn.due) + " · " + escapeHtml(duePhrase(qn.due)) + " · sample prospect</p>" + body);
  }

  function printView(route) {
    var qn = findQuestionnaire(route.id);
    if (!qn) return shell("Print view", "", "<p>That questionnaire is not in this browser.</p>");
    var sections = groupQuestions(qn.questions).map(function (group) {
      var items = group.items.map(function (q) {
        return (
          '<section class="print-q">' +
            "<h3>" + escapeHtml(q.text) + "</h3>" +
            "<p>" + escapeHtml(q.draft || "") + "</p>" +
            "<p class=\"hint\">" + escapeHtml(statusLabel(q.status)) + " · " + escapeHtml(bandOf(q)) + " confidence " + escapeHtml(String(q.confidence)) +
            " · source: " + escapeHtml(q.sourceTitle || "none") + " · owner: " + escapeHtml(q.owner || "Unassigned") + "</p>" +
          "</section>"
        );
      }).join("");
      return "<h2>" + escapeHtml(group.section) + "</h2>" + items;
    }).join("");
    var actions =
      '<button class="btn btn-primary" type="button" data-action="print">Print</button>' +
      '<button class="btn btn-secondary" type="button" id="export-csv" data-action="export-csv">Export CSV</button>' +
      '<a class="btn btn-ghost" href="#/q/' + encodeURIComponent(qn.id) + '">Back to workspace</a>';
    var body =
      '<article class="print-doc">' +
        pill("neutral", "Sample data — Example Co") +
        "<h2>Security response for " + escapeHtml(qn.prospect) + "</h2>" +
        "<p>" + escapeHtml(qn.name) + ". Due " + formatDate(qn.due) + ". Product: " + escapeHtml(qn.product || state.company.product) + ".</p>" +
        "<p>Prepared in TrustDraft from the fictional Example Co answer library. A person should approve every line before it is sent to a real prospect.</p>" +
        sections +
      "</article>";
    return shell("Print view", actions, body);
  }

  function importView() {
    var preview = "";
    if (ui.importRows && ui.importRows.length) {
      var items = ui.importRows.map(function (row) {
        return (
          "<li>" +
            '<p class="hint">' + escapeHtml(row.section) + "</p>" +
            "<p><strong>" + escapeHtml(row.text) + "</strong></p>" +
            '<div class="row-pills">' + pill(row.band, (row.band === "high" ? "High" : row.band === "medium" ? "Medium" : "Low") + " · " + row.confidence) +
            pill("neutral", row.sourceTitle || "No close source") + "</div>" +
            "<p>" + escapeHtml(row.draft) + "</p>" +
          "</li>"
        );
      }).join("");
      preview = '<ol class="preview-list" id="import-preview">' + items + "</ol>";
    } else {
      preview = '<p class="hint" id="import-preview">Drafts will appear here. Matching stays in this browser.</p>';
    }
    var body =
      '<div class="import-layout">' +
        '<div class="panel stack">' +
          '<div class="field"><label for="import-prospect">Prospect</label><input id="import-prospect" value="' + escapeHtml(ui.importProspect) + '" placeholder="Sample Prospect"></div>' +
          '<div class="field"><label for="import-name">Questionnaire name</label><input id="import-name" value="' + escapeHtml(ui.importName) + '" placeholder="Security review"></div>' +
          '<div class="field"><label for="import-due">Due date</label><input id="import-due" type="date" value="' + escapeHtml(ui.importDue) + '"></div>' +
          '<div class="field"><label for="import-text">Questions</label><textarea id="import-text" placeholder="One question per line, or a CSV with section,question">' + escapeHtml(ui.importText) + "</textarea></div>" +
          '<div class="field"><label for="csv-file">Or choose a CSV file</label><input id="csv-file" type="file" accept=".csv,text/csv,text/plain"></div>' +
          '<p class="hint">CSV headers: <code>section,question</code>. A file with only questions works too. Drafting is deterministic keyword matching against the Answer Library.</p>' +
          (ui.importError ? '<p class="field-error" id="import-error" role="alert">' + escapeHtml(ui.importError) + "</p>" : '<p class="field-error" id="import-error" hidden></p>') +
          '<div class="dialog-actions">' +
            '<button class="btn btn-secondary" type="button" id="draft-btn" data-action="draft">Draft answers</button>' +
            '<button class="btn btn-ghost" type="button" data-action="load-sample">Load sample questions</button>' +
            '<button class="btn btn-ghost" type="button" data-action="sample-csv">Download a sample CSV</button>' +
            '<button class="btn btn-primary" type="button" id="save-import" data-action="save-import">Save questionnaire</button>' +
          "</div>" +
        "</div>" +
        "<div class=\"stack\">" + preview + "</div>" +
      "</div>";
    return shell("Import a questionnaire", "", body);
  }

  function libraryView() {
    var query = ui.libraryQuery.trim().toLowerCase();
    var items = state.library.filter(function (item) {
      if (!query) return true;
      var hay = (item.question + " " + item.answer + " " + (item.tags || []).join(" ") + " " + item.owner + " " + item.sourceTitle).toLowerCase();
      return hay.indexOf(query) !== -1;
    });
    var rows = items.map(function (item) {
      var stale = isStale(item.lastReviewed);
      return (
        '<button class="lib-row" type="button" data-action="edit-library" data-id="' + escapeHtml(item.id) + '">' +
          "<strong>" + escapeHtml(item.question) + "</strong>" +
          '<span class="row-pills">' +
            pill("neutral", "Sample") +
            (stale ? pill("low", "Stale") : pill("high", "Current")) +
            pill("teal", item.owner) +
          "</span>" +
          "<span class=\"hint\">" + escapeHtml((item.tags || []).join(" · ")) + " · " + escapeHtml(item.sourceTitle) + " · reviewed " + formatDate(item.lastReviewed) + "</span>" +
        "</button>"
      );
    }).join("");
    var body =
      '<div class="library-tools">' +
        '<div class="field"><label for="library-search">Search the library</label><input id="library-search" type="search" value="' + escapeHtml(ui.libraryQuery) + '" placeholder="Encryption, SOC 2, training…"></div>' +
        '<button class="btn btn-primary" type="button" data-action="add-library">Add approved answer</button>' +
        '<button class="btn btn-ghost" type="button" data-action="rematch">Re-match unapproved drafts</button>' +
      "</div>" +
      '<p class="hint">Stale means last reviewed more than 180 days ago. Re-match rewrites drafts that are not approved. Approved lines stay put.</p>' +
      '<div class="lib-list" id="library-list">' + (rows || "<p>No approved answers match that search.</p>") + "</div>";
    return shell("Answer library", "", body);
  }

  function evidenceView() {
    var cards = state.evidence.map(function (doc) {
      var band = doc.status === "Current" ? "high" : doc.status === "In progress" ? "medium" : "low";
      return (
        '<article class="ev-card">' +
          '<div class="row-pills">' + pill(band, doc.status) + pill("neutral", doc.type) + pill("neutral", "Sample") + "</div>" +
          "<h3>" + escapeHtml(doc.name) + "</h3>" +
          "<p>" + escapeHtml(doc.summary) + "</p>" +
          '<p class="hint">Updated ' + formatDate(doc.updated) + " · " + escapeHtml(doc.owner) + "</p>" +
        "</article>"
      );
    }).join("");
    return shell("Evidence", "", '<div class="ev-grid">' + cards + "</div>");
  }

  function trustView() {
    var soc = state.evidence.find(function (doc) { return doc.id === "ev-soc2"; }) || state.evidence[0];
    var ai = state.library.find(function (item) { return item.id === "lib-ai-training"; });
    var subs = (state.subprocessors || []).map(function (row) {
      return "<tr><td>" + escapeHtml(row.name) + "</td><td>" + escapeHtml(row.purpose) + "</td><td>" + escapeHtml(row.region) + "</td></tr>";
    }).join("");
    var docs = state.evidence.map(function (doc) {
      return "<li><strong>" + escapeHtml(doc.name) + "</strong> — " + escapeHtml(doc.status) + ", updated " + formatDate(doc.updated) + "</li>";
    }).join("");
    var body =
      '<article class="panel trust-hero">' +
        pill("neutral", "Sample Trust Center · fictional company") +
        "<h2 style=\"font-size:clamp(2rem,4vw,3rem);margin:8px 0\">" + escapeHtml(state.company.name) + "</h2>" +
        "<p>" + escapeHtml(state.company.blurb) + "</p>" +
        '<p class="hint">Shareable preview. Updated ' + formatDate(state.company.updated) + ". This is not a live trust site for a real company.</p>" +
      "</article>" +
      '<div class="trust-grid">' +
        '<section class="trust-block"><h3>How we secure customer data</h3><p>Customer data in this sample is encrypted at rest with AES-256 and in transit with TLS 1.2 or higher. Workforce access to production requires SSO and MFA. Administrative access is logged.</p></section>' +
        '<section class="trust-block"><h3>Assurance</h3><p><strong>' + escapeHtml(soc ? soc.name : "SOC 2") + ":</strong> " + escapeHtml(soc ? soc.summary : "") + "</p></section>" +
        '<section class="trust-block"><h3>AI and training</h3><p>' + escapeHtml(ai ? ai.answer : "Example Co does not use customer content to train foundation models.") + "</p></section>" +
        '<section class="trust-block"><h3>Documents you can ask for</h3><ul>' + docs + "</ul><p class=\"hint\">Files are described here. This demo does not attach real PDFs.</p></section>" +
      "</div>" +
      '<section class="panel"><table><caption>Subprocessors (sample names)</caption><thead><tr><th scope="col">Name</th><th scope="col">Purpose</th><th scope="col">Region</th></tr></thead><tbody>' + subs + "</tbody></table></section>";
    return shell("Trust Center", '<a class="btn btn-ghost" href="../index.html">Back to the site</a>', body);
  }

  function render(options) {
    options = options || {};
    var route = parseRoute();
    if (route.key !== lastView) {
      ui.menuOpen = false;
      ui.commentDraft = "";
      lastView = route.key;
    }
    var openModal = document.getElementById("modal");
    if (openModal && openModal.open) openModal.close();
    document.title = pageTitle(route) + " · TrustDraft";
    var html = "";
    if (route.name === "dashboard") html = dashboard();
    else if (route.name === "question") html = questionView(route);
    else if (route.name === "print") html = printView(route);
    else if (route.name === "import") html = importView();
    else if (route.name === "library") html = libraryView();
    else if (route.name === "evidence") html = evidenceView();
    else if (route.name === "trust") html = trustView();
    else html = dashboard();
    document.getElementById("app").innerHTML = html;
    var dialog = document.getElementById("modal");
    if (dialog && !dialog.open) {
      dialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        ui.editor = null;
        ui.editorError = "";
        ui.confirmReset = false;
        render();
      });
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) {
          ui.editor = null;
          ui.editorError = "";
          ui.confirmReset = false;
          render();
        }
      });
      dialog.showModal();
    }
    if (options.focus && !dialog) {
      var node = document.getElementById(options.focus);
      if (node) {
        node.focus();
        if (typeof node.setSelectionRange === "function" && typeof node.value === "string") {
          var end = node.value.length;
          node.setSelectionRange(end, end);
        }
      }
    }
  }

  function pageTitle(route) {
    if (route.name === "import") return "Import a questionnaire";
    if (route.name === "library") return "Answer library";
    if (route.name === "evidence") return "Evidence";
    if (route.name === "trust") return "Trust Center";
    if (route.name === "print") return "Print view";
    if (route.name === "question") {
      var qn = findQuestionnaire(route.id);
      return qn ? qn.prospect : "Questionnaire";
    }
    return "Open questionnaires";
  }

  function currentQuestionnaire() {
    var route = parseRoute();
    if (route.name !== "question" && route.name !== "print") return null;
    return findQuestionnaire(route.id);
  }

  function currentQuestion() {
    var route = parseRoute();
    var qn = currentQuestionnaire();
    if (!qn || route.name !== "question") return null;
    return qn.questions.find(function (q) { return q.id === route.qid; }) || qn.questions[0] || null;
  }

  function runDraft() {
    if (ui.importText.length > 200000) {
      ui.importError = "That file is too large for this demo.";
      ui.importRows = [];
      render();
      return;
    }
    var rows = TrustDraftMatch.parseQuestionInput(ui.importText).slice(0, 201);
    if (!rows.length) {
      ui.importRows = [];
      ui.importError = "No questions found. Paste one question per line, or a CSV with a question column.";
      render();
      return;
    }
    if (rows.length > 200) {
      ui.importError = "This demo drafts up to 200 questions at a time.";
      ui.importRows = [];
      render();
      return;
    }
    ui.importError = "";
    ui.importRows = rows.map(function (row) {
      var draft = TrustDraftMatch.draftQuestion(row.text, state.library);
      return {
        section: row.section || "General",
        text: String(row.text || "").slice(0, 800),
        draft: draft.draft,
        confidence: draft.confidence,
        band: draft.band,
        sourceId: draft.sourceId,
        sourceTitle: draft.sourceTitle,
        libraryQuestion: draft.libraryQuestion,
        matched: draft.matched,
        status: draft.status,
        owner: draft.owner,
        comments: []
      };
    });
    render();
  }

  function saveImport() {
    ui.importError = "";
    if (ui.importProspect.trim().length < 2 || ui.importName.trim().length < 2) {
      ui.importError = "Add the prospect and a questionnaire name before saving.";
      render();
      return;
    }
    if (!ui.importDue) {
      ui.importError = "Add a due date before saving.";
      render();
      return;
    }
    if (!ui.importRows || !ui.importRows.length) {
      ui.importError = "Draft the questions before saving the questionnaire.";
      render();
      return;
    }
    var id = uid("q");
    var questions = ui.importRows.map(function (row, index) {
      return {
        id: id + "-" + (index + 1),
        section: row.section,
        text: row.text,
        draft: row.draft,
        confidence: row.confidence,
        band: row.band,
        sourceId: row.sourceId,
        sourceTitle: row.sourceTitle,
        libraryQuestion: row.libraryQuestion,
        matched: row.matched,
        status: row.status,
        owner: row.owner,
        comments: []
      };
    });
    state.questionnaires.unshift({
      id: id,
      prospect: ui.importProspect.trim(),
      name: ui.importName.trim(),
      due: ui.importDue,
      received: todayIso(),
      product: state.company.product,
      questions: questions
    });
    if (!saveState()) return;
    ui.importRows = null;
    ui.importText = "";
    ui.importProspect = "";
    ui.importName = "";
    ui.importDue = "";
    toast("Questionnaire saved in this browser.");
    location.hash = "#/q/" + encodeURIComponent(id) + "/" + encodeURIComponent(questions[0].id);
  }

  function saveLibrary(form) {
    var question = String(form.get("question") || "").trim();
    var answer = String(form.get("answer") || "").trim();
    var tags = String(form.get("tags") || "");
    var sourceTitle = String(form.get("sourceTitle") || "").trim();
    var owner = String(form.get("owner") || "Maya Chen");
    var lastReviewed = String(form.get("lastReviewed") || "");
    ui.editor.question = question;
    ui.editor.answer = answer;
    ui.editor.tags = tags;
    ui.editor.sourceTitle = sourceTitle;
    ui.editor.owner = owner;
    ui.editor.lastReviewed = lastReviewed;
    if (question.length < 8 || answer.length < 8) {
      ui.editorError = "Enter a question and an approved answer (at least 8 characters each).";
      render();
      return;
    }
    if (sourceTitle.length < 2 || !lastReviewed) {
      ui.editorError = "Add the evidence name and the last-reviewed date.";
      render();
      return;
    }
    if (OWNERS.indexOf(owner) === -1) owner = "Maya Chen";
    var existing = ui.editor.id ? findLibrary(ui.editor.id) : null;
    var record = {
      id: existing ? existing.id : uid("lib"),
      question: question.slice(0, 400),
      answer: answer.slice(0, 4000),
      tags: tags.split(",").map(function (tag) { return tag.trim(); }).filter(Boolean).slice(0, 12),
      phrases: existing && existing.phrases ? existing.phrases : [],
      owner: owner,
      lastReviewed: lastReviewed,
      sourceTitle: sourceTitle.slice(0, 160)
    };
    if (existing) {
      var index = state.library.findIndex(function (item) { return item.id === existing.id; });
      state.library.splice(index, 1, record);
      state.questionnaires.forEach(function (qn) {
        qn.questions.forEach(function (q) {
          if (q.sourceId === record.id) q.sourceTitle = record.sourceTitle;
        });
      });
    } else state.library.unshift(record);
    ui.editor = null;
    ui.editorError = "";
    saveState();
    toast(existing ? "Approved answer updated." : "Approved answer added.");
    render();
  }

  function rematch() {
    var count = 0;
    state.questionnaires.forEach(function (qn) {
      qn.questions.forEach(function (q) {
        if (q.status === "approved") return;
        var draft = TrustDraftMatch.draftQuestion(q.text, state.library);
        q.draft = draft.draft;
        q.confidence = draft.confidence;
        q.band = draft.band;
        q.sourceId = draft.sourceId;
        q.sourceTitle = draft.sourceTitle;
        q.libraryQuestion = draft.libraryQuestion;
        q.matched = draft.matched;
        q.status = draft.status;
        if (!q.owner || q.owner === "Unassigned") q.owner = draft.owner;
        count += 1;
      });
    });
    saveState();
    toast("Re-matched " + count + " unapproved " + (count === 1 ? "answer." : "answers."));
    render();
  }

  function onClick(event) {
    var button = event.target.closest("[data-action]");
    if (!button) return;
    var action = button.getAttribute("data-action");
    if (action === "menu") {
      ui.menuOpen = !ui.menuOpen;
      render();
      return;
    }
    if (action === "menu-close") {
      ui.menuOpen = false;
      render();
      return;
    }
    if (action === "reset-open") {
      ui.confirmReset = true;
      render();
      return;
    }
    if (action === "reset-cancel") {
      ui.confirmReset = false;
      render();
      return;
    }
    if (action === "approve") {
      var q = currentQuestion();
      if (!q) return;
      if (!String(q.draft || "").trim()) {
        toast("Write an answer before approving it.");
        return;
      }
      q.status = "approved";
      q.approvedText = q.draft;
      saveState();
      toast("Answer approved.");
      render();
      return;
    }
    if (action === "export-csv") {
      var qn = currentQuestionnaire();
      if (!qn) return;
      download("example-co-" + slug(qn.prospect) + "-sample.csv", questionnaireCsv(qn), "text/csv;charset=utf-8");
      toast("CSV downloaded for " + qn.prospect + ".");
      return;
    }
    if (action === "print") {
      window.print();
      return;
    }
    if (action === "draft") {
      runDraft();
      return;
    }
    if (action === "load-sample") {
      ui.importText = SAMPLE_PASTE;
      if (!ui.importProspect.trim()) ui.importProspect = "Sample Prospect";
      if (!ui.importName.trim()) ui.importName = "Pasted questionnaire";
      if (!ui.importDue) ui.importDue = "2027-01-15";
      runDraft();
      return;
    }
    if (action === "sample-csv") {
      download(
        "trustdraft-sample-questions.csv",
        "section,question\r\nData protection,Is customer data encrypted at rest?\r\nAccess,Do you require multi-factor authentication?\r\nAI,Is customer data used to train models?\r\nGovernance,What is the charter of the board risk committee?\r\n",
        "text/csv;charset=utf-8"
      );
      return;
    }
    if (action === "save-import") {
      saveImport();
      return;
    }
    if (action === "add-library") {
      ui.editor = {
        id: "",
        question: "",
        answer: "",
        tags: "",
        owner: "Maya Chen",
        lastReviewed: todayIso(),
        sourceTitle: ""
      };
      ui.editorError = "";
      render();
      return;
    }
    if (action === "edit-library") {
      var item = findLibrary(button.getAttribute("data-id"));
      if (!item) return;
      ui.editor = {
        id: item.id,
        question: item.question,
        answer: item.answer,
        tags: (item.tags || []).join(", "),
        owner: item.owner,
        lastReviewed: item.lastReviewed,
        sourceTitle: item.sourceTitle
      };
      ui.editorError = "";
      render();
      return;
    }
    if (action === "editor-close") {
      ui.editor = null;
      ui.editorError = "";
      render();
      return;
    }
    if (action === "editor-delete") {
      if (!ui.editor || !ui.editor.id) return;
      state.library = state.library.filter(function (item) { return item.id !== ui.editor.id; });
      ui.editor = null;
      saveState();
      toast("Approved answer deleted from this browser.");
      render();
      return;
    }
    if (action === "rematch") rematch();
  }

  function onInput(event) {
    var target = event.target;
    if (target.id === "answer-text") {
      var q = currentQuestion();
      if (!q) return;
      q.draft = target.value;
      if (q.status === "approved" && q.draft !== q.approvedText) {
        q.status = "needs_review";
        var badge = document.getElementById("status-badge");
        if (badge) {
          badge.textContent = "Needs review";
          badge.className = "pill pill-medium";
        }
      }
      saveState();
      return;
    }
    if (target.id === "comment-text") ui.commentDraft = target.value;
    if (target.id === "import-prospect") ui.importProspect = target.value;
    if (target.id === "import-name") ui.importName = target.value;
    if (target.id === "import-due") ui.importDue = target.value;
    if (target.id === "import-text") ui.importText = target.value;
    if (target.id === "library-search") {
      ui.libraryQuery = target.value;
      render({ focus: "library-search" });
    }
  }

  function onChange(event) {
    if (event.target.id === "owner-select") {
      var q = currentQuestion();
      if (!q) return;
      q.owner = event.target.value;
      saveState();
      toast("Owner set to " + q.owner + ".");
      render({ focus: "owner-select" });
      return;
    }
    if (event.target.id === "comment-author") ui.commentAuthor = event.target.value;
    if (event.target.id === "csv-file") {
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        ui.importText = String(reader.result || "");
        runDraft();
      };
      reader.onerror = function () {
        ui.importError = "That file could not be read.";
        render();
      };
      reader.readAsText(file);
    }
  }

  function onSubmit(event) {
    if (event.target.id === "comment-form") {
      event.preventDefault();
      var q = currentQuestion();
      var text = document.getElementById("comment-text").value.trim();
      if (!q || !text) {
        toast("Write a comment before adding it.");
        return;
      }
      q.comments = q.comments || [];
      q.comments.push({
        id: uid("c"),
        author: ui.commentAuthor || "Maya Chen",
        text: text.slice(0, 500),
        at: new Date().toISOString()
      });
      ui.commentDraft = "";
      saveState();
      toast("Comment added.");
      render();
      return;
    }
    if (event.target.id === "library-form") {
      event.preventDefault();
      saveLibrary(new FormData(event.target));
      return;
    }
    if (event.target.id === "reset-form") {
      event.preventDefault();
      state = TRUSTDRAFT_SEED.seed();
      saveState();
      var menu = ui.menuOpen;
      ui = freshUi();
      ui.menuOpen = false;
      lastView = "";
      toast("Sample data restored.");
      if ((location.hash || "#/") !== "#/") location.hash = "#/";
      else render();
      menu = menu;
    }
  }

  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", onChange);
  document.addEventListener("submit", onSubmit);
  window.addEventListener("hashchange", function () { render(); });
  render();
})();
