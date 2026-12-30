import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';

// Keep routes in memory. Browser history only needs an opaque key, even on a
// shared device. Leave the URL intact for Pages and authentication redirects.
const listeners = new Set();
const routes = new Map();
const dialogs = new Set();
let key, route;
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function publish() {
  for (const listener of listeners) listener();
}
function write(replace, dialog = false) {
  history[replace ? 'replaceState' : 'pushState']({...history.state, cashFlow: key, dialog}, '');
}
function commit(next, replace = false) {
  key = crypto.getRandomValues(new Uint32Array(4)).join("-");
  route = next;
  routes.set(key, route);
  write(replace || history.state?.dialog === true);
  publish();
}
function reset() {
  routes.clear();
  commit({page:'Overview'}, true);
}
reset();

export function useWorkspaceRoute(owner) {
  const previous = useRef(owner);
  useLayoutEffect(() => {
    if (previous.current !== owner) {
      previous.current = owner;
      reset();
    }
  }, [owner]);
  return useSyncExternalStore(subscribe, () => route);
}

export function visit(page, entry) {
  if (page !== route.page || entry !== (route.entry || '')) commit({page,entry});
}

// Only use for navigation controls, never financial data or form drafts.
export function useSection(field, initial) {
  const current = useSyncExternalStore(subscribe, () => route);
  const value = current[field] ?? initial;
  return [value, next => {
    if (value === next) return;
    // Preserve the original default if it depends on the month's data.
    routes.set(key, {...route,[field]:value});
    commit({...route,[field]:next});
  }];
}

function armDialog() {
  if (dialogs.size && !history.state?.dialog) write(false, true);
}
export function useDialogBack(onClose) {
  const close = useRef(onClose);
  useLayoutEffect(() => { close.current = onClose; });
  useLayoutEffect(() => {
    dialogs.add(close);
    armDialog();
    return () => {
      dialogs.delete(close);
      // Replacing a sheet (e.g. More → Settings) reuses its history entry.
      queueMicrotask(() => {
        if (!dialogs.size && history.state?.dialog) history.back();
      });
    };
  }, []);
}

window.addEventListener('popstate', event => {
  const target = event.state?.cashFlow;
  const top = [...dialogs].at(-1);
  if (top) {
    top.current();
    // A busy form may refuse dismissal, or a confirmation may return to editing.
    setTimeout(armDialog, 0);
  }
  if (!routes.has(target)) {
    reset();
    return;
  }
  if (target !== key) {
    key = target;
    route = routes.get(key);
    publish();
  }
  if (event.state.dialog && !dialogs.size) write(true);
});
