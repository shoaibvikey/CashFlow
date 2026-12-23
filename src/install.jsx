import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { ChevronRight, Download } from 'lucide-react';
import { Modal } from './components';

const listeners = new Set();
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let state = { prompt: null, installed: standalone() };
function update(next) { state = next; listeners.forEach(listener => listener()); }
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  update({ prompt: event, installed: false });
});
window.addEventListener('appinstalled', () => update({ prompt: null, installed: true }));
function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function snapshot() { return state; }

export function InstallButton({ variant = 'profile' }) {
  const { prompt, installed } = useSyncExternalStore(subscribe, snapshot);
  const [help, setHelp] = useState(false);
  const close = useCallback(() => setHelp(false), []);
  async function install() {
    if (!prompt) { setHelp(true); return; }
    update({ prompt: null, installed: false });
    try { await prompt.prompt(); await prompt.userChoice; }
    catch { setHelp(true); }
  }
  if (installed) return null;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return <>
    <button type="button" className={variant === 'profile' ? undefined : 'secondary install-button'} onClick={install}>
      <Download size={19}/> Install CashFlow {variant === 'profile' && <ChevronRight size={18}/>}
    </button>
    {help && <Modal title="Install CashFlow" onClose={close}>
      <p>{ios
        ? 'Open CashFlow in Safari, tap Share, then Add to Home Screen.'
        : 'In Chrome, open the three-dot menu and choose Add to Home screen or Install app. If the option is missing, update Chrome and reload this page over HTTPS.'}</p>
      <button className="secondary" onClick={close}>Done</button>
    </Modal>}
  </>;
}
