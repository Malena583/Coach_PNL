import { sectionTabs } from './caseFileSchema.js';

function CaseFileTabs({ activeSection, caseFile, onSelect }) {
  return (
    <nav
      className="mb-5 flex gap-2 overflow-x-auto border-b border-soft pb-2"
      aria-label="Secciones de la ficha"
    >
      {sectionTabs.map(({ key, label }) => (
        <button
          className={`shrink-0 rounded-md px-3 py-2 text-sm font-medium ${
            activeSection === key
              ? 'bg-primary text-white'
              : 'text-navy hover:bg-soft'
          }`}
          type="button"
          key={key}
          aria-current={activeSection === key ? 'page' : undefined}
          onClick={() => onSelect(key)}
        >
          {label}
          {key === 'privateCoach' && caseFile?.referralSignalsPresent ? ' · !' : ''}
        </button>
      ))}
    </nav>
  );
}

export default CaseFileTabs;
