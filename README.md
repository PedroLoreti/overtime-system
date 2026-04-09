# HoraExtra — Sistema de Gestão de Horas Extras

Sistema web para RH calcular, importar e comparar horas extras de funcionários.

## Funcionalidades

- 📊 **Dashboard** — Visão geral com gráficos de horas extras por mês/funcionário
- 📁 **Importação de Planilhas** — Suporte a .xlsx, .xls e .csv com detecção automática de colunas
- 🎯 **Metas & Métricas** — Defina limites e alertas de horas extras por período/departamento
- ⇄ **Comparativo** — Compare dois períodos lado a lado, veja variação por funcionário
- 📋 **Histórico** — Veja e filtre todos os registros importados

## Configuração do Supabase

### 1. Criar tabelas

Acesse o **SQL Editor** do seu projeto Supabase e execute o arquivo:

```
src/lib/schema.sql
```

### 2. Verificar URL do projeto

A URL do Supabase deve estar no formato:
```
https://[REF].supabase.co
```

Verifique no painel do Supabase em: **Settings → API**

## Deploy no Vercel

### Passo 1 — Enviar para o GitHub
```bash
git init
git add .
git commit -m "feat: sistema de horas extras"
git remote add origin https://github.com/PedroLoreti/overtime-system.git
git push -u origin main
```

### Passo 2 — Conectar ao Vercel
1. Acesse [vercel.com](https://vercel.com) e faça login
2. Clique em **"Add New Project"**
3. Selecione o repositório do GitHub
4. Configure as variáveis de ambiente:

| Nome | Valor |
|------|-------|
| `REACT_APP_SUPABASE_URL` | URL do seu Supabase |
| `REACT_APP_SUPABASE_ANON_KEY` | Chave anon do Supabase |

5. Clique em **Deploy**

## Formato da Planilha

O sistema detecta automaticamente as colunas. Nomes suportados:

| Coluna | Sinônimos aceitos |
|--------|-------------------|
| Nome | nome, funcionário, colaborador, employee, name |
| Matrícula | matrícula, código, code, id, registro, chapa |
| Departamento | departamento, setor, department, área |
| Data | data, date, dia |
| Entrada | entrada, entry, início, ponto entrada |
| Saída | saída, exit, fim, ponto saída |
| Horas Extras | horas extras, overtime, extra, he |
| Horas Trabalhadas | horas trabalhadas, worked, total horas |

### Cálculo automático
Se a planilha não tiver horas já calculadas, o sistema calcula:
- **Horas trabalhadas** = saída - entrada
- **Horas extras** = horas trabalhadas - 8h (jornada padrão)

## Desenvolvimento Local

```bash
npm install
npm start
```

## Tecnologias
- React 18
- Supabase (banco de dados)
- Recharts (gráficos)
- XLSX (leitura de planilhas)
- Vercel (hospedagem)
