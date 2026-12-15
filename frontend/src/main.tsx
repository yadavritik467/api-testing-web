import ReactDOM from 'react-dom/client'
import './interceptor/interceptor'
import App from './App.tsx'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/Auth.tsx'
import { CollectionProvider } from './context/Collection.tsx'
import { isProd } from './environments/environments.ts'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename={isProd ? '/api-testing-web' : '/'}>
    <AuthProvider>
      <CollectionProvider>
        <App />
      </CollectionProvider>
    </AuthProvider>
  </BrowserRouter>
)
