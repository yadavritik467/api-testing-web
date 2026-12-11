export const isProd = import.meta.env.PROD

export const apiBaseUrl =
  import.meta.env.VITE_API_URL ||
  (isProd ? '' : 'http://localhost:4500')
