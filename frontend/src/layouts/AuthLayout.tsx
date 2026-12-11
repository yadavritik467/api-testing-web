import { Braces, CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

const highlights = [
  'Collections and folders for every service',
  'Reusable headers and environments',
  'Responses you can inspect and replay',
]

const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => {
  return (
    <div className="min-h-screen bg-[#f4f3ef] font-poppins text-slate-900">
      <div className="mx-auto grid min-h-screen max-w-6xl lg:grid-cols-[1.05fr_0.95fr]">
        <main className="flex flex-col justify-center px-6 py-12 sm:px-10 lg:px-14">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3167F2] text-white">
              <Braces className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight">
                API Testing Web
              </p>
              <p className="text-xs text-slate-500">Build. Send. Inspect.</p>
            </div>
          </div>

          <div className="mt-12 w-full max-w-md">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>

            <div className="mt-8">{children}</div>
            <div className="mt-6 text-sm text-slate-500">{footer}</div>
          </div>
        </main>

        <aside className="relative hidden overflow-hidden bg-slate-950 px-10 py-14 lg:flex lg:flex-col lg:justify-center">
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">
              Inside the workspace
            </p>

            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-amber-400/15 px-2 py-1 text-[11px] font-semibold text-amber-300">
                  POST
                </span>
                <code className="truncate text-sm text-slate-300">
                  /api/v1/srop-login
                </code>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                200 OK &middot; 84 ms
              </div>

              <pre className="mt-4 overflow-x-auto rounded-lg bg-black/30 p-4 text-xs leading-6 text-slate-300">{`{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "name": "Demo User" }
}`}</pre>
            </div>

            <ul className="mt-8 space-y-3 text-sm text-slate-400">
              {highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default AuthLayout
