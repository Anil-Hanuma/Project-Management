import { Fragment, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Dialog, Transition } from '@headlessui/react'
import {
  HomeIcon, FolderIcon, CheckCircleIcon, Bars3Icon,
  XMarkIcon, BellIcon, ChevronDownIcon, ArrowRightOnRectangleIcon,
  UserCircleIcon, Cog6ToothIcon
} from '@heroicons/react/24/outline'
import { useAuthStore } from '@/hooks/useAuthStore'
import clsx from 'clsx'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Projects',  href: '/projects',  icon: FolderIcon },
  { name: 'My Tasks',  href: '/tasks',      icon: CheckCircleIcon },
]

function Sidebar({ onClose }: { onClose?: () => void }) {
  const location = useLocation()

  return (
    <div className="flex h-full flex-col bg-slate-900 border-r border-slate-800">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-6 border-b border-slate-800">
        <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
          <CheckCircleIcon className="h-5 w-5 text-white" />
        </div>
        <span className="text-lg font-bold text-slate-100">TaskFlow</span>
        {onClose && (
          <button onClick={onClose} className="ml-auto btn-ghost p-1">
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Main Menu
        </p>
        {navigation.map(item => {
          const active = location.pathname.startsWith(item.href)
          return (
            <Link
              key={item.name}
              to={item.href}
              onClick={onClose}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                active
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-600/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
              )}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Bottom info */}
      <div className="p-3 border-t border-slate-800">
        <div className="px-3 py-2 rounded-lg bg-slate-800/50">
          <p className="text-xs text-slate-500">v1.0.0 • TaskFlow</p>
        </div>
      </div>
    </div>
  )
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="h-16 flex items-center gap-4 px-4 md:px-6 bg-slate-900 border-b border-slate-800">
      <button onClick={onMenuClick} className="btn-ghost p-2 md:hidden">
        <Bars3Icon className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      {/* Notifications stub */}
      <button className="btn-ghost p-2 relative">
        <BellIcon className="h-5 w-5" />
        <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-indigo-500 rounded-full" />
      </button>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => setUserMenuOpen(o => !o)}
          className="flex items-center gap-2 btn-ghost px-2 py-1.5"
        >
          <div className="h-7 w-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
            {user?.fullName?.charAt(0).toUpperCase()}
          </div>
          <span className="hidden md:block text-sm text-slate-300 max-w-[120px] truncate">
            {user?.fullName}
          </span>
          <ChevronDownIcon className="h-4 w-4 text-slate-500" />
        </button>

        {userMenuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
            <div className="absolute right-0 top-full mt-1 w-52 z-20 card shadow-xl py-1">
              <div className="px-3 py-2 border-b border-slate-800">
                <p className="text-sm font-medium text-slate-200 truncate">{user?.fullName}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-100">
                <UserCircleIcon className="h-4 w-4" /> Profile
              </button>
              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:bg-slate-800 hover:text-slate-100">
                <Cog6ToothIcon className="h-4 w-4" /> Settings
              </button>
              <div className="border-t border-slate-800 mt-1" />
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" /> Sign out
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  )
}

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {/* Desktop sidebar */}
      <div className="hidden md:flex md:w-64 md:flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar */}
      <Transition show={sidebarOpen} as={Fragment}>
        <Dialog onClose={() => setSidebarOpen(false)} className="relative z-50 md:hidden">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100"
            leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60" />
          </Transition.Child>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200" enterFrom="-translate-x-full" enterTo="translate-x-0"
            leave="ease-in duration-150" leaveFrom="translate-x-0" leaveTo="-translate-x-full"
          >
            <Dialog.Panel className="fixed left-0 top-0 h-full w-64">
              <Sidebar onClose={() => setSidebarOpen(false)} />
            </Dialog.Panel>
          </Transition.Child>
        </Dialog>
      </Transition>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
