import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

const AppLayout = () => {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-12">
      <aside className="lg:col-span-2">
        <Sidebar />
      </aside>
      <main className="lg:col-span-10 lg:h-screen lg:overflow-y-auto">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
