export const paymentMethods = [
  ['cash','Cash'], ['upi','UPI'], ['credit','Credit card'], ['later','Pay later'], ['line','Credit line']
];
export const paymentLabel = method => paymentMethods.find(([key]) => key === method)?.[1] || '';
export const isCreditMethod = method => ['credit','later','line'].includes(method);

// Keep payment metadata with the expense using the existing private note column.
const prefix = /^\[CFPAY:(cash|upi|credit|later|line)(?::([a-zA-Z0-9-]{1,64}))?\] ?/;
export function decodeExpense(row) {
  const note = row.note || '';
  const match = note.match(prefix);
  return match ? {...row,note:note.slice(match[0].length),payment_method:match[1],payment_account_id:match[2] || ''} :
    {...row,payment_method:'',payment_account_id:''};
}
export function encodeExpense(values) {
  if (!('payment_method' in values)) return values;
  const {payment_method, payment_account_id, ...row} = values;
  if (!paymentMethods.some(([key]) => key === payment_method)) throw new Error('Choose a payment method.');
  const account = isCreditMethod(payment_method) ? String(payment_account_id || '') : '';
  if (account && !/^[a-zA-Z0-9-]{1,64}$/.test(account)) throw new Error('Invalid credit account.');
  const note = '[CFPAY:' + payment_method + (account ? ':' + account : '') + '] ' + (row.note || '');
  if (note.length > 240) throw new Error('Shorten the note to save this payment method.');
  return {...row,note};
}
export function creditSummary(data) {
  const prefs = data.settings?.preferences || {};
  const accounts = Array.isArray(prefs.creditAccounts) ? prefs.creditAccounts : [];
  const repayments = Array.isArray(prefs.creditRepayments) ? prefs.creditRepayments : [];
  return accounts.map(a => {
    const spent = data.expenses.filter(e => e.payment_account_id === a.id && e.payment_method === a.type)
      .reduce((n,e) => n + Number(e.amount),0);
    const paid = repayments.filter(r => r.accountId === a.id).reduce((n,r) => n + Number(r.amount),0);
    const balance = Math.max(0,Number(a.openingBalance || 0) + spent - paid);
    return {...a,spent,paid,balance,available:Math.max(0,Number(a.limit)-balance)};
  });
}
