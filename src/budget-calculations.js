export function validBorrowings(data) {
  const rows = data.settings?.preferences?.borrowings;
  return (Array.isArray(rows) ? rows : []).filter(b =>
    b && typeof b.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(b.month) &&
    Number.isFinite(Number(b.amount)) && Number(b.amount) > 0);
}

export function borrowingsForMonth(data, month) {
  return validBorrowings(data).filter(b => b.month === month);
}

export function spendingLimitForDay(data, date, fixedForMonth) {
  const month = date.slice(0,7);
  const [year, m, day] = date.split('-').map(Number);
  const daysInMonth = new Date(year,m,0).getDate();
  const earlierSpending = data.expenses.reduce((total,e) =>
    e.date.startsWith(month) && e.date < date ? total + Number(e.amount || 0) : total,0);
  const income = Number(data.settings.salary || 0);
  return Math.max(0, (income * .8 - fixedForMonth - earlierSpending) / Math.max(1,daysInMonth - day + 1));
}
