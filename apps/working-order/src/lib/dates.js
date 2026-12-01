export const dayKey = (d = new Date()) => {
  const dt = new Date(d);
  const m = `${dt.getMonth() + 1}`.padStart(2, "0");
  const day = `${dt.getDate()}`.padStart(2, "0");
  return `${dt.getFullYear()}-${m}-${day}`;
};

export const tomorrowKey = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return dayKey(d);
};

export const fromKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export const prettyDate = (key) => {
  const d = fromKey(key);
  return `${DAYS[d.getDay()]} ${`${d.getDate()}`.padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const shortDate = (key) => {
  const d = fromKey(key);
  return `${`${d.getDate()}`.padStart(2, "0")} ${MONTHS[d.getMonth()]}`;
};

export const clockTime = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  return `${`${d.getHours()}`.padStart(2, "0")}:${`${d.getMinutes()}`.padStart(2, "0")}`;
};
