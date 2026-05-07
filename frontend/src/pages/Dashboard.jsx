import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'
import { CheckCircle2, Clock, AlertTriangle, ListTodo, TrendingUp, Zap } from 'lucide-react'

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="glass rounded-2xl p-6 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-slate-400 text-sm">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [myTasks, setMyTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/tasks/dashboard/stats'),
      api.get('/api/tasks/my-tasks')
    ]).then(([statsRes, tasksRes]) => {
      setStats(statsRes.data)
      setMyTasks(tasksRes.data.slice(0, 5))
    }).finally(() => setLoading(false))
  }, [])

  const priorityColors = {
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    low: 'bg-green-500/20 text-green-400 border-green-500/30',
  }

  const statusColors = {
    todo: 'bg-slate-500/20 text-slate-400',
    in_progress: 'bg-blue-500/20 text-blue-400',
    done: 'bg-green-500/20 text-green-400',
  }

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          Good day, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-400 text-sm mt-1">Here's what's happening across your workspace</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ListTodo} label="Total Tasks" value={stats?.total_tasks || 0} color="bg-brand-500" />
        <StatCard icon={Clock} label="In Progress" value={stats?.in_progress || 0} color="bg-blue-500" />
        <StatCard icon={CheckCircle2} label="Completed" value={stats?.done || 0} color="bg-green-500" />
        <StatCard icon={AlertTriangle} label="Overdue" value={stats?.overdue || 0} color="bg-red-500" />
      </div>

      {/* Progress bar */}
      {stats?.total_tasks > 0 && (
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-brand-500" />
              <span className="font-semibold text-white">Overall Progress</span>
            </div>
            <span className="text-slate-400 text-sm">
              {Math.round((stats.done / stats.total_tasks) * 100)}% complete
            </span>
          </div>
          <div className="h-2 bg-surface-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-500 to-green-500 rounded-full transition-all duration-700"
              style={{ width: `${(stats.done / stats.total_tasks) * 100}%` }}
            />
          </div>
          <div className="flex gap-4 mt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-slate-500 rounded-full inline-block" />Todo: {stats.todo}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-500 rounded-full inline-block" />In Progress: {stats.in_progress}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full inline-block" />Done: {stats.done}</span>
          </div>
        </div>
      )}

      {/* My Tasks */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Zap size={18} className="text-brand-500" />
          <h2 className="font-semibold text-white">My Assigned Tasks</h2>
        </div>
        {myTasks.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-8">No tasks assigned to you yet</p>
        ) : (
          <div className="space-y-3">
            {myTasks.map(task => (
              <div key={task.id} className="flex items-center gap-3 p-3 bg-surface-900/50 rounded-xl border border-white/5 hover:border-brand-500/20 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{task.title}</p>
                  {task.due_date && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      Due: {new Date(task.due_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {task.ai_suggested_priority && task.ai_suggested_priority !== task.priority && (
                    <span className="text-xs text-brand-500 bg-brand-500/10 px-2 py-0.5 rounded-full border border-brand-500/20">
                      AI: {task.ai_suggested_priority}
                    </span>
                  )}
                  <span className={`text-xs px-2 py-1 rounded-full border ${priorityColors[task.priority]}`}>
                    {task.priority}
                  </span>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColors[task.status]}`}>
                    {task.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}