import { dateFromToday } from './dates';

/** An example that shows a new user how a goal and its tasks fit together. Due dates count from today. */
export const createSampleGoal = () => ({
  category: 'Health & Fitness',
  title: 'Sample goal: Build a regular exercise habit',
  dueDate: dateFromToday(90),
  priority: 'Medium',
  tasks: [
    { title: 'Choose an activity you enjoy', dueDate: dateFromToday(7), frequency: 'One-time' },
    { title: 'Exercise three times this week', dueDate: dateFromToday(7), frequency: 'Weekly' },
    { title: 'Review your progress and adjust the plan', dueDate: dateFromToday(30), frequency: 'Monthly' }
  ]
});
