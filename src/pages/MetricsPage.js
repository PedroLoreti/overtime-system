import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { MONTHS_PT } from '../lib/excelParser';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [alert, setAlert] = useState(null);

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [form, setForm] = useState({
    name: '',
    month: currentMonth,
    year: currentYear,
    department: '',
    max_overtime_hours: '',
    alert_threshold: '',
    description: ''
  });

  useEffect(() => { loadMetrics(); }, []);

  async function loadMetrics() {
    setLoading(true);
    const { data } = await supabase
      .from('overtime_metrics')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    setMetrics(data || []);
    setLoading(false);
  }

  function resetForm() {
    setForm({ name: '', month: currentMonth, year: currentYear, department: '', max_overtime_hours: '', alert_threshold: '', description: '' });
    setEditingId(null);
    setShowForm(false);
  }

  async function saveMetric() {
    if (!form.name || !form.max_overtime_hours) {
      setAlert({ type: 'error', msg: 'Preencha pelo menos o nome e o limite de horas.' });
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      month: Number(form.month),
      year: Number(form.year),
      max_overtime_hours: Number(form.max_overtime_hours),
      alert_threshold: form.alert_threshold ? Number(form.alert_threshold) : null
    };

    let err;
    if (editingId) {
      ({ error: err } = await supabase.from('overtime_metrics').update(payload).eq('id', editingId));
    } else {
      ({ error: err } = await supabase.from('overtime_metrics').insert(payload));
    }

    if (err) {
      setAlert({ type: 'error', msg: 'Erro ao salvar: ' + err.message });
    } else {
      setAlert({ type: 'success', msg: editingId ? 'Métrica atualizada!' : 'Métrica criada com sucesso!' });
      resetForm();
      loadMetrics();
    }
    setSaving(false);
  }

  async function deleteMetric(id) {
    if (!window.confirm('Remover esta métrica?')) return;
    await supabase.from('overtime_metrics').delete().eq('id', id);
    loadMetrics();
  }

  function editMetric(m) {
    setForm({
      name: m.name,
      month: m.month,
      year: m.year,
      department: m.department || '',
      max_overtime_hours: m.max_overtime_hours,
      alert_threshold: m.alert_threshold || '',
      description: m.description || ''
    });
    setEditingId(m.id);
    setShowForm(true);
  }

  const pct = (threshold, max) => {
    if (!threshold || !max) return null;
    return Math.round((threshold / max) * 100);
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Metas & Métricas</h1>
          <p className="page-sub">Defina limites e alertas de horas extras por período</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditingId(null); }}>
          + Nova Métrica
        </button>
      </div>

      {alert && (
        <div className={`alert ${alert.type === 'error' ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: '1.5rem' }}>
          {alert.msg}
          <button style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }} onClick={() => setAlert(null)}>✕</button>
        </div>
      )}

      {showForm && (
        <div className="card fade-in" style={{ marginBottom: '1.5rem', borderColor: 'rgba(124,58,237,0.3)', borderWidth: 1 }}>
          <div className="card-title">{editingId ? 'Editar Métrica' : 'Nova Métrica'}</div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Nome da Métrica *</label>
              <input type="text" placeholder="Ex: Limite Mensal RH" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Departamento (opcional)</label>
              <input type="text" placeholder="Todos os departamentos" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
            </div>
          </div>

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Mês</label>
              <select value={form.month} onChange={e => setForm({ ...form, month: Number(e.target.value) })}>
                {MONTHS_PT.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Ano</label>
              <select value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })}>
                {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Limite Máximo (horas) *</label>
              <input type="number" placeholder="Ex: 44" min="0" step="0.5" value={form.max_overtime_hours} onChange={e => setForm({ ...form, max_overtime_hours: e.target.value })} />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Limite de Alerta (horas)</label>
              <input type="number" placeholder="Ex: 30 (notifica antes de atingir o máximo)" min="0" step="0.5" value={form.alert_threshold} onChange={e => setForm({ ...form, alert_threshold: e.target.value })} />
              {form.alert_threshold && form.max_overtime_hours && (
                <div style={{ fontSize: 12, color: '#F59E0B', marginTop: 4 }}>
                  Alerta em {pct(form.alert_threshold, form.max_overtime_hours)}% do limite
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Descrição</label>
              <input type="text" placeholder="Observações adicionais" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button className="btn btn-primary" onClick={saveMetric} disabled={saving}>
              {saving ? <><div className="spinner" style={{ width: 14, height: 14 }} /> Salvando...</> : '✓ Salvar Métrica'}
            </button>
            <button className="btn btn-outline" onClick={resetForm}>Cancelar</button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
        </div>
      ) : metrics.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon">◎</span>
            <div className="empty-state-text">Nenhuma métrica definida ainda</div>
            <div className="empty-state-sub">Crie uma métrica para definir limites e alertas de horas extras</div>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowForm(true)}>
              + Criar Primeira Métrica
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {metrics.map(m => {
            const alertPct = pct(m.alert_threshold, m.max_overtime_hours);
            return (
              <div key={m.id} className="card" style={{ position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <div>
                    <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 700, fontSize: 16, marginBottom: 2 }}>{m.name}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="chip">{MONTHS_PT[m.month - 1]} {m.year}</span>
                      {m.department && <span className="chip">{m.department}</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-outline" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => editMetric(m)}>✏</button>
                    <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => deleteMetric(m.id)}>✕</button>
                  </div>
                </div>

                <div className="divider" style={{ margin: '0.75rem 0' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.45)', marginBottom: 2 }}>Limite Máximo</div>
                    <div style={{ fontSize: 22, fontFamily: 'Syne, sans-serif', fontWeight: 700, color: '#A78BFA' }}>
                      {m.max_overtime_hours}h
                    </div>
                  </div>
                  {m.alert_threshold && (
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.45)', marginBottom: 2 }}>Alerta em</div>
                      <div style={{ fontSize: 22, fontFamily: 'Syne, sans-serif', fontWeight: 700, color: '#F59E0B' }}>
                        {m.alert_threshold}h
                      </div>
                    </div>
                  )}
                </div>

                {m.alert_threshold && (
                  <div style={{ marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'rgba(240,238,255,0.45)', marginBottom: 4 }}>
                      <span>0h</span>
                      <span>Alerta: {alertPct}%</span>
                      <span>{m.max_overtime_hours}h</span>
                    </div>
                    <div className="progress-bar" style={{ height: 8 }}>
                      <div style={{ height: '100%', width: `${alertPct}%`, background: 'linear-gradient(90deg, #14B8A6, #F59E0B)', borderRadius: 10 }} />
                    </div>
                  </div>
                )}

                {m.description && (
                  <div style={{ fontSize: 12, color: 'rgba(240,238,255,0.45)', marginTop: '0.5rem', fontStyle: 'italic' }}>
                    {m.description}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
