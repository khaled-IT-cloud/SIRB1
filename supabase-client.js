// sirb-main/supabase-client.js
const SUPABASE_URL = 'https://ycshqeevwmklrnwlztdd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_hqKith5weqEUZlJmuRAZew_-UPLpeHK';

window.sirbDB = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);