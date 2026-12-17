import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { hasAdminSession, login } from '../lib/auth'
import styles from './AuthGate.module.css'

const AuthGate = ({ children }) => {
  const [status, setStatus] = useState('checking')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    hasAdminSession()
      .catch(() => false)
      .then((ok) => { if (active) setStatus(ok ? 'in' : 'out') })

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setStatus('out')
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await login(email.trim(), password)
      setPassword('')
      setStatus('in')
    } catch (err) {
      setError(err.message)
    }
    setSubmitting(false)
  }

  if (status === 'in') return children
  if (status === 'checking') return <div className={styles.container} aria-busy="true" />

  return (
    <div className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <h2>Admin Login</h2>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          aria-label="Email"
          autoComplete="username"
          className={styles.input}
          required
          autoFocus
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          aria-label="Password"
          autoComplete="current-password"
          className={styles.input}
          required
        />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.button} disabled={submitting}>
          {submitting ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  )
}

export default AuthGate
