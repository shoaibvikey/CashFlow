import assert from 'node:assert/strict';
import { monthlyObligations, monthlyCashFlow } from '../src/cashflow.js';

const data = {
  settings: { salary: 10000, preferences: { worksShifts: false } },
  bills: [{ id: 'electricity', name: 'Electricity', amount: 500 }],
  loans: [],
  expenses: [{
    id: 'payment', amount: 700, date: '2026-12-10', payment_method: 'upi',
    ref_type: 'bill', ref_id: 'electricity', ref_month: '2026-12'
  }]
};

const paid = monthlyObligations(data, '2026-12')[0];
assert.equal(paid.paid, true);
assert.equal(paid.amount, 700);
assert.equal(monthlyCashFlow(data, '2026-12').fixedCashSpent, 700);
const next = monthlyObligations(data, '2027-01')[0];
assert.equal(next.paid, false);
assert.equal(next.amount, 500);
assert.equal(data.bills[0].amount, 500);
console.log('Variable bill payments passed.');
