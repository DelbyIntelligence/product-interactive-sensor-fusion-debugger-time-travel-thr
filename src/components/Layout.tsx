import { Outlet, Link, useLocation } from 'react-router-dom'
import { useStore } from '@/lib/store'
import {
  Activity,
  Brain,
  Clock,
  FileText,
  Home,
  Menu,
  Moon,
  Play,
  Sun,
  X,
} from 'lucide-react'
import clsx from 'clsx'

const navigation = [
  { name: 'Home', path: '/', icon: Home },
  { name: 'Dashboard', path: '/dashboard', icon: Activity },
  { name: 'Time Travel', path: '/time-travel', icon: Clock },
  { name: 'Training', path: '/training', icon: Brain },
  { name: 'Inference', path: '/inference', icon: Play },
  { name: 'Docs', path: '/docs', icon: FileText },
]

export default function Layout() {
  const location = useLocation()
  const { darkMode, toggleDarkMode, sidebarOpen, toggleSidebar } = useStore()

  return (
    <div className={clsx('min-h-screen', darkMode && 'dark')}>
      <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
        {/* Sidebar */}
        <aside
          className={clsx(
            'flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300',
            sidebarOpen ? 'w-64' : 'w-0 md:w-20'
          )}
        >
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-700">
            <div className={clsx('flex items-center', !sidebarOpen && 'md:hidden')}>
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center shadow-lg">
                <Brain className="w-5 h-5 text-white" />
              </div>
              {sidebarOpen && (
                <div className="ml-2">
                  <span className="block font-semibold text-gray-900 dark:text-white text-sm">
                    Sensor Fusion
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400">
                    by Delby AI
                  </span>
                </div>
              )}
            </div>
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              {sidebarOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.path
              const Icon = item.icon

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={clsx(
                    'flex items-center px-3 py-2 rounded-lg transition-colors',
                    isActive
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                  title={!sidebarOpen ? item.name : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {sidebarOpen && (
                    <span className="ml-3 font-medium">{item.name}</span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Dark mode toggle */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={toggleDarkMode}
              className="flex items-center w-full px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Toggle dark mode"
            >
              {darkMode ? (
                <Sun className="w-5 h-5 text-yellow-500" />
              ) : (
                <Moon className="w-5 h-5 text-gray-700" />
              )}
              {sidebarOpen && (
                <span className="ml-3 text-sm text-gray-700 dark:text-gray-300">
                  {darkMode ? 'Light Mode' : 'Dark Mode'}
                </span>
              )}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
