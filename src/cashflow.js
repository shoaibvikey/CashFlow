import { billDueInMonth, loanProgress } from './schedules.js';
import { creditStatements, isCreditMethod, loanCreditAccount } from './payments.js';

const amount = row => Number(row?.amount) || 0;
export function incomeForMonth(data, month) {
  const prefs = data.settings?.preferences || {};
  const record = prefs.monthlyIncome?.[month];
  const previous = Object.keys(prefs.monthlyIncome || {}).filter(m => m < month).sort().at(-1);
  const fallback = prefs.worksShifts === false ? data.settings?.salary :
    prefs.worksShifts === true ? 0 : prefs.monthlyIncome?.[previous]?.base ?? data.settings?.salary;
  const base = Math.max(0,Number(record?.base ?? fallback) || 0);
  const allowance = Math.max(0,Number(record?.allowance) || 0);
  return {base,allowance,confirmed:!!record?.confirmed || prefs.worksShifts === false,total:base+allowance};
}
export function referenceMatches(expense, obligation) {
  return (expense.ref_type === obligation.type && expense.ref_id === obligation.id && expense.ref_month === obligation.month) ||
    (!expense.ref_type && obligation.type === 'loan' && expense.loan_id === obligation.id && expense.date?.slice(0,7) === obligation.month);
}
export function monthlyObligations(data, month) {
  const prefs = data.settings?.preferences || {};
  const accounts = prefs.creditAccounts || [];
  const accountFor = id => accounts.find(a => a.id === id);
  const rows = [];
  for (const b of data.bills || []) {
    if (!billDueInMonth(b,data.settings,month)) continue;
    rows.push({type:'bill',id:b.id,month,name:b.name,amount:amount(b),day:b.due_day || null,
      accountId:prefs.billCreditAccounts?.[b.id] || ''});
  }
  for (const l of data.loans || []) {
    if (loanProgress(l,month).status !== 'Active') continue;
    rows.push({type:'loan',id:l.id,month,name:l.name,amount:amount(l),day:null,accountId:loanCreditAccount(data,l.id)});
  }
  for (const b of prefs.borrowings || []) {
    if (b.month !== month || !amount(b)) continue;
    rows.push({type:'borrow',id:b.id,month,name:b.name,amount:amount(b),day:null,accountId:'',legacyPaid:!!b.paid});
  }
  return rows.map(row => {
    const expense = (data.expenses || []).find(e => referenceMatches(e,row));
    return {...row,amount:row.type === 'bill' && expense ? amount(expense) : row.amount,
      account:accountFor(row.accountId),expense,paid:!!expense || !!row.legacyPaid};
  });
}
export function monthlyCashFlow(data, month) {
  const income = incomeForMonth(data,month);
  const obligations = monthlyObligations(data,month);
  const expenses = (data.expenses || []).filter(e => e.date?.slice(0,7) === month);
  const cashExpenses = expenses.filter(e => !isCreditMethod(e.payment_method));
  const cashSpent = cashExpenses.reduce((n,e) => n+amount(e),0);
  const repayments = (data.settings?.preferences?.creditRepayments || []).filter(r => r.date?.slice(0,7) === month);
  const repaid = repayments.reduce((n,r) => n+amount(r),0);
  const legacyPaid = obligations.filter(o => o.legacyPaid && !o.expense && !o.account).reduce((n,o) => n+o.amount,0);
  const reserved = obligations.filter(o => !o.paid && !o.account).reduce((n,o) => n+o.amount,0);
  const cashRemaining = income.total-cashSpent-repaid-legacyPaid;
  const cutoff = statementCutoff(month);
  const statements = creditStatements(data,cutoff).flatMap(({account,statements}) =>
    statements.filter(s => s.month && s.month <= month && s.remaining > 0).map(s => ({...s,account})));
  const creditDue = statements.reduce((n,s) => n+s.remaining,0);
  const savings = savingsForMonth(data,month,income.total);
  const fixedCashSpent = cashExpenses.filter(e => e.ref_type || e.loan_id).reduce((n,e) => n+amount(e),0);
  const unclassifiedSpent = cashExpenses.filter(e => !e.payment_method && !e.ref_type && !e.loan_id).reduce((n,e) => n+amount(e),0);
  const afterFixed = cashRemaining-reserved-creditDue;
  return {income,obligations,cashExpenses,cashSpent,repaid,repayments,legacyPaid,reserved,cashRemaining,
    fixedCashSpent,unclassifiedSpent,otherCashSpent:cashSpent-fixedCashSpent-unclassifiedSpent,statements,creditDue,savings,afterFixed,
    afterSavings:afterFixed-savings.saved,available:afterFixed-savings.saved-savings.remainingPlan};
}
export function statementCutoff(month) {
  const now = new Date();
  const today = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0');
  const [year,number] = month.split('-').map(Number);
  const monthEnd = month + '-' + String(new Date(year,number,0).getDate()).padStart(2,'0');
  return monthEnd < today ? monthEnd : today;
}
export function savingsForMonth(data, month, income = incomeForMonth(data,month).total) {
  const prefs = data.settings?.preferences || {};
  const customPlan = Object.prototype.hasOwnProperty.call(prefs.savingsPlans || {},month);
  const planned = Math.max(0,Number(prefs.savingsPlans?.[month] ?? Math.round(income*20)/100) || 0);
  const entries = (prefs.savingsEntries || []).filter(e => e.date?.slice(0,7) === month);
  const saved = entries.reduce((n,e) => n+amount(e),0);
  return {planned,saved,entries,customPlan,remainingPlan:Math.max(0,planned-saved)};
}
export function cashAndUpiUsage(data, month) {
  const rows = (data.expenses || []).filter(e => e.date?.slice(0,7) === month);
  const cash = rows.filter(e => e.payment_method === 'cash').reduce((n,e) => n+amount(e),0);
  const upi = rows.filter(e => e.payment_method === 'upi').reduce((n,e) => n+amount(e),0);
  return {cash,upi,total:cash+upi};
}
