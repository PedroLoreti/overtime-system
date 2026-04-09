import * as XLSX from 'xlsx';
import { differenceInMinutes, parse } from 'date-fns';

// Tenta interpretar hora no formato HH:MM ou decimal
function parseTime(value) {
  if (!value) return null;
  
  // Número decimal do Excel (fração do dia)
  if (typeof value === 'number') {
    const totalMinutes = Math.round(value * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }
  
  const str = String(value).trim();
  
  // HH:MM
  if (/^\d{1,2}:\d{2}$/.test(str)) return str;
  
  // HH:MM:SS
  if (/^\d{1,2}:\d{2}:\d{2}$/.test(str)) return str.slice(0, 5);
  
  return null;
}

// Calcula horas trabalhadas e extras
function calcHours(entryStr, exitStr, regularHours = 8) {
  if (!entryStr || !exitStr) return { worked: 0, overtime: 0 };
  
  try {
    const base = new Date(2000, 0, 1);
    const [eh, em] = entryStr.split(':').map(Number);
    const [xh, xm] = exitStr.split(':').map(Number);
    
    const entry = new Date(base);
    entry.setHours(eh, em, 0);
    
    const exit = new Date(base);
    exit.setHours(xh, xm, 0);
    
    // Se saída é antes da entrada, assume dia seguinte
    if (exit <= entry) exit.setDate(exit.getDate() + 1);
    
    const workedMinutes = differenceInMinutes(exit, entry);
    const worked = parseFloat((workedMinutes / 60).toFixed(2));
    const overtime = parseFloat(Math.max(0, worked - regularHours).toFixed(2));
    
    return { worked, overtime };
  } catch {
    return { worked: 0, overtime: 0 };
  }
}

// Normaliza data do Excel
function parseDate(value) {
  if (!value) return null;
  
  // Número serial do Excel
  if (typeof value === 'number') {
    const date = new Date(Math.round((value - 25569) * 86400 * 1000));
    return date.toISOString().split('T')[0];
  }
  
  const str = String(value).trim();
  
  // DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(str)) {
    const [d, m, y] = str.split('/');
    return `${y}-${m}-${d}`;
  }
  
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  
  return null;
}

// Mapeamento flexível de colunas
function findColumn(headers, candidates) {
  const lowerHeaders = headers.map(h => String(h || '').toLowerCase().trim());
  for (const candidate of candidates) {
    const idx = lowerHeaders.findIndex(h => h.includes(candidate.toLowerCase()));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: false });
        
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
        
        if (rows.length < 2) {
          reject(new Error('Planilha vazia ou sem dados suficientes'));
          return;
        }
        
        // Primeira linha = cabeçalhos
        const headers = rows[0].map(h => String(h || '').trim());
        
        // Detectar colunas automaticamente
        const colMap = {
          name: findColumn(headers, ['nome', 'funcionário', 'colaborador', 'employee', 'name']),
          code: findColumn(headers, ['matrícula', 'código', 'code', 'id', 'registro', 'chapa']),
          department: findColumn(headers, ['departamento', 'setor', 'department', 'área', 'area']),
          date: findColumn(headers, ['data', 'date', 'dia']),
          entry: findColumn(headers, ['entrada', 'entry', 'início', 'inicio', 'ponto entrada', 'horário entrada']),
          exit: findColumn(headers, ['saída', 'saida', 'exit', 'fim', 'ponto saída', 'horário saída']),
          worked: findColumn(headers, ['horas trabalhadas', 'worked', 'total horas', 'hrs trabalhadas']),
          overtime: findColumn(headers, ['horas extras', 'overtime', 'extra', 'he', 'hrs extras']),
          regular: findColumn(headers, ['horas normais', 'jornada', 'regular', 'hrs normais'])
        };
        
        const records = [];
        const errors = [];
        
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.every(cell => cell === null || cell === '')) continue;
          
          const name = colMap.name >= 0 ? String(row[colMap.name] || '').trim() : '';
          if (!name) continue;
          
          const code = colMap.code >= 0 ? String(row[colMap.code] || '').trim() : '';
          const department = colMap.department >= 0 ? String(row[colMap.department] || '').trim() : '';
          const dateStr = colMap.date >= 0 ? parseDate(row[colMap.date]) : null;
          const entryStr = colMap.entry >= 0 ? parseTime(row[colMap.entry]) : null;
          const exitStr = colMap.exit >= 0 ? parseTime(row[colMap.exit]) : null;
          
          let worked = 0;
          let overtime = 0;
          
          // Se já tem horas calculadas na planilha, usar
          if (colMap.worked >= 0 && row[colMap.worked] !== null) {
            worked = parseFloat(row[colMap.worked]) || 0;
            if (typeof row[colMap.worked] === 'number' && row[colMap.worked] < 1) {
              worked = parseFloat((row[colMap.worked] * 24).toFixed(2));
            }
          }
          
          if (colMap.overtime >= 0 && row[colMap.overtime] !== null) {
            overtime = parseFloat(row[colMap.overtime]) || 0;
            if (typeof row[colMap.overtime] === 'number' && row[colMap.overtime] < 1) {
              overtime = parseFloat((row[colMap.overtime] * 24).toFixed(2));
            }
          }
          
          // Se não tem, calcular a partir de entrada/saída
          if (worked === 0 && entryStr && exitStr) {
            const calc = calcHours(entryStr, exitStr);
            worked = calc.worked;
            overtime = calc.overtime;
          }
          
          let month = null;
          let year = null;
          if (dateStr) {
            const d = new Date(dateStr + 'T00:00:00');
            month = d.getMonth() + 1;
            year = d.getFullYear();
          }
          
          records.push({
            employee_name: name,
            employee_code: code,
            department,
            date: dateStr,
            entry_time: entryStr,
            exit_time: exitStr,
            regular_hours: 8,
            worked_hours: worked,
            overtime_hours: overtime,
            month,
            year
          });
        }
        
        resolve({
          records,
          headers,
          colMap,
          totalRows: rows.length - 1,
          validRows: records.length,
          errors
        });
        
      } catch (err) {
        reject(new Error('Erro ao processar planilha: ' + err.message));
      }
    };
    
    reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
    reader.readAsArrayBuffer(file);
  });
}

export function groupByEmployee(records) {
  const groups = {};
  
  for (const r of records) {
    const key = r.employee_code || r.employee_name;
    if (!groups[key]) {
      groups[key] = {
        name: r.employee_name,
        code: r.employee_code,
        department: r.department,
        records: [],
        totalWorked: 0,
        totalOvertime: 0,
        daysWorked: 0
      };
    }
    groups[key].records.push(r);
    groups[key].totalWorked += r.worked_hours || 0;
    groups[key].totalOvertime += r.overtime_hours || 0;
    groups[key].daysWorked += 1;
  }
  
  return Object.values(groups).sort((a, b) => b.totalOvertime - a.totalOvertime);
}

export const MONTHS_PT = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];
