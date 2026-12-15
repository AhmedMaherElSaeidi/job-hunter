import Field from '../Field/Field';

export default function SummaryForm({ summary, actions }) {
  return (
    <Field label="Summary" hint="2–4 sentences about who you are and what you bring.">
      <textarea
        rows={4}
        value={summary}
        placeholder="Frontend developer with 3 years of experience building…"
        onChange={(e) => actions.setField(['summary'], e.target.value)}
      />
    </Field>
  );
}
