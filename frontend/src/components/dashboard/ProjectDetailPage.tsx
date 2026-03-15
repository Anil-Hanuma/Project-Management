import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { projectsApi } from '@/services/api'
import { ArrowLeftIcon, UsersIcon, CalendarIcon } from '@heroicons/react/24/outline'
import { format, parseISO } from 'date-fns'

const STATUS_ORDER = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE']
const STATUS_LABELS: Record<string, string> = {
  TODO: 'To Do', IN_PROGRESS: 'In Progress', IN_REVIEW: 'In Review',
  BLOCKED: 'Blocked', DONE: 'Done',
}
const STATUS_COLORS: Record<string, string> = {
  TODO: '#94a3b8', IN_PROGRESS: '#60a5fa', IN_REVIEW: '#a78bfa',
  BLOCKED: '#f87171', DONE: '#4ade80',
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()

  const { data: project, isLoading: loadingProject } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.get(id!),
    enabled: !!id,
  })

  const { data: tasks, isLoading: loadingTasks } = useQuery({
    queryKey: ['project-tasks', id],
    queryFn: () => projectsApi.getTasks(id!, 0, 50),
    enabled: !!id,
  })

  if (loadingProject) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  )
  if (!project) return <p className="text-slate-400">Project not found</p>

  const pct = project.totalTasks > 0
    ? Math.round((project.completedTasks / project.totalTasks) * 100) : 0

  const tasksByStatus = STATUS_ORDER.reduce((acc, s) => {
    acc[s] = tasks?.content.filter(t => t.status === s) ?? []
    return acc
  }, {} as Record<string, typeof tasks.content>)

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <Link to="/projects" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200 mb-3">
          <ArrowLeftIcon className="h-4 w-4" /> Back to Projects
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 rounded-full shrink-0" style={{ background: project.color }} />
            <h1 className="text-2xl font-bold text-slate-100">{project.name}</h1>
            <span className="badge bg-green-500/20 text-green-400">{project.status}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-400 shrink-0">
            <span className="flex items-center gap-1">
              <UsersIcon className="h-4 w-4" />{project.memberCount} members
            </span>
            {project.dueDate && (
              <span className="flex items-center gap-1">
                <CalendarIcon className="h-4 w-4" />
                Due {format(parseISO(project.dueDate), 'MMM d, yyyy')}
              </span>
            )}
          </div>
        </div>
        {project.description && (
          <p className="text-slate-400 text-sm mt-2 ml-8">{project.description}</p>
        )}

        {/* Progress bar */}
        <div className="ml-8 mt-3 flex items-center gap-3">
          <div className="flex-1 max-w-xs bg-slate-800 rounded-full h-2">
            <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: project.color }} />
          </div>
          <span className="text-sm text-slate-400">{pct}% • {project.completedTasks}/{project.totalTasks} tasks done</span>
        </div>
      </div>

      {/* Kanban board */}
      {loadingTasks ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUS_ORDER.map(s => (
            <div key={s} className="w-72 shrink-0 card p-4 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-2/3 mb-3" />
              {[1,2].map(i => <div key={i} className="h-20 bg-slate-800 rounded mb-2" />)}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STATUS_ORDER.map(status => (
            <div key={status} className="w-72 shrink-0">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[status] }} />
                <h3 className="text-sm font-semibold text-slate-300">{STATUS_LABELS[status]}</h3>
                <span className="ml-auto text-xs bg-slate-800 text-slate-400 rounded-full px-2 py-0.5">
                  {tasksByStatus[status]?.length ?? 0}
                </span>
              </div>
              <div className="space-y-2 min-h-[100px]">
                {tasksByStatus[status]?.map(task => (
                  <Link key={task.id} to={`/tasks/${task.id}`}
                    className="block card p-3 hover:border-slate-700 transition-all cursor-pointer">
                    <p className="text-sm text-slate-200 font-medium mb-2 line-clamp-2">{task.title}</p>
                    <div className="flex items-center justify-between">
                      <span className={`priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      {task.assignee && (
                        <div className="h-6 w-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs text-white font-bold">
                          {task.assignee.fullName.charAt(0)}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
                {tasksByStatus[status]?.length === 0 && (
                  <div className="border-2 border-dashed border-slate-800 rounded-xl h-20 flex items-center justify-center">
                    <span className="text-xs text-slate-600">No tasks</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
