import { LINK_KEYS } from '../../../constants/cvConstants';
import { createContact } from '../../../utils/cvFactories';
import Field from '../Field/Field';
import LinkField from '../LinkField/LinkField';
import RepeatableInputs from '../RepeatableInputs/RepeatableInputs';

export default function ProfileForm({ profile, actions }) {
  const { setField, addItem, updateItem, removeItem } = actions;

  const bind = (key) => ({
    value: profile[key],
    onChange: (e) => setField(['profile', key], e.target.value),
  });

  const listProps = (key) => ({
    items: profile[key],
    onAdd: () => addItem(['profile', key], createContact()),
    onChange: (id, value) => updateItem(['profile', key], id, { value }),
    onRemove: (id) => removeItem(['profile', key], id),
  });

  return (
    <div className="stack">
      <div className="cv-grid">
        <Field label="Full name">
          <input type="text" placeholder="Jane Doe" {...bind('fullName')} />
        </Field>
        <Field label="Job title">
          <input type="text" placeholder="Frontend Developer" {...bind('title')} />
        </Field>
        <Field label="Location">
          <input type="text" placeholder="Cairo, Egypt" {...bind('location')} />
        </Field>
      </div>

      <div className="cv-grid">
        <RepeatableInputs
          label="Phone numbers"
          type="tel"
          placeholder="+20 100 000 0000"
          addLabel="Add phone number"
          {...listProps('phones')}
        />
        <RepeatableInputs
          label="Emails"
          type="email"
          placeholder="jane@example.com"
          addLabel="Add email"
          {...listProps('emails')}
        />
      </div>

      <div className="cv-grid">
        {LINK_KEYS.map((key) => (
          <LinkField
            key={key}
            linkKey={key}
            link={profile.links[key]}
            onChange={(patch) =>
              setField(['profile', 'links', key], { ...profile.links[key], ...patch })
            }
          />
        ))}
      </div>
    </div>
  );
}
