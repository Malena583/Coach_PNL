import { useState } from 'react';
import ContentCrudPage from '../../components/crud/ContentCrudPage.jsx';
import {
  musicCategoryCrudConfig,
  musicTrackCrudConfig,
} from './musicCrudConfig.js';

function MusicAdminPage() {
  const [activeTab, setActiveTab] = useState('tracks');
  const tabs = [
    { key: 'tracks', label: 'Pistas', config: musicTrackCrudConfig },
    { key: 'categories', label: 'Categorías', config: musicCategoryCrudConfig },
  ];
  const activeConfig = tabs.find((tab) => tab.key === activeTab)?.config;

  return (
    <section>
      <nav className="mb-5 flex gap-2 border-b border-soft" aria-label="Gestión de música">
        {tabs.map((tab) => (
          <button
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === tab.key
                ? 'border-b-2 border-primary text-primary'
                : 'text-navy hover:bg-soft'
            }`}
            key={tab.key}
            type="button"
            aria-current={activeTab === tab.key ? 'page' : undefined}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <ContentCrudPage config={activeConfig} />
    </section>
  );
}

export default MusicAdminPage;
