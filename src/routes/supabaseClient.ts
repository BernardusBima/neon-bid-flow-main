import { createClient } from '@supabase/supabase-js';

// HAPUS "/rest/v1/" di akhir URL
const supabaseUrl = 'https://hdnvomjycygajafvnipv.supabase.co';

// Pastikan ini adalah "anon" / "public" key dari Supabase (biasanya berawalan eyJ...)
const supabaseAnonKey = 'sb_publishable_hejghofmMxZLS-pjorlB6g_sKylz0Aq'; // <-- Ganti dengan key 'eyJ...' jika ini salah ambil

export const supabase = createClient(supabaseUrl, supabaseAnonKey);