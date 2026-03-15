import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { tasksApi, Task } from '@/services/api'
import { PlusIcon, CheckCircleIcon, FunnelIcon } from '@heroicons/react/24/outline'
import { format, parseISO, isPast } from 'date-fns'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const PRIORITIES = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const STATUSES   = ['ALL', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE']

function NewTaskModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    title: '', description: '', priority: 'MEDIUM', dueDate: ''
  })
  const { mutate, isPending } = useMutation({
    mutationFn: tasksApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-tasks'] }); toast.success('Task created!'); onClose() },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="card p-6 w-full max-w-lg shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-100 mb-4">New Task</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input className="input" value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="What needs to be done?" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none h-20" value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Due date</label>
              <input type="date" className="input" value={form.dueDate}
                onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button
              onClick={() => form.title && mutate({
                ...form,
                dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
              })}
              disabled={!form.title || isPending}
              className="btn-primary flex-1"
            >
              {isPending ? 'Creating…' : 'Create Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function TaskCard({ task }: { task: Task }) {
  const isOverdue = task.dueDate && isPast(parseISO(task.dueDate)) && task.status !== 'DONE'
  return (
    <Link to={`/tasks/${task.id}`}
      className="card p-4 hover:border-slate-700 hover:bg-slate-800/30 transition-all block">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-200 line-clamp-2 mb-2">{task.title}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`status-${task.status.toLowerCase()}`}>
              {task.status.replace('_', ' ')}
            </span>
            <span className={`priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
            {task.projectName && (
              <span className="badge bg-slate-700 text-slate-400 text-xs">{task.projectName}</span>
            )}
          </div>
        </div>
        {task.assignee && (
          <div className="h-7 w-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {task.assignee.fullName.charAt(0)}
          </div>
        )}
      </div>
      {task.dueDate && (
        <p className={clsx('text-xs mt-2', isOverdue ? 'text-red-400' : 'text-slate-500')}>
          {isOverdue ? '⚠ Overdue · ' : ''}Due {format(parseISO(task.dueDate), 'MMM d, yyyy')}
        </p>
      )}
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {task.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md">#{tag}</span>
          ))}
        </div>
      )}
    </Link>
  )
}

export default function TasksPage() {
  const [showNew, setShowNew] = useState(false)
  const [filterPriority, setFilterPriority] = useState('ALL')
  const [filterStatus, setFilterStatus] = useState('ALL')

  const { data, isLoading } = useQuery({
    queryKey: ['my-tasks'],
    queryFn: () => tasksApi.getMyTasks(0, 50),
  })

  const filtered = (data?.content ?? []).filter(t => {
    if (filterPriority !== 'ALL' && t.priority !== filterPriority) return false
    if (filterStatus !== 'ALL' && t.status !== filterStatus) return false
    return true
  })

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">My Tasks</h1>
          <p className="text-slate-400 text-sm mt-1">{filtered.length} task{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary flex items-center gap-2">
          <PlusIcon className="h-4 w-4" /> New Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <FunnelIcon className="h-4 w-4 text-slate-500" />
        <div className="flex gap-1">
          {STATUSES.map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={clsx('px-3 py-1 rounded-lg text-xs font-medium transition-colors',
                filterStatus === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700')}>
              {s === 'ALL' ? 'All Status' : s.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {PRIORITIES.map(p => (
            <button key={p} onClick={() => setFilterPriority(p)}
              className={clsx('px-3 py-1 rounded-lg text-xs font-medium transition-colors',
                filterPriority === p
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700')}>
              {p === 'ALL' ? 'All Priority' : p}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-3/4 mb-3" />
              <div className="h-3 bg-slate-800 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <CheckCircleIcon className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No tasks found</p>
          <p className="text-slate-500 text-sm mt-1">
            {data?.content.length === 0 ? 'Create your first task to get started' : 'Try changing the filters'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map(task => <TaskCard key={task.id} task={task} />)}
        </div>
      )}

      {showNew && <NewTaskModal onClose={() => setShowNew(false)} />}
    </div>
  )
}
