-- Execute este SQL no Supabase SQL Editor para criar as tabelas

-- Tabela de funcionários
CREATE TABLE IF NOT EXISTS employees (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT,
  position TEXT,
  employee_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de registros de horas
CREATE TABLE IF NOT EXISTS time_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  employee_code TEXT,
  department TEXT,
  date DATE NOT NULL,
  entry_time TIME,
  exit_time TIME,
  regular_hours DECIMAL(5,2) DEFAULT 8,
  worked_hours DECIMAL(5,2),
  overtime_hours DECIMAL(5,2) DEFAULT 0,
  month INTEGER,
  year INTEGER,
  import_batch TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de métricas/metas
CREATE TABLE IF NOT EXISTS overtime_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  department TEXT,
  max_overtime_hours DECIMAL(5,2),
  alert_threshold DECIMAL(5,2),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(month, year, department)
);

-- Tabela de importações
CREATE TABLE IF NOT EXISTS import_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  filename TEXT,
  month INTEGER,
  year INTEGER,
  total_employees INTEGER,
  total_records INTEGER,
  total_overtime DECIMAL(8,2),
  imported_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (opcional, pode desabilitar para teste)
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE overtime_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE import_history ENABLE ROW LEVEL SECURITY;

-- Políticas permissivas (ajuste conforme necessário)
CREATE POLICY "Allow all" ON employees FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON time_records FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON overtime_metrics FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all" ON import_history FOR ALL USING (true) WITH CHECK (true);
