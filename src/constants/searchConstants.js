// Continents / regions offered in "Where to search". Country names are used directly as LinkedIn locations.
const list = (s) => s.split(", ");

export const REGIONS = Object.freeze([
  {
    id: "africa",
    label: "Africa",
    countries: list(
      "Algeria, Angola, Benin, Botswana, Burkina Faso, Burundi, Cabo Verde, Cameroon, Central African Republic, Chad, Comoros, Congo, Democratic Republic of the Congo, Djibouti, Equatorial Guinea, Eritrea, Eswatini, Ethiopia, Gabon, Gambia, Ghana, Guinea, Guinea-Bissau, Ivory Coast, Kenya, Lesotho, Liberia, Libya, Madagascar, Malawi, Mali, Mauritania, Mauritius, Morocco, Mozambique, Namibia, Niger, Nigeria, Rwanda, Sao Tome and Principe, Senegal, Seychelles, Sierra Leone, Somalia, South Africa, South Sudan, Sudan, Tanzania, Togo, Tunisia, Uganda, Zambia, Zimbabwe",
    ),
  },
  { id: "gulf", label: "Gulf", countries: list("Bahrain, Kuwait, Oman, Qatar, Saudi Arabia, United Arab Emirates") },
  {
    id: "middle_east",
    label: "Middle East",
    countries: list("Cyprus, Egypt, Iran, Iraq, Israel, Jordan, Lebanon, Palestine, Syria, Turkey, Yemen"),
  },
  {
    id: "western_europe",
    label: "Western Europe",
    countries: list("Austria, Belgium, France, Germany, Liechtenstein, Luxembourg, Monaco, Netherlands, Switzerland"),
  },
  {
    id: "northern_europe",
    label: "Northern Europe",
    countries: list("Denmark, Estonia, Finland, Iceland, Ireland, Latvia, Lithuania, Norway, Sweden, United Kingdom"),
  },
  {
    id: "southern_europe",
    label: "Southern Europe",
    countries: list(
      "Albania, Andorra, Bosnia and Herzegovina, Croatia, Greece, Italy, Malta, Montenegro, North Macedonia, Portugal, San Marino, Serbia, Slovenia, Spain, Vatican City",
    ),
  },
  {
    id: "eastern_europe",
    label: "Eastern Europe",
    countries: list("Belarus, Bulgaria, Czechia, Hungary, Moldova, Poland, Romania, Russia, Slovakia, Ukraine"),
  },
  { id: "central_asia", label: "Central Asia", countries: list("Kazakhstan, Kyrgyzstan, Tajikistan, Turkmenistan, Uzbekistan") },
  {
    id: "east_asia",
    label: "East Asia",
    countries: list("China, Hong Kong SAR, Japan, Mongolia, North Korea, South Korea, Taiwan"),
  },
  {
    id: "south_asia",
    label: "South Asia",
    countries: list("Afghanistan, Bangladesh, Bhutan, India, Maldives, Nepal, Pakistan, Sri Lanka"),
  },
  {
    id: "southeast_asia",
    label: "Southeast Asia",
    countries: list("Brunei, Cambodia, Indonesia, Laos, Malaysia, Myanmar, Philippines, Singapore, Thailand, Timor-Leste, Vietnam"),
  },
  { id: "north_america", label: "North America", countries: list("Canada, Mexico, United States") },
  {
    id: "central_america",
    label: "Central America",
    countries: list("Belize, Costa Rica, El Salvador, Guatemala, Honduras, Nicaragua, Panama"),
  },
  {
    id: "caribbean",
    label: "Caribbean",
    countries: list(
      "Antigua and Barbuda, Bahamas, Barbados, Cuba, Dominica, Dominican Republic, Grenada, Haiti, Jamaica, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Trinidad and Tobago",
    ),
  },
  {
    id: "south_america",
    label: "South America",
    countries: list("Argentina, Bolivia, Brazil, Chile, Colombia, Ecuador, Guyana, Paraguay, Peru, Suriname, Uruguay, Venezuela"),
  },
  {
    id: "oceania",
    label: "Oceania",
    countries: list(
      "Australia, Fiji, Kiribati, Marshall Islands, Micronesia, Nauru, New Zealand, Palau, Papua New Guinea, Samoa, Solomon Islands, Tonga, Tuvalu, Vanuatu",
    ),
  },
]);

/** Every country above, A-Z, for the single-country picker. */
export const ALL_COUNTRIES = Object.freeze([...new Set(REGIONS.flatMap((r) => r.countries))].sort((a, b) => a.localeCompare(b)));

