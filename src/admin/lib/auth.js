import { supabase } from './supabaseClient'

// The database decides who is an admin. This only controls what the panel shows;
// every table enforces the same rule itself (see supabase/admin-auth.sql).
const isAdmin = async () => {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) throw error
  return data === true
}

export const logout = () => supabase.auth.signOut({ scope: 'local' })

export const login = async (email, password) => {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  let allowed = false
  try {
    allowed = await isAdmin()
  } finally {
    if (!allowed) await logout()
  }
  if (!allowed) throw new Error('This account is not an admin')
}

export const hasAdminSession = async () => {
  const { data } = await supabase.auth.getSession()
  return data.session ? isAdmin() : false
}
