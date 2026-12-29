import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://dazizijfxauriwrcmsuu.supabase.co'

const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_X4T5sVFJSfePNIM5d4Giaw_FVIiIHEb'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)