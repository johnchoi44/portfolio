import React, { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { summarize, todayIso } from '../lib/dayCount'
import { formatBlogDate as formatDate } from '../../utils/formatDate'
import styles from './DayCounter.module.css'

const EMPTY_PERIOD = { start_date: '', end_date: '', note: '' }

const DayCounter = () => {
  const [counter, setCounter] = useState(null)
  const [periods, setPeriods] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState(null) // { label, limit_days } while editing
  const [draft, setDraft] = useState(null) // period being added (no id) or edited

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('day_counters')
      .select('id, label, limit_days, day_counter_periods(id, start_date, end_date, note)')
      .maybeSingle()
    if (loadError) {
      setError('Failed to load: ' + loadError.message)
    } else {
      setCounter(data)
      setPeriods((data?.day_counter_periods ?? []).sort((a, b) => b.start_date.localeCompare(a.start_date)))
      if (!data) setSettings({ label: '', limit_days: '' })
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // Runs one write, then reloads. Forms stay open when the write fails.
  const run = async (request, onDone) => {
    setBusy(true)
    setError('')
    const { error: writeError } = await request
    if (writeError) setError('Failed to save: ' + writeError.message)
    else {
      onDone?.()
      await load()
    }
    setBusy(false)
  }

  const saveSettings = (e) => {
    e.preventDefault()
    const payload = { label: settings.label.trim(), limit_days: Number(settings.limit_days) }
    const table = supabase.from('day_counters')
    run(counter ? table.update(payload).eq('id', counter.id) : table.insert(payload), () => setSettings(null))
  }

  const savePeriod = (e) => {
    e.preventDefault()
    const payload = {
      start_date: draft.start_date,
      end_date: draft.end_date || null,
      note: draft.note.trim() || null,
    }
    const table = supabase.from('day_counter_periods')
    run(
      draft.id ? table.update(payload).eq('id', draft.id) : table.insert({ ...payload, counter_id: counter.id }),
      () => setDraft(null),
    )
  }

  const deletePeriod = (period) => {
    if (!window.confirm(`Delete the period starting ${formatDate(period.start_date)}?`)) return
    run(supabase.from('day_counter_periods').delete().eq('id', period.id))
  }

  if (loading) return <div className={styles.loading}>Loading...</div>

  const today = todayIso()
  const summary = counter && summarize(periods, counter.limit_days, today)
  const tone = !summary || summary.left > 60 ? '' : summary.left > 30 ? styles.warn : styles.danger

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.heading}>{counter ? counter.label : 'Day Counter'}</h2>
        {counter && !settings && (
          <button className={styles.editBtn} onClick={() => setSettings({ label: counter.label, limit_days: counter.limit_days })}>
            Settings
          </button>
        )}
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {settings && (
        <form className={styles.form} onSubmit={saveSettings}>
          <label>
            Name
            <input required maxLength={80} value={settings.label} onChange={(e) => setSettings({ ...settings, label: e.target.value })} />
          </label>
          <label>
            Day limit
            <input required type="number" min="1" max="3660" value={settings.limit_days} onChange={(e) => setSettings({ ...settings, limit_days: e.target.value })} />
          </label>
          <div className={styles.actions}>
            <button className={styles.saveBtn} disabled={busy}>Save</button>
            {counter && <button type="button" className={styles.editBtn} onClick={() => setSettings(null)}>Cancel</button>}
          </div>
        </form>
      )}

      {summary && (
        <>
          <section className={styles.summary} aria-label="Summary">
            <p className={`${styles.big} ${tone}`}>
              {summary.left >= 0 ? `${summary.left} days left` : `${-summary.left} days over the limit`}
            </p>
            <progress className={styles.bar} max={counter.limit_days} value={Math.min(summary.used, counter.limit_days)} aria-label="Days used" />
            <p className={styles.muted}>
              {summary.used} of {counter.limit_days} days used, counting today ({formatDate(today)}).{' '}
              {summary.running ? 'The count is running.' : 'The count is paused.'}
            </p>
            {summary.limitDate && (
              <p>Day {counter.limit_days} {summary.limitDate < today ? 'was' : 'is'} <strong>{formatDate(summary.limitDate)}</strong>.</p>
            )}
          </section>

          <div className={styles.header}>
            <h3 className={styles.subheading}>Periods</h3>
            {!draft && <button className={styles.saveBtn} onClick={() => setDraft(EMPTY_PERIOD)}>Add period</button>}
          </div>

          {draft && (
            <form className={styles.form} onSubmit={savePeriod}>
              <label>
                First counted day
                <input required type="date" value={draft.start_date} onChange={(e) => setDraft({ ...draft, start_date: e.target.value })} />
              </label>
              <label>
                Last counted day (blank if still running)
                <input type="date" min={draft.start_date} value={draft.end_date} onChange={(e) => setDraft({ ...draft, end_date: e.target.value })} />
              </label>
              <label>
                Note
                <input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
              </label>
              <div className={styles.actions}>
                <button className={styles.saveBtn} disabled={busy}>Save</button>
                <button type="button" className={styles.editBtn} onClick={() => setDraft(null)}>Cancel</button>
              </div>
            </form>
          )}

          {periods.length === 0 && !draft && <p className={styles.muted}>No periods yet. Add one to start counting.</p>}
          <ul className={styles.list}>
            {periods.map((period) => (
              <li key={period.id} className={styles.row}>
                <div className={styles.info}>
                  <strong>{formatDate(period.start_date)} – {period.end_date ? formatDate(period.end_date) : 'now'}</strong>
                  {period.note && <span className={styles.muted}>{period.note}</span>}
                </div>
                <button
                  className={styles.editBtn}
                  disabled={busy}
                  onClick={() => setDraft({ ...period, end_date: period.end_date ?? '', note: period.note ?? '' })}
                >
                  Edit
                </button>
                <button className={styles.deleteBtn} disabled={busy} onClick={() => deletePeriod(period)}>Delete</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export default DayCounter
