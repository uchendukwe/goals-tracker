import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Plus, Trash2, Calendar, CheckCircle, Circle, 
  TrendingUp, Edit2, Bell, Clock, LogOut, Percent 
} from 'lucide-react';
import { api, loadSession, saveSession, clearSession } from './api';
import AuthScreen from './AuthScreen';
import { categories } from './categories';
import { parseDate, todayValue, daysUntil } from './dates';
import { GoalModal, TaskModal, WeightsModal } from './modals';
import { createSampleGoal } from './sampleGoal';

/** Shows the sign-in screen until there is a session, then the tracker. */
const App = () => {
  const [session, setSession] = useState(loadSession);
  const [notice, setNotice] = useState('');

  const signIn = (newSession) => {
    saveSession(newSession);
    setNotice('');
    setSession(newSession);
  };

  const signOut = useCallback((message = '') => {
    clearSession();
    setNotice(message);
    setSession(null);
  }, []);

  return session
    ? <GoalTracker2026 key={session.user.id} user={session.user} onSignOut={signOut} />
    : <AuthScreen onSignedIn={signIn} notice={notice} />;
};

/**
 * GoalTracker2026
 * A comprehensive productivity tool featuring recurring task management
 * and progress visualization. Goals and tasks are stored by the GoalTracker API.
 */
