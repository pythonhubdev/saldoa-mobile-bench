import { Log } from 'one/android/android.util'

/** Logs a benchmark marker to logcat: a release build's console output does not reach it (SPEC2.md, Markers). */
export function mark(name: string) {
  Log.i('SALDOABENCH', `SALDOABENCH ${name}`)
}
