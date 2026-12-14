/* Deterministic local draft matcher. No network. Shared by the app and tests. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TrustDraftMatch = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var STOP = new Set(
    "a an the and or of to for in on with our your we is are be by from that this it as at if do does how what when where who which you any all not no yes into about than then can will per via its their they them have has had was were been being please describe provide there using used use within without other others such also may should would could each every onto over under after before during into across only more most same own doesn don".split(
      " "
    )
  );

  var SYN = {
    encryption: ["encrypt", "encrypted"],
    encrypt: ["encryption", "encrypted"],
    encrypted: ["encrypt", "encryption"],
    mfa: ["multifactor", "2fa"],
    multifactor: ["mfa", "2fa"],
    "2fa": ["mfa", "multifactor"],
    soc: ["soc2", "audit"],
    soc2: ["soc", "audit"],
    subprocessors: ["subprocessor", "vendor"],
    subprocessor: ["subprocessors", "vendor"],
    vendors: ["vendor", "subprocessor"],
    vendor: ["vendors", "subprocessor"],
    training: ["train"],
    train: ["training"],
    models: ["model", "llm"],
    model: ["models", "llm"],
    llm: ["model", "ai"],
    ai: ["llm"],
    backups: ["backup", "restore"],
    backup: ["backups", "restore"],
    restore: ["backup"],
    penetration: ["pentest"],
    pentest: ["penetration"],
    gdpr: ["privacy", "dpa"],
    ccpa: ["privacy"],
    dpa: ["gdpr", "privacy"],
    logging: ["log", "logs"],
    logs: ["logging", "log"],
    log: ["logging", "logs"],
    employees: ["employee", "personnel"],
    employee: ["employees", "personnel"],
    personnel: ["employee"],
    authentication: ["mfa", "auth"],
    auth: ["authentication"],
    tls: ["https", "transit"],
    https: ["tls"],
    aes: ["encryption"],
    deletion: ["delete", "deleted"],
    delete: ["deletion", "deleted"],
    deleted: ["deletion", "delete"],
    notifications: ["notification", "notify"],
    notification: ["notify", "notifications"],
    notify: ["notification"],
    notified: ["notification", "notify"],
    continuity: ["bcp"],
    bcp: ["continuity"],
    residency: ["region"],
    region: ["residency"],
    prompts: ["prompt"],
    prompt: ["prompts"],
    vulnerabilities: ["vulnerability", "pentest"],
    vulnerability: ["vulnerabilities", "pentest"]
  };

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(function (w) {
        return w.length > 2 && !STOP.has(w);
      });
  }

  function expand(tokens) {
    var out = [];
    var seen = new Set();
    tokens.forEach(function (t) {
      var extras = [t].concat(SYN[t] || []);
      extras.forEach(function (w) {
        if (!seen.has(w)) {
          seen.add(w);
          out.push(w);
        }
      });
    });
    return out;
  }

  function unique(list) {
    var seen = new Set();
    var out = [];
    list.forEach(function (t) {
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    });
    return out;
  }

  function buildBag(item) {
    var bag = new Map();
    function add(text, weight) {
      unique(expand(tokenize(text))).forEach(function (t) {
        bag.set(t, Math.max(bag.get(t) || 0, weight));
      });
    }
    add(item.question, 4);
    add((item.tags || []).join(" "), 3);
    add(item.sourceTitle || "", 2);
    add((item.phrases || []).join(" "), 4);
    return bag;
  }

  function scoreItem(queryText, queryTokens, item) {
    var bag = buildBag(item);
    var hit = 0;
    var matched = [];
    queryTokens.forEach(function (t) {
      var w = bag.get(t) || 0;
      if (w > 0) {
        hit += w;
        matched.push(t);
      }
    });
    var forward = queryTokens.length ? hit / (queryTokens.length * 4) : 0;
    var libTokens = unique(expand(tokenize(item.question + " " + (item.tags || []).join(" "))));
    var qset = new Set(queryTokens);
    var reverseHits = 0;
    libTokens.forEach(function (t) {
      if (qset.has(t)) reverseHits += 1;
    });
    var reverse = libTokens.length ? reverseHits / libTokens.length : 0;
    var coverage = forward * 0.72 + reverse * 0.28;
    var q = String(queryText || "").toLowerCase();
    (item.phrases || []).forEach(function (phrase) {
      if (phrase && q.indexOf(phrase) !== -1) coverage += 0.16;
    });
    return { coverage: coverage, matched: matched, forward: forward, reverse: reverse };
  }

  function bandFor(confidence, hasSource) {
    if (!hasSource || confidence < 48) return "low";
    if (confidence < 75) return "medium";
    return "high";
  }

  function draftQuestion(text, library) {
    var queryTokens = unique(expand(tokenize(text)));
    var best = null;
    var bestScore = null;
    (library || []).forEach(function (item) {
      var s = scoreItem(text, queryTokens, item);
      if (!bestScore || s.coverage > bestScore.coverage) {
        best = item;
        bestScore = s;
      }
    });
    var coverage = bestScore ? bestScore.coverage : 0;
    var strongEnough = best && coverage >= 0.34 && bestScore.matched.length >= 2;
    var confidence = strongEnough ? Math.max(18, Math.min(96, Math.round(Math.min(coverage, 1) * 100))) : Math.max(8, Math.min(36, Math.round(coverage * 80)));
    var band = bandFor(confidence, strongEnough);
    if (!strongEnough) {
      return {
        draft:
          "No approved answer is close enough to send. Assign an owner to write this from your evidence. This line was left open on purpose so a person reviews it.",
        confidence: confidence,
        band: "low",
        sourceId: "",
        sourceTitle: "",
        libraryQuestion: "",
        matched: bestScore ? bestScore.matched.slice(0, 6) : [],
        owner: "Unassigned",
        status: "needs_review"
      };
    }
    var status = confidence >= 75 ? "draft" : "needs_review";
    return {
      draft: best.answer,
      confidence: confidence,
      band: band,
      sourceId: best.id,
      sourceTitle: best.sourceTitle,
      libraryQuestion: best.question,
      matched: bestScore.matched.slice(0, 8),
      owner: best.owner || "Unassigned",
      status: status
    };
  }

  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cell = "";
    var inQuotes = false;
    var src = String(text || "").replace(/^\uFEFF/, "");
    for (var i = 0; i < src.length; i++) {
      var c = src[i];
      if (inQuotes) {
        if (c === '"') {
          if (src[i + 1] === '"') {
            cell += '"';
            i++;
          } else inQuotes = false;
        } else cell += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") {
        row.push(cell);
        cell = "";
      } else if (c === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (c !== "\r") cell += c;
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter(function (r) {
      return r.some(function (value) {
        return String(value).trim();
      });
    });
  }

  function stripNumber(line) {
    return String(line || "").replace(/^\s*(?:q(?:uestion)?\s*)?\d+\s*[\.\)\-:]\s*/i, "").trim();
  }

  function parseQuestionInput(text) {
    var trimmed = String(text || "").replace(/^\uFEFF/, "").trim();
    if (!trimmed) return [];
    var lines = trimmed.split(/\r?\n/).filter(function (line) {
      return line.trim();
    });
    var firstCells = lines[0].split(",").map(function (cell) {
      return String(cell || "").trim().toLowerCase().replace(/^"|"$/g, "");
    });
    var commaLines = lines.filter(function (line) {
      return line.indexOf(",") !== -1;
    }).length;
    var looksCsv = firstCells.indexOf("question") !== -1 || (lines.length > 1 && commaLines >= Math.ceil(lines.length * 0.6));
    if (!looksCsv) {
      return lines
        .map(function (line) {
          return { section: "General", text: stripNumber(line) };
        })
        .filter(function (q) {
          return q.text;
        });
    }
    var rows = parseCsv(trimmed);
    if (!rows.length) return [];
    var header = rows[0].map(function (h) {
      return String(h || "").trim().toLowerCase();
    });
    var qIndex = header.indexOf("question");
    var sIndex = header.indexOf("section");
    var start = qIndex !== -1 ? 1 : 0;
    if (qIndex === -1) {
      qIndex = header.length > 1 ? 1 : 0;
      sIndex = header.length > 1 ? 0 : -1;
    }
    var out = [];
    for (var i = start; i < rows.length; i++) {
      var cols = rows[i];
      var question = stripNumber(cols[qIndex] || "");
      if (!question || question.toLowerCase() === "question") continue;
      var section = sIndex >= 0 ? String(cols[sIndex] || "").trim() : "";
      out.push({ section: section || "General", text: question });
    }
    return out;
  }

  return {
    tokenize: tokenize,
    draftQuestion: draftQuestion,
    parseQuestionInput: parseQuestionInput,
    parseCsv: parseCsv
  };
});
