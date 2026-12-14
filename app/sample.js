/* Sample desk for the fictional company Example Co. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TRUSTDRAFT_SEED = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function getMatch() {
    if (typeof TrustDraftMatch !== "undefined") return TrustDraftMatch;
    return require("./match.js");
  }

  function library() {
    return [
      {
        id: "lib-encrypt-rest",
        question: "Is customer data encrypted at rest?",
        answer:
          "Yes. Example Co encrypts customer data at rest with AES-256. Keys live in a managed KMS, access to those keys is limited to the production service role, and keys are rotated on a schedule. Database volumes and backups use the same encryption control.",
        tags: ["encryption", "at rest", "aes", "storage"],
        phrases: ["at rest", "encrypted at rest"],
        owner: "Priya Shah",
        lastReviewed: "2026-11-02",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-encrypt-transit",
        question: "Is data encrypted in transit?",
        answer:
          "Yes. Public endpoints accept TLS 1.2 or higher only, and plaintext HTTP redirects to HTTPS. Service-to-service traffic stays on the private network. We do not offer a legacy TLS mode in this sample.",
        tags: ["encryption", "in transit", "tls", "https"],
        phrases: ["in transit", "encrypted in transit"],
        owner: "Priya Shah",
        lastReviewed: "2026-11-02",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-mfa",
        question: "Do you require multi-factor authentication?",
        answer:
          "Yes. Workforce access to email, the corporate SSO, and production requires multi-factor authentication. Customer administrators can require MFA for their own users. Shared passwords are not an approved access method.",
        tags: ["mfa", "sso", "authentication", "access"],
        phrases: ["multi-factor", "multifactor"],
        owner: "Priya Shah",
        lastReviewed: "2026-10-15",
        sourceTitle: "Access Control Standard"
      },
      {
        id: "lib-soc2",
        question: "Do you have a SOC 2 report?",
        answer:
          "Example Co’s SOC 2 Type II examination is in progress with an independent auditor. We can share a bridge letter and the security policy set under NDA. This sample answer does not claim that a completed Type II report has been issued.",
        tags: ["soc", "soc2", "audit", "compliance", "report"],
        phrases: ["soc 2", "soc2"],
        owner: "Maya Chen",
        lastReviewed: "2026-10-20",
        sourceTitle: "SOC 2 report status"
      },
      {
        id: "lib-incident",
        question: "How do you handle security incidents and customer notification?",
        answer:
          "Example Co keeps an incident response plan with severity levels and an on-call rotation. Confirmed incidents that affect customer data are communicated to the affected customers without undue delay, including what we know, what is still unknown, and the next update time.",
        tags: ["incident", "breach", "response", "notification"],
        phrases: ["incident response", "customer notification"],
        owner: "Maya Chen",
        lastReviewed: "2026-09-01",
        sourceTitle: "Incident Response Plan"
      },
      {
        id: "lib-subprocessors",
        question: "Who are your subprocessors?",
        answer:
          "Example Co maintains a subprocessor list covering cloud infrastructure, email delivery, and support tooling. Customers are told before a new subprocessor processes their content. Model providers, when used, are named on that same list. The names in the sample list are illustrative.",
        tags: ["subprocessor", "vendor", "third party", "model provider"],
        phrases: ["subprocessors", "model providers"],
        owner: "Jordan Hale",
        lastReviewed: "2026-04-11",
        sourceTitle: "Subprocessor list"
      },
      {
        id: "lib-ai-training",
        question: "Do you use customer data to train AI models?",
        answer:
          "Example Co does not use customer content to train foundation models. A product feature that calls a model provider sends only the content needed for that request, under a contract that prohibits using that content to train the provider’s general models.",
        tags: ["ai", "training", "model", "llm", "no-training"],
        phrases: ["train", "customer data", "foundation models"],
        owner: "Maya Chen",
        lastReviewed: "2026-11-18",
        sourceTitle: "AI and no-training commitment"
      },
      {
        id: "lib-backup",
        question: "How do you back up data and what are your recovery objectives?",
        answer:
          "Production databases are backed up daily and point-in-time recovery is enabled. Sample recovery targets for the primary service are a 24-hour recovery point objective and an 8-hour recovery time objective. Backups are encrypted, and a restore test is run quarterly.",
        tags: ["backup", "restore", "rpo", "rto", "disaster", "recovery"],
        phrases: ["recovery point", "recovery time", "backed up"],
        owner: "Priya Shah",
        lastReviewed: "2026-08-22",
        sourceTitle: "Business Continuity Plan"
      },
      {
        id: "lib-access",
        question: "How is access to production granted and removed?",
        answer:
          "Production access is role-based and least-privilege. It requires a ticket, expires, and is reviewed quarterly. People who leave the company are removed from SSO on the same day, which removes production access with it.",
        tags: ["access", "rbac", "least privilege", "provisioning", "joiner", "leaver"],
        phrases: ["production access", "granted and removed", "least privilege"],
        owner: "Priya Shah",
        lastReviewed: "2026-10-15",
        sourceTitle: "Access Control Standard"
      },
      {
        id: "lib-vuln",
        question: "How do you manage vulnerabilities and penetration tests?",
        answer:
          "Dependencies and cloud images are scanned weekly. Critical findings are patched on a set timeline in the security policy. An independent penetration test is part of the annual cycle. This sample does not attach a test report.",
        tags: ["vulnerability", "penetration", "pentest", "patch", "scan"],
        phrases: ["penetration test", "vulnerability management"],
        owner: "Priya Shah",
        lastReviewed: "2026-07-30",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-retention",
        question: "How long do you retain customer data and how is it deleted?",
        answer:
          "Customer content is kept for the life of the subscription and is deleted or returned within 30 days after the contract ends, unless a longer hold is required by law. Customers can also request deletion from their administrator. Backups age out on the backup schedule.",
        tags: ["retention", "deletion", "privacy", "delete"],
        phrases: ["how long", "deleted", "retention"],
        owner: "Maya Chen",
        lastReviewed: "2026-09-12",
        sourceTitle: "Privacy Policy"
      },
      {
        id: "lib-logging",
        question: "Do you log access to customer data?",
        answer:
          "Yes. Administrative access and exports of customer content are written to an audit log. In this sample the log is retained for one year, access to the log is limited, and anomalous sign-ins are reviewed.",
        tags: ["logging", "monitoring", "audit log", "siem"],
        phrases: ["audit log", "log access"],
        owner: "Priya Shah",
        lastReviewed: "2026-08-02",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-residency",
        question: "Where is customer data stored?",
        answer:
          "The sample deployment stores customer data in the United States. Backups stay in the same country as the primary store. A choice of additional regions is not offered in this sample.",
        tags: ["residency", "region", "location", "united states"],
        phrases: ["where is customer data", "data stored", "united states"],
        owner: "Jordan Hale",
        lastReviewed: "2026-06-01",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-personnel",
        question: "Do you screen employees who can access customer data?",
        answer:
          "People who will have access to production or customer data complete a background check before that access is granted, where local law allows. Security awareness training is required each year.",
        tags: ["background", "employee", "screening", "personnel"],
        phrases: ["background check", "background checks"],
        owner: "Maya Chen",
        lastReviewed: "2025-12-02",
        sourceTitle: "Information Security Policy"
      },
      {
        id: "lib-privacy",
        question: "Do you support GDPR and a data processing agreement?",
        answer:
          "Example Co offers a data processing addendum. For customer content we act as a processor, and we support access and deletion requests. This sample answer is not a claim of a particular privacy certification.",
        tags: ["gdpr", "ccpa", "privacy", "dpa", "processor"],
        phrases: ["data processing", "gdpr"],
        owner: "Maya Chen",
        lastReviewed: "2026-09-12",
        sourceTitle: "Privacy Policy"
      },
      {
        id: "lib-bcp",
        question: "Do you have a business continuity plan?",
        answer:
          "Yes. The business continuity plan covers loss of a region, loss of a key system, and restore from backup. In this sample the founder reviews the plan once a year.",
        tags: ["continuity", "business", "bcp", "disaster"],
        phrases: ["business continuity"],
        owner: "Maya Chen",
        lastReviewed: "2026-08-22",
        sourceTitle: "Business Continuity Plan"
      },
      {
        id: "lib-ai-human",
        question: "Is there human review of AI outputs that customers rely on?",
        answer:
          "Drafts in this desk are suggestions until a person approves them. In the Example Co product described by this sample, AI-generated output is labeled, and customers can turn generative features off.",
        tags: ["ai", "human", "review", "oversight"],
        phrases: ["human review", "human in the loop"],
        owner: "Maya Chen",
        lastReviewed: "2026-11-18",
        sourceTitle: "AI and no-training commitment"
      }
    ];
  }

  function evidence() {
    return [
      {
        id: "ev-soc2",
        name: "SOC 2 report status",
        type: "Attestation",
        status: "In progress",
        updated: "2026-10-20",
        owner: "Maya Chen",
        summary:
          "Type II examination is underway with an independent auditor. No completed report is stored in this sample. A bridge letter can be described, not downloaded."
      },
      {
        id: "ev-infosec",
        name: "Information Security Policy",
        type: "Policy",
        status: "Current",
        updated: "2026-11-02",
        owner: "Priya Shah",
        summary:
          "Sample policy covering encryption, logging, vulnerability handling, and where the sample deployment stores data."
      },
      {
        id: "ev-access",
        name: "Access Control Standard",
        type: "Standard",
        status: "Current",
        updated: "2026-10-15",
        owner: "Priya Shah",
        summary: "SSO, MFA, least-privilege production access, and same-day removal when someone leaves."
      },
      {
        id: "ev-ir",
        name: "Incident Response Plan",
        type: "Plan",
        status: "Current",
        updated: "2026-09-01",
        owner: "Maya Chen",
        summary: "Severity levels, on-call rotation, and the customer notification practice used in sample answers."
      },
      {
        id: "ev-subs",
        name: "Subprocessor list",
        type: "List",
        status: "Needs review",
        updated: "2026-04-11",
        owner: "Jordan Hale",
        summary:
          "Illustrative infrastructure, email, support, and model-provider names. Older than six months, so the library flags it as stale."
      },
      {
        id: "ev-ai",
        name: "AI and no-training commitment",
        type: "Commitment",
        status: "Current",
        updated: "2026-11-18",
        owner: "Maya Chen",
        summary:
          "Customer content is not used to train foundation models. Human approval is required before a questionnaire answer is treated as final."
      },
      {
        id: "ev-bcp",
        name: "Business Continuity Plan",
        type: "Plan",
        status: "Current",
        updated: "2026-08-22",
        owner: "Priya Shah",
        summary: "Backup cadence, sample RPO and RTO, and yearly review of the continuity plan."
      },
      {
        id: "ev-privacy",
        name: "Privacy Policy",
        type: "Policy",
        status: "Current",
        updated: "2026-09-12",
        owner: "Maya Chen",
        summary: "Retention, deletion within 30 days of contract end, and the data processing addendum offer."
      }
    ];
  }

  function applyDraft(question, lib, overrides) {
    var draft = getMatch().draftQuestion(question.text, lib);
    var merged = {
      id: question.id,
      section: question.section,
      text: question.text,
      draft: draft.draft,
      confidence: draft.confidence,
      band: draft.band,
      sourceId: draft.sourceId,
      sourceTitle: draft.sourceTitle,
      libraryQuestion: draft.libraryQuestion,
      matched: draft.matched,
      status: draft.status,
      owner: draft.owner,
      comments: question.comments || []
    };
    if (overrides) {
      Object.keys(overrides).forEach(function (key) {
        merged[key] = overrides[key];
      });
    }
    if (merged.status === "approved") merged.approvedText = merged.draft;
    return merged;
  }

  function questionnaires(lib) {
    var northwind = [
      ["n-soc", "Organization", "Do you have a SOC 2 report?"],
      ["n-bcp", "Organization", "Do you have a business continuity plan?"],
      ["n-mfa", "Access control", "Do you require multi-factor authentication for employees?"],
      ["n-access", "Access control", "How is access to production systems granted and removed?"],
      ["n-rest", "Data protection", "Is customer data encrypted at rest?"],
      ["n-transit", "Data protection", "Is data encrypted in transit?"],
      ["n-where", "Data protection", "Where is customer data stored?"],
      ["n-retain", "Data protection", "How long is customer data retained, and how is it deleted?"],
      ["n-ir", "Incident response", "Describe your security incident response process and how customers are notified."],
      ["n-board", "Governance", "What is the charter of your board risk committee, and how often does it meet?"]
    ].map(function (row) {
      return { id: row[0], section: row[1], text: row[2], comments: [] };
    });
    northwind[0].comments = [
      {
        id: "c-n-soc",
        author: "Jordan Hale",
        text: "Please keep the phrase “in progress.” Northwind asked whether the report is already issued.",
        at: "2026-12-10T15:04:00.000Z"
      }
    ];

    var helios = [
      ["h-train", "AI use", "Is customer data used to train your AI or machine learning models?"],
      ["h-sub", "AI use", "List your subprocessors, including any model providers that process customer data."],
      ["h-human", "AI use", "Is there human review before AI-generated output is relied upon?"],
      ["h-gdpr", "Privacy", "Do you offer a data processing agreement and support GDPR deletion requests?"],
      ["h-logs", "Privacy", "Do you log access to customer content and prompts?"],
      ["h-ins", "Risk transfer", "What cyber insurance limits do you carry for AI-related claims?"],
      ["h-rest", "Data protection", "Is prompt and customer content encrypted at rest?"]
    ].map(function (row) {
      return { id: row[0], section: row[1], text: row[2], comments: [] };
    });

    var lumen = [
      ["l-rest", "Cryptography", "Is data at rest encrypted?"],
      ["l-transit", "Cryptography", "Do you use TLS for data in transit?"],
      ["l-mfa", "Identity", "Is MFA required for administrative access?"],
      ["l-vuln", "Vulnerability management", "Describe vulnerability management and penetration testing."],
      ["l-backup", "Resilience", "Describe backup frequency and recovery objectives."],
      ["l-bg", "Personnel", "Are background checks performed on personnel with access to customer data?"]
    ].map(function (row) {
      return { id: row[0], section: row[1], text: row[2], comments: [] };
    });

    function pack(rows, overrides) {
      return rows.map(function (q) {
        return applyDraft(q, lib, overrides[q.id]);
      });
    }

    return [
      {
        id: "northwind",
        prospect: "Northwind Financial",
        name: "SIG Lite-style security review",
        due: "2026-12-19",
        received: "2026-12-09",
        product: "Example Co Cloud",
        questions: pack(northwind, {
          "n-soc": { status: "needs_review", owner: "Maya Chen" },
          "n-bcp": { status: "approved", owner: "Maya Chen" },
          "n-mfa": { status: "approved", owner: "Priya Shah" },
          "n-access": { status: "draft", owner: "Priya Shah" },
          "n-rest": { status: "approved", owner: "Priya Shah" },
          "n-transit": { status: "draft", owner: "Priya Shah" },
          "n-where": { status: "needs_review", owner: "Jordan Hale" },
          "n-retain": { status: "draft", owner: "Maya Chen" },
          "n-ir": { status: "draft", owner: "Maya Chen" },
          "n-board": { status: "needs_review", owner: "Unassigned" }
        })
      },
      {
        id: "helios",
        prospect: "Helios Health",
        name: "AI vendor due diligence",
        due: "2026-12-28",
        received: "2026-12-11",
        product: "Example Co Cloud",
        questions: pack(helios, {
          "h-train": { status: "needs_review", owner: "Maya Chen" },
          "h-sub": { status: "needs_review", owner: "Jordan Hale" },
          "h-human": { status: "needs_review", owner: "Maya Chen" },
          "h-gdpr": { status: "draft", owner: "Maya Chen" },
          "h-logs": { status: "needs_review", owner: "Priya Shah" },
          "h-ins": { status: "needs_review", owner: "Unassigned" },
          "h-rest": { status: "draft", owner: "Priya Shah" }
        })
      },
      {
        id: "lumen",
        prospect: "Lumen Commerce",
        name: "CAIQ-style questionnaire",
        due: "2027-01-08",
        received: "2026-12-02",
        product: "Example Co Cloud",
        questions: pack(lumen, {
          "l-rest": { status: "approved", owner: "Priya Shah" },
          "l-transit": { status: "approved", owner: "Priya Shah" },
          "l-mfa": { status: "approved", owner: "Priya Shah" },
          "l-vuln": { status: "approved", owner: "Priya Shah" },
          "l-backup": { status: "needs_review", owner: "Priya Shah" },
          "l-bg": { status: "needs_review", owner: "Maya Chen" }
        })
      }
    ];
  }

  function seed() {
    var lib = library();
    return {
      version: 1,
      company: {
        name: "Example Co",
        product: "Example Co Cloud",
        blurb:
          "Example Co Cloud is a fictional B2B product used so you can practice a security review without real customer data.",
        updated: "2026-11-18"
      },
      library: lib,
      evidence: evidence(),
      questionnaires: questionnaires(lib),
      subprocessors: [
        { name: "Northline Hosting (sample)", purpose: "Cloud infrastructure", region: "United States" },
        { name: "Parcel Mail (sample)", purpose: "Transactional email", region: "United States" },
        { name: "Harbor Desk (sample)", purpose: "Customer support tickets", region: "United States" },
        { name: "Kindling Models (sample)", purpose: "Optional model inference, no training on customer content", region: "United States" }
      ]
    };
  }

  return { seed: seed };
});
