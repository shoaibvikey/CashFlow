import { decodeExpense, encodeExpense } from './payments';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = url && key ? createClient(url, key, {
  auth: { flowType: 'pkce' },
}) : null;

export const palette = ['#7561df', '#ee9a4e', '#4da6a0', '#648de3', '#df719b', '#91a44c', '#8b80a3'];
export const emptyData = () => ({
  categories: [], expenses: [], bills: [], loans: [],
  settings: { salary: 0, daily_limit: 0, currency: 'INR', preferences: {}, goals: [] },
});
export function localDate(date = new Date()) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}
export function dateOffset(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return localDate(date);
}
export function monthLabel(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
export function displayDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(value + 'T12:00:00').toLocaleDateString('en-IN', options);
}
export const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const DEMO_KEY = 'cashflow-demo-v1';
const LEGACY_DEMO_KEY = 'fintrack-demo-v1';
function seed() {
  const categories = [
    { id: 'food', name: 'Food & dining', color: palette[0] },
    { id: 'transport', name: 'Transport', color: palette[1] },
    { id: 'shopping', name: 'Shopping', color: palette[2] },
    { id: 'utilities', name: 'Utilities', color: palette[3] },
    { id: 'health', name: 'Health', color: palette[4] },
  ];
  const rows = [
    ['food', 420, 0, 'Lunch'], ['transport', 185, 0, 'Cab ride'],
    ['shopping', 1299, -1, 'Online order'], ['food', 650, -1, 'Dinner'],
    ['utilities', 2499, -2, 'Internet'], ['food', 780, -3, 'Groceries'],
    ['transport', 1200, -4, 'Fuel'], ['shopping', 2199, -5, 'Clothing'],
    ['food', 1450, -6, 'Groceries'], ['health', 850, -7, 'Pharmacy'],
    ['food', 2200, -8, 'Weekly groceries'], ['transport', 950, -9, 'Fuel'],
    ['utilities', 3200, -10, 'Electricity'], ['shopping', 1800, -11, 'Home supplies'],
  ];
  return {
    categories,
    expenses: rows.map(([category_id, amount, offset, note], i) => ({
      id: 'sample-' + i, category_id, amount, note,
      date: dateOffset(offset).startsWith(localDate().slice(0, 7)) ? dateOffset(offset) : localDate().slice(0, 8) + '01',
    })),
    bills: [{ id: 'bill-1', name: 'Rent', amount: 18000 }, { id: 'bill-2', name: 'Subscriptions', amount: 1499 }],
    loans: [{ id: 'loan-1', name: 'Laptop loan', amount: 2500, installments: 12, start_date: localDate().slice(0, 7) + '-01' }],
    settings: { salary: 85000, daily_limit: 1500, currency: 'INR' },
  };
}
function readDemo() {
  try {
    const value = localStorage.getItem(DEMO_KEY) || localStorage.getItem(LEGACY_DEMO_KEY);
    if (value) {
      const data = JSON.parse(value);
      localStorage.setItem(DEMO_KEY, value);
      return data;
    }
  } catch { /* Start with a fresh preview if browser storage is unavailable. */ }
  const data = seed();
  localStorage.setItem(DEMO_KEY, JSON.stringify(data));
  return data;
}
async function readTable(table, userId) {
  const rows = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await supabase.from(table).select('*').eq('user_id', userId)
      .order(table === 'expenses' ? 'date' : 'created_at', { ascending: false })
      .order('id', { ascending: false }).range(start, start + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
function normalizeData(data) {
  return {...data,expenses:data.expenses.map(decodeExpense)};
}
export async function loadData(userId) {
  if (!userId) return normalizeData(readDemo());
  const [categories, expenses, bills, loans, settings] = await Promise.all([
    ...['categories', 'expenses', 'bills', 'loans'].map(table => readTable(table, userId)),
    supabase.from('settings').select('*').eq('user_id', userId).maybeSingle().then(({ data, error }) => {
      if (error) throw error;
      return data || emptyData().settings;
    }),
  ]);
  return normalizeData({ categories, expenses, bills, loans, settings });
}
export async function changeData(userId, table, action, values, recordId) {
  if (table === 'expenses' && action !== 'delete') values = encodeExpense(values);
  if (!['categories', 'expenses', 'bills', 'loans', 'settings'].includes(table)) throw new Error('Unknown data type');
  if (!userId) {
    const data = readDemo();
    if (table === 'settings') data.settings = { ...data.settings, ...values };
    else if (action === 'insert') data[table].unshift({ ...values, id: id() });
    else if (action === 'update') data[table] = data[table].map(row => row.id === recordId ? { ...row, ...values } : row);
    else if (action === 'delete') {
      if (table === 'categories') {
        const affected = data.expenses.some(e => e.category_id === recordId);
        if (affected && !data.categories.some(c => c.id === values?.replacement && c.id !== recordId && !c.archived))
          throw new Error('Select a replacement category to keep existing expenses.');
        if (affected) data.expenses = data.expenses.map(e => e.category_id === recordId ? {...e, category_id:values.replacement} : e);
      }
      data[table] = data[table].filter(row => row.id !== recordId);
    }
    localStorage.setItem(DEMO_KEY, JSON.stringify(data));
    return normalizeData(data);
  }
  if (table === 'categories' && action === 'delete') {
    // Preserve expenses. The foreign key prevents deletion if a concurrent expense still references the category.
    if (values?.replacement) {
      if (values.replacement === recordId) throw new Error('Select a different category.');
      const {error: moveError} = await supabase.from('expenses').update({category_id:values.replacement})
        .eq('user_id',userId).eq('category_id',recordId);
      if (moveError) throw moveError;
    }
  }
  let query;
  if (table === 'settings') query = supabase.from(table).upsert({ ...values, user_id: userId }, { onConflict: 'user_id' });
  else if (action === 'insert') query = supabase.from(table).insert({ ...values, user_id: userId });
  else {
    query = action === 'update' ? supabase.from(table).update(values) : supabase.from(table).delete();
    query = query.eq('id', recordId).eq('user_id', userId);
  }
  const { error } = await query;
  if (error) throw error;
  return loadData(userId);
}
