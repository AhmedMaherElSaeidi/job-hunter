import { useEffect } from "react";

const SITE = "Huntly";
const INDEX_ROBOTS = "index, follow, max-image-preview:large, max-snippet:-1";

const JOBS_PAGE = {
  canonicalPath: "/jobs",
  title: `${SITE} | CV-driven job search, ranked by your skills`,
  description:
    "Search jobs by continent, country, or remote work and see every posting ranked against your CV. Includes an ATS-friendly CV builder with PDF, Word, and Excel export.",
};

/** Title, description and canonical link of each page, so every route has its own entry in search results. */
const PAGES = {
  "/": JOBS_PAGE,
  "/jobs": JOBS_PAGE,
  "/cv": {
    canonicalPath: "/cv",
    title: `ATS-friendly CV builder, PDF and Word download | ${SITE}`,
    description:
      "Upload or build your CV, edit sections with drag and drop, preview it and download it as PDF or Word. Your skills and job titles are read from it to rank jobs.",
  },
};

const setMeta = (selector, attr, value) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

/** Keeps the document title and the SEO tags in step with the route. */
export function useSeo(pathname) {
  useEffect(() => {
    const page = PAGES[pathname];
    if (!page) {
      document.title = `Page not found | ${SITE}`;
      setMeta('meta[name="robots"]', "content", "noindex, nofollow");
      return;
    }
    const url = `${window.location.origin}${page.canonicalPath}`;
    document.title = page.title;
    setMeta('meta[name="robots"]', "content", INDEX_ROBOTS);
    setMeta('meta[name="description"]', "content", page.description);
    setMeta('link[rel="canonical"]', "href", url);
    setMeta('meta[property="og:title"]', "content", page.title);
    setMeta('meta[property="og:description"]', "content", page.description);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[name="twitter:title"]', "content", page.title);
    setMeta('meta[name="twitter:description"]', "content", page.description);
  }, [pathname]);
}
