import type { InputHTMLAttributes, ReactNode } from 'react'
import Loader from './Loader'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  rightSlot?: ReactNode
}

export const Field = ({
  label,
  error,
  rightSlot,
  id,
  className = '',
  ...props
}: FieldProps) => {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-sm font-medium text-slate-700"
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 focus:ring-[#3167F2]/15 ${
            error
              ? 'border-red-400 focus:border-red-400'
              : 'border-slate-200 focus:border-[#3167F2]'
          } ${rightSlot ? 'pr-12' : ''} ${className}`}
          {...props}
        />

        {rightSlot ? (
          <div className="absolute inset-y-0 right-3 flex items-center">
            {rightSlot}
          </div>
        ) : null}
      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          className="mt-1.5 text-xs font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export const SubmitButton = ({
  loading,
  children,
}: {
  loading: boolean
  children: ReactNode
}) => {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex w-full items-center justify-center rounded-xl bg-[#3167F2] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#2454d8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#3167F2]/30 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? <Loader className="text-lg text-white" /> : children}
    </button>
  )
}
