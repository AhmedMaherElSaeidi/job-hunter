import { EDU_DATE_MODE } from "../../../../constants/cvConstants";

export const EMPTY_EXP = {
  jobTitle: "",
  company: "",
  location: "",
  dateMode: EDU_DATE_MODE.RANGE,
  from: "",
  to: "",
  present: false,
  gradYear: "",
  gradMonth: "",
  bulletsText: "",
};

const SHARED_FIELDS = {
  jobTitleLabel: "Job Title",
  jobTitlePlaceholder: "Job Title",
  companyLabel: "Company",
  companyPlaceholder: "Company",
  locationLabel: "Location",
  locationPlaceholder: "City, Country or Remote",
  bulletsLabel: "Responsibilities & Achievements (one per line)",
  removeLabel: "Remove entry",
};

export const EXPERIENCE_CONFIG = {
  icon: "briefcase",
  title: "Experience",
  addLabel: "+ Add experience",
  emptyText: "No experience added yet. Click Edit to add a role.",
  emptyValue: [],
  ...SHARED_FIELDS,
};

export const INTERNSHIPS_CONFIG = {
  icon: "briefcase",
  title: "Internships",
  addLabel: "+ Add internship",
  emptyText: "No internships added yet. Click Edit to add one.",
  emptyValue: [],
  ...SHARED_FIELDS,
};
