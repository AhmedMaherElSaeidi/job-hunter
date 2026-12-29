import {
  additionalKey,
  cleanUrlToken,
  extractEntryLinks,
  findUrlMatches,
  formatCvFilename,
  formatEducationInstitution,
  formatLanguagesLine,
  formatUrlDisplay,
  normalizeUrl,
  parseCertificates,
  prettyDate,
  resolveSectionOrder,
} from "./cvSections.js";
import { CORE_SECTION, LINK_KEYS, LINK_LABELS, resolveCvMargins } from "../constants/cvConstants.js";

// Page: A4. Sizes below are in twips (1/20 pt) and half-points.
const PAGE_W = 11906;
const PAGE_H = 16838;
const FONT = "Arial";
const RTL_RE = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

const esc = (s) =>
  String(s ?? "")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// ---------- content helpers (same rules as the PDF) ----------
/** Contact line under the name: location, phone numbers, emails, then the links (URL or clickable text). */
function collectHeaderItems(personal) {
  const items = [];
  if (personal.location) items.push({ text: personal.location, uri: null });
  for (const phone of personal.phones || []) items.push({ text: phone, uri: null });
  for (const email of personal.emails || []) items.push({ text: email, uri: `mailto:${email}` });
  const seen = new Set();
  for (const key of LINK_KEYS) {
    const url = personal[key];
    if (!url) continue;
    const shown = formatUrlDisplay(url);
    if (seen.has(shown.toLowerCase())) continue;
    seen.add(shown.toLowerCase());
    const display = personal.linkDisplay?.[key];
    const text = display?.asText ? LINK_LABELS[key] : shown;
    items.push({ text, uri: normalizeUrl(url) });
  }
  return items;
}

function prepareEntryLinksAndLines(entry) {
  const { title, links, lines } = extractEntryLinks(entry);
  const tech = Array.isArray(entry.tech) ? entry.tech.filter(Boolean) : [];
  return {
    title,
    provider: entry.provider || "",
    client: entry.client || "",
    tech,
    links,
    lines: lines.map((l) => l.text).filter(Boolean),
  };
}

