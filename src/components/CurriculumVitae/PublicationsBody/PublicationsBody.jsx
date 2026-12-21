import EntriesBody from "../EntriesBody/EntriesBody";
import { ENTRY_FIELDS, entryLabels } from "../../../constants/cvSectionTypes";

// Publications: a title, dates, URLs and details.
const FIELDS = ENTRY_FIELDS;
const LABELS = entryLabels("publication", "Publication title", "Publication title");

export default function PublicationsBody(props) {
  return <EntriesBody {...props} fields={FIELDS} labels={LABELS} />;
}