/** Every country paired with its continent/region id & label, sorted A-Z for country lookup. */
export const COUNTRY_OPTIONS = Object.freeze(
  REGIONS.flatMap((r) => r.countries.map((country) => ({ country, regionId: r.id, regionLabel: r.label })))
    .sort((a, b) => a.country.localeCompare(b.country)),
);

/** Where a posting may be done from. The value decides LinkedIn's work-type filter (f_WT: 1 on-site, 2 remote, 3 hybrid). */
export const WORK_MODE = Object.freeze({ ANY: "any", REMOTE: "remote", ONSITE: "onsite" });
export const WORK_MODE_OPTIONS = Object.freeze([
  { value: WORK_MODE.ANY, label: "Any" },
  { value: WORK_MODE.REMOTE, label: "Remote" },
  { value: WORK_MODE.ONSITE, label: "On-site / hybrid" },
]);
export const WORK_TYPE_PARAM = Object.freeze({
  [WORK_MODE.ANY]: "1,2,3",
  [WORK_MODE.REMOTE]: "2",
  [WORK_MODE.ONSITE]: "1,3",
});

/** Job titles per search URL. They are joined with OR, so one search covers all of them and each posting is billed once. */
export const TITLES_PER_URL = 6;
export const VISA_QUERY = '("visa sponsorship" OR "relocation")';

export const PRESET_POSITIONS = Object.freeze([
  "Full Stack Developer",
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Web Developer",
  "Python Developer",
  "React Developer",
  "Node.js Developer",
  "AI Engineer",
  "Machine Learning Engineer",
  "Computer Vision Engineer",
  "Data Engineer",
  "Data Scientist",
  "Data Analyst",
  "DevOps Engineer",
  "Cloud Engineer",
  "Site Reliability Engineer",
  "Platform Engineer",
  "Solutions Engineer",
  "Solutions Architect",
  "Mobile Developer",
  "iOS Developer",
  "Android Developer",
  "Flutter Developer",
  "React Native Developer",
  "QA Engineer",
  "Test Automation Engineer",
  "Security Engineer",
  "Cybersecurity Analyst",
  "Java Developer",
  ".NET Developer",
  "Go Developer",
  "PHP Developer",
  "Ruby on Rails Developer",
  "Embedded Software Engineer",
  "MLOps Engineer",
  "GenAI Engineer",
  "UI/UX Designer",
  "Product Designer",
  "Product Manager",
  "Project Manager",
  "Scrum Master",
  "Business Analyst",
  "Technical Lead",
  "Engineering Manager",
  "System Administrator",
  "Database Administrator",
]);

/** Titles suggested from a CV: a title is suggested when the CV mentions any of its skills. */
export const CV_ROLE_RULES = Object.freeze([
  { title: "Frontend Developer", any: ["react", "vue", "angular", "svelte", "next.js", "redux", "html", "css", "tailwind"] },
  { title: "Backend Developer", any: ["node", "node.js", "express", "nestjs", "django", "flask", "fastapi", "spring", "laravel", "rails"] },
  { title: "React Developer", any: ["react", "react.js", "redux", "next.js"] },
  { title: "Python Developer", any: ["python", "django", "flask", "fastapi"] },
  { title: "AI Engineer", any: ["ai", "llm", "langchain", "openai", "nlp", "deep learning"] },
  { title: "Machine Learning Engineer", any: ["tensorflow", "pytorch", "scikit-learn", "machine learning", "deep learning"] },
  { title: "Computer Vision Engineer", any: ["opencv", "computer vision"] },
  { title: "Data Engineer", any: ["airflow", "spark", "etl", "kafka", "data pipeline"] },
]);
export const MAX_CV_POSITIONS = 8;

export const DEFAULT_SEARCH = Object.freeze({
  windowKey: "week",
  customTitles: [], // titles the person added
  cvOff: [], // titles suggested from the CV that the person switched off
  regions: [], // selected region ids
  regionCountries: {}, // { [regionId]: string[] } countries kept ticked (missing = all of the region)
  extraCountries: [], // single countries picked outside a region
  mode: WORK_MODE.ANY,
  visa: false, // needs visa sponsorship / relocation support
  onlyNew: true, // skip what earlier searches already covered, so tokens are not spent on it again
  limitPerQuery: 50, // max jobs per query per source for custom providers like RoleRadar
  history: [], // recent search combinations so the person can reuse them in one click
});