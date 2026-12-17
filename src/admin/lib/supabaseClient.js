import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // The admin session ends when the tab closes.
    storage: window.sessionStorage,
    // Password login only. The URL hash belongs to HashRouter.
    detectSessionInUrl: false,
  },
})