const GoalTracker2026 = ({ user, onSignOut }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [currentGoalId, setCurrentGoalId] = useState(null);
  const [weightsGoal, setWeightsGoal] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Rethrows, so that an open form can show the message and stay open.
  const call = useCallback(async (action) => {
    try {
      return await action();
    } catch (err) {
      if (err.status === 401) onSignOut('Your session has ended. Sign in again.');
      throw err;
    }
  }, [onSignOut]);

  /** For buttons outside a form: shows the message at the top of the page. */
  const run = async (action) => {
    setBusy(true);
    setError('');
    try {
      await call(action);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const loadGoals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setGoals(await call(api.listGoals));
      setLoadFailed(false);
    } catch (err) {
      setError(err.message);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => { loadGoals(); }, [loadGoals]);

  const replaceGoal = (updated) => setGoals(current => current.map(g => g.id === updated.id ? updated : g));

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'text-green-600 bg-green-50';
      case 'In Progress': return 'text-blue-600 bg-blue-50';
      case 'Blocked': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'High': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'Medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  /** A recurring task is due when it has never been done, or when its next due date has arrived. */
  const isTaskDue = (task) => {
    if (task.frequency === 'One-time') {
      return task.status !== 'Completed';
    }

    return !task.lastCompleted || daysUntil(task.dueDate) <= 0;
  };

  const updateTaskStatus = (goalId, taskId, newStatus) =>
    run(async () => replaceGoal(await api.setTaskStatus(goalId, taskId, newStatus, todayValue())));

  const closeGoalModal = () => {
    setShowGoalModal(false);
    setEditingGoal(null);
  };

  const saveGoal = async (goalData) => {
    if (editingGoal) {
      replaceGoal(await call(() => api.updateGoal(editingGoal.id, goalData)));
    } else {
      const created = await call(() => api.addGoal(goalData));
      setGoals(current => [created, ...current]);
    }
    closeGoalModal();
  };

  const deleteGoal = (goalId) => {
    if (window.confirm('Are you sure you want to delete this goal and all its tasks?')) {
      run(async () => {
        await api.deleteGoal(goalId);
        setGoals(current => current.filter(g => g.id !== goalId));
      });
    }
  };

  const closeTaskModal = () => {
    setShowTaskModal(false);
    setEditingTask(null);
    setCurrentGoalId(null);
  };

  const saveTask = async (taskData) => {
    replaceGoal(await call(() => editingTask
      ? api.updateTask(currentGoalId, editingTask.id, taskData)
      : api.addTask(currentGoalId, taskData)));
    closeTaskModal();
  };

  const deleteTask = (goalId, taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      run(async () => replaceGoal(await api.deleteTask(goalId, taskId)));
    }
  };

  const saveWeights = async (weights) => {
    replaceGoal(await call(() => api.setTaskWeights(weightsGoal.id, weights)));
    setWeightsGoal(null);
  };

  const sampleGoal = createSampleGoal();

  const addSampleGoal = () => run(async () => {
    const { tasks, ...goalData } = sampleGoal;
    let goal = await api.addGoal(goalData);
    for (const task of tasks) {
      goal = await api.addTask(goal.id, task);
    }
    setGoals(current => [...current, goal]);
  });

  // Goals can have a category that isn't in the list. Keep the selected one too, even when its last goal is gone.
  const filterCategories = [...new Set([
    ...categories,
    ...goals.map(g => g.category),
    selectedCategory
  ])].filter(cat => cat && cat !== 'All');

  const filteredGoals = selectedCategory === 'All' 
    ? goals 
    : goals.filter(g => g.category === selectedCategory);

  const stats = useMemo(() => {
    const totalGoals = goals.length;
    const totalTasks = goals.reduce((sum, g) => sum + g.tasks.length, 0);
    const completedTasks = goals.reduce((sum, g) => 
      sum + g.tasks.filter(t => t.status === 'Completed' && t.frequency === 'One-time').length, 0);
    
    return { totalGoals, totalTasks, completedTasks };
  }, [goals]);

  const recurringReminders = useMemo(() => {
    const reminders = [];
    goals.forEach(goal => {
      goal.tasks.forEach(task => {
        if (task.frequency !== 'One-time' && isTaskDue(task)) {
          reminders.push({
            goalId: goal.id,
            taskId: task.id,
            goalTitle: goal.title,
            taskTitle: task.title,
            frequency: task.frequency,
            lastCompleted: task.lastCompleted,
            priority: goal.priority
          });
        }
      });
    });
    return reminders.sort((a, b) => {
      const priorityOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }, [goals]);

  const upcomingDeadlines = useMemo(() => {
    const deadlines = [];
    goals.forEach(goal => {
      goal.tasks.forEach(task => {
        const days = daysUntil(task.dueDate);
        if (task.status !== 'Completed' && days <= 30) {
          deadlines.push({
            goalTitle: goal.title,
            taskTitle: task.title,
            dueDate: task.dueDate,
            frequency: task.frequency,
            daysUntil: days
          });
        }
      });
    });
    
    return deadlines.sort((a, b) => a.daysUntil - b.daysUntil);
  }, [goals]);

  const formatDaysUntil = (days) => {
    if (days === 0) return 'Due today';
    const count = Math.abs(days);
    return `${count} ${count === 1 ? 'day' : 'days'} ${days < 0 ? 'overdue' : 'left'}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">2026 Goal Tracker</h1>
            <p className="text-gray-600">Track your goals with recurring task reminders</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">{user.firstName} {user.lastName}</span>
            <button
              onClick={() => onSignOut()}
              className="flex items-center gap-2 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Sign out
            </button>
            <button
              onClick={() => setShowGoalModal(true)}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Goal
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-center justify-between gap-4 bg-red-50 text-red-700 rounded-lg p-4">
            <span>{error}</span>
            {loadFailed && <button onClick={loadGoals} className="font-medium underline">Try again</button>}
          </div>
        )}

        {loading && <p className="mb-6 text-gray-600">Loading your goals...</p>}

        {!loading && !loadFailed && goals.length === 0 && (
          <div className="mb-6 bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">You have no goals yet</h2>
            <p className="text-gray-600 mb-4">
              A goal is something you want to achieve by a date. Its tasks are the steps to get there, done once or on a schedule. Here is an example:
            </p>
            <div className="border border-dashed border-gray-300 rounded-lg p-4 mb-4">
              <p className="font-semibold text-gray-900">{sampleGoal.title}</p>
              <p className="text-sm text-gray-600 mb-3">
                {sampleGoal.category} • {sampleGoal.priority} priority • Due {sampleGoal.dueDate}
              </p>
              <ul className="space-y-2">
                {sampleGoal.tasks.map(task => (
                  <li key={task.title} className="flex items-start gap-2 text-sm">
                    <Circle className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-900">
                      {task.title}
                      <span className="text-gray-600"> • {task.frequency} • Due {task.dueDate}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={addSampleGoal}
                disabled={busy}
                className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-60"
              >
                {busy ? 'Adding sample goal...' : 'Add this sample goal'}
              </button>
              <p className="text-sm text-gray-600">You can edit or delete it later. To start your own, choose Add Goal.</p>
            </div>
          </div>
        )}

        {recurringReminders.length > 0 && (
          <div className="mb-6 bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Bell className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-orange-900 mb-2">
                  Recurring Tasks Due ({recurringReminders.length})
                </h3>
                <div className="space-y-2">
                  {recurringReminders.slice(0, 3).map((reminder, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white rounded-lg p-3 shadow-sm">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{reminder.taskTitle}</p>
                        <p className="text-sm text-gray-600">
                          {reminder.goalTitle} • {reminder.frequency}
                          {reminder.lastCompleted && (
                            <span className="ml-2 text-gray-500">
                              Last: {parseDate(reminder.lastCompleted).toLocaleDateString()}
                            </span>
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => updateTaskStatus(reminder.goalId, reminder.taskId, 'Completed')}
                        disabled={busy}
                        className="disabled:opacity-60 flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors text-sm ml-4"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Done
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Goals</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalGoals}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-blue-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Tasks</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalTasks}</p>
              </div>
              <Circle className="w-10 h-10 text-gray-400" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-3xl font-bold text-green-600">{stats.completedTasks}</p>
              </div>
              <CheckCircle className="w-10 h-10 text-green-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Recurring Due</p>
                <p className="text-3xl font-bold text-orange-600">{recurringReminders.length}</p>
              </div>
              <Clock className="w-10 h-10 text-orange-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'overview'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('details')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'details'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Detailed View
              </button>
              <button
                onClick={() => setActiveTab('recurring')}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                  activeTab === 'recurring'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Recurring Tasks
                {recurringReminders.length > 0 && (
                  <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {recurringReminders.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('deadlines')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'deadlines'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Upcoming Deadlines
              </button>
            </nav>
          </div>

          {activeTab === 'overview' && (
            <div className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full md:w-64 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="All">All</option>
                  {filterCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-4">
                {filteredGoals.map(goal => {
                  const progress = goal.progressPercent;
                  return (
                    <div key={goal.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">{goal.title}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(goal.priority)}`}>
                              {goal.priority}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{goal.category}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-right mr-4">
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Calendar className="w-4 h-4" />
                              {goal.dueDate || 'No due date'}
                            </div>
                          </div>
                          <button
                            onClick={() => { setEditingGoal(goal); setShowGoalModal(true); }}
                            aria-label="Edit goal"
                            className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteGoal(goal.id)}
                            disabled={busy}
                            aria-label="Delete goal"
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="mb-2">
                        <div className="flex justify-between text-sm text-gray-600 mb-1">
                          <span>{goal.tasks.filter(t => t.status === 'Completed' && t.frequency === 'One-time').length} of {goal.tasks.length} tasks</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'details' && (
            <div className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full md:w-64 border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="All">All</option>
                  {filterCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-6">
                {filteredGoals.map(goal => (
                  <div key={goal.id} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 p-4 border-b border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold text-gray-900">{goal.title}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(goal.priority)}`}>
                            {goal.priority}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-600">{goal.progressPercent}% done</span>
                          <span className="text-sm text-gray-600">Due: {goal.dueDate || 'No due date'}</span>
                          <button
                            onClick={() => { setCurrentGoalId(goal.id); setShowTaskModal(true); }}
                            className="flex items-center gap-1 text-sm bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            Add Task
                          </button>
                          {goal.tasks.length > 0 && (
                            <button
                              onClick={() => setWeightsGoal(goal)}
                              className="flex items-center gap-1 text-sm bg-gray-200 text-gray-700 px-3 py-1 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                              <Percent className="w-4 h-4" />
                              Weights
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left text-sm text-gray-600 border-b">
                              <th className="pb-2 font-medium">Task</th>
                              <th className="pb-2 font-medium">Due Date</th>
                              <th className="pb-2 font-medium">Frequency</th>
                              <th className="pb-2 font-medium">Last Done</th>
                              <th className="pb-2 font-medium">Weight</th>
                              <th className="pb-2 font-medium">Status</th>
                              <th className="pb-2 font-medium">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {goal.tasks.map(task => {
                              const isDue = isTaskDue(task);
                              return (
                                <tr key={task.id} className={`border-b last:border-b-0 ${isDue && task.frequency !== 'One-time' ? 'bg-orange-50' : ''}`}>
                                  <td className="py-3">
                                    <div className="flex items-center gap-2">
                                      {task.title}
                                      {isDue && task.frequency !== 'One-time' && (
                                        <Bell className="w-4 h-4 text-orange-600" />
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 text-sm text-gray-600">{task.dueDate}</td>
                                  <td className="py-3 text-sm text-gray-600">{task.frequency}</td>
                                  <td className="py-3 text-sm text-gray-600">
                                    {task.lastCompleted ? parseDate(task.lastCompleted).toLocaleDateString() : 'Never'}
                                  </td>
                                  <td className="py-3 text-sm text-gray-600">{task.weight}%</td>
                                  <td className="py-3">
                                    <select
                                      aria-label={`Status of ${task.title}`}
                                      disabled={busy}
                                      value={task.status}
                                      onChange={(e) => updateTaskStatus(goal.id, task.id, e.target.value)}
                                      className={`px-3 py-1 rounded-full text-xs font-medium border-0 ${getStatusColor(task.status)}`}
                                    >
                                      <option value="Not Started">Not Started</option>
                                      <option value="In Progress">In Progress</option>
                                      <option value="Completed">Completed</option>
                                      <option value="Blocked">Blocked</option>
                                    </select>
                                  </td>
                                  <td className="py-3">
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={() => { setCurrentGoalId(goal.id); setEditingTask(task); setShowTaskModal(true); }}
                                        aria-label="Edit task"
                                        className="p-1 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => deleteTask(goal.id, task.id)}
                                        disabled={busy}
                                        aria-label="Delete task"
                                        className="p-1 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'recurring' && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Recurring Tasks Due Now ({recurringReminders.length})
              </h3>
              {recurringReminders.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">All recurring tasks are up to date!</p>
                  <p className="text-gray-500 text-sm mt-2">Check back later for tasks that need attention.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recurringReminders.map((reminder, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg border border-orange-200">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${getPriorityColor(reminder.priority)}`}>
                            {reminder.priority}
                          </span>
                          <span className="text-xs text-gray-600">{reminder.frequency}</span>
                        </div>
                        <p className="font-medium text-gray-900">{reminder.taskTitle}</p>
                        <p className="text-sm text-gray-600">{reminder.goalTitle}</p>
                        {reminder.lastCompleted && (
                          <p className="text-xs text-gray-500 mt-1">
                            Last done: {parseDate(reminder.lastCompleted).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => updateTaskStatus(reminder.goalId, reminder.taskId, 'Completed')}
                        disabled={busy}
                        className="disabled:opacity-60 flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors ml-4"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Complete
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-2">How Recurring Tasks Work</h4>
                <ul className="space-y-1 text-sm text-blue-800">
                  <li>• When you complete a recurring task, it resets with the next due date automatically</li>
                  <li>• The system tracks when you last completed each task</li>
                  <li>• Tasks appear here when they're due based on their frequency</li>
                  <li>• High priority tasks are shown first</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'deadlines' && (
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Overdue and Next 30 Days</h3>
              {upcomingDeadlines.length === 0 ? (
                <p className="text-gray-600">Nothing is overdue or due in the next 30 days.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingDeadlines.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-gray-900">{item.taskTitle}</p>
                          {item.frequency !== 'One-time' && (
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
                              {item.frequency}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600">{item.goalTitle}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">{item.dueDate}</p>
                        <p className={`text-sm ${item.daysUntil <= 7 ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
                          {formatDaysUntil(item.daysUntil)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">Quick Guide</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>• <strong>Add Goals:</strong> Click "Add Goal" button to create new goals</li>
            <li>• <strong>Add Tasks:</strong> Use "Add Task" in Detailed View to break down goals</li>
            <li>• <strong>Recurring Tasks:</strong> Set frequency and tasks auto-reset when completed</li>
            <li>• <strong>Track Progress:</strong> Update task status with dropdown menus</li>
            <li>• <strong>Task Weights:</strong> Use "Weights" in Detailed View to choose how much each task counts. A recurring task earns part of its weight each time you complete it</li>
            <li>• <strong>Stay Alert:</strong> Check Recurring Tasks tab for overdue items</li>
          </ul>
        </div>
      </div>

      {showGoalModal && <GoalModal goal={editingGoal} onSave={saveGoal} onClose={closeGoalModal} />}
      {showTaskModal && <TaskModal task={editingTask} onSave={saveTask} onClose={closeTaskModal} />}
      {weightsGoal && <WeightsModal goal={weightsGoal} onSave={saveWeights} onClose={() => setWeightsGoal(null)} />}
    </div>
  );
};

export default App;