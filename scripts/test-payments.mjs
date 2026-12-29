import assert from 'node:assert/strict';
import { creditSummary, decodeExpense, encodeExpense } from '../src/payments.js';

for (const method of ['cash','upi','credit','later']) {
  const account = ['credit','later'].includes(method) ? 'account-123' : '';
  const saved = encodeExpense({amount:125,note:'Lunch',payment_method:method,payment_account_id:account});
  const restored = decodeExpense(saved);
  assert.equal(restored.note,'Lunch');
  assert.equal(restored.payment_method,method);
  assert.equal(restored.payment_account_id,account);
}
assert.equal(decodeExpense({note:'Existing note'}).note,'Existing note');
assert.throws(() => encodeExpense({payment_method:'credit',payment_account_id:'bad:account'}));
assert.throws(() => encodeExpense({payment_method:'cash',note:'x'.repeat(240)}));
const [account] = creditSummary({
  settings:{preferences:{creditAccounts:[{id:'card',type:'credit',limit:10000,openingBalance:500}],
    creditRepayments:[{accountId:'card',amount:200,date:'2020-01-01'}]}},
  expenses:[{payment_method:'credit',payment_account_id:'card',amount:1500,date:'2020-01-01'},
    {payment_method:'upi',amount:100}]
});
assert.equal(account.balance,1800);
assert.equal(account.available,8200);
console.log('Payment tests passed');

for (const method of ['credit','later','line']) {
  const restored = decodeExpense(encodeExpense({amount:100,note:'EMI',payment_method:method,payment_account_id:'acct',loan_id:'loan'}));
  assert.equal(restored.loan_id,'loan');
}
const fixture = {
  settings:{preferences:{
    creditAccounts:[{id:'card',type:'credit',limit:10000,openingBalance:500},
      {id:'later',type:'later',limit:5000,openingBalance:0},{id:'line',type:'line',limit:8000,openingBalance:0}],
    loanCreditAccounts:{loan:'card'}, creditRepayments:[{accountId:'card',amount:200,date:'2026-02-15'}]
  }},
  loans:[{id:'loan',amount:300,installments:3,start_date:'2026-01-01'}],
  expenses:[{payment_method:'credit',payment_account_id:'card',amount:100,date:'2026-02-01'},
    {payment_method:'credit',payment_account_id:'card',loan_id:'loan',amount:300,date:'2026-02-02'},
    {payment_method:'later',payment_account_id:'later',amount:450,date:'2026-02-03'},
    {payment_method:'line',payment_account_id:'line',amount:600,date:'2026-02-04'},
    {payment_method:'credit',payment_account_id:'card',amount:999,date:'2026-04-01'}]
};
const summary = creditSummary(fixture,'2026-02-28');
assert.equal(summary[0].balance,1000);
assert.equal(summary[0].available,9000);
assert.equal(summary[0].emi,600);
assert.equal(summary[1].balance,450);
assert.equal(summary[2].balance,600);
const {creditUsage} = await import('../src/payments.js');
const usage = creditUsage(fixture,'2026-02','2026-02-28');
assert.equal(usage[0].used,400);
assert.equal(usage[0].spending,100);
assert.equal(usage[0].emi,300);
assert.equal(creditSummary(fixture,'2026-05-01')[0].emi,900);
assert.equal(creditUsage(fixture,'2026-01','2025-12-31')[0].used,0);
console.log('Credit and EMI tracking tests passed');
