// The guided tour steps (started from the ? button in the settings menu).
//   route   the page the step belongs to; the tour switches to it
//   target  CSS selector of the element(s) to highlight ([data-tour="..."]); omit to center the card
//   drawer  true when the target is inside the settings drawer

export const TOUR_STEPS = Object.freeze([
  {
    id: "cv-upload",
    route: "/cv",
    target: '[data-tour="cv-upload"]',
    title: "1. Add your CV",
    body: "Upload a PDF, Word, or text CV — or build one from scratch. Everything stays private in your browser.",
  },
  {
    id: "cv-view",
    route: "/cv",
    target: '[data-tour="cv-view"]',
    title: "2. Edit & export",
    body: "Edit your sections, drag them to reorder, and preview or download your CV as PDF or Word.",
  },
  {
    id: "provider",
    route: "/jobs",
    target: '[data-tour="provider"]',
    drawer: true,
    title: "3. Connect your provider",
    body: "Add and test your Apify token(s) here. Multiple tokens switch automatically when quota runs low.",
  },
  {
    id: "titles",
    route: "/jobs",
    target: '[data-tour="location"], [data-tour="titles"]',
    title: "4. Pick locations & titles",
    body: "Choose work type and countries in Where to search, then select CV-suggested titles or add your own.",
  },
  {
    id: "search",
    route: "/jobs",
    target: '[data-tour="search"]',
    title: "5. Run your search",
    body: "Check your remaining quota, choose how far back to look, and click Search jobs.",
  },
  {
    id: "results",
    route: "/jobs",
    target: '[data-tour="results"]',
    title: "6. Review ranked matches",
    body: "Jobs are ranked by how well they match your CV skills. Filter, inspect details, or export to Excel.",
  },
  {
    id: "data",
    route: "/jobs",
    target: '[data-tour="data"]',
    drawer: true,
    title: "7. Save & restore data",
    body: "Download or upload job results as CSV, and back up your tokens and search history as a JSON file.",
  },
]);
