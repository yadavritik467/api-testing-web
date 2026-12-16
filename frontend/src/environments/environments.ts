export const isProd = import.meta.env.PROD

const defaultApiBaseUrl = isProd
  ? 'https://5pvg3xhk-4500.inc1.devtunnels.ms'
  : 'http://localhost:4500'

export const apiBaseUrl = (
  import.meta.env.VITE_API_URL || defaultApiBaseUrl
).replace(/\/+$/, '')
