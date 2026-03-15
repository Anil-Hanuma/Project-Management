import { useQuery } from '@tanstack/react-query'
import { dashboardApi, Task } from '@/services/api'
import { Link } from 'react-router-dom'
import {
  FolderIcon, CheckCircleIcon, ClockIcon,
  ExclamationCircleIcon, ArrowTrendingUpIcon
} from '@heroicons/react/24/outline'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { format, parseISO } from 'date-fns'
import clsx from 'clsx'

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: '#f38ba8',
  HIGH:     '#fab387',
  MEDIUM:   '#f9e2af',
  LOW:      '#a6e3a1',
}

const STATUS_CLASSES: Record<string, string> = {
  TODO:        'status-todo',
  IN_PROGRESS: 'status-in_progress',
  IN_REVIEW:   'status-in_review',
  BLOCKED:     'status-blocked',
  DONE:        'status-done',
  CANCELLED:   'status-cancelled',
}

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: number | string; sub?: string; color: string
}) {
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={clsx('p-2.5 rounded-lg', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100">{value}</p>
        <p className="text-sm text-slate-400">{label}</p>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function TaskRow({ task }: { task: Task }) {
  return (
    <Link to={`/tasks/${task.id}`}
      className="flex items-center justify-between px-4 py-3 hover:bg-slate-800/50 transition-colors rounded-lg group">
      <div className="flex items-center gap-3 min-w-0">
        <span className={STATUS_CLASSES[task.status]}>{task.status.replace('_', ' ')}</span>
        <span className="text-sm text-slate-300 truncate group-hover:text-slate-100">
          {task.title}
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0 ml-3">
        {task.dueDate && (
          <span className="text-xs text-slate-500">
            {format(parseISO(task.dueDate), 'MMM d')}
          </span>
        )}
        <span className={`priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
      </div>
    </Link>
  )
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getStats,
  })

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  )

  const priorityChartData = Object.entries(stats?.tasksByPriority ?? {}).map(([k, v]) => ({
    name: k, value: v, fill: PRIORITY_COLORS[k] ?? '#6366f1'
  }))

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Here's what's happening with your projects</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FolderIcon}            label="Active Projects"    value={stats?.activeProjects ?? 0}    color="bg-indigo-500/20 text-indigo-400" />
        <StatCard icon={CheckCircleIcon}       label="Open Tasks"         value={stats?.myOpenTasks ?? 0}       color="bg-blue-500/20 text-blue-400" />
        <StatCard icon={ExclamationCircleIcon} label="Overdue"            value={stats?.overdueTasks ?? 0}      color="bg-red-500/20 text-red-400" />
        <StatCard icon={ArrowTrendingUpIcon}   label="Done This Week"     value={stats?.completedThisWeek ?? 0} color="bg-green-500/20 text-green-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent tasks */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-200">Recent Tasks</h2>
            <Link to="/tasks" className="text-xs text-indigo-400 hover:text-indigo-300">View all →</Link>
          </div>
          <div className="space-y-1">
            {stats?.recentTasks?.length === 0 && (
              <p className="text-sm text-slate-500 py-8 text-center">No tasks yet</p>
            )}
            {stats?.recentTasks?.map(task => <TaskRow key={task.id} task={task} />)}
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="card p-5">
          <h2 className="font-semibold text-slate-200 mb-4">Tasks by Priority</h2>
          {priorityChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={priorityChartData} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#e2e8f0' }}
                  cursor={{ fill: '#ffffff10' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {priorityChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-slate-500 py-8 text-center">No data yet</p>
          )}

          {/* Recent projects */}
          <h2 className="font-semibold text-slate-200 mt-6 mb-3">Active Projects</h2>
          <div className="space-y-2">
            {stats?.recentProjects?.map(p => (
              <Link key={p.id} to={`/projects/${p.id}`}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition-colors">
                <div className="h-3 w-3 rounded-full shrink-0" style={{ background: p.color }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-300 truncate">{p.name}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="flex-1 bg-slate-800 rounded-full h-1">
                      <div
                        className="bg-indigo-500 h-1 rounded-full"
                        style={{ width: `${p.totalTasks > 0 ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">
                      {p.completedTasks}/{p.totalTasks}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
            {(!stats?.recentProjects || stats.recentProjects.length === 0) && (
              <p className="text-sm text-slate-500 py-4 text-center">No projects yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
