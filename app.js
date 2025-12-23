/* SRM / Sourcing IF–THEN Wizard (no-build static)
   - LocalStorage only
   - No dependencies / no bundler
*/

const LS_KEY = "srm_wizard_nobuild_v2";

const STEP_ORDER = [
  "intake",
  "supplier",
  "scope",
  "risk",
  "qualification",
  "contracting",
  "qa_gate",
  "buy",
  "receive",
  "monitor",
  "fix",
  "summary",
];

const STEP_META = {
  intake: { title: "Demand & Sourcing Intake", clause: "SOP-19 §5.1", system: "🗂️ eQMS" },
  supplier: { title: "Supplier Identification (Fast Screen)", clause: "SOP-19 §5.1", system: "💳 ERP / 🏭 MES" },
  scope: { title: "Scope & Approval Check", clause: "SOP-19 §5.1, §5.3", system: "🗂️ eQMS" },
  risk: { title: "Risk Evaluation & Categorization", clause: "SOP-19 §5.2–§5.2.1", system: "🗂️ eQMS" },
  qualification: { title: "Qualification (Risk-Based)", clause: "SOP-19 §5.2.2 (+ §5.4.1 if audit)", system: "🗂️ eQMS" },
  contracting: { title: "Quality Agreement & Contracting", clause: "SOP-19 §5.2.3", system: "🗂️ eQMS" },
  qa_gate: { title: "QA Approval Gate", clause: "SOP-19 §5.3", system: "🗂️ eQMS" },
  buy: { title: "Buy (PO / Purchasing Execution)", clause: "SOP-19 §6 (ref SOP-27)", system: "💳 ERP" },
  receive: { title: "Receive & Verify", clause: "SOP-19 §6", system: "🏭 MES" },
  monitor: { title: "Monitor", clause: "SOP-19 §5.4", system: "🗂️ eQMS" },
  fix: { title: "FIX (NCR / CAPA / Re-evaluation)", clause: "SOP-19 §7 (+ §5.5)", system: "🗂️ eQMS" },
  summary: { title: "Summary & Export", clause: "Records: SOP-19 §8", system: "🗂️ eQMS" },
};

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}


