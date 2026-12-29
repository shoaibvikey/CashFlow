import { monthlyCashFlow } from './cashflow.js';

export function validBorrowings(data) {
  const rows = data.settings?.preferences?.borrowings;
  return (Array.isArray(rows) ? rows : []).filter(b =>
    b && typeof b.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(b.month) &&
    Number.isFinite(Number(b.amount)) && Number(b.amount) > 0);
}

export function borrowingsForMonth(data, month) {
  return validBorrowings(data).filter(b => b.month === month);
}

export function spendingLimitForDay(data, date, existingFlow) {
  const month = date.slice(0,7);
  const [year, m, day] = date.split('-').map(Number);
  const daysInMonth = new Date(year,m,0).getDate();
  const flow = existingFlow || monthlyCashFlow(data,month);
  const earlierSpending = flow.cashExpenses.filter(e => e.date < date).reduce((n,e) => n+Number(e.amount),0);
  const earlierRepayments = flow.repayments.filter(r => r.date < date).reduce((n,r) => n+Number(r.amount),0);
  return Math.max(0, (flow.income.total - flow.reserved - flow.creditDue - flow.savings.saved -
    flow.savings.remainingPlan - flow.legacyPaid - earlierSpending - earlierRepayments) / Math.max(1,daysInMonth - day + 1));
}
