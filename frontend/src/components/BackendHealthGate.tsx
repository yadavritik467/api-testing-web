import axios from 'axios'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { apiBaseUrl } from '../environments/environments'

const HEALTH_TIMEOUT_MS = 5000

const BackendHealthGate = () => {
  const [offline, setOffline] = useState(false)
  const [checking, setChecking] = useState(false)

  const checkHealth = async () => {
    setChecking(true)

    try {
      const { data } = await axios.get<{ success?: boolean }>(
        `${apiBaseUrl}/`,
        { timeout: HEALTH_TIMEOUT_MS }
      )

      if (!data?.success) {
        throw new Error('Invalid health response')
      }

      setOffline(false)
    } catch {
      setOffline(true)
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    void checkHealth()
  }, [])

  if (!offline) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backend-off-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <WifiOff className="h-5 w-5" />
        </div>

        <h2
          id="backend-off-title"
          className="mt-4 text-lg font-semibold text-slate-900"
        >
          Backend server is off
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Could not reach the API within {HEALTH_TIMEOUT_MS / 1000} seconds.
          Make sure the backend is running and the tunnel is active.
        </p>

        <code className="mt-3 block truncate rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
          {apiBaseUrl}
        </code>

        <button
          onClick={() => void checkHealth()}
          disabled={checking}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3167F2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2454d8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`}
          />
          {checking ? 'Checking backend...' : 'Try again'}
        </button>
      </div>
    </div>
  )
}

export default BackendHealthGate
