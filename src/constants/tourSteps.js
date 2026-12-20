// The steps of the guided tour (the ? button in the settings menu).
//   route   the page the step belongs to; the tour switches to it
//   target  CSS selector of the element to highlight ([data-tour="..."] on the page); leave out to centre the card
//   drawer  true when the target is inside the settings menu, which the tour then opens
//   tips    optional short lines shown under the text

export const TOUR_STEPS = Object.freeze([
  {
    id: "welcome",
    route: "/jobs",
    title: "Welcome to Huntly",
    body: "This short tour shows how to go from your CV to a ranked list of jobs. Use Next and Back, the arrow keys, or press Esc to leave at any time.",
  },
  {
    id: "pages",
    route: "/jobs",
    target: '[data-tour="nav"]',
    title: "Two pages",
    body: "Jobs is where you search and review postings. CV is where you upload or build your CV, which Huntly uses to rank jobs by how well they match your skills.",
  },
  {
    id: "cv-upload",
    route: "/cv",
    target: '[data-tour="cv-upload"]',
    title: "Start with your CV",
    body: "Drop a PDF, Word or text file here, or build a CV from scratch. It stays in your browser. Huntly reads your job titles and skills from it.",
    tips: ["Replace swaps in a newer file.", "Once it is loaded you can download it as PDF or Word."],
  },
  {
    id: "cv-view",
    route: "/cv",
    target: '[data-tour="cv-view"]',
    title: "Review and edit",
    body: "After you add a CV it appears here, so you can check what Huntly found and fix anything.",
    tips: ["Edit: change your sections and skills.", "Original: the file you uploaded.", "Preview: how the PDF or Word file will look."],
  },
  {
    id: "profile",
    route: "/jobs",
    target: '[data-tour="profile"]',
    title: "Profile and settings",
    body: "This button opens your settings: the job data provider, your saved data and the look of the site. Let's open it.",
  },
  {
    id: "provider",
    route: "/jobs",
    target: '[data-tour="provider"]',
    drawer: true,
    title: "Connect a job data provider",
    body: "Huntly finds jobs through a data provider. Paste your token here. You can add several tokens, and they are tried in order when one runs out of quota.",
    tips: ["Test connection checks that your tokens work.", "Turn on Remember tokens to keep them in this browser."],
  },
  {
    id: "data",
    route: "/jobs",
    target: '[data-tour="data"]',
    drawer: true,
    title: "Save and load your data",
    body: "Download your job results as a CSV file and upload them again later. You can also save your tokens in a JSON file to use them in another browser. Keep that file private.",
  },
  {
    id: "theme",
    route: "/jobs",
    target: '[data-tour="theme"]',
    drawer: true,
    title: "Light or dark",
    body: "Pick the look you prefer. Your choice is remembered.",
  },
  {
    id: "search",
    route: "/jobs",
    target: '[data-tour="search"]',
    title: "Search settings",
    body: "See how much quota each token has left and choose how far back to look with Posted within. Keep Only fetch new jobs on to save tokens.",
  },
  {
    id: "titles",
    route: "/jobs",
    target: '[data-tour="titles"]',
    title: "Choose job titles",
    body: "Titles from your CV are suggested. Tap one to include it or skip it, add your own, or use Quick add for popular titles. Every selected title is searched.",
  },
  {
    id: "location",
    route: "/jobs",
    target: '[data-tour="location"]',
    title: "Where to search",
    body: "Choose remote or on-site work, then pick continents and open a region to choose its countries. Turn on the visa switch if you need sponsorship or relocation support.",
  },
  {
    id: "search-btn",
    route: "/jobs",
    target: '[data-tour="search-btn"]',
    title: "Run the search",
    body: "When you have a token, a title and a place, press Search jobs. Results appear on the right as they arrive. If the button is grey, the note under it says what is missing.",
  },
  {
    id: "results",
    route: "/jobs",
    target: '[data-tour="results"]',
    title: "Your results",
    body: "Jobs are ranked by how many of your CV skills they mention. Use the search box, work type and Sort to narrow them down.",
    tips: [
      "After your first search, Filters opens more options: country, seniority, experience, visa and relocation, skills and date.",
      "Clear removes all results. You can load a saved CSV again from the Data section in settings.",
    ],
  },
  {
    id: "done",
    route: "/jobs",
    title: "You're ready",
    body: "That's everything. You can open this tour again at any time from the ? icon at the top of the settings menu.",
  },
]);
