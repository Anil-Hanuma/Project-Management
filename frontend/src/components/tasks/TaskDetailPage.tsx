import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { tasksApi } from '@/services/api'
import { ArrowLeftIcon, TrashIcon, PencilIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline'
import { format, parseISO } from 'date-fns'
import toast from 'react-hot-toast'
import { useAuthStore } from '@/hooks/useAuthStore'
import clsx from 'clsx'

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'BLOCKED', 'DONE', 'CANCELLED']

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const [comment, setComment] = useState('')

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', id],
    queryFn: () => tasksApi.get(id!),
    enabled: !!id,
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => tasksApi.update(id!, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['task', id] }); toast.success('Task updated') },
    onError: () => toast.error('Failed to update task'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.delete(id!),
    onSuccess: () => { toast.success('Task deleted'); navigate('/tasks') },
  })

  const commentMutation = useMutation({
    mutationFn: (content: string) => tasksApi.addComment(id!, content),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['task', id] }); setComment('') },
  })

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full" />
    </div>
  )
  if (!task) return <p className="text-slate-400">Task not found</p>

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <Link to="/tasks" className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200 mb-3">
          <ArrowLeftIcon className="h-4 w-4" /> Back to Tasks
        </Link>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-slate-100 flex-1">{task.title}</h1>
          <button
            onClick={() => { if (confirm('Delete this task?')) deleteMutation.mutate() }}
            className="btn-ghost text-red-400 hover:text-red-300 hover:bg-red-500/10 p-2"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          {task.description && (
            <div className="card p-4">
              <p className="text-sm font-medium text-slate-400 mb-2">Description</p>
              <p className="text-slate-300 text-sm whitespace-pre-wrap">{task.description}</p>
            </div>
          )}

          {/* Comments section */}
          <div className="card p-4">
            <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
              <ChatBubbleLeftIcon className="h-4 w-4" />
              Comments ({task.commentCount})
            </h3>
            <div className="flex gap-3">
              <div className="h-7 w-7 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shrink-0 mt-0.5">
                {user?.fullName?.charAt(0)}
              </div>
              <div className="flex-1">
                <textarea
                  className="input resize-none h-20 text-sm"
                  placeholder="Leave a comment…"
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                />
                <button
                  onClick={() => comment.trim() && commentMutation.mutate(comment.trim())}
                  disabled={!comment.trim() || commentMutation.isPending}
                  className="btn-primary text-sm mt-2 px-3 py-1.5"
                >
                  {commentMutation.isPending ? 'Posting…' : 'Post Comment'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar meta */}
        <div className="space-y-4">
          <div className="card p-4 space-y-4">
            {/* Status */}
            <div>
              <label className="label text-xs">Status</label>
              <select
                className="input text-sm"
                value={task.status}
                onChange={e => updateMutation.mutate({ status: e.target.value })}
              >
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>

            {/* Priority */}
            <div>
              <label className="label text-xs">Priority</label>
              <select
                className="input text-sm"
                value={task.priority}
                onChange={e => updateMutation.mutate({ priority: e.target.value })}
              >
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(p => <option key={p}>{p}</option>)}
              </select>
            </div>

            {/* Assignee */}
            <div>
              <label className="label text-xs">Assignee</label>
              {task.assignee ? (
                <div className="flex items-center gap-2 p-2 bg-slate-800 rounded-lg">
                  <div className="h-6 w-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold text-white">
                    {task.assignee.fullName.charAt(0)}
                  </div>
                  <span className="text-sm text-slate-300">{task.assignee.fullName}</span>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Unassigned</p>
              )}
            </div>

            {/* Due date */}
            {task.dueDate && (
              <div>
                <label className="label text-xs">Due Date</label>
                <p className="text-sm text-slate-300">{format(parseISO(task.dueDate), 'MMM d, yyyy')}</p>
              </div>
            )}

            {/* Project */}
            {task.projectName && (
              <div>
                <label className="label text-xs">Project</label>
                <Link to={`/projects/${task.projectId}`} className="text-sm text-indigo-400 hover:text-indigo-300">
                  {task.projectName}
                </Link>
              </div>
            )}

            {/* Reporter */}
            <div>
              <label className="label text-xs">Reporter</label>
              <p className="text-sm text-slate-400">{task.reporter.fullName}</p>
            </div>

            {/* Tags */}
            {task.tags.length > 0 && (
              <div>
                <label className="label text-xs">Tags</label>
                <div className="flex flex-wrap gap-1">
                  {task.tags.map(tag => (
                    <span key={tag} className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md">#{tag}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-slate-800 pt-3">
              <p className="text-xs text-slate-600">
                Created {format(parseISO(task.createdAt), 'MMM d, yyyy')}<br />
                Updated {format(parseISO(task.updatedAt), 'MMM d, yyyy HH:mm')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
