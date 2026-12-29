# Huntly

**A CV-driven job search that runs entirely in your browser.** Upload (or build) your CV, pick the titles and places you want, and Huntly fetches job postings through your chosen data provider (Apify or RoleRadar), then ranks every job by how many of your CV skills it mentions.

> No Huntly backend or account. Your CV, tokens, and results are stored in the browser only.

<!-- Add screenshots here: docs/jobs.png, docs/cv.png, docs/dark.png -->

## Features

- **CV page:** upload a PDF, Word or text file, or build one from scratch. Skills and job titles are read from it. Edit sections with drag and drop, preview, and download as PDF or Word.
- **Data providers:** supports **Apify** (LinkedIn jobs scraper) and **RoleRadar** (custom API URL + key, live source check, and configurable jobs per query defaulting to 50).
- **Search planning & timer:** titles are grouped into efficient searches by continent/country and work type, with a live elapsed timer while running and run duration summary.
- **Cost & duplicate control:** repeat searches only ask for postings newer than the last search (**New jobs only**), and a search made less than an hour ago is skipped.
- **Several tokens:** quota is read per token. When one runs out, the unfinished runs continue on the next token.
- **Results:** ranked by CV match, with filters (country, seniority, experience, employment type, visa and relocation, skills, date), sorting, paging, and **Excel** export.
- **Portable data:** results export to and import from CSV or JSON (plus Excel export from Results). Provider tokens, endpoints, and search coverage export to and import from one JSON env file.
- **Guided tour**, **light and dark themes** (saved, no flash on load), responsive mobile layout.

## Tech stack

| Area | Choice |
|---|---|
| UI | React 19 with the React Compiler, React Router 7 |
| Build | Vite 8, ESLint 10 |
| State | Zustand 5 (with `persist`) |
| Styling | SCSS, one global design-token file, no UI library |
| Storage | `localStorage` for settings, IndexedDB (`idb-keyval`) for jobs |
| CV reading | `pdfjs-dist` (PDF), `mammoth` (Word) |
| CV output | `@react-pdf/renderer` (PDF) and a Word writer in `utils/cvDocx.js` |
| CV editing | `@dnd-kit` for sortable blocks |
| Exports | `exceljs` (Excel), CSV, JSON |
| Data sources | Apify LinkedIn jobs scraper and RoleRadar API, called from the browser |

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run lint
npm run preview    # serve the production build
```

1. Connect a provider in the profile/settings menu:
   - **Apify:** create an [Apify](https://apify.com) account, paste your API token under **Job data provider**, and press **Test connection**.
   - **RoleRadar:** enter your RoleRadar API URL and API key, then press **Test connection**.
2. Go to **CV**, upload or build your CV.
3. Go to **Jobs**, pick titles, places, and search options, and press **Search jobs**.

Use the **?** icon in the profile menu for a guided tour of all of this.

## Architecture

Huntly is a single-page app with a strict one-way dependency direction. Each layer only knows the ones below it.

```mermaid
flowchart TD
    UI["UI layer<br/>pages and components (.jsx + .scss)"]
    ST["State layer<br/>Zustand stores in hooks/"]
    SV["Service layer<br/>services/ (provider-agnostic facade)"]
    PR["Provider layer<br/>services/providers/ (Apify, RoleRadar, LinkedIn plan)"]
    UT["Pure logic<br/>utils/ (filters, scoring, merge, coverage, parsing)"]
    EX["External<br/>Apify API, RoleRadar API, browser storage"]

    UI --> ST
    UI --> UT
    ST --> SV
    ST --> UT
    SV --> PR
    SV --> UT
    PR --> EX
    ST --> EX
