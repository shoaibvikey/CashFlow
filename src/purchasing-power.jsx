import React, { useCallback, useState } from 'react';
import { CreditCard, HandCoins, Plus, WalletCards } from 'lucide-react';
import { ConfirmAction, Empty, Modal, OptionalMark, money } from './components';
import { id, localDate, displayDate, monthLabel } from './data';
import { creditStatements, creditSummary, loanCreditAccount, loanFunding, fundedLoanBalances } from './payments';

export function PurchasingPower({ data, saveSettings, busy }) {
  const prefs = data.settings.preferences || {}, currency = data.settings.currency;
  const accounts = creditSummary(data);
  const statements = creditStatements(data);
  const funded = fundedLoanBalances(data);
  const repayments = Array.isArray(prefs.creditRepayments) ? prefs.creditRepayments : [];
  const [modal,setModal] = useState(null), [error,setError] = useState('');
  const close = useCallback(() => { setModal(null); setError(''); },[]);
  const selected = accounts.find(a => a.id === modal?.accountId);
  const open = (type, accountId = null) => {setError('');setModal({type,accountId});};
  const cash = n => money(n,currency,2);
  async function persist(changes, next = null) {
    try { await saveSettings({preferences:{...prefs,...changes}}); setError(''); setModal(next); }
    catch (e) { setError(e.message || 'Could not save changes.'); }
  }
  function saveAccount(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), name = String(f.get('name')).trim();
    const limit = Number(f.get('limit')), openingBalance = Number(f.get('openingBalance')), type = String(f.get('type'));
    if (!name || !Number.isFinite(limit) || limit <= 0 || limit > 999999999999 ||
        !Number.isFinite(openingBalance) || openingBalance < 0 || openingBalance > 999999999999 ||
        !['credit','later','line'].includes(type)) {setError('Enter a valid name, limit and opening balance.');return;}
    const openingDueMonth = String(f.get('openingDueMonth') || '');
    const account = {id:selected?.id || id(),name,type,limit,openingBalance,openingDueMonth};
    persist({creditAccounts:selected ? accounts.map(a => a.id === selected.id ? account : a).map(cleanAccount) : [...accounts.map(cleanAccount),account]},
      {type:'detail',accountId:account.id});
  }
  function cleanAccount(a) {
    return {id:a.id,name:a.name,type:a.type,limit:Number(a.limit),openingBalance:Number(a.openingBalance || 0),
      openingDueMonth:a.openingDueMonth || ''};
  }
  function saveRepayment(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), amount = Number(f.get('amount')), date = String(f.get('date'));
    if (!selected || !Number.isFinite(amount) || amount <= 0 || amount > selected.balance || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > localDate()) {
      setError('Enter a repayment up to the outstanding balance and a date no later than today.');return;
    }
    persist({creditRepayments:[...repayments,{id:id(),accountId:selected.id,amount,date}]},{type:'detail',accountId:selected.id});
  }
  const linked = selected && (data.expenses.some(e => e.payment_account_id === selected.id) ||
    repayments.some(r => r.accountId === selected.id) || data.loans.some(l => loanCreditAccount(data,l.id) === selected.id || loanFunding(data,l.id)?.accountId === selected.id) ||
    data.bills.some(b => prefs.billCreditAccounts?.[b.id] === selected.id));
  return <>
    <div className="page-heading"><h1><span className="desktop-only">Purchasing power</span><span className="phone-only">Credit</span></h1>
      <button className="primary" onClick={() => open('account')}><Plus size={18}/> Add account</button></div>
    <section className="panel credit-summary">
      <small>Available credit</small><strong>{cash(accounts.reduce((n,a) => n+a.available,0))}</strong>
      <div><span>Credit limits <b>{cash(accounts.reduce((n,a) => n+Number(a.limit),0))}</b></span>
        <span>Outstanding <b>{cash(accounts.reduce((n,a) => n+a.balance,0))}</b></span></div>
    </section>
    <section className="panel spaced"><div className="panel-heading"><h2>Credit accounts</h2></div>
      {accounts.length ? accounts.map(a => <button className="credit-account-row" key={a.id} onClick={() => open('detail',a.id)}>
        <span className="metric-icon blue">{a.type === 'credit' ? <CreditCard size={20}/> : <HandCoins size={20}/>}</span>
        <span className="item-copy"><strong>{a.name}</strong><small>{a.type === 'credit' ? 'Credit card' : a.type === 'line' ? 'Credit line' : 'Pay later'} · {cash(a.available)} available</small>
          <span className="credit-track"><span style={{width:Math.min(100,a.balance/a.limit*100)+'%'}}/></span></span>
        <WalletCards size={18}/></button>) : <Empty title="No credit accounts">Add a credit card, credit line or pay-later account to track your available credit.</Empty>}
    </section>
    {modal && <Modal title={modal.type === 'account' ? (selected?'Edit account':'Add credit account') :
      modal.type === 'repayment' ? 'Record repayment' : modal.type === 'delete' ? 'Delete account' :
      modal.type === 'removePayment' ? 'Remove repayment' : selected?.name || 'Credit account'} onClose={close}>
      {modal.type === 'account' && <form className="entry-form" onSubmit={saveAccount}>
        <label>Account name<input name="name" maxLength={60} required defaultValue={selected?.name || ''} placeholder="e.g. Travel card"/></label>
        <label>Account type<select name="type" defaultValue={selected?.type || 'credit'} disabled={!!linked}>
          <option value="credit">Credit card</option><option value="line">Credit line</option><option value="later">Pay later</option></select></label>
        {linked && <input type="hidden" name="type" value={selected.type}/>}
        <label>Credit limit<input type="number" name="limit" min="0.01" max="999999999999" step="0.01" required defaultValue={selected?.limit || ''}/></label>
        <label>Opening balance<input type="number" name="openingBalance" min="0" max="999999999999" step="0.01" required defaultValue={selected?.openingBalance || 0}/></label>
        <label><span>Opening balance due month <OptionalMark/></span>
          <input type="month" name="openingDueMonth" defaultValue={selected?.openingDueMonth || ''}/></label>
        <p className="form-hint">Opening balance is earlier debt. Exclude loans you have added with a credit source to avoid counting them twice.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions edit-actions">
          {selected && <button type="button" className="danger-outline" disabled={busy || linked} onClick={() => open('delete',selected.id)}>Delete</button>}
          <button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={busy}>Save account</button>
        </div>
        {linked && <p className="form-hint">Accounts with linked expenses, EMIs or repayments cannot be deleted.</p>}
      </form>}
      {modal.type === 'detail' && selected && <>
        <div className="daily-total"><small>Available credit</small><strong>{cash(selected.available)}</strong></div>
        <div className="credit-details"><p>Limit <b>{cash(selected.limit)}</b></p><p>Outstanding <b>{cash(selected.balance)}</b></p>
          <p>Linked spending <b>{cash(selected.spent)}</b></p><p>Logged EMIs <b>{cash(selected.emi)}</b></p>
          <p>Blocked for loans <b>{cash(selected.loanBlocked)}</b></p>
          <p>Repaid <b>{cash(selected.paid)}</b></p></div>
        {funded.some(l => l.accountId === selected.id) && <div className="credit-details"><h3>Loan balances</h3>
          {funded.filter(l => l.accountId === selected.id).map(l => <p key={l.loanId}>
            {data.loans.find(loan => loan.id === l.loanId)?.name} <b>{cash(l.remaining)}</b></p>)}
          <small className="form-hint">Logging a loan installment releases its equal share of principal. Do not also record that payment as a credit repayment.</small>
        </div>}
        <div className="credit-details"><h3>Estimated bills</h3>
          {(statements.find(s => s.account.id === selected.id)?.statements || []).filter(s => s.remaining > 0).map(s =>
            <p key={s.month}>{s.month ? monthLabel(s.month) : 'Opening balance · no due month'} <b>{cash(s.remaining)}</b></p>)}
          <small className="form-hint">New purchases are estimated for the next calendar month. Check your lender’s statement for actual terms.</small>
        </div>
        {selected.balance > Number(selected.limit) && <p className="form-error">Outstanding exceeds the credit limit by {cash(selected.balance-Number(selected.limit))}.</p>}
        <div className="modal-actions"><button className="secondary" onClick={() => open('account',selected.id)}>Edit account</button>
          <button className="primary" disabled={selected.balance <= 0} onClick={() => open('repayment',selected.id)}>Record repayment</button></div>
        {repayments.some(r => r.accountId === selected.id) && <div className="credit-details"><h3>Repayments</h3>
          {repayments.filter(r => r.accountId === selected.id).map(r => <p key={r.id}>{displayDate(r.date)} <b>{cash(r.amount)}</b>
            <button className="text-button" onClick={() => setModal({type:'removePayment',accountId:selected.id,repaymentId:r.id})}>Remove</button></p>)}</div>}
      </>}
      {modal.type === 'repayment' && selected && <form className="entry-form" onSubmit={saveRepayment}>
        <p className="form-hint">Outstanding · {cash(selected.balance)}</p>
        <label>Amount paid<input name="amount" type="number" min="0.01" max={selected.balance} step="0.01" required inputMode="decimal"/></label>
        <label>Payment date<input name="date" type="date" defaultValue={localDate()} max={localDate()} required/></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions"><button type="button" className="secondary" onClick={() => open('detail',selected.id)}>Cancel</button>
          <button className="primary" disabled={busy}>Save repayment</button></div>
      </form>}
      {modal.type === 'delete' && selected && <ConfirmAction message="Delete this account?" busy={busy}
        onCancel={() => open('account',selected.id)} onConfirm={() => {
          if (!linked) persist({creditAccounts:accounts.filter(a => a.id !== selected.id).map(cleanAccount)},null);
        }}/>}
      {modal.type === 'removePayment' && selected && <ConfirmAction message="Remove this repayment?" busy={busy}
        onCancel={() => open('detail',selected.id)} onConfirm={() =>
          persist({creditRepayments:repayments.filter(r => r.id !== modal.repaymentId)},{type:'detail',accountId:selected.id})}/>}
    </Modal>}
  </>;
}
