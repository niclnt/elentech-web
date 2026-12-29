import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://dazizijfxauriwrcmsuu.supabase.co'
const supabaseAnonKey = 'sb_publishable_X4T5sVFJSfePNIM5d4Giaw_FVIiIHEb'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)