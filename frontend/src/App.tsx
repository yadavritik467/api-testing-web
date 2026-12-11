import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import './index.css'
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards'
import AppLayout from './layouts/AppLayout'
import Loader from './ui/Loader'

const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const Home = lazy(() => import('./pages/Home'))
const Collection = lazy(() => import('./pages/Collection'))


const PageLoader = () => (
  <div className="flex h-screen items-center justify-center bg-slate-50">
    <Loader className="text-3xl text-[#3167F2]" />
  </div>
)
const App = () => {
  return (
    <>
      <ToastContainer position="top-right" />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Navigate to="/collection/1" replace />} />
            <Route element={<AppLayout />}>
              <Route
                path="/collection/:collectionId"
                element={<Collection />}
              />
              <Route
                path="/collection/:collectionId/request"
                element={<Home />}
              />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}

export default App
