import { CORE_SECTION } from "../../../constants/cvConstants";
import SummaryCard from "./Summary/SummaryCard";
import { SUMMARY_CONFIG } from "./Summary/summaryConfig";
import ExperienceCard from "./Experience/ExperienceCard";
import { EXPERIENCE_CONFIG, INTERNSHIPS_CONFIG } from "./Experience/experienceConfig";
import EducationCard from "./Education/EducationCard";
import { EDUCATION_CONFIG } from "./Education/educationConfig";
import SkillsCard from "./Skills/SkillsCard";
import { SKILLS_CONFIG } from "./Skills/skillsConfig";

/**
 * Central registry of sortable core CV body sections.
 * Each entry binds its config, card component, and data mapping so CvBlocks stays purely declarative.
 */
export const CORE_SECTION_REGISTRY = {
  [CORE_SECTION.SUMMARY]: {
    config: SUMMARY_CONFIG,
    Component: SummaryCard,
    getProps: ({ summary, hl }) => ({ summary, hl }),
  },
  [CORE_SECTION.EXPERIENCE]: {
    config: EXPERIENCE_CONFIG,
    Component: ExperienceCard,
    getProps: ({ experience, hl }) => ({ entries: experience, hl, config: EXPERIENCE_CONFIG }),
  },
  [CORE_SECTION.INTERNSHIPS]: {
    config: INTERNSHIPS_CONFIG,
    Component: ExperienceCard,
    getProps: ({ internships, hl }) => ({ entries: internships, hl, config: INTERNSHIPS_CONFIG }),
  },
  [CORE_SECTION.EDUCATION]: {
    config: EDUCATION_CONFIG,
    Component: EducationCard,
    getProps: ({ education, hl }) => ({ entries: education, hl }),
  },
  [CORE_SECTION.SKILLS]: {
    config: SKILLS_CONFIG,
    Component: SkillsCard,
    getProps: ({ cvSkills, skills }) => ({ skillsSection: cvSkills, profileSkills: skills }),
  },
};
