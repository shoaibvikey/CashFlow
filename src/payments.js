import { monthIndex } from './schedules.js';

export const paymentMethods = [
  ['cash','Cash'], ['upi','UPI'], ['credit','Credit card'], ['later','Pay later'], ['line','Credit line']
];
export const paymentLabel = method => paymentMethods.find(([key]) => key === method)?.[1] || '';
export const isCreditMethod = method => ['credit','later','line'].includes(method);

// Store payment and optional EMI references in the existing private note column.
const prefix = /^\[CFPAY:(cash|upi|credit|later|line)(?::([a-zA-Z0-9-]{1,64})(?::([a-zA-Z0-9-]{1,64}))?)?\] ?/;
export function decodeExpense(row) {
  const note = row.note || '';
  const match = note.match(prefix);
  return match ? {...row,note:note.slice(match[0].length),payment_method:match[1],payment_account_id:match[2] || '',loan_id:match[3] || ''} :
    {...row,payment_method:'',payment_account_id:'',loan_id:''};
}
export function encodeExpense(values) {
  if (!('payment_method' in values)) return values;
  const {payment_method, payment_account_id, loan_id, ...row} = values;
  if (!paymentMethods.some(([key]) => key === payment_method)) throw new Error('Choose a payment method.');
  const account = isCreditMethod(payment_method) ? String(payment_account_id || '') : '';
  const loan = account ? String(loan_id || '') : '';
  if ((account && !/^[a-zA-Z0-9-]{1,64}$/.test(account)) || (loan && !/^[a-zA-Z0-9-]{1,64}$/.test(loan)))
    throw new Error('Invalid credit account or EMI.');
  const note = '[CFPAY:' + payment_method + (account ? ':' + account : '') + (loan ? ':' + loan : '') + '] ' + (row.note || '');
  if (note.length > 240) throw new Error('Shorten the note to save this payment method.');
  return {...row,note};
}
export function loanCreditAccount(data, loanId) {
  return data.settings?.preferences?.loanCreditAccounts?.[loanId] || '';
}
export function loanInMonth(loan, month) {
  const first = loan.start_date?.slice(0,7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(first || '') || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) return false;
  const elapsed = monthIndex(month) - monthIndex(first);
  return elapsed >= 0 && elapsed < Number(loan.installments);
}
export function scheduledCreditEMIs(data, month) {
  const accounts = data.settings?.preferences?.creditAccounts || [];
  return data.loans.filter(l => loanInMonth(l,month)).flatMap(loan => {
    const account = accounts.find(a => a.id === loanCreditAccount(data,loan.id) && isCreditMethod(a.type));
    return account ? [{loan,account,amount:Number(loan.amount) || 0}] : [];
  });
}
function currentDay() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
// A linked expense represents an installment already included in the schedule.
function isScheduledExpense(data, expense) {
  const loan = (data.loans || []).find(l => l.id === expense.loan_id);
  return !!loan && loanCreditAccount(data,loan.id) === expense.payment_account_id &&
    loanInMonth(loan,expense.date?.slice(0,7)) &&
    (data.settings.preferences?.creditAccounts || []).some(a => a.id === expense.payment_account_id && a.type === expense.payment_method);
}
export function creditUsage(data, month, through = currentDay()) {
  const accounts = data.settings?.preferences?.creditAccounts || [];
  const rows = data.expenses.filter(e => e.date?.slice(0,7) === month && e.date <= through);
  const emIs = month <= through.slice(0,7) ? scheduledCreditEMIs(data,month) : [];
  return accounts.map(a => {
    const spending = rows.filter(e => e.payment_account_id === a.id && e.payment_method === a.type && !isScheduledExpense(data,e))
      .reduce((n,e) => n + Number(e.amount),0);
    const emi = emIs.filter(e => e.account.id === a.id).reduce((n,e) => n + e.amount,0);
    return {...a,spending,emi,used:spending+emi};
  });
}
export function creditSummary(data, through = currentDay()) {
  const prefs = data.settings?.preferences || {};
  const accounts = Array.isArray(prefs.creditAccounts) ? prefs.creditAccounts : [];
  const repayments = Array.isArray(prefs.creditRepayments) ? prefs.creditRepayments : [];
  return accounts.map(a => {
    const spent = data.expenses.filter(e => e.date <= through && e.payment_account_id === a.id && e.payment_method === a.type && !isScheduledExpense(data,e))
      .reduce((n,e) => n + Number(e.amount),0);
    const emi = (data.loans || []).reduce((n,l) => {
      if (loanCreditAccount(data,l.id) !== a.id || !/^\d{4}-(0[1-9]|1[0-2])/.test(l.start_date || '')) return n;
      const elapsed = monthIndex(through.slice(0,7)) - monthIndex(l.start_date.slice(0,7));
      return n + Math.min(Number(l.installments) || 0,Math.max(0,elapsed+1)) * Number(l.amount || 0);
    },0);
    const paid = repayments.filter(r => r.accountId === a.id && r.date <= through).reduce((n,r) => n + Number(r.amount),0);
    const balance = Math.max(0,Number(a.openingBalance || 0) + spent + emi - paid);
    return {...a,spent,emi,paid,balance,available:Math.max(0,Number(a.limit)-balance)};
  });
}