function newCaseId() {
  return `CASE-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
}

function defaultData() {
  return {
    meta: { caseId: newCaseId(), created: todayISO(), owner: "", site: "" },
    intake: {
      trigger: "",
      itemType: "",
      description: "",
      intendedUse: "",
      neededBy: "",
      custom: false,
      specsRef: "",
      patientContacting: false,
      safetyCritical: false,
    },
    supplier: {
      supplierName: "",
      legalEntity: "",
      manufacturingSite: "",
      primaryContact: "",
      email: "",
      certifications: { iso9001: false, iso13485: false, other: "" },
      screeningNotes: "",
      alternatesKnown: "",
    },
    scope: {
      existingApproval: false,
      exactMatch: false,
      approvalEvidenceRef: "",
      scopeNotes: "",
    },
    risk: {
      supplierCriticality: "",
      performanceImpact: "",
      singleSourceRisk: "",
      deliveryRisk: "",
      qualityRisk: "",
      safetyImpact: "",
      category: "",
      rationale: "",
    },
    qualification: {
      path: "",
      methods: {
        certReview: false,
        techCapability: false,
        sampleTest: false,
        trialOrder: false,
        customerRefs: false,
        audit: false,
      },
      auditRequired: false,
      auditReason: "",
      evidenceRefs: "",
      risksAndMitigations: "",
      conclusion: "",
    },
    contracting: {
      qaAgreementRequired: false,
      qaAgreementStatus: "",
      contractStatus: "",
      docRefs: "",
    },
    qa: { approved: false, approver: "", approvalRef: "", conditions: "" },
    buying: {
      poNeeded: false,
      erpSupplierId: "",
      poNumber: "",
      partNumberOrServiceCode: "",
      revision: "",
      specRefOnPO: "",
      shipTo: "",
      incoterms: "",
      dqc: { legalEntityOk: false, siteOk: false, scopeOk: false, revisionOk: false, qaClausesOk: false },
    },
    receiving: {
      receiptDate: "",
      lotOrSerial: "",
      inspectionLevel: "",
      disposition: "",
      ncrRaised: false,
      ncrRef: "",
      notes: "",
    },
    monitoring: {
      kpis: { otif: false, ppm: false, responsiveness: false, changeNotifs: false },
      cadence: "",
      lastReviewDate: "",
      issuesObserved: false,
      issueSummary: "",
    },
    fix: {
      severity: "",
      capaRequired: false,
      capaRef: "",
      containment: "",
      correctiveActions: "",
      reevalTriggered: false,
      reevalReason: "",
      outcome: "",
    },
  };
}

let state = loadState();
let currentStep = "intake";

const el = {
  stepList: document.getElementById("stepList"),
  stepContent: document.getElementById("stepContent"),
  missingBox: document.getElementById("missingBox"),
  progressBar: document.getElementById("progressBar"),
  progressText: document.getElementById("progressText"),
  contextChips: document.getElementById("contextChips"),
  btnBack: document.getElementById("btnBack"),
  btnNext: document.getElementById("btnNext"),
  btnNewCase: document.getElementById("btnNewCase"),
  btnCopyJson: document.getElementById("btnCopyJson"),
};

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw);
    if (!parsed?.meta?.caseId) return defaultData();
    return parsed;
  } catch {
    return defaultData();
  }
}

function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {}
}

function computeCategory() {
  const r = state.risk;
  const criteria = [
    r.supplierCriticality,
    r.performanceImpact,
    r.singleSourceRisk,
    r.deliveryRisk,
    r.qualityRisk,
    r.safetyImpact,
  ].map(v => v ? Number(v) : 0);

  const anyHigh = criteria.some(v => v === 3);
  const medOrHighCount = criteria.filter(v => v >= 2).length;
  return (anyHigh || medOrHighCount >= 3) ? "CRITICAL" : "STANDARD";
}

function stepIsInFlow(stepKey) {
  if (["risk", "qualification", "contracting", "qa_gate"].includes(stepKey)) {
    return !state.scope.existingApproval;
  }
  return true;
}

function visibleSteps() {
  return STEP_ORDER.filter(stepIsInFlow);
}

function nextStep(stepKey) {
  const order = visibleSteps();
  const idx = order.indexOf(stepKey);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : "summary";
}

function prevStep(stepKey) {
  const order = visibleSteps();
  const idx = order.indexOf(stepKey);
  return idx > 0 ? order[idx - 1] : "intake";
}

function setStep(stepKey) {
  if (!stepIsInFlow(stepKey)) stepKey = nextStep(stepKey);
  currentStep = stepKey;
  render();
}

/* ---------- Validation ---------- */
function validate(stepKey) {
  const missing = [];
  const req = (cond, label) => { if (!cond) missing.push(label); };

  if (stepKey === "intake") {
    req(state.meta.owner.trim().length > 0, "Case owner");
    req(state.meta.site.trim().length > 0, "Manufacturing site");
    req(!!state.intake.trigger, "Trigger");
    req(!!state.intake.itemType, "Item type");
    req(state.intake.description.trim().length > 0, "Description");
    req(state.intake.intendedUse.trim().length > 0, "Intended use");
    req(!!state.intake.neededBy, "Needed-by date");
    if (state.intake.custom) req(state.intake.specsRef.trim().length > 0, "Spec/Drawing reference (custom item)");
  }

  if (stepKey === "supplier") {
    const s = state.supplier;
    req(s.supplierName.trim().length > 0, "Supplier name");
    req(s.legalEntity.trim().length > 0, "Supplier legal entity");
    req(s.manufacturingSite.trim().length > 0, "Manufacturing site");
    req(s.primaryContact.trim().length > 0, "Primary contact");
    req(s.email.trim().length > 0, "Contact email");
    const hasCert = s.certifications.iso9001 || s.certifications.iso13485 || (s.certifications.other || "").trim().length > 0;
    req(hasCert || (s.screeningNotes || "").trim().length > 0, "Certification(s) OR screening notes");
  }

  if (stepKey === "scope") {
    const sc = state.scope;
    if (sc.existingApproval) {
      req(sc.exactMatch === true, "Exact scope match must be YES to use existing approval");
      req(sc.approvalEvidenceRef.trim().length > 0, "Evidence reference for existing approval");
    } else {
      req(sc.scopeNotes.trim().length > 0, "Scope notes (what is new/changed)");
    }
  }

  if (stepKey === "risk") {
    const r = state.risk;
    req(!!r.supplierCriticality, "Supplier criticality score");
    req(!!r.performanceImpact, "Performance impact score");
    req(!!r.singleSourceRisk, "Single-source risk score");
    req(!!r.deliveryRisk, "Delivery risk score");
    req(!!r.qualityRisk, "Quality risk score");
    req(!!r.safetyImpact, "Safety impact score");
    req(r.rationale.trim().length > 0, "Risk rationale");
  }

  if (stepKey === "qualification") {
    const q = state.qualification;
    req(!!q.path, "Qualification path");
    req(Object.values(q.methods).some(Boolean), "At least one qualification method");
    if (q.auditRequired) req(q.auditReason.trim().length > 0, "Audit reason");
    req(q.evidenceRefs.trim().length > 0, "Evidence references");
    req(q.risksAndMitigations.trim().length > 0, "Risks & mitigations");
    req(q.conclusion.trim().length > 0, "Conclusion");
  }

  if (stepKey === "contracting") {
    const c = state.contracting;
    if (c.qaAgreementRequired) req(c.qaAgreementStatus === "Executed", "Quality agreement must be Executed (Critical)");
    req(!!c.contractStatus, "Commercial contract status");
    req(c.docRefs.trim().length > 0, "Document references");
  }

  if (stepKey === "qa_gate") {
    const q = state.qa;
    req(q.approved === true, "QA approval must be granted");
    req(q.approver.trim().length > 0, "QA approver");
    req(q.approvalRef.trim().length > 0, "Approval reference");
  }

  if (stepKey === "buy") {
    const b = state.buying;
    req(b.poNeeded === true, "Confirm PO needed");
    req(b.erpSupplierId.trim().length > 0, "ERP Supplier ID");
    req(b.partNumberOrServiceCode.trim().length > 0, "Part number / service code");
    req(b.revision.trim().length > 0, "Revision/version");
    req(b.specRefOnPO.trim().length > 0, "Spec reference on PO");
    req(b.shipTo.trim().length > 0, "Ship-to location");
    req(b.dqc.legalEntityOk, "DQC: Legal entity matches");
    req(b.dqc.siteOk, "DQC: Site matches");
    req(b.dqc.scopeOk, "DQC: Scope matches approval");
    req(b.dqc.revisionOk, "DQC: Revision/spec matches");
    req(b.dqc.qaClausesOk, "DQC: QA clauses referenced");
  }

  if (stepKey === "receive") {
    const r = state.receiving;
    req(!!r.receiptDate, "Receipt date");
    req(r.lotOrSerial.trim().length > 0, "Lot/Serial");
    req(!!r.inspectionLevel, "Inspection level");
    req(!!r.disposition, "Disposition");
    if (r.ncrRaised) req(r.ncrRef.trim().length > 0, "NCR reference");
  }

  if (stepKey === "monitor") {
    const m = state.monitoring;
    req(Object.values(m.kpis).some(Boolean), "At least one KPI selected");
    req(!!m.cadence, "Monitoring cadence");
    req(!!m.lastReviewDate, "Last review date");
    if (m.issuesObserved) req(m.issueSummary.trim().length > 0, "Issue summary");
  }

  if (stepKey === "fix") {
    const fx = state.fix;
    req(!!fx.severity, "Severity");
    if (fx.severity !== "None") {
      req(fx.containment.trim().length > 0, "Containment action");
      req(fx.correctiveActions.trim().length > 0, "Corrective actions");
      if (fx.capaRequired) req(fx.capaRef.trim().length > 0, "CAPA reference");
      if (fx.reevalTriggered) req(fx.reevalReason.trim().length > 0, "Re-evaluation reason");
      req(!!fx.outcome, "Outcome");
    }
  }

  return missing;
}

/* ---------- Derived logic ---------- */
function recomputeDerived() {
  if (!state.scope.existingApproval) {
    const cat = computeCategory();
    state.risk.category = cat;
    state.qualification.path = cat === "CRITICAL" ? "FULL" : "LIGHT";
    state.contracting.qaAgreementRequired = (cat === "CRITICAL");

    const auditAuto = (cat === "CRITICAL") && (state.intake.custom || state.intake.safetyCritical || state.intake.patientContacting);
    if (state.qualification.auditRequired === false && auditAuto) state.qualification.auditRequired = true;
  } else {
    state.risk.category = "";
    state.qualification.path = "";
    state.contracting.qaAgreementRequired = false;
  }
}

function downloadJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `srm_case_${state.meta.caseId}_${nowStamp()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}


/* ---------- Minimal PDF generator (text-only, no dependencies) ---------- */
function pdfEscape(s) {
  return String(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLines(text, maxChars) {
  const out = [];
  const paragraphs = String(text || "").split(/\r?\n/);
  for (const p of paragraphs) {
    const words = p.split(/\s+/).filter(Boolean);
    if (words.length === 0) { out.push(""); continue; }
    let line = "";
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (next.length > maxChars) {
        if (line) out.push(line);
        line = w;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function buildPdfFromLines(pagesLines) {
  const enc = new TextEncoder();
  const parts = [];
  let length = 0;

  function push(str) {
    const bytes = enc.encode(str);
    parts.push(bytes);
    length += bytes.length;
  }

  const nPages = pagesLines.length;
  const fontObjId = 3;
  const firstPageObjId = 4;

  const pageObjIds = [];
  const contentObjIds = [];
  let objId = firstPageObjId;
  for (let i = 0; i < nPages; i++) {
    pageObjIds.push(objId++);
    contentObjIds.push(objId++);
  }

  const pageContents = pagesLines.map(lines => {
    const fontSize = 10;
    const leading = 12;
    const startX = 50;
    const startY = 800;
    let stream = "BT\n";
    stream += `/F1 ${fontSize} Tf\n`;
    stream += `${leading} TL\n`;
    stream += `${startX} ${startY} Td\n`;
    for (const line of lines) {
      stream += `(${pdfEscape(line)}) Tj\nT*\n`;
    }
    stream += "ET\n";
    return stream;
  });

  // Header
  push("%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n");

  const xref = [];
  xref[0] = 0;
  let offset = length;

  function emitObj(id, body) {
    xref[id] = offset;
    const str = `${id} 0 obj\n${body}\nendobj\n`;
    push(str);
    offset = length;
  }

  // 1 Catalog
  emitObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
  // 2 Pages
  const kids = pageObjIds.map(id => `${id} 0 R`).join(" ");
  emitObj(2, `<< /Type /Pages /Kids [ ${kids} ] /Count ${nPages} >>`);
  // 3 Font
  emitObj(3, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);

  // Content + Page objects
  for (let i = 0; i < nPages; i++) {
    const pageId = pageObjIds[i];
    const contentId = contentObjIds[i];
    const stream = pageContents[i];
    const streamBytes = enc.encode(stream);
    emitObj(contentId, `<< /Length ${streamBytes.length} >>\nstream\n${stream}endstream`);
    emitObj(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontObjId} 0 R >> >> /Contents ${contentId} 0 R >>`);
  }

  // xref table
  const xrefStart = length;
  push("xref\n");
  const size = Math.max(...xref.map((v,i)=>i)) + 1;
  push(`0 ${size}\n`);
  push("0000000000 65535 f \n");
  for (let i = 1; i < size; i++) {
    const off = xref[i] || 0;
    push(String(off).padStart(10, "0") + " 00000 n \n");
  }
  push(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let pos = 0;
  for (const b of parts) {
    out.set(b, pos);
    pos += b.length;
  }
  return new Blob([out], { type: "application/pdf" });
}

function stateToPdfPages() {
  const lines = [];
  const add = (s="") => lines.push(String(s));
  const addH = (s) => { add(s); add("-".repeat(Math.min(90, s.length))); };

  const cat = state.scope.existingApproval ? "EXISTING APPROVAL (exact match)" : (state.risk.category || computeCategory());

  addH("SRM / Sourcing Case Record");
  add(`Case ID: ${state.meta.caseId}`);
  add(`Created: ${state.meta.created}`);
  add(`Owner: ${state.meta.owner}`);
  add(`Manufacturing site: ${state.meta.site}`);
  add(`Category: ${cat}`);
  add("");

  addH(`${STEP_META.intake.title} (${STEP_META.intake.clause})`);
  add(`Trigger: ${state.intake.trigger}`);
  add(`Item type: ${state.intake.itemType}`);
  add(`Needed-by: ${state.intake.neededBy}`);
  add(`Custom/built-to-print: ${state.intake.custom ? "Yes" : "No"}`);
  add(`Patient-contacting: ${state.intake.patientContacting ? "Yes" : "No"}`);
  add(`Safety-critical: ${state.intake.safetyCritical ? "Yes" : "No"}`);
  if (state.intake.custom) add(`Spec/Drawing ref: ${state.intake.specsRef}`);
  add("Description:");
  wrapLines(state.intake.description, 95).forEach(add);
  add("Intended use:");
  wrapLines(state.intake.intendedUse, 95).forEach(add);
  add("");

  addH(`${STEP_META.supplier.title} (${STEP_META.supplier.clause})`);
  add(`Supplier name: ${state.supplier.supplierName}`);
  add(`Legal entity: ${state.supplier.legalEntity}`);
  add(`Manufacturing site: ${state.supplier.manufacturingSite}`);
  add(`Primary contact: ${state.supplier.primaryContact}`);
  add(`Email: ${state.supplier.email}`);
  const certs = [];
  if (state.supplier.certifications.iso9001) certs.push("ISO 9001");
  if (state.supplier.certifications.iso13485) certs.push("ISO 13485");
  if ((state.supplier.certifications.other || "").trim()) certs.push(state.supplier.certifications.other.trim());
  add(`Certifications: ${certs.length ? certs.join(", ") : "None listed"}`);
  if ((state.supplier.screeningNotes || "").trim()) {
    add("Screening notes:");
    wrapLines(state.supplier.screeningNotes, 95).forEach(add);
  }
  if ((state.supplier.alternatesKnown || "").trim()) add(`Known alternates: ${state.supplier.alternatesKnown}`);
  add("");

  addH(`${STEP_META.scope.title} (${STEP_META.scope.clause})`);
  add(`Existing approval used: ${state.scope.existingApproval ? "Yes" : "No"}`);
  add(`Exact match confirmed: ${state.scope.exactMatch ? "Yes" : "No"}`);
  if (state.scope.existingApproval) {
    add(`Evidence ref: ${state.scope.approvalEvidenceRef}`);
  } else {
    add("Scope notes:");
    wrapLines(state.scope.scopeNotes, 95).forEach(add);
  }
  add("");

  if (!state.scope.existingApproval) {
    addH(`${STEP_META.risk.title} (${STEP_META.risk.clause})`);
    add(`Supplier criticality: ${state.risk.supplierCriticality}`);
    add(`Performance impact: ${state.risk.performanceImpact}`);
    add(`Single-source risk: ${state.risk.singleSourceRisk}`);
    add(`Delivery risk: ${state.risk.deliveryRisk}`);
    add(`Quality risk: ${state.risk.qualityRisk}`);
    add(`Safety impact: ${state.risk.safetyImpact}`);
    add(`Category result: ${state.risk.category || computeCategory()}`);
    add("Rationale:");
    wrapLines(state.risk.rationale, 95).forEach(add);
    add("");

    addH(`${STEP_META.qualification.title} (${STEP_META.qualification.clause})`);
    add(`Qualification path: ${state.qualification.path}`);
    const methods = Object.entries(state.qualification.methods).filter(([,v])=>v).map(([k])=>k);
    add(`Methods: ${methods.length ? methods.join(", ") : "—"}`);
    add(`Audit required: ${state.qualification.auditRequired ? "Yes" : "No"}`);
    if (state.qualification.auditRequired) {
      add("Audit reason:");
      wrapLines(state.qualification.auditReason, 95).forEach(add);
    }
    add("Evidence refs:");
    wrapLines(state.qualification.evidenceRefs, 95).forEach(add);
    add("Risks & mitigations:");
    wrapLines(state.qualification.risksAndMitigations, 95).forEach(add);
    add("Conclusion:");
    wrapLines(state.qualification.conclusion, 95).forEach(add);
    add("");

    addH(`${STEP_META.contracting.title} (${STEP_META.contracting.clause})`);
    add(`QA agreement required: ${state.contracting.qaAgreementRequired ? "Yes" : "No"}`);
    add(`QA agreement status: ${state.contracting.qaAgreementStatus || "—"}`);
    add(`Commercial contract status: ${state.contracting.contractStatus || "—"}`);
    add("Document refs:");
    wrapLines(state.contracting.docRefs, 95).forEach(add);
    add("");

    addH(`${STEP_META.qa_gate.title} (${STEP_META.qa_gate.clause})`);
    add(`QA approved: ${state.qa.approved ? "Yes" : "No"}`);
    add(`Approver: ${state.qa.approver}`);
    add(`Approval ref: ${state.qa.approvalRef}`);
    if ((state.qa.conditions || "").trim()) {
      add("Conditions:");
      wrapLines(state.qa.conditions, 95).forEach(add);
    }
    add("");
  } else {
    addH("Risk/Qualification/Contract/QA Gate");
    add("Bypassed due to existing approval + exact match. PO Data-Quality gate still required.");
    add("");
  }

  addH(`${STEP_META.buy.title} (${STEP_META.buy.clause})`);
  add(`ERP Supplier ID: ${state.buying.erpSupplierId}`);
  add(`PO number: ${state.buying.poNumber || "—"}`);
  add(`Part/service code: ${state.buying.partNumberOrServiceCode}`);
  add(`Revision/version: ${state.buying.revision}`);
  add(`Spec ref on PO: ${state.buying.specRefOnPO}`);
  add(`Ship-to: ${state.buying.shipTo}`);
  add(`Incoterms: ${state.buying.incoterms || "—"}`);
  add("PO Data-Quality (must all pass):");
  add(` - Legal entity matches: ${state.buying.dqc.legalEntityOk ? "Yes" : "No"}`);
  add(` - Site matches: ${state.buying.dqc.siteOk ? "Yes" : "No"}`);
  add(` - Scope matches approval: ${state.buying.dqc.scopeOk ? "Yes" : "No"}`);
  add(` - Revision/spec matches: ${state.buying.dqc.revisionOk ? "Yes" : "No"}`);
  add(` - QA clauses referenced: ${state.buying.dqc.qaClausesOk ? "Yes" : "No"}`);
  add("");

  addH(`${STEP_META.receive.title} (${STEP_META.receive.clause})`);
  add(`Receipt date: ${state.receiving.receiptDate}`);
  add(`Lot/Serial: ${state.receiving.lotOrSerial}`);
  add(`Inspection level: ${state.receiving.inspectionLevel}`);
  add(`Disposition: ${state.receiving.disposition}`);
  add(`NCR raised: ${state.receiving.ncrRaised ? "Yes" : "No"}`);
  if (state.receiving.ncrRaised) add(`NCR ref: ${state.receiving.ncrRef}`);
  if ((state.receiving.notes || "").trim()) {
    add("Notes:");
    wrapLines(state.receiving.notes, 95).forEach(add);
  }
  add("");

  addH(`${STEP_META.monitor.title} (${STEP_META.monitor.clause})`);
  const kpis = Object.entries(state.monitoring.kpis).filter(([,v])=>v).map(([k])=>k);
  add(`KPIs tracked: ${kpis.length ? kpis.join(", ") : "—"}`);
  add(`Cadence: ${state.monitoring.cadence}`);
  add(`Last review date: ${state.monitoring.lastReviewDate}`);
  add(`Issues observed: ${state.monitoring.issuesObserved ? "Yes" : "No"}`);
  if (state.monitoring.issuesObserved) {
    add("Issue summary:");
    wrapLines(state.monitoring.issueSummary, 95).forEach(add);
  }
  add("");

  addH(`${STEP_META.fix.title} (${STEP_META.fix.clause})`);
  add(`Severity: ${state.fix.severity}`);
  add(`CAPA required: ${state.fix.capaRequired ? "Yes" : "No"}`);
  if (state.fix.capaRequired) add(`CAPA ref: ${state.fix.capaRef}`);
  add(`Re-evaluation triggered: ${state.fix.reevalTriggered ? "Yes" : "No"}`);
  if (state.fix.reevalTriggered) {
    add("Re-evaluation reason:");
    wrapLines(state.fix.reevalReason, 95).forEach(add);
  }
  if ((state.fix.containment || "").trim()) {
    add("Containment:");
    wrapLines(state.fix.containment, 95).forEach(add);
  }
  if ((state.fix.correctiveActions || "").trim()) {
    add("Corrective actions:");
    wrapLines(state.fix.correctiveActions, 95).forEach(add);
  }
  add(`Outcome: ${state.fix.outcome || "—"}`);

  const maxLinesPerPage = 60;
  const pages = [];
  for (let i = 0; i < lines.length; i += maxLinesPerPage) {
    pages.push(lines.slice(i, i + maxLinesPerPage));
  }
  return pages;
}

function downloadPdf() {
  const pagesLines = stateToPdfPages();
  const blob = buildPdfFromLines(pagesLines);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `srm_case_${state.meta.caseId}_${nowStamp()}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- Render helpers ---------- */
function chip(text, klass="") {
  return `<span class="chip ${klass}">${escapeHtml(text)}</span>`;
}

function field(label, required, innerHtml) {
  return `
    <div>
      <div class="labelRow">
        <div class="label">${escapeHtml(label)}</div>
        ${required ? `<span class="required">Required</span>` : ``}
      </div>
      <div style="margin-top:8px;">${innerHtml}</div>
    </div>
  `;
}

function inputText(path, value, type="text", placeholder="") {
  return `<input type="${type}" data-path="${path}" value="${escapeAttr(value || "")}" placeholder="${escapeAttr(placeholder)}" />`;
}

function textarea(path, value, placeholder="") {
  return `<textarea data-path="${path}" placeholder="${escapeAttr(placeholder)}">${escapeHtml(value || "")}</textarea>`;
}

function select(path, value, options) {
  const opts = ['<option value="">Select…</option>']
    .concat(options.map(o => `<option ${o===value ? "selected" : ""}>${escapeHtml(o)}</option>`))
    .join("");
  return `<select data-path="${path}">${opts}</select>`;
}

function checkbox(path, checked, title, desc="") {
  return `
    <label class="check">
      <input type="checkbox" data-path="${path}" ${checked ? "checked" : ""} />
      <div>
        <div class="check__t">${escapeHtml(title)}</div>
        ${desc ? `<div class="check__d">${escapeHtml(desc)}</div>` : ``}
      </div>
    </label>
  `;
}

function scoreSelect(path, label, value) {
  const btn = (n, txt) => `<button class="scoreBtn ${String(n)===String(value) ? "scoreBtn--active" : ""}" type="button" data-score-path="${path}" data-score="${n}">${n} — ${txt}</button>`;
  return `
    <div class="scoreRow">
      <div class="labelRow"><div class="label">${escapeHtml(label)}</div><span class="required">Required</span></div>
      <div class="scoreBtns">
        ${btn(1, "Low")}
        ${btn(2, "Medium")}
        ${btn(3, "High")}
      </div>
    </div>
  `;
}

function section(title, subtitle, chipsHtml, bodyHtml) {
  return `
    <div class="section">
      <div class="section__head">
        <div>
          <div class="section__title">${escapeHtml(title)}</div>
          <div class="section__sub">${subtitle}</div>
        </div>
        <div class="chips">${chipsHtml}</div>
      </div>
      <div class="section__body">${bodyHtml}</div>
    </div>
  `;
}

function escapeHtml(s) {
  return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
function escapeAttr(s) {
  return escapeHtml(s).replaceAll("'","&#39;");
}

/* ---------- Step renderers ---------- */
function renderStep(stepKey) {
  const m = STEP_META[stepKey];
  const subtitle = `${m.clause} • ${m.system}`;

  if (stepKey === "intake") {
    const b = [];
    b.push(`<div class="grid2">`);
    b.push(field("Case owner", true, inputText("meta.owner", state.meta.owner)));
    b.push(field("Manufacturing site", true, inputText("meta.site", state.meta.site)));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Trigger", true, select("intake.trigger", state.intake.trigger, [
      "New part/service needed",
      "Change to existing supply",
      "Ramp / capacity increase",
      "Cost / continuity initiative",
      "Supplier performance issue",
    ])));
    b.push(field("Item type", true, select("intake.itemType", state.intake.itemType, [
      "Purchased product (material/component)",
      "Purchased service",
    ])));
    b.push(`</div>`);

    b.push(field("Description", true, textarea("intake.description", state.intake.description)));
    b.push(field("Intended use", true, textarea("intake.intendedUse", state.intake.intendedUse)));

    b.push(`<div class="grid3">`);
    b.push(checkbox("intake.custom", state.intake.custom, "Custom / built-to-print"));
    b.push(checkbox("intake.patientContacting", state.intake.patientContacting, "Patient-contacting"));
    b.push(checkbox("intake.safetyCritical", state.intake.safetyCritical, "Safety-critical"));
    b.push(`</div>`);

    if (state.intake.custom) {
      b.push(field("Spec/Drawing reference", true, inputText("intake.specsRef", state.intake.specsRef, "text", "Doc ID + revision")));
    }

    b.push(field("Needed-by date", true, `<input type="date" data-path="intake.neededBy" value="${escapeAttr(state.intake.neededBy || "")}" />`));

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip("Capture minimum needed","ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "supplier") {
    const s = state.supplier;
    const b = [];
    b.push(`<div class="grid2">`);
    b.push(field("Supplier name", true, inputText("supplier.supplierName", s.supplierName)));
    b.push(field("Legal entity (exact)", true, inputText("supplier.legalEntity", s.legalEntity)));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Manufacturing site", true, inputText("supplier.manufacturingSite", s.manufacturingSite, "text", "City/address")));
    b.push(field("Known alternates", false, inputText("supplier.alternatesKnown", s.alternatesKnown, "text", "Optional")));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Primary contact", true, inputText("supplier.primaryContact", s.primaryContact)));
    b.push(field("Contact email", true, inputText("supplier.email", s.email, "email", "name@company.com")));
    b.push(`</div>`);

    b.push(`<div class="grid3">`);
    b.push(checkbox("supplier.certifications.iso9001", s.certifications.iso9001, "ISO 9001"));
    b.push(checkbox("supplier.certifications.iso13485", s.certifications.iso13485, "ISO 13485"));
    b.push(field("Other certs", false, inputText("supplier.certifications.other", s.certifications.other, "text", "Optional")));
    b.push(`</div>`);

    b.push(field("Screening notes / red flags", false, textarea("supplier.screeningNotes", s.screeningNotes, "If no certs, explain rationale.")));

    const chipsHtml = chip("💳 ERP","sys") + chip("🏭 MES","sys") + chip(m.clause) + chip("Reject bad suppliers early","ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "scope") {
    const sc = state.scope;
    const b = [];
    b.push(`<div class="grid2">`);
    b.push(checkbox("scope.existingApproval", sc.existingApproval, "Supplier already approved for this exact scope", "Only if same part/service, spec & revision, and manufacturing site."));
    b.push(checkbox("scope.exactMatch", sc.exactMatch, "Confirmed: exact match", "Same scope/item/revision/site/criticality."));
    b.push(`</div>`);

    if (sc.existingApproval) {
      b.push(field("Evidence reference (approval record ID)", true, inputText("scope.approvalEvidenceRef", sc.approvalEvidenceRef, "text", "Link/ID")));
      b.push(`<div class="alert alert--ok">IF–THEN: Existing approval + exact match skips Risk/Qualification/Contract/QA Approval. PO Data-Quality gate still applies.</div>`);
    } else {
      b.push(field("Scope notes (what is new/changed)", true, textarea("scope.scopeNotes", sc.scopeNotes)));
      b.push(`<div class="alert alert--warn">IF–THEN: If scope is new/changed, perform risk-based qualification before buying.</div>`);
    }

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip("Bypass only when exact match","ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "risk") {
    const r = state.risk;
    const cat = state.risk.category || computeCategory();

    const b = [];
    b.push(`<div class="grid2">`);
    b.push(scoreSelect("risk.supplierCriticality", "Supplier criticality", r.supplierCriticality));
    b.push(scoreSelect("risk.performanceImpact", "Performance impact", r.performanceImpact));
    b.push(scoreSelect("risk.singleSourceRisk", "Single-source risk", r.singleSourceRisk));
    b.push(scoreSelect("risk.deliveryRisk", "Delivery risk", r.deliveryRisk));
    b.push(scoreSelect("risk.qualityRisk", "Quality risk", r.qualityRisk));
    b.push(scoreSelect("risk.safetyImpact", "Safety impact", r.safetyImpact));
    b.push(`</div>`);

    b.push(field("Risk rationale", true, textarea("risk.rationale", r.rationale)));

    b.push(`<div class="alert ${cat==="CRITICAL" ? "alert--danger" : "alert--ok"}">
      Decision: Category = <b>${cat}</b>. ${cat==="CRITICAL" ? "Full qualification and executed QA agreement required." : "Light qualification permitted."}
    </div>`);

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip(`Category: ${cat}`, cat==="CRITICAL" ? "danger" : "ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "qualification") {
    const q = state.qualification;
    const cat = state.risk.category || computeCategory();
    const path = cat === "CRITICAL" ? "FULL" : "LIGHT";

    const b = [];
    b.push(`<div class="alert alert--ok">Execution model: Sourcing executes evidence gathering; Engineering provides technical guidance; QA validates quality inputs and performs audits when required.</div>`);

    b.push(field("Qualification path", true, `<input type="text" value="${escapeAttr(path)}" disabled />`));

    b.push(`<div class="grid2">`);
    b.push(checkbox("qualification.methods.certReview", q.methods.certReview, "Certification review"));
    b.push(checkbox("qualification.methods.techCapability", q.methods.techCapability, "Technical capability assessment"));
    b.push(checkbox("qualification.methods.sampleTest", q.methods.sampleTest, "Sample testing / validation"));
    b.push(checkbox("qualification.methods.trialOrder", q.methods.trialOrder, "Trial order w/ enhanced verification"));
    b.push(checkbox("qualification.methods.customerRefs", q.methods.customerRefs, "Customer references"));
    b.push(checkbox("qualification.methods.audit", q.methods.audit, "Supplier audit"));
    b.push(`</div>`);

    b.push(checkbox("qualification.auditRequired", q.auditRequired, "Audit is required", "Auto-suggested for high-risk + custom/safety/patient-contacting."));

    if (q.auditRequired) {
      b.push(field("Audit reason", true, textarea("qualification.auditReason", q.auditReason)));
    }

    b.push(field("Evidence references", true, textarea("qualification.evidenceRefs", q.evidenceRefs, "Doc IDs/links: certs, test reports, audit report ID, trial results…")));
    b.push(field("Risks & mitigations", true, textarea("qualification.risksAndMitigations", q.risksAndMitigations)));
    b.push(field("Conclusion", true, textarea("qualification.conclusion", q.conclusion)));

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip(`Path: ${path}`, cat==="CRITICAL" ? "danger" : "ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "contracting") {
    const c = state.contracting;
    const reqQA = c.qaAgreementRequired;

    const b = [];
    b.push(`<div class="alert alert--warn">Speed rule: run contracting in parallel with qualification. For CRITICAL suppliers, QA agreement must be executed before QA approval.</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Commercial contract status", true, select("contracting.contractStatus", c.contractStatus, ["Drafting","Under review","Executed"])));
    b.push(field("Quality agreement status", reqQA, select("contracting.qaAgreementStatus", c.qaAgreementStatus, ["Not needed","Drafting","Under review","Executed"])));
    b.push(`</div>`);

    b.push(field("Document references", true, textarea("contracting.docRefs", c.docRefs, "Agreement ID, contract ID, repository links")));

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip(reqQA ? "QA agreement required" : "Risk-based", reqQA ? "danger" : "ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "qa_gate") {
    const q = state.qa;
    const b = [];
    b.push(`<div class="alert alert--danger">Hard gate: No QA approval = no buying.</div>`);
    b.push(checkbox("qa.approved", q.approved, "QA approval granted"));

    b.push(`<div class="grid2">`);
    b.push(field("QA approver", true, inputText("qa.approver", q.approver)));
    b.push(field("Approval reference", true, inputText("qa.approvalRef", q.approvalRef, "text", "Supplier approval ID/record")));
    b.push(`</div>`);

    b.push(field("Approval conditions", false, textarea("qa.conditions", q.conditions)));

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip("Hard gate","danger");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "buy") {
    const b0 = state.buying;
    const pass = Object.values(b0.dqc).every(Boolean);
    const b = [];

    b.push(checkbox("buying.poNeeded", b0.poNeeded, "PO required (confirm)"));

    b.push(`<div class="grid2">`);
    b.push(field("ERP Supplier ID", true, inputText("buying.erpSupplierId", b0.erpSupplierId)));
    b.push(field("PO number", false, inputText("buying.poNumber", b0.poNumber, "text", "Optional at draft")));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Part number / service code", true, inputText("buying.partNumberOrServiceCode", b0.partNumberOrServiceCode)));
    b.push(field("Revision / version", true, inputText("buying.revision", b0.revision)));
    b.push(`</div>`);

    b.push(field("Spec reference on PO", true, inputText("buying.specRefOnPO", b0.specRefOnPO, "text", "Doc ID/link/attachment ref")));

    b.push(`<div class="grid2">`);
    b.push(field("Ship-to", true, inputText("buying.shipTo", b0.shipTo)));
    b.push(field("Incoterms", false, inputText("buying.incoterms", b0.incoterms, "text", "Optional")));
    b.push(`</div>`);

    b.push(`<div class="alert ${pass ? "alert--ok" : "alert--warn"}"><b>PO Data-Quality Check</b> (must all pass). Status: <b>${pass ? "PASS" : "INCOMPLETE"}</b></div>`);

    b.push(`<div class="grid2">`);
    b.push(checkbox("buying.dqc.legalEntityOk", b0.dqc.legalEntityOk, "DQC: Legal entity matches"));
    b.push(checkbox("buying.dqc.siteOk", b0.dqc.siteOk, "DQC: Manufacturing site matches"));
    b.push(checkbox("buying.dqc.scopeOk", b0.dqc.scopeOk, "DQC: Scope matches approval"));
    b.push(checkbox("buying.dqc.revisionOk", b0.dqc.revisionOk, "DQC: Revision/spec matches"));
    b.push(checkbox("buying.dqc.qaClausesOk", b0.dqc.qaClausesOk, "DQC: QA clauses referenced"));
    b.push(`</div>`);

    const chipsHtml = chip("💳 ERP","sys") + chip(m.clause) + chip("PO data-quality gate","warn");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "receive") {
    const r = state.receiving;
    const b = [];

    b.push(`<div class="grid3">`);
    b.push(field("Receipt date", true, `<input type="date" data-path="receiving.receiptDate" value="${escapeAttr(r.receiptDate || "")}" />`));
    b.push(field("Lot/Serial", true, inputText("receiving.lotOrSerial", r.lotOrSerial)));
    b.push(field("Inspection level", true, select("receiving.inspectionLevel", r.inspectionLevel, ["Normal","Enhanced","100% inspection","Test/validation required"])));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Disposition", true, select("receiving.disposition", r.disposition, ["Accepted","Rejected","Accepted with deviation"])));
    b.push(checkbox("receiving.ncrRaised", r.ncrRaised, "NCR raised", "If nonconforming, capture NCR reference."));
    b.push(`</div>`);

    if (r.ncrRaised) {
      b.push(field("NCR reference", true, inputText("receiving.ncrRef", r.ncrRef, "text", "NCR ID")));
    }
    b.push(field("Notes", false, textarea("receiving.notes", r.notes)));

    const chipsHtml = chip("🏭 MES","sys") + chip(m.clause);
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "monitor") {
    const m0 = state.monitoring;
    const b = [];

    b.push(`<div class="alert alert--ok">Default cadence: Critical annual review; Standard biennial review; ad-hoc as needed.</div>`);

    b.push(`<div class="grid2">`);
    b.push(checkbox("monitoring.kpis.otif", m0.kpis.otif, "OTIF"));
    b.push(checkbox("monitoring.kpis.ppm", m0.kpis.ppm, "Quality defects / PPM"));
    b.push(checkbox("monitoring.kpis.responsiveness", m0.kpis.responsiveness, "Responsiveness"));
    b.push(checkbox("monitoring.kpis.changeNotifs", m0.kpis.changeNotifs, "Change notifications tracked"));
    b.push(`</div>`);

    b.push(`<div class="grid2">`);
    b.push(field("Cadence", true, select("monitoring.cadence", m0.cadence, ["Annual (Critical)","Biennial (Standard)","Ad-hoc only (temporary)"])));
    b.push(field("Last review date", true, `<input type="date" data-path="monitoring.lastReviewDate" value="${escapeAttr(m0.lastReviewDate || "")}" />`));
    b.push(`</div>`);

    b.push(checkbox("monitoring.issuesObserved", m0.issuesObserved, "Issues observed"));
    if (m0.issuesObserved) {
      b.push(field("Issue summary", true, textarea("monitoring.issueSummary", m0.issueSummary)));
    }

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause);
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "fix") {
    const fx = state.fix;
    const needsFix = state.receiving.ncrRaised || state.monitoring.issuesObserved;
    const b = [];

    b.push(`<div class="alert ${needsFix ? "alert--danger" : "alert--ok"}">${needsFix ? "<b>Triggered</b>: NCR and/or monitoring issues were recorded." : "No issues recorded. If issues occur later, update this step with containment/corrective actions/CAPA."}</div>`);

    b.push(`<div class="grid3">`);
    b.push(field("Severity", true, select("fix.severity", fx.severity, ["None","Minor","Major"])));
    b.push(checkbox("fix.capaRequired", fx.capaRequired, "CAPA required"));
    b.push(checkbox("fix.reevalTriggered", fx.reevalTriggered, "Re-evaluation triggered"));
    b.push(`</div>`);

    if (fx.capaRequired) {
      b.push(field("CAPA reference", true, inputText("fix.capaRef", fx.capaRef, "text", "CAPA ID")));
    }

    if (fx.severity && fx.severity !== "None") {
      b.push(field("Containment action", true, textarea("fix.containment", fx.containment)));
      b.push(field("Corrective actions", true, textarea("fix.correctiveActions", fx.correctiveActions)));
      if (fx.reevalTriggered) {
        b.push(field("Re-evaluation reason", true, textarea("fix.reevalReason", fx.reevalReason)));
      }
      b.push(field("Outcome", true, select("fix.outcome", fx.outcome, [
        "Continue monitoring",
        "Increase controls (inspection/audit)",
        "Re-evaluate supplier",
        "Terminate supplier"
      ])));
    }

    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip(needsFix ? "Triggered" : "Not triggered", needsFix ? "danger" : "ok");
    return section(m.title, subtitle, chipsHtml, b.join(""));
  }

  if (stepKey === "summary") {
    const cat = state.scope.existingApproval ? "EXISTING APPROVAL" : (state.risk.category || computeCategory());
    const chipsHtml = chip("🗂️ eQMS","sys") + chip(m.clause) + chip(cat, cat==="CRITICAL" ? "danger" : "ok");

    const b = [];
    b.push(`<div class="grid3">
      <div class="card">
        <div class="card__title">Case ID</div>
        <div style="font-weight:900;">${escapeHtml(state.meta.caseId)}</div>
        <div class="muted" style="margin-top:6px;">Created ${escapeHtml(state.meta.created)}</div>
      </div>
      <div class="card">
        <div class="card__title">Supplier</div>
        <div style="font-weight:900;">${escapeHtml(state.supplier.supplierName || "—")}</div>
        <div class="muted" style="margin-top:6px;">${escapeHtml(state.supplier.legalEntity || "")}</div>
      </div>
      <div class="card">
        <div class="card__title">Needed by</div>
        <div style="font-weight:900;">${escapeHtml(state.intake.neededBy || "—")}</div>
      </div>
    </div>`);

    b.push(`<div class="alert alert--ok"><b>Records</b>: Download the case record as JSON and PDF.</div>`);
    b.push(`<div class="nav" style="justify-content:flex-start; gap:10px;">
      <button class="btn" id="btnDownloadJson" type="button">Download JSON</button>
      <button class="btn btn--ghost" id="btnDownloadPdf" type="button">Download PDF</button>
    </div>`);

    b.push(`<pre>${escapeHtml(JSON.stringify(state, null, 2))}</pre>`);

    return section(m.title, `${m.clause} • ${m.system}`, chipsHtml, b.join(""));
  }

  return section(m.title, subtitle, chip(m.clause), `<div class="muted">Unknown step.</div>`);
}


function updateValidationUI() {
  recomputeDerived();
  saveState();

  const missing = validate(currentStep);
  if (missing.length) {
    el.missingBox.innerHTML = `
      <div class="alert alert--danger">
        <div style="font-weight:900;">Complete required items to continue:</div>
        <ul style="margin:8px 0 0 18px; padding:0;">
          ${missing.map(m => `<li>${escapeHtml(m)}</li>`).join("")}
        </ul>
      </div>
    `;
  } else {
    el.missingBox.innerHTML = ``;
  }

  el.btnNext.disabled = missing.length > 0 || currentStep === "summary";
}

/* ---------- Main render ---------- */
function render() {
  recomputeDerived();
  saveState();

  if (!stepIsInFlow(currentStep)) currentStep = nextStep(currentStep);

  const order = visibleSteps();
  const idx = order.indexOf(currentStep);
  const pct = idx >= 0 ? Math.round(((idx + 1) / order.length) * 100) : 0;
  el.progressBar.style.width = pct + "%";
  el.progressText.textContent = pct + "%";

  const chips = [];
  chips.push(chip(STEP_META[currentStep].clause));
  chips.push(chip(STEP_META[currentStep].system, "sys"));
  if (state.scope.existingApproval) {
    chips.push(chip("Existing approval", "ok"));
  } else {
    const c = state.risk.category || computeCategory();
    chips.push(chip(c || "—", c === "CRITICAL" ? "danger" : "ok"));
  }
  el.contextChips.innerHTML = chips.join("");

  el.stepList.innerHTML = order.map((k, i) => {
    const active = k === currentStep;
    const done = i < idx;
    const klass = active ? "stepItem stepItem--active" : done ? "stepItem stepItem--done" : "stepItem";
    return `
      <div class="${klass}">
        <div class="stepItem__title">${escapeHtml(STEP_META[k].title)}</div>
        <div class="stepItem__meta">${escapeHtml(STEP_META[k].clause)} • ${escapeHtml(STEP_META[k].system)}</div>
      </div>
    `;
  }).join("");

  const missing = validate(currentStep);
  if (missing.length) {
    el.missingBox.innerHTML = `
      <div class="alert alert--danger">
        <div style="font-weight:900;">Complete required items to continue:</div>
        <ul style="margin:8px 0 0 18px; padding:0;">
          ${missing.map(m => `<li>${escapeHtml(m)}</li>`).join("")}
        </ul>
      </div>
    `;
  } else {
    el.missingBox.innerHTML = ``;
  }

  el.stepContent.innerHTML = renderStep(currentStep);

  el.btnBack.disabled = currentStep === "intake";
  el.btnNext.disabled = missing.length > 0 || currentStep === "summary";
  el.btnNext.textContent = (currentStep === "summary") ? "Done" : "Next";

  const btnDl = document.getElementById("btnDownloadJson");
  if (btnDl) btnDl.addEventListener("click", downloadJson, { once: true });
  const btnPdf = document.getElementById("btnDownloadPdf");
  if (btnPdf) btnPdf.addEventListener("click", downloadPdf, { once: true });
}

/* ---------- Events ---------- */
el.btnBack.addEventListener("click", () => setStep(prevStep(currentStep)));
el.btnNext.addEventListener("click", () => {
  const missing = validate(currentStep);
  if (missing.length) return;
  setStep(nextStep(currentStep));
});

el.btnNewCase.addEventListener("click", () => {
  if (!confirm("Reset and start a new case? This clears saved data for this browser.")) return;
  state = defaultData();
  currentStep = "intake";
  saveState();
  render();
});

el.btnCopyJson.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(state, null, 2));
    alert("JSON copied to clipboard.");
  } catch {
    alert("Copy failed. You can still use the Summary step to download JSON.");
  }
});

document.body.addEventListener("input", (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;

  const path = t.getAttribute("data-path");
  if (!path) return;

  // For typing fields: update state + validation only (preserves focus)
  if (t instanceof HTMLInputElement) {
    if (t.type === "text" || t.type === "email") {
      setByPath(path, t.value);
      saveState();
      updateValidationUI();
      return;
    }
    if (t.type === "date") {
      setByPath(path, t.value);
      saveState();
      updateValidationUI();
      return;
    }
  }
  if (t instanceof HTMLTextAreaElement) {
    setByPath(path, t.value);
    saveState();
    updateValidationUI();
    return;
  }
});

document.body.addEventListener("change", (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;

  const path = t.getAttribute("data-path");
  if (!path) return;

  // Checkboxes/selects should re-render because they can change which UI is shown
  if (t instanceof HTMLInputElement && t.type === "checkbox") {
    setByPath(path, t.checked);
    render();
    return;
  }
  if (t instanceof HTMLSelectElement) {
    setByPath(path, t.value);
    render();
    return;
  }
  if (t instanceof HTMLInputElement && t.type === "date") {
    setByPath(path, t.value);
    render();
    return;
  }

  // Fallback
  setByPath(path, (t instanceof HTMLInputElement && t.type === "checkbox") ? t.checked : t.value);
  render();
});

document.body.addEventListener("click", (e) => {
  const t = e.target;
  if (!(t instanceof HTMLElement)) return;
  const sp = t.getAttribute("data-score-path");
  const score = t.getAttribute("data-score");
  if (sp && score) {
    setByPath(sp, score);
    render();
  }
});

function setByPath(path, value) {
  const parts = path.split(".");
  let obj = state;
  for (let i = 0; i < parts.length - 1; i++) {
    obj = obj[parts[i]];
    if (obj == null) return;
  }
  obj[parts[parts.length - 1]] = value;
}

// Initialize
render();
