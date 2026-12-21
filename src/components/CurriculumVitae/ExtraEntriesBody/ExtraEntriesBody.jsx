import EntriesBody from "../EntriesBody/EntriesBody";
import { ENTRY_FIELDS, entryLabels } from "../../../constants/cvSectionTypes";

const LABELS = entryLabels("entry");

/** Any other section of entries (the user's own, "Volunteering"...). It has the parts that were chosen when it was created. */
export default function ExtraEntriesBody(props) {
  return <EntriesBody {...props} fields={{ ...ENTRY_FIELDS, ...props.section?.fields }} labels={LABELS} />;
}
