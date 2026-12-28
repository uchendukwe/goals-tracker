import React, { useState } from 'react';
import { X } from 'lucide-react';
import { categories } from './categories';

/** Runs a save, keeps the form open with the message if it fails, and blocks a second click while it runs. */
const useSave = (save) => {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await save();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return { error, saving, handleSubmit };
};

const ErrorText = ({ children }) => (
  <p role="alert" className="mb-4 text-sm text-red-700 bg-red-50 rounded-lg p-3">{children}</p>
);

export const GoalModal = ({ goal, onSave, onClose }) => {
  const [formData, setFormData] = useState(goal ? { ...goal, category: goal.category || categories[0], dueDate: goal.dueDate || '' } : {
    title: '',
    category: categories[0],
    dueDate: '',
    priority: 'Medium'
  });

  // A goal added elsewhere can have a category that isn't in the list.
  const options = categories.includes(formData.category) || !formData.category
    ? categories : [formData.category, ...categories];
  const { error, saving, handleSubmit } = useSave(() => onSave(formData));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold">{goal ? 'Edit Goal' : 'Add New Goal'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" aria-label="Close" />
          </button>
        </div>
        {error && <ErrorText>{error}</ErrorText>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="goal-title" className="block text-sm font-medium text-gray-700 mb-1">Goal Title</label>
            <input
              id="goal-title"
              type="text"
              maxLength={200}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label htmlFor="goal-category" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              id="goal-category"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {options.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="goal-due-date" className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input
              id="goal-due-date"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label htmlFor="goal-priority" className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
            <select
              id="goal-priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {goal ? 'Update Goal' : 'Add Goal'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const TaskModal = ({ task, onSave, onClose }) => {
  const [formData, setFormData] = useState(task || {
    title: '',
    dueDate: '',
    frequency: 'One-time'
  });

  const { error, saving, handleSubmit } = useSave(() => onSave(formData));

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold">{task ? 'Edit Task' : 'Add New Task'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" aria-label="Close" />
          </button>
        </div>
        {error && <ErrorText>{error}</ErrorText>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
            <input
              id="task-title"
              type="text"
              maxLength={200}
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label htmlFor="task-due-date" className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input
              id="task-due-date"
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label htmlFor="task-frequency" className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
            <select
              id="task-frequency"
              value={formData.frequency}
              onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="One-time">One-time</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
            </select>
          </div>
          {formData.frequency !== 'One-time' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>Recurring Task:</strong> When you mark this task complete, it will automatically reset with the next due date.
              </p>
            </div>
          )}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {task ? 'Update Task' : 'Add Task'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const formatPercent = (value) => `${Math.round(value * 100) / 100}%`;

/** Sets each task's share of the goal. An empty box means an equal share of what the others leave. */
export const WeightsModal = ({ goal, onSave, onClose }) => {
  const [values, setValues] = useState(() =>
    Object.fromEntries(goal.tasks.map(t => [t.id, t.hasCustomWeight ? String(t.weight) : ''])));

  const { error, saving, handleSubmit } = useSave(() => onSave(goal.tasks.map(t => ({
    taskId: t.id,
    weight: values[t.id] === '' ? null : Number(values[t.id])
  }))));

  const custom = Object.values(values).filter(v => v !== '').map(Number);
  // Rounded, because adding decimals such as 33.33 can leave a tiny remainder.
  const total = Math.round(custom.reduce((sum, v) => sum + v, 0) * 100) / 100;
  const equalCount = goal.tasks.length - custom.length;
  const equalShare = equalCount === 0 ? 0 : Math.max(0, 100 - total) / equalCount;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-lg w-full p-6 max-h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xl font-semibold">Task Weights</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" aria-label="Close" />
          </button>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Choose how much each task counts towards "{goal.title}". Leave a box empty to give the task an equal share of what is left.
        </p>
        {error && <ErrorText>{error}</ErrorText>}
        <form onSubmit={handleSubmit} className="space-y-3">
          {goal.tasks.map(task => (
            <div key={task.id} className="flex items-center justify-between gap-4">
              <label htmlFor={`weight-${task.id}`} className="text-sm text-gray-900">{task.title}</label>
              <div className="flex items-center gap-1 shrink-0">
                <input
                  id={`weight-${task.id}`}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={values[task.id]}
                  placeholder={String(Math.round(equalShare * 100) / 100)}
                  onChange={(e) => setValues({ ...values, [task.id]: e.target.value })}
                  className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-right focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <span className="text-gray-600">%</span>
              </div>
            </div>
          ))}
          <p className={`text-sm rounded-lg p-3 ${total > 100 ? 'text-red-700 bg-red-50' : 'text-blue-800 bg-blue-50'}`}>
            {total > 100
              ? `The weights add up to ${formatPercent(total)}. Lower them to 100% or less.`
              : equalCount > 0
                ? `You have set ${formatPercent(total)}. Each empty task gets ${formatPercent(equalShare)}.`
                : total < 100
                  ? `The weights add up to ${formatPercent(total)}, so progress will stop there.`
                  : 'The weights add up to 100%.'}
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || total > 100}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              Save Weights
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
