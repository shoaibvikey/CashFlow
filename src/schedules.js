export const frequencies = [
  [1,'Monthly'], [3,'Quarterly'], [6,'Half-yearly'], [12,'Yearly']
];
export function monthIndex(month) {
  const [year,number] = String(month || '').split('-').map(Number);
  return year * 12 + number - 1;
}
export function billSchedule(bill, settings) {
  const stored = settings?.preferences?.billSchedules?.[bill.id];
  return {frequency: frequencies.some(([n]) => n === Number(stored?.frequency)) ? Number(stored.frequency) : 1,
    startMonth: /^\d{4}-(0[1-9]|1[0-2])$/.test(stored?.startMonth || '') ? stored.startMonth : ''};
}
export function billDueInMonth(bill, settings, month) {
  const {frequency,startMonth} = billSchedule(bill,settings);
  if (!startMonth) return frequency === 1;
  const elapsed = monthIndex(month) - monthIndex(startMonth);
  return elapsed >= 0 && elapsed % frequency === 0;
}
export function nextBillDate(bill, settings, today) {
  if (!bill.due_day) return null;
  const [y,m] = today.split('-').map(Number);
  for (let offset=0; offset<=1200; offset++) {
    const first = new Date(y,m-1+offset,1);
    const month = first.getFullYear() + '-' + String(first.getMonth()+1).padStart(2,'0');
    if (!billDueInMonth(bill,settings,month)) continue;
    const day = Math.min(Number(bill.due_day),new Date(first.getFullYear(),first.getMonth()+1,0).getDate());
    const date = month + '-' + String(day).padStart(2,'0');
    if (date >= today) return date;
  }
  return null;
}
export function loanProgress(loan, month) {
  const total = Math.max(0,Number(loan.installments) || 0);
  const elapsed = monthIndex(month) - monthIndex(loan.start_date?.slice(0,7));
  const completed = Math.min(total,Math.max(0,elapsed+1));
  return {total, completed, remaining:total-completed,
    status:elapsed < 0 ? 'Upcoming' : elapsed >= total ? 'Completed' : 'Active'};
}
