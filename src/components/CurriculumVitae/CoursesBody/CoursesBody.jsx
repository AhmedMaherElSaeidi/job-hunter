import EntriesBody from "../EntriesBody/EntriesBody";
import { entryLabels } from "../../../constants/cvSectionTypes";

// Courses: a title and when it was taken. No provider, URLs or details.
const FIELDS = { date: true, links: false, details: false };
const LABELS = entryLabels("course", "Course title", "Course title");

export default function CoursesBody(props) {
  return <EntriesBody {...props} fields={FIELDS} labels={LABELS} />;
}
