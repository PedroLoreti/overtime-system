import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from 'recharts';
import { supabase } from '../lib/supabase';
import { MONTHS_PT } from '../lib/excelParser';

export default function ComparativePage() {
  const [loading, setLoading] = useState(true);
  const [monthA, setMonthA] = useState({ month: new Date().getMonth(), year: new Date().getFullYear() });
  const [monthB, setMonthB] = useState({ month: new Date().getMonth() + 1 > 12 ? 1 : new Date().getMonth() + 1, year: new Date().getFullYear() });
  const [dataA, setDataA] = useState([]);
  const [dataB, setDataB] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [compareMode, setCompareMode] = useState('months');

  const years = [2024, 2025, 2026];

  useEffect(() => { loadAll(); }, [monthA, monthB]);

  async function loadAll() {
    setLoading(true);
    const [resA, resB, resMet] = await Promise.all([
      supabase.from('time_records').select('*').eq('month', monthA.month).eq('year', monthA.year),
      supabase.from('time_records').select('*').eq('month', monthB.month).eq('year', monthB.year),
      supabase.from('overtime_metrics').select('*')
    ]);

    setDataA(resA.data || []);
    setDataB(resB.data || []);
    setMetrics(resMet.data || []);
    setLoading(false);
  }

  // Agrupar por funcionário
  function groupData(records) {
    const map = {};
    records.forEach(r => {
      const key = r.employee_code || r.employee_name;
      if (!map[key]) map[key] = { name: r.employee_name, dept: r.department, ot: 0, worked: 0 };
      map[key].ot += r.overtime_hours || 0;
      map[key].worked += r.worked_hours || 0;
    });
    return map;
  }

  const groupA = groupData(dataA);
  const groupB = groupData(dataB);

  // Comparativo lado a lado por funcionário
  const allEmployees = new Set([...Object.keys(groupA), ...Object.keys(groupB)]);
  const compareData = [...allEmployees].map(key => ({
    name: (groupA[key] || groupB[key])?.name || key,
    nameShort: ((groupA[key] || groupB[key])?.name || key).split(' ')[0],
    mesA: parseFloat((groupA[key]?.ot || 0).toFixed(1)),
    mesB: parseFloat((groupB[key]?.ot || 0).toFixed(1)),
    delta: parseFloat(((groupB[key]?.ot || 0) - (groupA[key]?.ot || 0)).toFixed(1))
  })).sort((a, b) => (b.mesA + b.mesB) - (a.mesA + a.mesB)).slice(0, 15);

  // Totais
  const totalA = dataA.reduce((s, r) => s + (r.overtime_hours || 0), 0);
  const totalB = dataB.reduce((s, r) => s + (r.overtime_hours || 0), 0);
  const delta = totalB - totalA;
  const empA = new Set(dataA.map(r => r.employee_code || r.employee_name)).size;
  const empB = new Set(dataB.map(r => r.employee_code || r.employee_name)).size;

  // Métricas aplicáveis
  const metricA = metrics.find(m => m.month === monthA.month && m.year === monthA.year);
  const metricB = metrics.find(m => m.month === monthB.month && m.year === monthB.year);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: '#1E1035', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '10px 14px' }}>
          <p style={{ color: 'rgba(240,238,255,0.7)', fontSize: 12, marginBottom: 6 }}>{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color, fontSize: 13, fontWeight: 600 }}>{p.name}: {p.value}h</p>
          ))}
        </div>
      );
    }
    return null;
  };

  const labelA = `${MONTHS_PT[monthA.month - 1]}/${monthA.year}`;
  const labelB = `${MONTHS_PT[monthB.month - 1]}/${monthB.year}`;

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-title">Comparativo</h1>
        <p className="page-sub">Compare horas extras entre períodos e valide metas</p>
      </div>

      {/* Seleção de períodos */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Selecione os Períodos</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '1rem', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 12, color: 'rgba(240,238,255,0.5)', marginBottom: 6, fontWeight: 600 }}>PERÍODO A</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={monthA.month} onChange={e => setMonthA({ ...monthA, month: Number(e.target.value) })}>
                {MONTHS_PT.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select value={monthA.year} onChange={e => setMonthA({ ...monthA, year: Number(e.target.value) })} style={{ width: 90 }}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div style={{ textAlign: 'center', color: 'rgba(240,238,255,0.3)', fontSize: 20 }}>⇄</div>
          <div>
            <div style={{ fontSize: 12, color: 'rgba(240,238,255,0.5)', marginBottom: 6, fontWeight: 600 }}>PERÍODO B</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={monthB.month} onChange={e => setMonthB({ ...monthB, month: Number(e.target.value) })}>
                {MONTHS_PT.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
              <select value={monthB.year} onChange={e => setMonthB({ ...monthB, year: Number(e.target.value) })} style={{ width: 90 }}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
          <div className="spinner" style={{ width: 36, height: 36 }} />
        </div>
      ) : (
        <>
          {/* Resumo comparativo */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '1rem', marginBottom: '1.5rem', alignItems: 'stretch' }}>
            {/* Card A */}
            <div className="card" style={{ borderColor: 'rgba(124,58,237,0.25)' }}>
              <div style={{ fontSize: 12, color: '#A78BFA', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>
                {labelA}
              </div>
              <div style={{ fontSize: 36, fontFamily: 'Syne, sans-serif', fontWeight: 800, color: '#A78BFA', marginBottom: 4 }}>
                {totalA.toFixed(1)}h
              </div>
              <div style={{ fontSize: 13, color: 'rgba(240,238,255,0.5)' }}>horas extras totais</div>
              <div className="divider" />
              <div style={{ fontSize: 13, color: 'rgba(240,238,255,0.6)' }}>{empA} funcionários · {dataA.length} registros</div>
              {metricA && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.4)', marginBottom: 4 }}>Meta: {metricA.max_overtime_hours}h</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(100, (totalA / metricA.max_overtime_hours) * 100)}%` }} />
                  </div>
                  <div style={{ fontSize: 11, color: totalA > metricA.max_overtime_hours ? '#EF4444' : '#10B981', marginTop: 4 }}>
                    {totalA > metricA.max_overtime_hours ? `⚠ ${(totalA - metricA.max_overtime_hours).toFixed(1)}h acima do limite` : `✓ Dentro do limite`}
                  </div>
                </div>
              )}
            </div>

            {/* Delta */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minWidth: 90 }}>
              <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.4)', marginBottom: 4 }}>variação</div>
              <div style={{
                fontSize: 28, fontFamily: 'Syne, sans-serif', fontWeight: 800,
                color: delta > 0 ? '#EF4444' : delta < 0 ? '#10B981' : 'rgba(240,238,255,0.4)'
              }}>
                {delta > 0 ? '+' : ''}{delta.toFixed(1)}h
              </div>
              <div style={{ fontSize: 12, color: 'rgba(240,238,255,0.4)' }}>
                {delta > 0 ? '↑ aumento' : delta < 0 ? '↓ redução' : '= igual'}
              </div>
            </div>

            {/* Card B */}
            <div className="card" style={{ borderColor: 'rgba(20,184,166,0.25)' }}>
              <div style={{ fontSize: 12, color: '#5EEAD4', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>
                {labelB}
              </div>
              <div style={{ fontSize: 36, fontFamily: 'Syne, sans-serif', fontWeight: 800, color: '#5EEAD4', marginBottom: 4 }}>
                {totalB.toFixed(1)}h
              </div>
              <div style={{ fontSize: 13, color: 'rgba(240,238,255,0.5)' }}>horas extras totais</div>
              <div className="divider" />
              <div style={{ fontSize: 13, color: 'rgba(240,238,255,0.6)' }}>{empB} funcionários · {dataB.length} registros</div>
              {metricB && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div style={{ fontSize: 11, color: 'rgba(240,238,255,0.4)', marginBottom: 4 }}>Meta: {metricB.max_overtime_hours}h</div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${Math.min(100, (totalB / metricB.max_overtime_hours) * 100)}%`, background: 'linear-gradient(90deg, #14B8A6, #10B981)' }} />
                  </div>
                  <div style={{ fontSize: 11, color: totalB > metricB.max_overtime_hours ? '#EF4444' : '#10B981', marginTop: 4 }}>
                    {totalB > metricB.max_overtime_hours ? `⚠ ${(totalB - metricB.max_overtime_hours).toFixed(1)}h acima do limite` : `✓ Dentro do limite`}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Gráfico comparativo */}
          {compareData.length > 0 ? (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div className="card-title">Comparativo por Funcionário</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={compareData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="nameShort" tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'rgba(240,238,255,0.6)' }} />
                  <Bar dataKey="mesA" name={labelA} fill="#7C3AED" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="mesB" name={labelB} fill="#14B8A6" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div className="empty-state">
                <span className="empty-state-icon">⇄</span>
                <div className="empty-state-text">Nenhum dado nos períodos selecionados</div>
                <div className="empty-state-sub">Importe planilhas para ver o comparativo</div>
              </div>
            </div>
          )}

          {/* Tabela comparativa detalhada */}
          {compareData.length > 0 && (
            <div className="card">
              <div className="card-title">Detalhamento por Colaborador</div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Funcionário</th>
                      <th className="td-right">{labelA}</th>
                      <th className="td-right">{labelB}</th>
                      <th className="td-right">Variação</th>
                      <th className="td-right">Tendência</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareData.map((row, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 500 }}>{row.name}</td>
                        <td className="td-right td-mono" style={{ color: '#A78BFA' }}>{row.mesA}h</td>
                        <td className="td-right td-mono" style={{ color: '#5EEAD4' }}>{row.mesB}h</td>
                        <td className="td-right td-mono" style={{ color: row.delta > 0 ? '#EF4444' : row.delta < 0 ? '#10B981' : 'rgba(240,238,255,0.4)', fontWeight: 600 }}>
                          {row.delta > 0 ? '+' : ''}{row.delta}h
                        </td>
                        <td className="td-right">
                          {row.delta > 5 ? <span className="ot-badge ot-danger">↑ Alta</span>
                            : row.delta > 0 ? <span className="ot-badge ot-warn">↑ Leve</span>
                            : row.delta < -5 ? <span className="ot-badge ot-ok">↓ Redução</span>
                            : row.delta < 0 ? <span className="ot-badge ot-ok">↓ Leve</span>
                            : <span className="ot-badge" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(240,238,255,0.4)' }}>= Estável</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
