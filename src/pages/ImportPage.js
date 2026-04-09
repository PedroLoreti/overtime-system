import React, { useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { parseExcelFile, groupByEmployee, MONTHS_PT } from '../lib/excelParser';

export default function ImportPage({ setPage }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewMode, setPreviewMode] = useState('summary');
  const fileRef = useRef();

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) processFile(f);
  }

  function handleFileChange(e) {
    const f = e.target.files[0];
    if (f) processFile(f);
  }

  async function processFile(f) {
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) {
      setError('Por favor, selecione um arquivo Excel (.xlsx, .xls) ou CSV.');
      return;
    }
    setFile(f);
    setError(null);
    setParsed(null);
    setSaved(false);
    setParsing(true);

    try {
      const result = await parseExcelFile(f);
      setParsed(result);
    } catch (err) {
      setError(err.message);
    }
    setParsing(false);
  }

  async function saveToSupabase() {
    if (!parsed) return;
    setSaving(true);
    setProgress(0);

    try {
      const records = parsed.records;
      const batchId = `import_${Date.now()}`;
      const chunkSize = 50;

      // Buscar/criar funcionários e salvar registros
      for (let i = 0; i < records.length; i += chunkSize) {
        const chunk = records.slice(i, i + chunkSize).map(r => ({
          ...r,
          import_batch: batchId
        }));

        const { error: err } = await supabase.from('time_records').insert(chunk);
        if (err) throw err;

        setProgress(Math.round(((i + chunkSize) / records.length) * 90));
      }

      // Salvar histórico de importação
      const totalOT = records.reduce((s, r) => s + (r.overtime_hours || 0), 0);
      const months = [...new Set(records.map(r => r.month).filter(Boolean))];
      const years = [...new Set(records.map(r => r.year).filter(Boolean))];

      await supabase.from('import_history').insert({
        filename: file.name,
        month: months[0] || null,
        year: years[0] || null,
        total_employees: new Set(records.map(r => r.employee_code || r.employee_name)).size,
        total_records: records.length,
        total_overtime: parseFloat(totalOT.toFixed(2))
      });

      setProgress(100);
      setSaved(true);
    } catch (err) {
      setError('Erro ao salvar: ' + err.message);
    }
    setSaving(false);
  }

  const grouped = parsed ? groupByEmployee(parsed.records) : [];
  const totalOT = parsed ? parsed.records.reduce((s, r) => s + (r.overtime_hours || 0), 0) : 0;
  const months = parsed ? [...new Set(parsed.records.map(r => r.month).filter(Boolean))] : [];
  const years = parsed ? [...new Set(parsed.records.map(r => r.year).filter(Boolean))] : [];

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-title">Importar Planilha</h1>
        <p className="page-sub">Importe arquivos Excel com os registros de ponto da equipe</p>
      </div>

      {!parsed && (
        <>
          <div
            className={`upload-zone ${dragging ? 'dragging' : ''}`}
            style={{ marginBottom: '1.5rem' }}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <span className="upload-icon">↑</span>
            {parsing ? (
              <>
                <div className="upload-text">Processando planilha...</div>
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1rem' }}>
                  <div className="spinner" />
                </div>
              </>
            ) : (
              <>
                <div className="upload-text">Arraste o arquivo aqui ou clique para selecionar</div>
                <div className="upload-sub">Suporta .xlsx, .xls e .csv</div>
                {file && <div className="upload-sub" style={{ marginTop: 8, color: '#A78BFA' }}>📎 {file.name}</div>}
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>

          <div className="card">
            <div className="card-title">Formato esperado da planilha</div>
            <p style={{ fontSize: 14, color: 'rgba(240,238,255,0.65)', marginBottom: '1rem', lineHeight: 1.7 }}>
              O sistema detecta automaticamente as colunas. As colunas reconhecidas incluem:
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
              {[
                ['Nome / Colaborador', 'Nome do funcionário'],
                ['Matrícula / Código', 'Código do funcionário'],
                ['Departamento / Setor', 'Área do funcionário'],
                ['Data', 'Data do registro'],
                ['Entrada', 'Horário de entrada'],
                ['Saída', 'Horário de saída'],
                ['Horas Extras', 'Se já calculado'],
                ['Horas Trabalhadas', 'Total trabalhado'],
              ].map(([col, desc]) => (
                <div key={col} style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#A78BFA', marginBottom: 2 }}>{col}</div>
                  <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.45)' }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          ⚠ {error}
          <button
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
            onClick={() => { setError(null); setParsed(null); setFile(null); }}
          >✕</button>
        </div>
      )}

      {saved && (
        <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
          ✓ Importação concluída com sucesso! {parsed?.validRows} registros salvos.
          <button className="btn btn-outline" style={{ marginLeft: 'auto', padding: '4px 12px', fontSize: 12 }} onClick={() => setPage('dashboard')}>
            Ver Dashboard →
          </button>
        </div>
      )}

      {parsed && !saved && (
        <div className="fade-in">
          <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
            ✓ Planilha lida com sucesso! {parsed.validRows} registros válidos de {parsed.totalRows} linhas.
            {months.length > 0 && ` Referência: ${months.map(m => MONTHS_PT[m - 1]).join(', ')} / ${years.join(', ')}`}
          </div>

          {/* Resumo */}
          <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
            <div className="stat-card violet">
              <div className="stat-label">Funcionários</div>
              <div className="stat-value">{grouped.length}</div>
            </div>
            <div className="stat-card teal">
              <div className="stat-label">Registros</div>
              <div className="stat-value">{parsed.validRows}</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-label">Total Extras</div>
              <div className="stat-value">{totalOT.toFixed(1)}h</div>
            </div>
            <div className="stat-card crimson">
              <div className="stat-label">Média/Funcionário</div>
              <div className="stat-value">{grouped.length > 0 ? (totalOT / grouped.length).toFixed(1) : 0}h</div>
            </div>
          </div>

          {/* Tabs de visualização */}
          <div style={{ display: 'flex', gap: 8, marginBottom: '1rem' }}>
            {['summary', 'detail'].map(m => (
              <button
                key={m}
                className={`month-pill ${previewMode === m ? 'active' : ''}`}
                onClick={() => setPreviewMode(m)}
              >
                {m === 'summary' ? 'Resumo por Funcionário' : 'Registros Detalhados'}
              </button>
            ))}
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            {previewMode === 'summary' ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Funcionário</th>
                      <th>Departamento</th>
                      <th className="td-right">Dias</th>
                      <th className="td-right">Horas Trabalhadas</th>
                      <th className="td-right">Horas Extras</th>
                      <th className="td-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grouped.map((emp, i) => {
                      let statusClass = 'ot-ok', statusLabel = 'Normal';
                      if (emp.totalOvertime > 40) { statusClass = 'ot-danger'; statusLabel = 'Crítico'; }
                      else if (emp.totalOvertime > 20) { statusClass = 'ot-warn'; statusLabel = 'Atenção'; }
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 500 }}>{emp.name}</td>
                          <td><span className="chip">{emp.department || '—'}</span></td>
                          <td className="td-right td-muted">{emp.daysWorked}</td>
                          <td className="td-right td-mono">{emp.totalWorked.toFixed(1)}h</td>
                          <td className="td-right td-mono" style={{ fontWeight: 600, color: emp.totalOvertime > 0 ? '#A78BFA' : undefined }}>
                            {emp.totalOvertime.toFixed(1)}h
                          </td>
                          <td className="td-right"><span className={`ot-badge ${statusClass}`}>{statusLabel}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Funcionário</th>
                      <th>Data</th>
                      <th>Entrada</th>
                      <th>Saída</th>
                      <th className="td-right">Trabalhadas</th>
                      <th className="td-right">Extras</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.records.slice(0, 100).map((r, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{r.employee_name}</td>
                        <td className="td-muted">{r.date || '—'}</td>
                        <td className="td-muted td-mono">{r.entry_time || '—'}</td>
                        <td className="td-muted td-mono">{r.exit_time || '—'}</td>
                        <td className="td-right td-mono">{(r.worked_hours || 0).toFixed(1)}h</td>
                        <td className="td-right td-mono" style={{ color: (r.overtime_hours || 0) > 0 ? '#A78BFA' : undefined }}>
                          {(r.overtime_hours || 0).toFixed(1)}h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsed.records.length > 100 && (
                  <div style={{ padding: '0.75rem 1rem', fontSize: 12, color: 'rgba(240,238,255,0.4)', textAlign: 'center' }}>
                    Mostrando 100 de {parsed.records.length} registros
                  </div>
                )}
              </div>
            )}
          </div>

          {saving && (
            <div style={{ marginBottom: '1rem' }}>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <div style={{ fontSize: 12, color: 'rgba(240,238,255,0.5)', textAlign: 'center' }}>
                Salvando registros... {progress}%
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              className="btn btn-primary"
              onClick={saveToSupabase}
              disabled={saving}
            >
              {saving ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Salvando...</> : '✓ Confirmar Importação'}
            </button>
            <button
              className="btn btn-outline"
              onClick={() => { setParsed(null); setFile(null); setSaved(false); }}
              disabled={saving}
            >
              ✕ Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
