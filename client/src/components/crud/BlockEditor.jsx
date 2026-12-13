const blockTypes = [
  { value: 'TEXT', label: 'Texto' },
  { value: 'STEPS', label: 'Pasos' },
  { value: 'COMPARISON', label: 'Comparación' },
  { value: 'QUESTIONS', label: 'Preguntas' },
];

const controlClass =
  'w-full rounded-md border border-primary/25 bg-white px-3 py-2 text-navy outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
const buttonClass =
  'rounded border border-primary/25 px-2 py-1 text-sm font-medium text-primary hover:bg-soft disabled:opacity-40';

function createBlock(type) {
  const common = { type, title: '', source: '' };
  if (type === 'TEXT') return { ...common, body: '' };
  if (type === 'STEPS' || type === 'QUESTIONS') return { ...common, items: [''] };
  return {
    ...common,
    poles: [
      { name: '', description: '', keywords: [] },
      { name: '', description: '', keywords: [] },
    ],
  };
}

function TextListEditor({ label, items, onChange, allowEmpty = false }) {
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div className="flex items-start gap-2" key={`${label}-${index}`}>
          <textarea
            className={controlClass}
            rows={2}
            value={item}
            aria-label={`${label} ${index + 1}`}
            onChange={(event) => {
              const nextItems = [...items];
              nextItems[index] = event.target.value;
              onChange(nextItems);
            }}
          />
          <button
            className={buttonClass}
            type="button"
            aria-label={`Quitar ${label.toLowerCase()} ${index + 1}`}
            disabled={!allowEmpty && items.length === 1}
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          >
            Quitar
          </button>
        </div>
      ))}
      <button
        className={buttonClass}
        type="button"
        onClick={() => onChange([...items, ''])}
      >
        Agregar {label.toLowerCase()}
      </button>
    </div>
  );
}

function BlockEditor({ value, onChange }) {
  function updateBlock(index, updates) {
    onChange(value.map((block, blockIndex) =>
      blockIndex === index ? { ...block, ...updates } : block,
    ));
  }

  function moveBlock(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= value.length) return;
    const nextBlocks = [...value];
    [nextBlocks[index], nextBlocks[targetIndex]] = [
      nextBlocks[targetIndex],
      nextBlocks[index],
    ];
    onChange(nextBlocks);
  }

  return (
    <div className="space-y-4">
      {value.map((block, index) => (
        <fieldset
          className="space-y-4 rounded-lg border border-soft p-4"
          key={`block-${index}`}
        >
          <legend className="px-2 font-medium text-navy">
            Bloque {index + 1}
          </legend>
          <div className="flex flex-wrap gap-2">
            <button
              className={buttonClass}
              type="button"
              aria-label={`Subir bloque ${index + 1}`}
              disabled={index === 0}
              onClick={() => moveBlock(index, -1)}
            >
              ↑ Subir
            </button>
            <button
              className={buttonClass}
              type="button"
              aria-label={`Bajar bloque ${index + 1}`}
              disabled={index === value.length - 1}
              onClick={() => moveBlock(index, 1)}
            >
              ↓ Bajar
            </button>
            <button
              className="rounded border border-red-200 px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50"
              type="button"
              onClick={() => onChange(value.filter((_, blockIndex) => blockIndex !== index))}
            >
              Eliminar bloque
            </button>
          </div>

          <label className="block text-sm font-medium text-navy">
            Tipo
            <select
              className={`${controlClass} mt-1`}
              value={block.type}
              onChange={(event) => {
                const replacement = createBlock(event.target.value);
                onChange(value.map((entry, blockIndex) =>
                  blockIndex === index ? replacement : entry,
                ));
              }}
            >
              {blockTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-navy">
            Título
            <input
              className={`${controlClass} mt-1`}
              maxLength={180}
              value={block.title}
              onChange={(event) => updateBlock(index, { title: event.target.value })}
            />
          </label>

          {block.type === 'TEXT' && (
            <label className="block text-sm font-medium text-navy">
              Contenido
              <textarea
                className={`${controlClass} mt-1`}
                rows={5}
                value={block.body}
                onChange={(event) => updateBlock(index, { body: event.target.value })}
              />
            </label>
          )}

          {(block.type === 'STEPS' || block.type === 'QUESTIONS') && (
            <div>
              <p className="mb-1 text-sm font-medium text-navy">
                {block.type === 'STEPS' ? 'Pasos' : 'Preguntas'}
              </p>
              <TextListEditor
                label={block.type === 'STEPS' ? 'Paso' : 'Pregunta'}
                items={block.items}
                onChange={(items) => updateBlock(index, { items })}
              />
            </div>
          )}

          {block.type === 'COMPARISON' && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-navy">Polos comparativos</p>
              {block.poles.map((pole, poleIndex) => (
                <fieldset className="space-y-3 rounded-md border border-soft p-3" key={poleIndex}>
                  <legend className="px-1 text-sm font-medium text-navy">
                    Polo {poleIndex + 1}
                  </legend>
                  <input
                    className={controlClass}
                    maxLength={180}
                    value={pole.name}
                    aria-label={`Nombre del polo ${poleIndex + 1}`}
                    placeholder="Nombre"
                    onChange={(event) => {
                      const poles = [...block.poles];
                      poles[poleIndex] = { ...pole, name: event.target.value };
                      updateBlock(index, { poles });
                    }}
                  />
                  <textarea
                    className={controlClass}
                    rows={3}
                    value={pole.description}
                    aria-label={`Descripción del polo ${poleIndex + 1}`}
                    placeholder="Descripción"
                    onChange={(event) => {
                      const poles = [...block.poles];
                      poles[poleIndex] = { ...pole, description: event.target.value };
                      updateBlock(index, { poles });
                    }}
                  />
                  <TextListEditor
                    label={`Palabra clave del polo ${poleIndex + 1}`}
                    items={pole.keywords}
                    allowEmpty
                    onChange={(keywords) => {
                      const poles = [...block.poles];
                      poles[poleIndex] = { ...pole, keywords };
                      updateBlock(index, { poles });
                    }}
                  />
                  <button
                    className={buttonClass}
                    type="button"
                    disabled={block.poles.length <= 2}
                    onClick={() =>
                      updateBlock(index, {
                        poles: block.poles.filter((_, itemIndex) => itemIndex !== poleIndex),
                      })
                    }
                  >
                    Quitar polo
                  </button>
                </fieldset>
              ))}
              <button
                className={buttonClass}
                type="button"
                onClick={() =>
                  updateBlock(index, {
                    poles: [
                      ...block.poles,
                      { name: '', description: '', keywords: [] },
                    ],
                  })
                }
              >
                Agregar polo
              </button>
            </div>
          )}

          <label className="block text-sm font-medium text-navy">
            Fuente (autor o libro, opcional)
            <input
              className={`${controlClass} mt-1`}
              maxLength={300}
              value={block.source ?? ''}
              onChange={(event) => updateBlock(index, { source: event.target.value })}
            />
          </label>
        </fieldset>
      ))}
      <label className="block text-sm font-medium text-navy">
        Agregar bloque
        <select
          className={`${controlClass} mt-1`}
          value=""
          onChange={(event) => {
            if (event.target.value) onChange([...value, createBlock(event.target.value)]);
          }}
        >
          <option value="">Selecciona un tipo</option>
          {blockTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default BlockEditor;
