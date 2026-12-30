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
  const rest = match ? note.slice(match[0].length) : note;
  const ref = rest.match(/^\[CFREF:(bill|loan|borrow):([a-zA-Z0-9-]{1,64}):(\d{4}-(?:0[1-9]|1[0-2]))\] ?/);
  return {...row,note:ref ? rest.slice(ref[0].length) : rest,payment_method:match?.[1] || '',
    payment_account_id:match?.[2] || '',loan_id:match?.[3] || '',
    ref_type:ref?.[1] || '',ref_id:ref?.[2] || '',ref_month:ref?.[3] || ''};
}
export function encodeExpense(values) {
  if (!('payment_method' in values)) return values;
  const {payment_method, payment_account_id, loan_id, ref_type, ref_id, ref_month, ...row} = values;
  if (!paymentMethods.some(([key]) => key === payment_method)) throw new Error('Choose a payment method.');
  const account = isCreditMethod(payment_method) ? String(payment_account_id || '') : '';
  const loan = account ? String(loan_id || '') : '';
  if ((account && !/^[a-zA-Z0-9-]{1,64}$/.test(account)) || (loan && !/^[a-zA-Z0-9-]{1,64}$/.test(loan)))
    throw new Error('Invalid credit account or EMI.');
  if (ref_type && (!['bill','loan','borrow'].includes(ref_type) || !/^[a-zA-Z0-9-]{1,64}$/.test(ref_id || '') ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(ref_month || ''))) throw new Error('Invalid payment reference.');
  const ref = ref_type ? '[CFREF:' + ref_type + ':' + ref_id + ':' + ref_month + '] ' : '';
  const note = '[CFPAY:' + payment_method + (account ? ':' + account : '') + (loan ? ':' + loan : '') + '] ' + ref + (row.note || '');
  if (note.length > 240) throw new Error('Shorten the note to save this payment method.');
  return {...row,note};
}
export function loanCreditAccount(data, loanId) {
  return data.settings?.preferences?.loanCreditAccounts?.[loanId] || '';
}
export function loanFunding(data, loanId) {
  return data.settings?.preferences?.loanFunding?.[loanId] || null;
}
// Allocate principal evenly across installments. Only recorded payments release the reservation.
export function fundedLoanBalances(data, through = currentDay()) {
  return (data.loans || []).flatMap(loan => {
    const funding = loanFunding(data,loan.id), principal = Number(funding?.principal);
    if (!funding?.accountId || !Number.isFinite(principal) || principal <= 0 || Number(loan.installments) <= 0) return [];
    const months = new Set((data.expenses || []).filter(e => e.date <= through &&
      (e.loan_id === loan.id || (e.ref_type === 'loan' && e.ref_id === loan.id)))
      .map(e => e.ref_type === 'loan' ? e.ref_month : e.date.slice(0,7)));
    const remaining = Math.max(0,Math.round(principal * (1-Math.min(1,months.size / Number(loan.installments))) * 100)/100);
    return [{loanId:loan.id,accountId:funding.accountId,principal,remaining}];
  });
}
export function loanInMonth(loan, month) {
  const first = loan.start_date?.slice(0,7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(first || '') || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) return false;
  const elapsed = monthIndex(month) - monthIndex(first);
  return elapsed >= 0 && elapsed < Number(loan.installments);
}
function currentDay() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
// A linked expense represents an installment already included in the schedule.
function isLinkedEMI(expense) {
  return !!expense.loan_id || expense.ref_type === 'loan';
}
export function creditUsage(data, month, through = currentDay()) {
  const accounts = data.settings?.preferences?.creditAccounts || [];
  const rows = data.expenses.filter(e => e.date?.slice(0,7) === month && e.date <= through);
  return accounts.map(a => {
    const spending = rows.filter(e => e.payment_account_id === a.id && e.payment_method === a.type && !isLinkedEMI(e))
      .reduce((n,e) => n + Number(e.amount),0);
    const emi = rows.filter(e => e.payment_account_id === a.id && e.payment_method === a.type && isLinkedEMI(e))
      .reduce((n,e) => n + Number(e.amount),0);
    return {...a,spending,emi,used:spending+emi};
  });
}
export function creditSummary(data, through = currentDay()) {
  const prefs = data.settings?.preferences || {};
  const accounts = Array.isArray(prefs.creditAccounts) ? prefs.creditAccounts : [];
  const repayments = Array.isArray(prefs.creditRepayments) ? prefs.creditRepayments : [];
  const funded = fundedLoanBalances(data,through);
  return accounts.map(a => {
    const rows = data.expenses.filter(e => e.date <= through && e.payment_account_id === a.id && e.payment_method === a.type);
    const spent = rows.filter(e => !isLinkedEMI(e))
      .reduce((n,e) => n + Number(e.amount),0);
    const emi = rows.filter(isLinkedEMI).reduce((n,e) => n + Number(e.amount),0);
    const paid = repayments.filter(r => r.accountId === a.id && r.date <= through).reduce((n,r) => n + Number(r.amount),0);
    const loanBlocked = funded.filter(l => l.accountId === a.id).reduce((n,l) => n+l.remaining,0);
    const balance = Math.max(0,Number(a.openingBalance || 0) + spent + emi + loanBlocked - paid);
    return {...a,spent,emi,paid,loanBlocked,balance,available:Math.max(0,Number(a.limit)-balance)};
  });
}

export function nextStatementMonth(date) {
  const [year,month] = String(date || '').slice(0,7).split('-').map(Number);
  if (!year || month < 1 || month > 12) return '';
  const next = new Date(year,month,1);
  return next.getFullYear() + '-' + String(next.getMonth()+1).padStart(2,'0');
}
// Monthly estimates use the next calendar month and apply repayments to the oldest debt first.
export function creditStatements(data, through = currentDay()) {
  const prefs = data.settings?.preferences || {};
  return (prefs.creditAccounts || []).map(account => {
    const charges = [];
    const opening = Number(account.openingBalance) || 0;
    if (opening > 0) charges.push({month:account.openingDueMonth || '',amount:opening,opening:true});
    const expenses = (data.expenses || []).filter(e => e.payment_account_id === account.id &&
      e.payment_method === account.type && e.date <= through).sort((a,b) => a.date.localeCompare(b.date));
    for (const expense of expenses) charges.push({month:nextStatementMonth(expense.date),amount:Number(expense.amount) || 0});
    let paid = (prefs.creditRepayments || []).filter(r => r.accountId === account.id && r.date <= through)
      .reduce((n,r) => n+(Number(r.amount) || 0),0);
    const grouped = new Map();
    for (const charge of charges) {
      const applied = Math.min(paid,charge.amount);
      paid -= applied;
      const row = grouped.get(charge.month) || {month:charge.month,amount:0,paid:0,remaining:0};
      row.amount += charge.amount; row.paid += applied; row.remaining += charge.amount-applied;
      grouped.set(charge.month,row);
    }
    return {account,statements:[...grouped.values()].sort((a,b) => a.month.localeCompare(b.month))};
  });
}
