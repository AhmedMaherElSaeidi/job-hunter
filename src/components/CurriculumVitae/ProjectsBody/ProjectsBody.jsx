import EntriesBody from "../EntriesBody/EntriesBody";
import { ENTRY_FIELDS, entryLabels } from "../../../constants/cvSectionTypes";

// Projects: a name, dates, URLs and details.
const FIELDS = ENTRY_FIELDS;
const LABELS = entryLabels("project", "Project Name", "Project name");

export default function ProjectsBody(props) {
  return <EntriesBody {...props} fields={FIELDS} labels={LABELS} />;
}