/** Splits text into plain and URL pieces. */
function splitUrlTokens(text) {
  const tokens = [];
  const src = String(text || "");
  let cursor = 0;
  for (const m of findUrlMatches(src)) {
    const url = cleanUrlToken(m[0]);
    if (m.index > cursor) tokens.push({ text: src.slice(cursor, m.index), uri: null });
    if (url) {
      tokens.push({ text: formatUrlDisplay(url), uri: normalizeUrl(url) });
      const trail = m[0].slice(url.length);
      if (trail) tokens.push({ text: trail, uri: null });
    } else {
      tokens.push({ text: m[0], uri: null });
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < src.length) tokens.push({ text: src.slice(cursor), uri: null });
  return tokens;
}

// ---------- minimal ZIP writer (stored, no compression) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function zip(files) {
  const enc = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  const u16 = (n) => [n & 255, (n >>> 8) & 255];
  const u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  for (const [name, text] of files) {
    const nameB = enc.encode(name);
    const data = enc.encode(text);
    const crc = crc32(data);
    const head = new Uint8Array([
      0x50,
      0x4b,
      0x03,
      0x04,
      ...u16(20),
      ...u16(0x0800),
      ...u16(0),
      ...u16(0),
      ...u16(0x21),
      ...u32(crc),
      ...u32(data.length),
      ...u32(data.length),
      ...u16(nameB.length),
      ...u16(0),
    ]);
    chunks.push(head, nameB, data);
    central.push({ nameB, crc, size: data.length, offset });
    offset += head.length + nameB.length + data.length;
  }
  const cdStart = offset;
  for (const c of central) {
    const rec = new Uint8Array([
      0x50,
      0x4b,
      0x01,
      0x02,
      ...u16(20),
      ...u16(20),
      ...u16(0x0800),
      ...u16(0),
      ...u16(0),
      ...u16(0x21),
      ...u32(c.crc),
      ...u32(c.size),
      ...u32(c.size),
      ...u16(c.nameB.length),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(0),
      ...u32(c.offset),
    ]);
    chunks.push(rec, c.nameB);
    offset += rec.length + c.nameB.length;
  }
  const end = new Uint8Array([
    0x50,
    0x4b,
    0x05,
    0x06,
    ...u16(0),
    ...u16(0),
    ...u16(central.length),
    ...u16(central.length),
    ...u32(offset - cdStart),
    ...u32(cdStart),
    ...u16(0),
  ]);
  chunks.push(end);
  return new Blob(chunks, {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}

// ---------- WordprocessingML helpers ----------
// Word is strict about the order of child elements, so properties are written in schema order.
function createBuilder(contentW) {
  const links = []; // { id, url }
  const linkId = (url) => {
    let l = links.find((x) => x.url === url);
    if (!l) {
      l = { id: `rId${links.length + 10}`, url };
      links.push(l);
    }
    return l.id;
  };

  /** A run. `pt` is the font size in points. */
  const run = (text, { bold = false, pt = 10, uri = null, rtl = false } = {}) => {
    const rPr =
      `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/>` +
      (bold ? "<w:b/><w:bCs/>" : "") +
      (uri ? '<w:color w:val="1155CC"/>' : "") +
      `<w:sz w:val="${Math.round(pt * 2)}"/><w:szCs w:val="${Math.round(pt * 2)}"/>` +
      (uri ? '<w:u w:val="single"/>' : "") +
      (rtl ? "<w:rtl/>" : "");
    const r = `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
    return uri ? `<w:hyperlink r:id="${linkId(uri)}" w:history="1">${r}</w:hyperlink>` : r;
  };
  const tab = (pt = 10) => `<w:r><w:rPr><w:sz w:val="${pt * 2}"/></w:rPr><w:tab/></w:r>`;

  /** A paragraph. `runs` is an array of run XML strings. */
  const para = (
    runs,
    {
      align = "left",
      before = 0,
      after = 0,
      rightTab = false,
      bullet = false,
      border = false,
      keepNext = false,
      rtl = false,
    } = {},
  ) => {
    const pPr =
      (keepNext ? "<w:keepNext/>" : "") +
      (bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : "") +
      (border
        ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="000000"/></w:pBdr>'
        : "") +
      (rightTab ? `<w:tabs><w:tab w:val="right" w:pos="${contentW}"/></w:tabs>` : "") +
      (rtl ? "<w:bidi/>" : "") +
      `<w:spacing w:before="${before}" w:after="${after}" w:line="259" w:lineRule="auto"/>` +
      `<w:jc w:val="${rtl && align === "left" ? "start" : align}"/>`;
    return `<w:p><w:pPr>${pPr}</w:pPr>${runs.join("")}</w:p>`;
  };

  return { run, tab, para, links };
}

/** Splits text into runs, turning URLs into clickable links. */
function richRuns(b, text, opts) {
  return splitUrlTokens(text).map((t) => b.run(t.text, { ...opts, uri: t.uri }));
}

export function buildCvDocxBlob(sections, margins) {
  const { x: mxPt, top: topPt, bottom: botPt } = resolveCvMargins(margins);
  const marginX = Math.round(mxPt * 20);
  const marginTop = Math.round(topPt * 20);
  const marginBot = Math.round(botPt * 20);
  const contentW = PAGE_W - marginX * 2;
  const b = createBuilder(contentW);
  const { run, tab, para } = b;
  const body = [];
  const isRtl = (s) => RTL_RE.test(String(s || ""));
  const push = (x) => body.push(x);

  const heading = (title) =>
    push(
      para([run(title.toUpperCase(), { bold: true, pt: 10.5, rtl: isRtl(title) })], {
        before: 200,
        after: 80,
        border: true,
        keepNext: true,
        rtl: isRtl(title),
      }),
    );

  const bullet = (text, pt = 9.5) => {
    const rtl = isRtl(text);
    push(para(richRuns(b, text, { pt, rtl }), { bullet: true, after: 20, rtl }));
  };

  /** Bold left part, normal right part aligned to the right margin. */
  const leftRight = (left, right, { leftPt = 10.5, rightPt = 9.5 } = {}) => {
    const rtl = isRtl(left);
    const runs = [run(left, { bold: true, pt: leftPt, rtl })];
    if (right) runs.push(tab(rightPt), run(right, { pt: rightPt, rtl }));
    push(para(runs, { before: 80, rightTab: true, keepNext: true, rtl }));
  };

  const subLine = (text) =>
    text && push(para([run(text, { pt: 9.5, rtl: isRtl(text) })], { after: 30, rtl: isRtl(text) }));

  // ----- header
  const p = sections.personal;
  if (p.fullName)
    push(
      para([run(p.fullName, { bold: true, pt: 20, rtl: isRtl(p.fullName) })], {
        align: "center",
        after: 20,
      }),
    );
  if (p.title)
    push(para([run(p.title, { pt: 11, rtl: isRtl(p.title) })], { align: "center", after: 40 }));
  const items = collectHeaderItems(p);
  if (items.length) {
    const runs = [];
    items.forEach((it, i) => {
      if (i) runs.push(run("  |  ", { pt: 9.5 }));
      runs.push(run(it.text, { pt: 9.5, uri: it.uri }));
    });
    push(para(runs, { align: "center", after: 60 }));
  }

  // ----- sections
  const titleOf = (key, fallback) => sections.sectionTitles?.[key]?.trim() || fallback;

  const renderSummary = () => {
    if (!sections.summary.paragraphs?.length) return;
    heading(titleOf(CORE_SECTION.SUMMARY, "Summary"));
    for (const t of sections.summary.paragraphs)
      push(para(richRuns(b, t, { pt: 10, rtl: isRtl(t) }), { after: 60, rtl: isRtl(t) }));
  };

  const renderEntries = (title, list) => {
    if (!list?.length) return;
    heading(title);
    for (const e of list) {
      leftRight(e.jobTitle, e.date || "");
      subLine([e.company, e.location].filter(Boolean).join(" | "));
      for (const n of e.notes || []) bullet(n);
      for (const t of e.bullets || []) bullet(t);
    }
  };

  const renderEducation = () => {
    if (!sections.education.length) return;
    heading(titleOf(CORE_SECTION.EDUCATION, "Education"));
    for (const e of sections.education) {
      leftRight(e.degree, e.date || "");
      subLine([formatEducationInstitution(e), e.location].filter(Boolean).join(" | "));
      if (e.gpa) subLine(`GPA: ${e.gpa}`);
      for (const d of e.details || []) bullet(d);
    }
  };

  const labelLine = (label, content) =>
    push(
      para(
        [
          ...(label ? [run(`${label}: `, { bold: true, pt: 10 })] : []),
          run(content, { pt: 10, rtl: isRtl(content) }),
        ],
        { after: 40, rtl: isRtl(content) },
      ),
    );

  const renderSkills = () => {
    if (!sections.skills.groups?.some((g) => g.items.length)) return;
    heading(titleOf(CORE_SECTION.SKILLS, "Skills"));
    for (const g of sections.skills.groups)
      if (g.items.length) labelLine(g.label, g.items.join(", "));
  };

  const renderAdditional = (s, key) => {
    const secTitle = titleOf(key, s.title);
    if (!Array.isArray(s.fields) && (s.kind === "languages" || (!s.custom && /language/i.test(s.title || "")))) {
      const langLine = formatLanguagesLine(s);
      if (!langLine) return;
      heading(secTitle);
      push(para(richRuns(b, langLine, { pt: 9.5, rtl: isRtl(langLine) }), { after: 40, rtl: isRtl(langLine) }));
    } else if (s.kind === "chips") {
      const groups = (s.groups || []).filter((g) => g.items.length);
      if (!groups.length) return;
      heading(secTitle);
      for (const g of groups) labelLine(g.label, g.items.join(", "));
    } else if (s.kind === "text") {
      if (!s.paragraphs?.length) return;
      heading(secTitle);
      for (const t of s.paragraphs)
        push(para(richRuns(b, t, { pt: 10, rtl: isRtl(t) }), { after: 60, rtl: isRtl(t) }));
    } else if (!Array.isArray(s.fields) && (s.kind === "certificates" || (!s.custom && /certif/i.test(s.title || "")))) {
      const certs = parseCertificates(s);
      if (!certs.length) return;
      heading(secTitle);
      for (const c of certs) {
        const label = [c.name, c.provider].filter(Boolean).join(" | ");
        const rtl = isRtl(label);
        const runs = richRuns(b, label, { pt: 9.5, rtl });
        if (c.issueDate) runs.push(tab(9.5), run(c.issueDate, { pt: 9.5, rtl }));
        push(para(runs, { bullet: true, rightTab: true, after: 20, rtl }));
      }
    } else {
      if (!s.entries?.length) return;
      heading(secTitle);
      for (const e of s.entries) {
        const { title, provider, client, tech, links, lines } = prepareEntryLinksAndLines(e);
        const date = prettyDate(e.date);
        const titleWithClient = [title, client ? `(${client})` : ""].filter(Boolean).join(" ");
        const fullHeading = [titleWithClient, tech.join(", ")].filter(Boolean).join(" \u2014 ");
        if (fullHeading || date) leftRight(fullHeading, date);
        if (provider) subLine(provider);
        if (links.length) {
          const runs = [run("URL: ", { pt: 9.5 })];
          links.forEach((u, i) => {
            if (i) runs.push(run("  |  ", { pt: 9.5 }));
            runs.push(run(formatUrlDisplay(u), { pt: 9.5, uri: normalizeUrl(u) }));
          });
          push(para(runs, { after: 30 }));
        }
        for (const ln of lines) bullet(ln);
      }
    }
  };

  const core = {
    [CORE_SECTION.SUMMARY]: renderSummary,
    [CORE_SECTION.EXPERIENCE]: () => renderEntries(titleOf(CORE_SECTION.EXPERIENCE, "Experience"), sections.experience),
    [CORE_SECTION.INTERNSHIPS]: () => renderEntries(titleOf(CORE_SECTION.INTERNSHIPS, "Internships"), sections.internships),
    [CORE_SECTION.EDUCATION]: renderEducation,
    [CORE_SECTION.SKILLS]: renderSkills,
  };
  const extra = new Map(sections.additional.map((s, i) => [additionalKey(s, i), s]));
  for (const key of sections.order ?? resolveSectionOrder(null, sections.additional)) {
    if (core[key]) core[key]();
    else if (extra.has(key)) renderAdditional(extra.get(key), key);
  }
  if (!body.length) push(para([]));

  const NS =
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const documentXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body.join("")}` +
    `<w:sectPr><w:pgSz w:w="${PAGE_W}" w:h="${PAGE_H}"/><w:pgMar w:top="${marginTop}" w:right="${marginX}" w:bottom="${marginBot}" w:left="${marginX}" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr>` +
    `<w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;

  const numberingXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>` +
    `<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/>` +
    `<w:pPr><w:ind w:left="360" w:hanging="220"/></w:pPr><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${FONT}"/></w:rPr></w:lvl></w:abstractNum>` +
    `<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;

  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const docRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="${REL}/styles" Target="styles.xml"/>` +
    `<Relationship Id="rId2" Type="${REL}/numbering" Target="numbering.xml"/>` +
    b.links
      .map(
        (l) =>
          `<Relationship Id="${l.id}" Type="${REL}/hyperlink" Target="${esc(l.url)}" TargetMode="External"/>`,
      )
      .join("") +
    `</Relationships>`;

  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>` +
    `<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`;

  const rootRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="word/document.xml"/></Relationships>`;

  return zip([
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", rootRels],
    ["word/document.xml", documentXml],
    ["word/styles.xml", stylesXml],
    ["word/numbering.xml", numberingXml],
    ["word/_rels/document.xml.rels", docRels],
  ]);
}

export function cvDocxFilename(sections, originalName = "") {
  return formatCvFilename(sections, originalName, "docx");
}
