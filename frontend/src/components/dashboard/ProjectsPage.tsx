import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { projectsApi } from '@/services/api'
import { PlusIcon, FolderIcon, UsersIcon, CalendarIcon } from '@heroicons/react/24/outline'
import { format, parseISO } from 'date-fns'
import toast from 'react-hot-toast'

function NewProjectModal({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1' })
  const { mutate, isPending } = useMutation({
    mutationFn: projectsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Project created!')
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to create project'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="card p-6 w-full max-w-md shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-100 mb-4">New Project</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Project name *</label>
            <input className="input" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Website Redesign" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none h-24" value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="What is this project about?" />
          </div>
          <div>
            <label className="label">Color</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.color}
                onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                className="h-9 w-16 rounded cursor-pointer bg-transparent border-0" />
              <span className="text-sm text-slate-400">{form.color}</span>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button
              onClick={() => form.name && mutate(form)}
              disabled={!form.name || isPending}
              className="btn-primary flex-1"
            >
              {isPending ? 'Creating…' : 'Create'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  const [showNew, setShowNew] = useState(false)
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsApi.list(0, 20),
  })

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Projects</h1>
          <p className="text-slate-400 text-sm mt-1">{data?.totalElements ?? 0} projects total</p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary flex items-center gap-2">
          <PlusIcon className="h-4 w-4" /> New Project
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-3/4 mb-2" />
              <div className="h-3 bg-slate-800 rounded w-full mb-4" />
              <div className="h-2 bg-slate-800 rounded w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.content.map(project => {
            const pct = project.totalTasks > 0
              ? Math.round((project.completedTasks / project.totalTasks) * 100) : 0
            return (
              <Link key={project.id} to={`/projects/${project.id}`}
                className="card p-5 hover:border-slate-700 hover:bg-slate-800/30 transition-all group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-3.5 w-3.5 rounded-full shrink-0" style={{ background: project.color }} />
                    <h3 className="font-semibold text-slate-200 group-hover:text-slate-100 truncate max-w-[160px]">
                      {project.name}
                    </h3>
                  </div>
                  <span className={`badge text-xs ${
                    project.status === 'ACTIVE' ? 'bg-green-500/20 text-green-400' :
                    project.status === 'ARCHIVED' ? 'bg-slate-600/20 text-slate-500' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>{project.status}</span>
                </div>

                {project.description && (
                  <p className="text-xs text-slate-500 mb-3 line-clamp-2">{project.description}</p>
                )}

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>{pct}% complete</span>
                    <span>{project.completedTasks}/{project.totalTasks} tasks</span>
                  </div>
                  <div className="bg-slate-800 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full transition-all"
                      style={{ width: `${pct}%`, background: project.color }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <UsersIcon className="h-3.5 w-3.5" />
                    {project.memberCount}
                  </span>
                  {project.dueDate && (
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {format(parseISO(project.dueDate), 'MMM d')}
                    </span>
                  )}
                </div>
              </Link>
            )
          })}

          {data?.content.length === 0 && (
            <div className="col-span-3 card p-16 text-center">
              <FolderIcon className="h-12 w-12 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 font-medium">No projects yet</p>
              <p className="text-slate-500 text-sm mt-1">Create your first project to get started</p>
              <button onClick={() => setShowNew(true)} className="btn-primary mt-4 inline-flex items-center gap-2">
                <PlusIcon className="h-4 w-4" /> New Project
              </button>
            </div>
          )}
        </div>
      )}

      {showNew && <NewProjectModal onClose={() => setShowNew(false)} />}
    </div>
  )
}
