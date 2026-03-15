import apiClient from './apiClient'

// ── Types ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string
  email: string
  username: string
  fullName: string
  avatarUrl?: string
  isActive: boolean
  roles: string[]
  lastLogin?: string
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface Project {
  id: string
  name: string
  description?: string
  status: string
  color: string
  owner: UserSummary
  dueDate?: string
  totalTasks: number
  completedTasks: number
  memberCount: number
  tasksByStatus: Record<string, number>
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  title: string
  description?: string
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'BLOCKED' | 'DONE' | 'CANCELLED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  projectId?: string
  projectName?: string
  assignee?: UserSummary
  reporter: UserSummary
  dueDate?: string
  estimatedHours?: number
  actualHours?: number
  orderIndex: number
  tags: string[]
  commentCount: number
  subtaskCount: number
  createdAt: string
  updatedAt: string
}

export interface UserSummary {
  id: string
  username: string
  fullName: string
  avatarUrl?: string
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export interface DashboardStats {
  totalProjects: number
  activeProjects: number
  totalTasks: number
  myOpenTasks: number
  overdueTasks: number
  completedThisWeek: number
  recentTasks: Task[]
  recentProjects: Project[]
  tasksByPriority: Record<string, number>
}

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; username: string; password: string; fullName: string }) =>
    apiClient.post<AuthResponse>('/auth/register', data).then(r => r.data),

  login: (data: { usernameOrEmail: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', data).then(r => r.data),

  logout: () => apiClient.post('/auth/logout'),
}

// ── Projects API ──────────────────────────────────────────────────────────────
export const projectsApi = {
  list: (page = 0, size = 10) =>
    apiClient.get<Page<Project>>(`/projects?page=${page}&size=${size}`).then(r => r.data),

  get: (id: string) =>
    apiClient.get<Project>(`/projects/${id}`).then(r => r.data),

  create: (data: { name: string; description?: string; color?: string; dueDate?: string }) =>
    apiClient.post<Project>('/projects', data).then(r => r.data),

  update: (id: string, data: Partial<Project>) =>
    apiClient.put<Project>(`/projects/${id}`, data).then(r => r.data),

  archive: (id: string) =>
    apiClient.post(`/projects/${id}/archive`),

  getTasks: (id: string, page = 0, size = 20) =>
    apiClient.get<Page<Task>>(`/projects/${id}/tasks?page=${page}&size=${size}`).then(r => r.data),

  addMember: (projectId: string, userId: string) =>
    apiClient.post(`/projects/${projectId}/members/${userId}`),

  removeMember: (projectId: string, userId: string) =>
    apiClient.delete(`/projects/${projectId}/members/${userId}`),
}

// ── Tasks API ─────────────────────────────────────────────────────────────────
export const tasksApi = {
  getMyTasks: (page = 0, size = 20) =>
    apiClient.get<Page<Task>>(`/tasks/my?page=${page}&size=${size}`).then(r => r.data),

  get: (id: string) =>
    apiClient.get<Task>(`/tasks/${id}`).then(r => r.data),

  create: (data: {
    title: string
    description?: string
    priority?: string
    projectId?: string
    assigneeId?: string
    dueDate?: string
    estimatedHours?: number
    tags?: string[]
  }) => apiClient.post<Task>('/tasks', data).then(r => r.data),

  update: (id: string, data: Partial<Task>) =>
    apiClient.patch<Task>(`/tasks/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    apiClient.delete(`/tasks/${id}`),

  addComment: (id: string, content: string) =>
    apiClient.post(`/tasks/${id}/comments`, { content }).then(r => r.data),
}

// ── Dashboard API ─────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () =>
    apiClient.get<DashboardStats>('/dashboard').then(r => r.data),
}
