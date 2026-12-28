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
    creditRepayments:[{accountId:'card',amount:200}]}},
  expenses:[{payment_method:'credit',payment_account_id:'card',amount:1500},
    {payment_method:'upi',amount:100}]
});
assert.equal(account.balance,1800);
assert.equal(account.available,8200);
console.log('Payment tests passed');
