import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { supabase } from '../lib/supabase';
import { MONTHS_PT } from '../lib/excelParser';

export default function Dashboard({ setPage }) {
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [topEmployees, setTopEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => { loadData(); }, [selectedYear]);

  async function loadData() {
    setLoading(true);
    try {
      // Buscar total de registros
      const { data: records } = await supabase
        .from('time_records')
        .select('*')
        .eq('year', selectedYear);

      if (!records || records.length === 0) {
        setStats({ totalOT: 0, totalRecords: 0, avgOT: 0, totalEmployees: 0 });
        setChartData([]);
        setTopEmployees([]);
        setLoading(false);
        return;
      }

      // Estatísticas gerais
      const totalOT = records.reduce((s, r) => s + (r.overtime_hours || 0), 0);
      const employees = new Set(records.map(r => r.employee_code || r.employee_name));
      const avgOT = employees.size > 0 ? totalOT / employees.size : 0;

      setStats({
        totalOT: totalOT.toFixed(1),
        totalRecords: records.length,
        avgOT: avgOT.toFixed(1),
        totalEmployees: employees.size
      });

      // Chart por mês
      const byMonth = {};
      for (let m = 1; m <= 12; m++) {
        byMonth[m] = { month: MONTHS_PT[m - 1].slice(0, 3), totalOT: 0, records: 0 };
      }
      records.forEach(r => {
        if (r.month) {
          byMonth[r.month].totalOT += r.overtime_hours || 0;
          byMonth[r.month].records += 1;
        }
      });
      setChartData(Object.values(byMonth).map(m => ({
        ...m, totalOT: parseFloat(m.totalOT.toFixed(1))
      })));

      // Top funcionários
      const empMap = {};
      records.forEach(r => {
        const key = r.employee_code || r.employee_name;
        if (!empMap[key]) empMap[key] = { name: r.employee_name, dept: r.department, ot: 0 };
        empMap[key].ot += r.overtime_hours || 0;
      });
      const sorted = Object.values(empMap)
        .sort((a, b) => b.ot - a.ot)
        .slice(0, 8)
        .map(e => ({ ...e, ot: parseFloat(e.ot.toFixed(1)) }));
      setTopEmployees(sorted);

    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: '#1E1035', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '10px 14px' }}>
          <p style={{ color: '#A78BFA', fontSize: 12, marginBottom: 4 }}>{label}</p>
          <p style={{ color: '#F0EEFF', fontSize: 14, fontWeight: 600 }}>{payload[0].value}h extras</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fade-in">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Visão geral das horas extras da equipe</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(Number(e.target.value))}
            style={{ width: 'auto', padding: '8px 12px' }}
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setPage('import')}>
            ↑ Importar Planilha
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ width: 40, height: 40 }} />
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card violet">
              <div className="stat-label">Total Horas Extras</div>
              <div className="stat-value">{stats?.totalOT || '0'}h</div>
              <div className="stat-sub">acumulado {selectedYear}</div>
            </div>
            <div className="stat-card teal">
              <div className="stat-label">Funcionários Analisados</div>
              <div className="stat-value">{stats?.totalEmployees || 0}</div>
              <div className="stat-sub">colaboradores únicos</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-label">Média por Funcionário</div>
              <div className="stat-value">{stats?.avgOT || '0'}h</div>
              <div className="stat-sub">média anual de extras</div>
            </div>
            <div className="stat-card crimson">
              <div className="stat-label">Registros Importados</div>
              <div className="stat-value">{stats?.totalRecords || 0}</div>
              <div className="stat-sub">total de lançamentos</div>
            </div>
          </div>

          {chartData.length > 0 && chartData.some(d => d.totalOT > 0) ? (
            <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
              <div className="card">
                <div className="card-title">Horas Extras por Mês — {selectedYear}</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="totalOT" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#7C3AED" />
                        <stop offset="100%" stopColor="#EC4899" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card">
                <div className="card-title">Evolução Mensal</div>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'rgba(240,238,255,0.5)' }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone" dataKey="totalOT"
                      stroke="#14B8A6" strokeWidth={2.5}
                      dot={{ fill: '#14B8A6', r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <div className="empty-state">
                <span className="empty-state-icon">📊</span>
                <div className="empty-state-text">Nenhum dado encontrado para {selectedYear}</div>
                <div className="empty-state-sub">Importe uma planilha para visualizar os gráficos</div>
                <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setPage('import')}>
                  ↑ Importar Agora
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-title">Ranking de Horas Extras — Top 8 Funcionários</div>
            {topEmployees.length === 0 ? (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <div className="empty-state-text">Nenhum funcionário encontrado</div>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Funcionário</th>
                      <th>Departamento</th>
                      <th className="td-right">Horas Extras</th>
                      <th className="td-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topEmployees.map((emp, i) => {
                      const maxBar = topEmployees[0].ot;
                      const pct = Math.round((emp.ot / maxBar) * 100);
                      let statusClass = 'ot-ok';
                      let statusLabel = 'Normal';
                      if (emp.ot > 40) { statusClass = 'ot-danger'; statusLabel = 'Crítico'; }
                      else if (emp.ot > 20) { statusClass = 'ot-warn'; statusLabel = 'Atenção'; }

                      return (
                        <tr key={i}>
                          <td style={{ color: 'rgba(240,238,255,0.35)', width: 40 }}>
                            {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                          </td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{emp.name}</div>
                            <div style={{ position: 'relative', height: 3, background: 'rgba(255,255,255,0.07)', borderRadius: 4, marginTop: 4, width: '100%', maxWidth: 140 }}>
                              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, borderRadius: 4, background: 'linear-gradient(90deg, #7C3AED, #EC4899)' }} />
                            </div>
                          </td>
                          <td><span className="chip">{emp.dept || '—'}</span></td>
                          <td className="td-right td-mono" style={{ fontWeight: 600, fontSize: 15 }}>{emp.ot}h</td>
                          <td className="td-right"><span className={`ot-badge ${statusClass}`}>{statusLabel}</span></td>
                        </tr>
                      );
                    })}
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
