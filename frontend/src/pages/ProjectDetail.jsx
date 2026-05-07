import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { ArrowLeft, Plus, Brain, Users, Trash2, UserPlus, X } from 'lucide-react'

function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="glass rounded-2xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const PRIORITY_COLORS = {
  critical: 'bg-red-500/20 text-red-400 border border-red-500/30',
  high: 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
  medium: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
  low: 'bg-green-500/20 text-green-400 border border-green-500/30',
}

const STATUS_COLUMNS = [
  { key: 'todo', label: 'To Do', color: 'border-slate-500' },
  { key: 'in_progress', label: 'In Progress', color: 'border-blue-500' },
  { key: 'done', label: 'Done', color: 'border-green-500' },
]

export default function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [showAddMember, setShowAddMember] = useState(false)
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', assignee_id: '', due_date: '' })
  const [aiAnalysis, setAiAnalysis] = useState(null)
  const [analyzingAI, setAnalyzingAI] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)

  const fetchAll = async () => {
    try {
      const [projRes, tasksRes, membersRes] = await Promise.all([
        api.get(`/api/projects/${id}`),
        api.get(`/api/tasks/project/${id}`),
        api.get(`/api/projects/${id}/members`)
      ])
      setProject(projRes.data)
      setTasks(tasksRes.data)
      setMembers(membersRes.data)
    } catch (err) {
      toast.error('Failed to load project')
      navigate('/projects')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
    api.get('/api/users/').then(res => setAllUsers(res.data))
  }, [id])

  const handleCreateTask = async (e) => {
    e.preventDefault()
    try {
      const payload = {
        ...taskForm,
        assignee_id: taskForm.assignee_id ? parseInt(taskForm.assignee_id) : null,
        due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
      }
      await api.post(`/api/tasks/project/${id}`, payload)
      toast.success('Task created with AI priority suggestion!')
      setShowCreateTask(false)
      setTaskForm({ title: '', description: '', priority: 'medium', assignee_id: '', due_date: '' })
      setAiAnalysis(null)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create task')
    }
  }

  const handleAnalyzeAI = async () => {
    if (!taskForm.title) return toast.error('Enter a task title first')
    setAnalyzingAI(true)
    try {
      // Create temp task to analyze, or use a local analysis
      const res = await api.post('/api/tasks/project/' + id, {
        title: taskForm.title,
        description: taskForm.description,
        priority: taskForm.priority,
      })
      // Immediately analyze it
      const analysis = await api.post(`/api/tasks/${res.data.id}/ai-analyze`)
      setAiAnalysis(analysis.data)
      // Set suggested priority
      if (analysis.data.suggested_priority) {
        setTaskForm(prev => ({ ...prev, priority: analysis.data.suggested_priority }))
      }
      // Delete temp task
      await api.delete(`/api/tasks/${res.data.id}`)
      fetchAll()
    } catch(err) {
      toast.error('AI analysis failed')
    } finally {
      setAnalyzingAI(false)
    }
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.put(`/api/tasks/${taskId}`, { status: newStatus })
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t))
    } catch (err) {
      toast.error('Failed to update task')
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return
    try {
      await api.delete(`/api/tasks/${taskId}`)
      toast.success('Task deleted')
      fetchAll()
    } catch (err) {
      toast.error('Failed to delete task')
    }
  }

  const handleAddMember = async (userId) => {
    try {
      await api.post(`/api/projects/${id}/members`, { user_id: parseInt(userId) })
      toast.success('Member added!')
      fetchAll()
      setShowAddMember(false)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add member')
    }
  }

  const availableUsers = allUsers.filter(u => !members.some(m => m.id === u.id))

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const tasksByStatus = (status) => tasks.filter(t => t.status === status)

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate('/projects')} className="text-slate-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">{project?.name}</h1>
          <p className="text-slate-400 text-sm mt-0.5">{project?.description}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowAddMember(true)}
            className="flex items-center gap-2 bg-surface-800 hover:bg-surface-700 text-white px-4 py-2.5 rounded-xl text-sm transition-colors border border-white/10">
            <UserPlus size={16} />
            Add Member
          </button>
          <button onClick={() => setShowCreateTask(true)}
            className="flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all glow">
            <Plus size={16} />
            New Task
          </button>
        </div>
      </div>

      {/* Members strip */}
      <div className="flex items-center gap-2 mb-6">
        <Users size={15} className="text-slate-400" />
        <span className="text-sm text-slate-400">{members.length} members:</span>
        {members.map(m => (
          <span key={m.id} className="text-xs bg-brand-500/10 text-brand-400 border border-brand-500/20 px-2 py-1 rounded-full">
            {m.name}
          </span>
        ))}
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STATUS_COLUMNS.map(col => (
          <div key={col.key}>
            <div className={`flex items-center justify-between mb-4 pb-3 border-b-2 ${col.color}`}>
              <h3 className="font-semibold text-white text-sm">{col.label}</h3>
              <span className="text-xs bg-surface-800 text-slate-400 px-2 py-1 rounded-full">
                {tasksByStatus(col.key).length}
              </span>
            </div>
            <div className="space-y-3">
              {tasksByStatus(col.key).map(task => (
                <div key={task.id} className="glass rounded-xl p-4 hover:border-brand-500/20 transition-all group">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-sm font-medium text-white leading-tight flex-1">{task.title}</h4>
                    <button onClick={() => handleDeleteTask(task.id)}
                      className="text-slate-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 shrink-0">
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {task.description && (
                    <p className="text-xs text-slate-400 line-clamp-2 mb-3">{task.description}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${PRIORITY_COLORS[task.priority]}`}>
                      {task.priority}
                    </span>
                    {task.ai_suggested_priority && task.ai_suggested_priority !== task.priority && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-400 border border-brand-500/20 flex items-center gap-1">
                        <Brain size={10} />AI: {task.ai_suggested_priority}
                      </span>
                    )}
                  </div>
                  {task.assignee_name && (
                    <p className="text-xs text-slate-400 mb-2">👤 {task.assignee_name}</p>
                  )}
                  {task.due_date && (
                    <p className={`text-xs mb-3 ${new Date(task.due_date) < new Date() && task.status !== 'done' ? 'text-red-400' : 'text-slate-400'}`}>
                      📅 {new Date(task.due_date).toLocaleDateString()}
                    </p>
                  )}
                  {/* Status change */}
                  <select
                    value={task.status}
                    onChange={e => handleStatusChange(task.id, e.target.value)}
                    className="w-full bg-surface-900 border border-white/10 text-slate-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-brand-500/50"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              ))}
              {tasksByStatus(col.key).length === 0 && (
                <div className="text-center py-8 text-slate-600 text-sm border-2 border-dashed border-white/5 rounded-xl">
                  No tasks
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Task Modal */}
      <Modal isOpen={showCreateTask} onClose={() => { setShowCreateTask(false); setAiAnalysis(null) }} title="Create New Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">Title *</label>
            <input type="text" required value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})}
              className="w-full bg-surface-900 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500/60"
              placeholder="Task title" />
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">Description</label>
            <textarea rows={3} value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})}
              className="w-full bg-surface-900 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500/60 resize-none"
              placeholder="What needs to be done?" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Priority</label>
              <select value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}
                className="w-full bg-surface-900 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500/60">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate-300 mb-1.5">Assign To</label>
              <select value={taskForm.assignee_id} onChange={e => setTaskForm({...taskForm, assignee_id: e.target.value})}
                className="w-full bg-surface-900 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500/60">
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm text-slate-300 mb-1.5">Due Date</label>
            <input type="datetime-local" value={taskForm.due_date} onChange={e => setTaskForm({...taskForm, due_date: e.target.value})}
              className="w-full bg-surface-900 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand-500/60" />
          </div>

          {/* AI Analysis Box */}
          {aiAnalysis && (
            <div className="bg-brand-500/10 border border-brand-500/30 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Brain size={16} className="text-brand-500" />
                <span className="text-sm font-medium text-brand-400">AI Priority Analysis</span>
              </div>
              <p className="text-xs text-slate-300">{aiAnalysis.explanation}</p>
              {aiAnalysis.matched_keywords?.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-2">
                  {aiAnalysis.matched_keywords.map(kw => (
                    <span key={kw} className="text-xs bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded">{kw}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={handleAnalyzeAI} disabled={analyzingAI}
              className="flex items-center gap-2 bg-surface-800 hover:bg-surface-700 text-brand-400 py-2.5 px-4 rounded-xl text-sm transition-colors border border-brand-500/20">
              <Brain size={16} />
              {analyzingAI ? 'Analyzing...' : 'AI Suggest'}
            </button>
            <button type="button" onClick={() => { setShowCreateTask(false); setAiAnalysis(null) }}
              className="flex-1 bg-surface-800 hover:bg-surface-700 text-white py-2.5 rounded-xl text-sm transition-colors">
              Cancel
            </button>
            <button type="submit"
              className="flex-1 bg-brand-500 hover:bg-brand-600 text-white py-2.5 rounded-xl text-sm font-medium transition-all">
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal isOpen={showAddMember} onClose={() => setShowAddMember(false)} title="Add Member">
        {availableUsers.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-4">All users are already members</p>
        ) : (
          <div className="space-y-2">
            {availableUsers.map(u => (
              <div key={u.id} className="flex items-center justify-between p-3 bg-surface-900 rounded-xl">
                <div>
                  <p className="text-sm text-white font-medium">{u.name}</p>
                  <p className="text-xs text-slate-400">{u.email} • {u.role}</p>
                </div>
                <button onClick={() => handleAddMember(u.id)}
                  className="text-sm bg-brand-500/20 text-brand-400 hover:bg-brand-500/30 px-3 py-1.5 rounded-lg transition-colors">
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}