```

### Layers

| Layer | Folder | Responsibility |
|---|---|---|
| **Pages / layout** | `src/pages`, `src/Layout` | Compose components into screens. `Layout` waits for stores to load, then renders the navbar, hero, page, side menu and tour. |
| **Components** | `src/components` | Presentational pieces, one folder each with its own `.jsx` and `.scss`. They read stores through selectors and call store actions. |
| **State** | `src/hooks` | Zustand stores. They hold state, persist it, and orchestrate work by calling services. |
| **Services** | `src/services` | Talk to the outside world. `jobSourceService` is a provider-independent facade. |
| **Providers** | `src/services/providers` | One module per data source, all with the same shape. |
| **Pure logic** | `src/utils` | Plain functions with no React and no I/O, so they are easy to reason about and test. |
| **Constants** | `src/constants` | Options, limits, labels and the tour steps. |
| **Styles** | `src/styles` | Design tokens (CSS variables for both themes), forms and global rules. |

### Folder map

```
src/
├─ Layout/                 app shell: hydration gate, navbar, hero, side menu, tour
├─ pages/                  JobHunting, CurriculumVitae
├─ components/
│  ├─ JobHunting/          SearchPanel, SearchOptionsCard, TitlesCard, LocationCard,
│  │                       ResultsPanel, ProviderSettings, QuotaMeter, DataTransfer, JobModal
│  ├─ CurriculumVitae/     CvPanel, CvPreview, AddSectionBar, shared & section cards
│  └─ Card, Modal, Toggle, Toaster, Icon, LoadingOverlay, HelpTour, Sidenav, Navbar, ThemeToggle, Hero
├─ hooks/                  useCvStore, useJobsStore, useProviderStore, useSearchStore,
│                          useThemeStore, useTourStore, useResultsView, useHighlight, useSeo
├─ services/
│  ├─ jobSourceService.js  facade: token order, token rotation, planning, result delivery
│  ├─ cvService.js         CV reading and building
│  └─ providers/           index (registry), apify, roleradar, linkedinPlan, tokens, errors
├─ utils/                  jobFilters, jobScoring, jobMerge, searchCoverage, searchPlan,
│                          jobsCsv, envExport, cv* parsers and writers, tourPlacement, ...
├─ constants/              search, provider, results, cv and tour constants
└─ styles/                 _variables.scss (tokens), _forms.scss, global.scss
```

## How a search works

```mermaid
sequenceDiagram
    participant U as User
    participant S as useSearchStore
    participant P as useProviderStore
    participant F as jobSourceService
    participant A as Apify provider
    participant J as useJobsStore

    U->>S: Search jobs
    S->>F: buildPlanGroups(titles, places, filters)
    S->>P: search({ groups, coverage, callbacks })
    P->>F: searchJobs({ token order, params })
    F->>F: planRequests: skip or narrow by coverage
    loop each token, in order
        F->>A: runGroups(pending, token)
        A-->>J: jobs as they arrive (onResults, de-duplicated)
        A-->>F: quota-failed runs go to the next token
    end
    F-->>J: onCovered: record what was searched
    P->>P: refreshQuota
    S-->>U: results appear, ranked by CV skills
