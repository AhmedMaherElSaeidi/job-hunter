import { createContact } from '../../../utils/cvFactories';
import RepeatableInputs from '../RepeatableInputs/RepeatableInputs';

/** Free-form bullet lines: certifications, languages, awards… */
export default function AdditionalForm({ items, actions }) {
  const path = ['additional'];
  return (
    <RepeatableInputs
      label="Items"
      items={items}
      placeholder="Certification, language, award…"
      addLabel="Add item"
      onAdd={() => actions.addItem(path, createContact())}
      onChange={(id, value) => actions.updateItem(path, id, { value })}
      onRemove={(id) => actions.removeItem(path, id)}
    />
  );
}
