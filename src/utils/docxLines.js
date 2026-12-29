/** Word documents: turn mammoth's HTML into the same line shape as PDFs (headings become larger lines). */
const HEADING_SIZE = { h1: 1.8, h2: 1.5, h3: 1.3, h4: 1.1, h5: 1.1, h6: 1.1 };
const normLink = (u) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

function textWithLinks(el) {
  let text = el.textContent.replace(/\s+/g, " ").trim();
  if (!text) return { text: "", asTextUrls: [] };
  const asTextUrls = [];
  for (const a of el.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href") || "";
    const val = href.startsWith("mailto:") ? href.slice(7) : href;
    if (/^(https?:|mailto:)/i.test(href) && !text.toLowerCase().includes(normLink(val))) {
      text += ` | ${val}`;
      asTextUrls.push(val);
    }
  }
  return { text, asTextUrls };
}

function isWholeBoldHeading(el, text) {
  if (!text || text.length > 45 || /[.!?@]$/.test(text)) return false;
  const words = text.split(/\s+/).length;
  if (words > 5) return false;
  const boldText = [...el.querySelectorAll("strong, b")]
    .map((b) => b.textContent.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" ");
  return boldText === text && text === text.toUpperCase() && /\p{L}{3}/u.test(text);
}

export function htmlToLines(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), out = [];
  const push = (entry, size = 1, x = 0) => {
    const raw = typeof entry === "string" ? entry : entry.text;
    const asTextUrls = typeof entry === "string" ? [] : entry.asTextUrls;
    const t = raw.replace(/\s+/g, " ").trim();
    if (t) out.push({ t, size, x, ...(asTextUrls?.length ? { asTextUrls } : {}) });
  };
  const walk = (el) => {
    for (const n of el.children) {
      const tag = n.tagName.toLowerCase();
      if (HEADING_SIZE[tag]) { out.push({ t: "", size: 0, x: 0 }); push(textWithLinks(n), HEADING_SIZE[tag]); }
      else if (tag === "ul" || tag === "ol") {
        n.querySelectorAll("li").forEach((li) => {
          const item = textWithLinks(li);
          if (item.text) push({ text: "• " + item.text, asTextUrls: item.asTextUrls }, 1, 1);
        });
      }
      else if (tag === "p") {
        const res = textWithLinks(n);
        if (isWholeBoldHeading(n, res.text)) {
          out.push({ t: "", size: 0, x: 0 });
          push(res, 1.3);
        } else {
          push(res);
        }
      }
      else if (n.children.length) walk(n); // tables, divs: keep reading order
      else push(textWithLinks(n));
    }
  };
  walk(doc.body);
  return out;
}
