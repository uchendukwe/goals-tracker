// Talks to the GoalTracker API. Set VITE_API_URL in a .env file to use another address.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5180';
const SESSION_KEY = 'goaltracker.session';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** The signed-in user and token, or null when there is none or the token has expired. */
export const loadSession = () => {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
    return session && new Date(session.expiresAtUtc) > new Date() ? session : null;
  } catch {
    return null;
  }
};

export const saveSession = (session) => localStorage.setItem(SESSION_KEY, JSON.stringify(session));
export const clearSession = () => localStorage.removeItem(SESSION_KEY);

const errorMessage = async (response: Response) => {
  if (response.status === 429) return 'Too many requests. Wait a minute, then try again.';
  const problem = await response.json().catch(() => null);
  const fieldErrors = Object.values(problem?.errors ?? {}).flat();
  return fieldErrors.join(' ') || problem?.detail || `Something went wrong (error ${response.status}).`;
};

const request = async (method: string, path: string, body?: unknown) => {
  const token = loadSession()?.token;
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError(`Can't reach the API at ${API_URL}. Check that it is running.`, 0);
  }

  if (!response.ok) throw new ApiError(await errorMessage(response), response.status);
  return response.status === 204 ? null : response.json();
};

// Only the fields on the forms are sent, not the whole goal or task.
const goalBody = ({ title, category, dueDate, priority }) => ({ title, category, dueDate, priority });
const taskBody = ({ title, dueDate, frequency }) => ({ title, dueDate, frequency });

/** Every goal and task change returns the whole updated goal, except deleting a goal. */
export const api = {
  register: (account) => request('POST', '/auth/register', account),
  login: (credentials) => request('POST', '/auth/login', credentials),

  listGoals: () => request('GET', '/goals?status=Active'),
  addGoal: (goal) => request('POST', '/goals', goalBody(goal)),
  updateGoal: (goalId, goal) => request('PUT', `/goals/${goalId}`, goalBody(goal)),
  deleteGoal: (goalId) => request('DELETE', `/goals/${goalId}`),

  addTask: (goalId, task) => request('POST', `/goals/${goalId}/tasks`, taskBody(task)),
  updateTask: (goalId, taskId, task) => request('PUT', `/goals/${goalId}/tasks/${taskId}`, taskBody(task)),
  deleteTask: (goalId, taskId) => request('DELETE', `/goals/${goalId}/tasks/${taskId}`),
  setTaskStatus: (goalId, taskId, status, completedOn) =>
    request('PUT', `/goals/${goalId}/tasks/${taskId}/status`, { status, completedOn }),
  setTaskWeights: (goalId, weights) => request('PATCH', `/goals/${goalId}/tasks/weights`, { weights })
};
