import assert from 'node:assert/strict';
import { canUseLoanAccount, creditSummary, creditUsage, decodeExpense, encodeExpense } from '../src/payments.js';
import { incomeForMonth, monthlyCashFlow, monthlyObligations } from '../src/cashflow.js';
import { spendingLimitForDay } from '../src/budget-calculations.js';

for (const method of ['cash','upi','credit','later','line']) {
  const account = ['credit','later','line'].includes(method) ? 'account-123' : '';
  const restored = decodeExpense(encodeExpense({amount:125,note:'Lunch',payment_method:method,payment_account_id:account,
    ref_type:'bill',ref_id:'bill-1',ref_month:'2026-02'}));
  assert.equal(restored.note,'Lunch');
  assert.equal(restored.payment_method,method);
  assert.equal(restored.payment_account_id,account);
  assert.equal(restored.ref_id,'bill-1');
}
assert.equal(decodeExpense({note:'Existing note'}).note,'Existing note');
assert.throws(() => encodeExpense({payment_method:'credit',payment_account_id:'bad:account'}));
assert.throws(() => encodeExpense({payment_method:'cash',note:'x'.repeat(240)}));
const data = {
  settings:{salary:10000,preferences:{
    monthlyIncome:{'2026-02':{base:10000,allowance:2000,shift:'night',confirmed:true}},
    creditAccounts:[{id:'card',type:'credit',limit:10000,openingBalance:500},
      {id:'later',type:'later',limit:5000},{id:'line',type:'line',limit:8000}],
    loanCreditAccounts:{loan:'card'}, billCreditAccounts:{'bill-2':'later'},
    creditRepayments:[{accountId:'card',amount:200,date:'2026-02-15'}],
    borrowings:[{id:'borrow',name:'Friend',amount:100,month:'2026-02'}]
  }},
  bills:[{id:'bill-1',name:'Rent',amount:1000},{id:'bill-2',name:'Internet',amount:400}],
  loans:[{id:'loan',amount:300,installments:3,start_date:'2026-01-01'}],
  expenses:[
    {id:'e1',payment_method:'credit',payment_account_id:'card',amount:100,date:'2026-02-01'},
    {id:'e2',payment_method:'credit',payment_account_id:'card',ref_type:'loan',ref_id:'loan',ref_month:'2026-02',amount:300,date:'2026-02-02'},
    {id:'e3',payment_method:'later',payment_account_id:'later',ref_type:'bill',ref_id:'bill-2',ref_month:'2026-02',amount:400,date:'2026-02-03'},
    {id:'e4',payment_method:'line',payment_account_id:'line',amount:600,date:'2026-02-04'},
    {id:'e5',payment_method:'upi',amount:1000,ref_type:'bill',ref_id:'bill-1',ref_month:'2026-02',date:'2026-02-05'},
    {id:'e6',payment_method:'cash',amount:500,date:'2026-02-06'}
  ]
};
assert.equal(incomeForMonth(data,'2026-02').total,12000);
assert.equal(incomeForMonth(data,'2026-03').total,10000);
assert.equal(monthlyObligations(data,'2026-02').filter(o => o.paid).length,3);
const flow = monthlyCashFlow(data,'2026-02');
assert.equal(flow.cashSpent,1500);
assert.equal(flow.repaid,200);
assert.equal(flow.reserved,100);
assert.equal(flow.afterFixed,10200);
assert.equal(creditSummary(data,'2026-02-28')[0].balance,700);
assert.equal(creditSummary(data,'2026-02-28')[0].available,9300);
assert.equal(creditUsage(data,'2026-02','2026-02-28')[0].emi,300);
assert.equal(creditSummary(data,'2026-01-31')[0].balance,500);
assert.ok(spendingLimitForDay(data,'2026-02-07') > 0);
// Changing the default must leave recorded installments and their balances intact.
const switched = {...data,settings:{...data.settings,preferences:{...data.settings.preferences,
  loanCreditAccounts:{loan:'line'}}},expenses:[...data.expenses,
  {id:'old-emi',loan_id:'loan',payment_method:'credit',payment_account_id:'card',amount:300,date:'2026-01-05'},
  {id:'new-emi',loan_id:'loan',payment_method:'line',payment_account_id:'line',amount:300,date:'2026-03-05'}]};
