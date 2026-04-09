import React, { useState } from 'react';
import Dashboard from './pages/Dashboard';
import ImportPage from './pages/ImportPage';
import MetricsPage from './pages/MetricsPage';
import ComparativePage from './pages/ComparativePage';
import HistoryPage from './pages/HistoryPage';
import './App.css';

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const nav = [
    { id: 'dashboard', label: 'Dashboard', icon: '⬡' },
    { id: 'import', label: 'Importar Planilha', icon: '↑' },
    { id: 'metrics', label: 'Metas & Métricas', icon: '◎' },
    { id: 'comparative', label: 'Comparativo', icon: '⇄' },
    { id: 'history', label: 'Histórico', icon: '◷' },
  ];

  return (
    <div className="app">
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">HE</div>
          {sidebarOpen && (
            <div className="brand-text">
              <span className="brand-title">HoraExtra</span>
              <span className="brand-sub">RH Analytics</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {nav.map(item => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              onClick={() => setPage(item.id)}
              title={item.label}
            >
              <span className="nav-icon">{item.icon}</span>
              {sidebarOpen && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? '◀' : '▶'}
        </button>
      </aside>

      <main className="main-content">
        <div className="page-wrapper">
          {page === 'dashboard' && <Dashboard setPage={setPage} />}
          {page === 'import' && <ImportPage setPage={setPage} />}
          {page === 'metrics' && <MetricsPage />}
          {page === 'comparative' && <ComparativePage />}
          {page === 'history' && <HistoryPage />}
        </div>
      </main>
    </div>
  );
}
