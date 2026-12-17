const controlClass =
  'w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
const buttonClass =
  'rounded border border-primary/25 px-2 py-1 text-sm font-medium text-primary hover:bg-soft disabled:opacity-40';

function createItem(itemFields) {
  if (!itemFields?.length) return '';
  return Object.fromEntries(itemFields.map(({ name }) => [name, '']));
}

function OrderedListEditor({ field, value, onChange }) {
  const items = Array.isArray(value) ? value : [];
  const itemFields = field.itemFields;

  function updateItem(index, name, nextValue) {
    onChange(
      items.map((item, itemIndex) =>
        itemIndex === index
          ? itemFields?.length
            ? { ...item, [name]: nextValue }
            : nextValue
          : item,
      ),
    );
  }

  function moveItem(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const nextItems = [...items];
    [nextItems[index], nextItems[targetIndex]] = [
      nextItems[targetIndex],
      nextItems[index],
    ];
    onChange(nextItems);
  }

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <fieldset
          className="space-y-3 rounded-lg border border-soft p-3"
          key={`${field.name}-${index}`}
        >
          <legend className="px-2 text-sm font-medium text-navy">
            {field.itemLabel ?? 'Elemento'} {index + 1}
          </legend>
          <div className="flex flex-wrap gap-2">
            <button
              className={buttonClass}
              type="button"
              aria-label={`Subir ${field.itemLabel ?? 'elemento'} ${index + 1}`}
              disabled={index === 0}
              onClick={() => moveItem(index, -1)}
            >
              ↑ Subir
            </button>
            <button
              className={buttonClass}
              type="button"
              aria-label={`Bajar ${field.itemLabel ?? 'elemento'} ${index + 1}`}
              disabled={index === items.length - 1}
              onClick={() => moveItem(index, 1)}
            >
              ↓ Bajar
            </button>
            <button
              className={buttonClass}
              type="button"
              aria-label={`Quitar ${field.itemLabel ?? 'elemento'} ${index + 1}`}
              disabled={items.length <= (field.minItems ?? 0)}
              onClick={() =>
                onChange(items.filter((_, itemIndex) => itemIndex !== index))
              }
            >
              Quitar
            </button>
          </div>
          {itemFields?.length ? (
            itemFields.map((itemField) => {
              const Input = itemField.type === 'textarea' ? 'textarea' : 'input';
              const inputId = `${field.name}-${index}-${itemField.name}`;
              return (
                <label
                  className="block text-sm font-medium text-navy"
                  htmlFor={inputId}
                  key={itemField.name}
                >
                  {itemField.label}
                  <Input
                    className={`${controlClass} mt-1`}
                    id={inputId}
                    type={itemField.type === 'number' ? 'number' : 'text'}
                    rows={itemField.rows}
                    min={itemField.min}
                    max={itemField.max}
                    maxLength={itemField.maxLength}
                    value={item?.[itemField.name] ?? ''}
                    onChange={(event) =>
                      updateItem(index, itemField.name, event.target.value)
                    }
                  />
                </label>
              );
            })
          ) : (
            <textarea
              className={controlClass}
              rows={2}
              value={item ?? ''}
              aria-label={`${field.itemLabel ?? 'Elemento'} ${index + 1}`}
              onChange={(event) => updateItem(index, undefined, event.target.value)}
            />
          )}
        </fieldset>
      ))}
      <button
        className={buttonClass}
        type="button"
        disabled={items.length >= (field.maxItems ?? 30)}
        onClick={() => onChange([...items, createItem(itemFields)])}
      >
        Agregar {field.itemLabel?.toLowerCase() ?? 'elemento'}
      </button>
    </div>
  );
}

export default OrderedListEditor;
