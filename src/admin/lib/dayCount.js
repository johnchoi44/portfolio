// Calendar-day maths on 'YYYY-MM-DD' strings. Dates are handled as UTC day numbers,
// so daylight saving and the viewer's time zone never shift a count.
const DAY_MS = 86_400_000

const toDay = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / DAY_MS
}
const toIso = (day) => new Date(day * DAY_MS).toISOString().slice(0, 10)

// Today on the viewer's own calendar.
export const todayIso = (now = new Date()) =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')

/**
 * Count the days covered by the periods. Both ends are counted, a period without an
 * end_date is still running, and days covered by two periods count once.
 *
 * used      days counted up to and including today
 * left      days still available after today (negative once over the limit)
 * limitDate the day the count reaches the limit, or null if the periods never get there
 */
export const summarize = (periods, limitDays, today) => {
  const now = toDay(today)
  const merged = []
  const ranges = periods
    .map((p) => [toDay(p.start_date), p.end_date ? toDay(p.end_date) : Infinity])
    .sort((a, b) => a[0] - b[0])
  for (const [start, end] of ranges) {
    const last = merged[merged.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }

  let used = 0
  let total = 0
  let limitDate = null
  for (const [start, end] of merged) {
    used += Math.max(0, Math.min(end, now) - start + 1)
    if (limitDate === null && total + (end - start + 1) >= limitDays) {
      limitDate = toIso(start + limitDays - total - 1)
    }
    total += end - start + 1
  }

  return {
    used,
    left: limitDays - used,
    limitDate,
    running: merged.some(([start, end]) => start <= now && end >= now),
  }
}
