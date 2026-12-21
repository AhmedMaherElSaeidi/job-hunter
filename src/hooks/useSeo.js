import { useEffect } from "react";

const SITE = "Huntly";

/** Title, description and canonical link of each page, so every route has its own entry in search results. */
const PAGES = {
  "/jobs": {
    title: `${SITE} | CV-driven job search, ranked by your skills`,
    description:
      "Search LinkedIn jobs by continent, country, remote or visa sponsorship and see every posting ranked against your CV. Free and runs in your browser.",
  },
  "/cv": {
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
    if (!page) return;
    const url = `${window.location.origin}${pathname}`;
    document.title = page.title;
    setMeta('meta[name="description"]', "content", page.description);
    setMeta('link[rel="canonical"]', "href", url);
    setMeta('meta[property="og:title"]', "content", page.title);
    setMeta('meta[property="og:description"]', "content", page.description);
    setMeta('meta[property="og:url"]', "content", url);
    setMeta('meta[name="twitter:title"]', "content", page.title);
    setMeta('meta[name="twitter:description"]', "content", page.description);
  }, [pathname]);
}
