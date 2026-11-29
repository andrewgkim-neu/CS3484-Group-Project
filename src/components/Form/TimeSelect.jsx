import Dropdown from './Dropdown'

function label(minutes) {
  const d = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60)
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/**
 * Start-time picker: the app's Dropdown with one option every `step` minutes
 * between `from` and `to` (hours, 24h clock). The value is "HH:MM" like a
 * native <input type="time">, and typing a number jumps to that hour.
 *
 * <TimeSelect label="Start time" value={time} onChange={setTime} />
 */
export default function TimeSelect({ from = 7, to = 21, step = 15, ...props }) {
  const options = []
  for (let m = from * 60; m <= to * 60; m += step) {
    const value = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
    options.push({ value, label: label(m) })
  }
  return <Dropdown options={options} placeholder="Pick a time" {...props} />
}
