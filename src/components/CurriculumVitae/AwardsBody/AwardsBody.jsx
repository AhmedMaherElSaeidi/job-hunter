import EntriesBody from "../EntriesBody/EntriesBody";
import { ENTRY_FIELDS, entryLabels } from "../../../constants/cvSectionTypes";

// Awards: a title, dates, URLs and details.
const FIELDS = ENTRY_FIELDS;
const LABELS = entryLabels("award", "Award title", "Award title");

export default function AwardsBody(props) {
  return <EntriesBody {...props} fields={FIELDS} labels={LABELS} />;
}
