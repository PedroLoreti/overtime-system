import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL || 'https://jwtwvdyicorkvílmqnfk.supabase.co';
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3dHd2ZHlpY29ya3ZpbG1xbmZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3NDQzMjAsImV4cCI6MjA5MTMyMDMyMH0.hLkg5goh2g3SMngMvTDLPEqKPvaEU8zIsLbDS_U7mtY';

export const supabase = createClient(supabaseUrl, supabaseKey);
