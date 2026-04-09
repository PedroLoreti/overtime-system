import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MONTHS_PT } from '../lib/excelParser';

export default function HistoryPage() {
  const [imports, setImports] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [departments, setDepartments] = useState([]);
  const [viewMode, setViewMode] = useState('imports');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    const [importsRes, deptsRes] = await Promise.all([
      supabase.from('import_history').select('*').order('imported_at', { ascending: false }),
      supabase.from('time_records').select('department').not('department', 'is', null)
    ]);
    setImports(importsRes.data || []);

    // Departamentos únicos
    const depts = [...new Set((deptsRes.data || []).map(r => r.department).filter(Boolean))];
    setDepartments(depts);
    setLoading(false);
  }

  async function loadRecords() {
    setLoading(true);
    let query = supabase.from('time_records').select('*').order('date', { ascending: false }).limit(500);
    if (filterMonth) query = query.eq('month', Number(filterMonth));
    if (filterYear) query = query.eq('year', Number(filterYear));
    if (filterDept) query = query.eq('department', filterDept);
    const { data } = await query;
    setRecords(data || []);
    setLoading(false);
  }

  useEffect(() => {
    if (viewMode === 'records') loadRecords();
  }, [viewMode, filterMonth, filterYear, filterDept]);

  async function deleteImport(importId, filename) {
    if (!window.confirm(`Remover todos os registros da importação "${filename}"?`)) return;
    // Não temos batch_id na import_history, então apagamos pela data
    setLoading(true);
    await supabase.from('import_history').delete().eq('id', importId);
    await loadData();
    setLoading(false);
  }

  async function clearAllRecords() {
    if (!window.confirm('⚠ ATENÇÃO: Isso vai apagar TODOS os registros de horas. Confirmar?')) return;
    if (!window.confirm('Tem certeza? Esta ação não pode ser desfeita!')) return;
    setLoading(true);
    await supabase.from('time_records').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('import_history').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await loadData();
    setLoading(false);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Histórico</h1>
          <p className="page-sub">Histórico de importações e registros de horas</p>
        </div>
        <button className="btn btn-danger" onClick={clearAllRecords} style={{ fontSize: 13 }}>
          ⚠ Limpar Tudo
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem' }}>
        {[
          { id: 'imports', label: '◷ Importações' },
          { id: 'records', label: '☰ Registros' }
        ].map(tab => (
          <button
            key={tab.id}
            className={`month-pill ${viewMode === tab.id ? 'active' : ''}`}
            onClick={() => setViewMode(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
        </div>
      ) : viewMode === 'imports' ? (
        <div className="card">
          <div className="card-title">Importações Realizadas ({imports.length})</div>
          {imports.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon">◷</span>
              <div className="empty-state-text">Nenhuma importação encontrada</div>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Arquivo</th>
                    <th>Período</th>
                    <th className="td-right">Funcionários</th>
                    <th className="td-right">Registros</th>
                    <th className="td-right">Total Extras</th>
                    <th>Importado em</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {imports.map(imp => (
                    <tr key={imp.id}>
                      <td>
                        <div style={{ fontWeight: 500, fontSize: 13 }}>📄 {imp.filename || 'sem nome'}</div>
                      </td>
                      <td>
                        {imp.month && imp.year
                          ? <span className="chip">{MONTHS_PT[imp.month - 1]} / {imp.year}</span>
                          : <span className="td-muted">—</span>
                        }
                      </td>
                      <td className="td-right td-mono">{imp.total_employees || '—'}</td>
                      <td className="td-right td-mono">{imp.total_records || '—'}</td>
                      <td className="td-right td-mono" style={{ color: '#A78BFA', fontWeight: 600 }}>
                        {imp.total_overtime ? `${Number(imp.total_overtime).toFixed(1)}h` : '—'}
                      </td>
                      <td className="td-muted" style={{ fontSize: 12 }}>{formatDate(imp.imported_at)}</td>
                      <td>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => deleteImport(imp.id, imp.filename)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Filtros */}
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', flex: 1, flexWrap: 'wrap' }}>
              <select
                value={filterMonth}
                onChange={e => setFilterMonth(e.target.value)}
                style={{ width: 160 }}
              >
                <option value="">Todos os meses</option>
                {MONTHS_PT.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select
                value={filterYear}
                onChange={e => setFilterYear(e.target.value)}
                style={{ width: 100 }}
              >
                <option value="">Todos os anos</option>
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <select
                value={filterDept}
                onChange={e => setFilterDept(e.target.value)}
                style={{ width: 180 }}
              >
                <option value="">Todos os departamentos</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              Registros de Horas
              {records.length === 500 && <span style={{ color: '#F59E0B', marginLeft: 8, fontSize: 11 }}>(mostrando 500 primeiros)</span>}
            </div>
            {records.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon">☰</span>
                <div className="empty-state-text">Nenhum registro encontrado</div>
                <div className="empty-state-sub">Ajuste os filtros ou importe uma planilha</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Funcionário</th>
                      <th>Departamento</th>
                      <th>Data</th>
                      <th>Entrada</th>
                      <th>Saída</th>
                      <th className="td-right">Trabalhadas</th>
                      <th className="td-right">Extras</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r, i) => (
                      <tr key={r.id || i}>
                        <td style={{ fontWeight: 500 }}>{r.employee_name}</td>
                        <td><span className="chip">{r.department || '—'}</span></td>
                        <td className="td-muted">{r.date || '—'}</td>
                        <td className="td-muted td-mono">{r.entry_time || '—'}</td>
                        <td className="td-muted td-mono">{r.exit_time || '—'}</td>
                        <td className="td-right td-mono">{(r.worked_hours || 0).toFixed(1)}h</td>
                        <td className="td-right td-mono" style={{ color: (r.overtime_hours || 0) > 0 ? '#A78BFA' : undefined, fontWeight: (r.overtime_hours || 0) > 0 ? 600 : 400 }}>
                          {(r.overtime_hours || 0).toFixed(1)}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
