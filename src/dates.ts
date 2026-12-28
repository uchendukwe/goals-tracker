// The API sends dates as yyyy-MM-dd. new Date('yyyy-MM-dd') would read them as UTC and can land on the day before.
export const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const startOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

/** The date that many days from today in the user's own time zone, as yyyy-MM-dd. */
export const dateFromToday = (days: number) => {
  const date = startOfToday();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/** Today in the user's own time zone, as yyyy-MM-dd. */
export const todayValue = () => dateFromToday(0);

/** Whole days from today to the date. Negative when it has passed. */
export const daysUntil = (value: string) =>
  Math.round((parseDate(value).getTime() - startOfToday().getTime()) / (24 * 60 * 60 * 1000));
