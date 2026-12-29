import { ENTRY_FIELDS, entryLabels } from "../../../../constants/cvSectionTypes.js";

/**
 * Declarative configuration for every Additional CV section type.
 * Edit a section's fields, labels, placeholders, or empty-state message here without touching component JSX.
 */
export const ADDITIONAL_CONFIGS = {
  projects: {
    body: "entries",
    sortable: true,
    fields: { ...ENTRY_FIELDS, client: true, tech: true },
    labels: {
      ...entryLabels("project", "Project title", "e.g. E-commerce Platform"),
      noun: "project",
      client: "Client",
      clientPlaceholder: "Client / Company (optional)",
      tech: "Technology",
      techPlaceholder: "Add technology...",
    },
  },
  courses: {
    body: "entries",
    sortable: true,
    fields: { provider: true, date: true, links: false, details: true },
    labels: {
      ...entryLabels("course", "Course title", "Course title"),
      noun: "course",
      provider: "Provider",
      providerPlaceholder: "Platform / Institution (e.g. Coursera, Udemy)",
    },
  },
  publications: {
    body: "entries",
    fields: ENTRY_FIELDS,
    labels: entryLabels("publication", "Publication title", "Publication title"),
  },
  awards: {
    body: "entries",
    fields: ENTRY_FIELDS,
    labels: entryLabels("award", "Award title", "Award title"),
  },
  volunteering: {
    body: "entries",
    fields: { provider: true, date: true, links: true, details: true },
    labels: {
      ...entryLabels("activity", "Role / Title", "e.g. Mentor, Event Organizer"),
      provider: "Organization / Entity",
      providerPlaceholder: "Organization or entity you volunteer with",
    },
  },
  entries: {
    body: "entries",
    fields: ENTRY_FIELDS,
    labels: entryLabels("entry"),
  },
  custom: {
    body: "custom",
    addLabel: "+ Add entry",
    removeLabel: "Remove entry",
    emptyText: "No entries added yet. Click Edit to add one.",
  },
  certificates: {
    body: "certificates",
    labels: {
      name: "Certificate Name",
      namePlaceholder: "Certificate name",
      provider: "Provider",
      providerPlaceholder: "Issuer / Organization",
      dateLabel: "Issue date",
      dateFormatLabel: "Date format",
      add: "+ Add certificate",
      remove: "Remove certificate",
      empty: "No certificates added yet. Click Edit to add a certificate.",
    },
  },
  languages: {
    body: "languages",
    labels: {
      language: "Language",
      languagePlaceholder: "Select language",
      languageOtherPlaceholder: "Type the language",
      level: "Nativeness / Proficiency",
      levelPlaceholder: "Select level",
      levelOtherPlaceholder: "Type your level",
      add: "+ Add language",
      remove: "Remove",
      empty: "No languages added yet. Click Edit to add a language.",
    },
  },
  interests: {
    body: "chips",
    labels: {
      sortLabel: "group",
      placeholder: "Add item...",
      empty: "No items added yet. Click Edit to add items.",
    },
  },
  chips: {
    body: "chips",
    labels: {
      sortLabel: "group",
      placeholder: "Add item...",
      empty: "No items added yet. Click Edit to add items.",
    },
  },
  text: {
    body: "text",
    labels: {
      rows: 4,
      placeholder: "Write content for this section...",
      empty: "No content added yet. Click Edit to write this section.",
    },
  },
};