```

The key ideas:

- **Plan:** `linkedinPlan.js` turns titles and places into a few search URLs, grouped per target.
- **Coverage, not a job comparison:** `useJobsStore.coverage` maps each search URL to the time range it already covered. `planRequests` skips a URL covered in the last hour, narrows a covered one to newer postings plus a 3-hour overlap, and fetches the full window otherwise. A run only counts as covered if it succeeded and was not cut off at its result ceiling.
- **De-duplication is separate:** `mergeJobs` drops repeats by LinkedIn job id, or by title, company and place.
- **Token rotation:** `credentialOrder` lists tokens in order (skipping ones known to be empty). Runs that fail for quota reasons (HTTP 402, a 403 that mentions limits, or a failed run with a limit message) are retried on the next token.
- **Streaming:** jobs are pushed to the store while a run is still going, so the list fills in live.

## Design patterns

| Pattern | Where |
|---|---|
| **Strategy / Adapter** | Every provider exposes `id, label, testConnection, getQuota, buildGroups, runGroups`. `jobSourceService` works against that shape only, so a new source needs no change elsewhere. |
| **Facade** | `jobSourceService` hides planning, token order and rotation behind `searchJobs`, `getProviderQuota`, `testProvider`. |
| **Registry** | `services/providers/index.js` lists providers and resolves one by id. |
| **Chain of fallbacks** | Token rotation: each token handles what the previous one could not finish. |
| **Observer** | Zustand subscriptions drive the UI. `useThemeStore` also subscribes to paint `<html data-theme>`. |
| **Worker pool** | `runGroups` runs a limited number of searches in parallel (`MAX_PARALLEL_RUNS`). |
| **Watermark / incremental sync** | `coverage` ranges let repeat searches fetch only what is new. |
| **Functional core, imperative shell** | Decisions live in pure `utils/`. Stores and services are the thin shell that performs effects. |
| **Persistence adapter** | `createDebouncedIdbStorage` plugs IndexedDB into Zustand `persist` with debounced writes. |
| **Selector-based subscriptions** | Components subscribe to the slice they need, which keeps renders small. |
| **Composition** | `Card`, `Modal`, `Toggle` take content and callbacks instead of knowing about features. |
| **Data-driven UI** | Tour steps, filter options, sort options and region lists are constants rendered by generic components. |
| **Design tokens** | Colours and shadows are CSS variables; dark mode swaps the variables, not the components. |
| **Hydration gate** | `Layout` waits for the persisted stores before rendering pages, with a blurred loading overlay meanwhile. |

## State and persistence

| Store | Holds | Saved in |
|---|---|---|
| `useCvStore` | the CV and its edits | browser storage |
| `useJobsStore` | `raw` jobs, `coverage`, searched `titles` | IndexedDB |
| `useSearchStore` | titles, places, work mode, visa, window | `localStorage` |
| `useProviderStore` | provider, tokens, quota, test results | `localStorage` (tokens **only** if "Remember tokens" is on) |
| `useThemeStore` | light, dark or system | `localStorage` |
| `useTourStore` | tour open and step | not saved |

Coverage lives next to the jobs on purpose: if the jobs are cleared, the memory of having searched for them is cleared too.

## Conventions

- One folder per component with a matching `.jsx` and `.scss`.
- Business rules go in `utils/` as pure functions; stores call them, components do not.
- Stores act as the service layer for the UI. Components never call `fetch`.
- Colours, spacing and shadows come from `_variables.scss`. Do not hard-code colours in components.
- Add a `data-tour="..."` attribute to anything the guided tour should point at.

## Extending it

**Add a data provider**
1. Create `services/providers/<name>.js` exporting `{ id, label, tokenPlaceholder, testConnection, getQuota, buildGroups, runGroups }`.
2. Register it in `services/providers/index.js`.
3. Make sure quota failures return `quota: true` so token rotation works.

**Add a filter**
1. Add its default to `EMPTY_FILTERS` in `utils/jobFilters.js`, plus the matching rule in `applyJobFilters` and the count in `countActiveFilters`.
2. Add its control to `ResultsFilters.jsx`.

**Add a tour step**
1. Put a `data-tour` attribute on the element.
2. Add an entry to `constants/tourSteps.js` (`route`, `target`, optional `drawer`).

## Security and privacy

- Requests go from your browser directly to `api.apify.com` or your configured RoleRadar endpoint with your token. There is no Huntly server.
- Tokens are kept in memory unless you turn on **Remember tokens**, which stores them unencrypted in this browser. Use a device you trust.
- The exported JSON file contains tokens in plain text, plus the searches you already ran. Keep it private.
- Anyone with access to the browser profile can read what is stored there.

## Known limitations

- A run that stops partway through because the token ran out keeps its partial results but is not retried on the next token, and is not marked as covered.
- Quota detection is a heuristic. Other errors (for example an invalid token) do not trigger a switch to the next token.
- The job source depends on a third-party scraper and LinkedIn's own result limits.
- There is no automated test suite yet.
- The main bundle is large (the PDF and Word libraries). Code splitting would help.

## Ideas for next steps

- Retry partial and non-quota failures on the next token.
- Add unit tests for `utils/` (filters, scoring, coverage, merge, CSV) with Vitest.
- Add more providers behind the same interface.
- Lazy-load the CV page and its PDF and Word libraries.
- Make it installable and offline-capable as a PWA.
- Save job status (saved, applied, rejected) and notes per posting.
- Add a small serverless proxy so tokens never reach the browser.
- Let the CV tailor a cover letter per job.