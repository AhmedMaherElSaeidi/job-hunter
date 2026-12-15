import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { SECTION, SECTION_TITLES } from '../../../constants/cvConstants';
import {
  isEducationFilled,
  isEntryFilled,
  isSectionEmpty,
  isSkillGroupFilled,
  splitLines,
} from '../../../utils/cvSections';
import { formatEducationDate, formatRange } from '../../../utils/dates';
import { buildContactItems } from '../../../utils/links';

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 36,
    paddingHorizontal: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    lineHeight: 1.35,
    color: '#111827',
  },
  name: { fontSize: 22, fontFamily: 'Helvetica-Bold', textAlign: 'center' },
  headline: { fontSize: 11, textAlign: 'center', color: '#374151', marginTop: 2 },
  contact: { fontSize: 9, textAlign: 'center', color: '#374151', marginTop: 6 },
  link: { color: '#1d4ed8', textDecoration: 'underline' },
  section: { marginTop: 12 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    borderBottomWidth: 0.75,
    borderBottomColor: '#9ca3af',
    borderBottomStyle: 'solid',
    paddingBottom: 2,
    marginBottom: 6,
  },
  entry: { marginBottom: 7 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  rowMain: { flex: 1, paddingRight: 8 },
  bold: { fontFamily: 'Helvetica-Bold' },
  italic: { fontFamily: 'Helvetica-Oblique', color: '#374151' },
  date: { color: '#374151', fontSize: 9.5 },
  bulletRow: { flexDirection: 'row', marginTop: 2, paddingLeft: 6 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1 },
  paragraph: { textAlign: 'left' },
  skillLine: { marginBottom: 2 },
});

const Section = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle} minPresenceAhead={40}>
      {title}
    </Text>
    {children}
  </View>
);

const Bullets = ({ lines }) =>
  lines.map((line, index) => (
    <View key={index} style={styles.bulletRow} wrap={false}>
      <Text style={styles.bulletDot}>•</Text>
      <Text style={styles.bulletText}>{line}</Text>
    </View>
  ));

const Header = ({ profile }) => {
  const contact = buildContactItems(profile);
  return (
    <View>
      {profile.fullName.trim() ? <Text style={styles.name}>{profile.fullName.trim()}</Text> : null}
      {profile.title.trim() ? <Text style={styles.headline}>{profile.title.trim()}</Text> : null}
      {contact.length > 0 ? (
        <Text style={styles.contact}>
          {contact.map((item, index) => (
            <Text key={index}>
              {index > 0 ? '  |  ' : ''}
              {item.href ? (
                <Link src={item.href} style={styles.link}>
                  {item.text}
                </Link>
              ) : (
                item.text
              )}
            </Text>
          ))}
        </Text>
      ) : null}
    </View>
  );
};

/** Work Experience and Internships share this one template. */
const EntriesBody = ({ items }) =>
  items.filter(isEntryFilled).map((entry) => {
    const meta = [entry.company, entry.location]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ');
    const dates = formatRange(entry.from, entry.to, entry.current);
    return (
      <View key={entry.id} style={styles.entry}>
        <View style={styles.row} wrap={false}>
          <View style={styles.rowMain}>
            <Text style={styles.bold}>{entry.role.trim()}</Text>
            {meta ? <Text style={styles.italic}>{meta}</Text> : null}
          </View>
          {dates ? <Text style={styles.date}>{dates}</Text> : null}
        </View>
        <Bullets lines={splitLines(entry.bullets)} />
      </View>
    );
  });

const EducationBody = ({ items }) =>
  items.filter(isEducationFilled).map((edu) => {
    const meta = [edu.institution, edu.location]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ');
    const date = formatEducationDate(edu);
    return (
      <View key={edu.id} style={styles.entry} wrap={false}>
        <View style={styles.row}>
          <View style={styles.rowMain}>
            <Text style={styles.bold}>{edu.degree.trim()}</Text>
            {meta ? <Text style={styles.italic}>{meta}</Text> : null}
          </View>
          {date ? <Text style={styles.date}>{date}</Text> : null}
        </View>
        {edu.details.trim() ? <Text>{edu.details.trim()}</Text> : null}
      </View>
    );
  });

const SkillsBody = ({ items }) =>
  items.filter(isSkillGroupFilled).map((group) => (
    <Text key={group.id} style={styles.skillLine}>
      {group.label.trim() ? <Text style={styles.bold}>{group.label.trim()}: </Text> : null}
      {group.items.trim()}
    </Text>
  ));

const renderSectionBody = (key, cv) => {
  switch (key) {
    case SECTION.SUMMARY:
      return <Text style={styles.paragraph}>{cv.summary.trim()}</Text>;
    case SECTION.EXPERIENCE:
    case SECTION.INTERNSHIPS:
      return <EntriesBody items={cv[key]} />;
    case SECTION.EDUCATION:
      return <EducationBody items={cv.education} />;
    case SECTION.SKILLS:
      return <SkillsBody items={cv.skills} />;
    case SECTION.ADDITIONAL:
      return <Bullets lines={cv.additional.map((item) => item.value.trim()).filter(Boolean)} />;
    default:
      return null;
  }
};

export default function CvPdfDocument({ cv }) {
  const { profile } = cv;
  return (
    <Document
      title={profile.fullName.trim() ? `${profile.fullName.trim()} - CV` : 'CV'}
      author={profile.fullName.trim() || undefined}
    >
      <Page size="A4" style={styles.page}>
        <Header profile={profile} />
        {/* The PDF follows the order the user arranged by dragging. */}
        {cv.sectionOrder
          .filter((key) => !isSectionEmpty(key, cv))
          .map((key) => (
            <Section key={key} title={SECTION_TITLES[key]}>
              {renderSectionBody(key, cv)}
            </Section>
          ))}
      </Page>
    </Document>
  );
}
