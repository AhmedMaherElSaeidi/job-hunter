import { EDU_DATE_MODE } from "../../../../constants/cvConstants";

export const EMPTY_EDU = {
  degree: "",
  university: "",
  college: "",
  location: "",
  gpa: "",
  detailsText: "",
  dateMode: EDU_DATE_MODE.RANGE,
  from: "",
  to: "",
  present: false,
  gradYear: "",
  gradMonth: "",
};

export const EDUCATION_CONFIG = {
  icon: "cap",
  title: "Education",
  degreeLabel: "Degree",
  degreePlaceholder: "e.g. B.Sc. Computer Science",
  universityLabel: "University",
  universityPlaceholder: "University name",
  collegeLabel: "College (optional)",
  collegePlaceholder: "College / Faculty name",
  locationLabel: "Location",
  locationPlaceholder: "City, Country",
  gpaLabel: "GPA / Grade (optional)",
  gpaPlaceholder: "e.g. 3.85/4.0 or Excellent",
  yearLabel: "Graduation year",
  monthLabel: "Graduation month & year",
  detailsLabel: "Additional Details (optional, one per line)",
  addLabel: "+ Add education",
  removeLabel: "Remove entry",
  emptyText: "No education added yet. Click Edit to add a degree.",
  emptyValue: [],
};
