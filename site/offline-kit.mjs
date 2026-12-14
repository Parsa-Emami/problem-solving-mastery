import { el,button,link } from './dom.mjs';

export function offlineKit() {
  const kit = el('div','','offline-kit');
  const status = el('p','Save lessons, fonts and lab files on this device. External readings and tool downloads need a connection.','muted');
  status.setAttribute('role','status');
  const archive = link('Download lab kit',new URL('./lab-kit.zip',import.meta.url).href,'button secondary');
  archive.download = 'mastery-labs.zip';
  // Browser download managers can bypass service workers. Read the cached bytes in-page.
  archive.addEventListener('click',async event => {
    event.preventDefault();
    try {
      const response = await fetch(archive.href);
      if (!response.ok) throw Error();
      const url = URL.createObjectURL(await response.blob());
      const file = link('',url);
      file.download = archive.download;
      file.click();
      setTimeout(() => URL.revokeObjectURL(url),30000);
    } catch {
      status.textContent = 'Lab kit unavailable. Reconnect and save an offline copy first.';
    }
  });
  const save = button('Save for offline use',async () => {
    save.disabled = true;
    status.textContent = 'Saving the full course library…';
    try {
      const registration = await navigator.serviceWorker.register('./offline.js',{scope:'./',updateViaCache:'none'});
      const worker = registration.installing || registration.waiting || registration.active;
      if (!worker) throw Error();
      await new Promise((resolve,reject) => {
        const timer = setTimeout(reject,60000);
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            clearTimeout(timer);
            worker.removeEventListener('statechange',check);
            if (worker.state === 'activated') resolve();
            else reject();
          }
        };
        worker.addEventListener('statechange',check);
        check();
      });
      const name = 'mastery:'+registration.scope+new URL('.',import.meta.url).pathname;
      if (!await caches.match(archive.href,{cacheName:name})) throw Error();
      status.textContent = 'Offline copy ready. Reopen this address in this browser. External readings still need a connection.';
    } catch {
      status.textContent = 'Could not verify a complete copy. Reconnect, reload and try again, or use the local build.';
    } finally {
      save.disabled = false;
    }
  });
  if (!navigator.serviceWorker || !window.isSecureContext) {
    save.disabled = true;
    status.textContent = 'Offline saving needs HTTPS or localhost. You can still download the lab kit.';
  }
  kit.append(save,archive,status);
  return kit;
}
