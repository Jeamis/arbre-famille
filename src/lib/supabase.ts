import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const cle = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configure = !!url && !!cle
export const supabase = createClient(url || 'http://localhost', cle || 'cle-manquante')
