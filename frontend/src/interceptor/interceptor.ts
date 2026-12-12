import axios from 'axios'

const AUTH_ROUTES = ['/srop-login', '/srop-signup']

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url ?? '')
    const isAuthRoute = AUTH_ROUTES.some((path) => url.includes(path))

    if (error?.response?.status === 401 && !isAuthRoute) {
      window.dispatchEvent(new Event('auth:expired'))
    }

    return Promise.reject(error)
  }
)
