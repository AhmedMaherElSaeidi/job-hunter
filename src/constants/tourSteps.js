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
    body: "Upload a PDF, Word, or text CV — or build one from scratch locally in your browser.",
  },
  {
    id: "cv-view",
    route: "/cv",
    target: '[data-tour="cv-view"]',
    title: "2. Edit & export",
    body: "Edit or drag sections to reorder, adjust page margins in Preview, and download as PDF or Word.",
  },
  {
    id: "provider",
    route: "/jobs",
    target: '[data-tour="provider"]',
    drawer: true,
    title: "3. Connect provider",
    body: "Pick Apify or RoleRadar, add your token(s) or API URL, and test the connection.",
  },
  {
    id: "titles",
    route: "/jobs",
    target: '[data-tour="criteria"]',
    title: "4. Set preferences",
    body: "Choose job titles, date window, work type, and target countries.",
  },
  {
    id: "history",
    route: "/jobs",
    target: '[data-tour="history"]',
    title: "5. Reuse searches",
    body: "Your last search combinations are saved here and in your env file, so you can reload them in one click.",
  },
  {
    id: "search",
    route: "/jobs",
    target: '[data-tour="search"]',
    title: "6. Run search",
    body: "Check provider status or quota, set jobs per query if needed, and click Search jobs.",
  },
  {
    id: "results",
    route: "/jobs",
    target: '[data-tour="results"]',
    title: "7. Review matches",
    body: "Jobs are ranked by CV skills. Filter, inspect details, or export to Excel.",
  },
  {
    id: "data",
    route: "/jobs",
    target: '[data-tour="data"]',
    drawer: true,
    title: "8. Manage data",
    body: "Import/export jobs (CSV or JSON), back up your environment and search presets, or clear saved data.",
  },
]);