assert.equal(canUseLoanAccount(switched,'loan','line',null,'2026-03-05'),true);
assert.equal(canUseLoanAccount(switched,'loan','card','old-emi','2026-01-06'),true);
assert.equal(canUseLoanAccount(switched,'loan','card','old-emi','2026-02-06'),false);
assert.equal(canUseLoanAccount(switched,'loan','card',null,'2026-03-05'),false);
assert.equal(canUseLoanAccount(switched,'other','card','old-emi','2026-01-06'),false);
assert.equal(creditSummary(switched,'2026-03-31').find(a => a.id === 'card').balance,1000);
assert.equal(creditSummary(switched,'2026-03-31').find(a => a.id === 'line').balance,900);
assert.equal(monthlyObligations(switched,'2026-03').find(o => o.id === 'loan').accountId,'line');
console.log('Loan account switching tests passed');
console.log('Payment, monthly income and cash flow tests passed');

const shiftWorker = {settings:{salary:9000,preferences:{worksShifts:true,
  monthlyIncome:{'2026-02':{base:12000,allowance:0,confirmed:true}}}}};
assert.equal(incomeForMonth(shiftWorker,'2026-02').total,12000);
assert.equal(incomeForMonth(shiftWorker,'2026-03').total,0);
assert.equal(incomeForMonth(shiftWorker,'2026-03').confirmed,false);
const fixedWorker = {settings:{salary:9000,preferences:{worksShifts:false,
  monthlyIncome:{'2026-02':{base:9000,allowance:0,confirmed:true}}}}};
assert.equal(incomeForMonth(fixedWorker,'2026-03').total,9000);
assert.equal(incomeForMonth(fixedWorker,'2026-03').confirmed,true);
console.log('Salary schedule tests passed');

const { cashAndUpiUsage } = await import('../src/cashflow.js');
assert.deepEqual(cashAndUpiUsage(data,'2026-02'),{cash:500,upi:1000,total:1500});
assert.deepEqual(cashAndUpiUsage(data,'2026-03'),{cash:0,upi:0,total:0});
console.log('Cash and UPI report tests passed');

const statementData = {
  settings:{salary:50000,preferences:{
    creditAccounts:[{id:'later',type:'later',limit:20000,openingBalance:0}],
    creditRepayments:[{accountId:'later',amount:1000,date:'2026-02-10'}],
    savingsPlans:{'2026-02':5000},savingsEntries:[{id:'save',amount:2000,date:'2026-02-12'}]
  }},
  bills:[{id:'rent',name:'Rent',amount:10000},{id:'pending',name:'Internet',amount:500}],
  loans:[],
  expenses:[
    {payment_method:'upi',ref_type:'bill',ref_id:'rent',ref_month:'2026-02',amount:10000,date:'2026-02-02'},
    {payment_method:'later',payment_account_id:'later',amount:2000,date:'2026-01-15'},
    {payment_method:'later',payment_account_id:'later',amount:3000,date:'2026-02-08'}
  ]
};
const feb = monthlyCashFlow(statementData,'2026-02');
assert.equal(feb.creditDue,1000);
assert.equal(feb.reserved,500);
assert.equal(feb.fixedCashSpent,10000);
assert.equal(feb.savings.saved,2000);
assert.equal(feb.savings.remainingPlan,3000);
assert.equal(feb.available,32500);
const march = monthlyCashFlow(statementData,'2026-03');
assert.equal(march.creditDue,4000);
assert.equal(march.statements.length,2);
assert.equal(march.statements.find(s => s.month === '2026-03').remaining,3000);
const { nextStatementMonth } = await import('../src/payments.js');
assert.equal(nextStatementMonth('2026-12-31'),'2027-01');
console.log('Cash flow, savings and statement rollover tests passed');
