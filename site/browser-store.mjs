import { emptyState, mergeState, readState, storageKey, legacyStorageKey } from './model.mjs';

export function createProgressStore(onChange) {
  let current = emptyState();

  function mergeStored() {
    let failure;
    for (const key of [legacyStorageKey,storageKey]) {
      try {
        const raw = localStorage.getItem(key);
        if (raw !== null) current = mergeState(current,readState(JSON.parse(raw)));
      } catch (error) {
        failure = error;
      }
    }
    if (failure) throw failure;
  }

  function readInitial() {
    try {
      mergeStored();
      return '';
    } catch {
      return 'Stored progress could not be read. You can import a backup from Progress.';
    }
  }

  function update(edit,kind) {
    try {
      mergeStored();
    } catch {
      // A broken prior snapshot should not prevent saving a new attempt or a restored backup.
    }
    current = edit(current) ?? current;
    let warning = '';
    try {
      localStorage.setItem(storageKey,JSON.stringify(current));
    } catch {
      warning = 'This browser blocked local saving. Export a backup before closing the page.';
    }
    onChange(warning,kind);
    return !warning;
  }

  function commit(edit,kind = 'progress') {
    if (navigator.locks?.request) {
      return navigator.locks.request(storageKey,() => update(edit,kind));
    }
    return Promise.resolve(update(edit,kind));
  }

  window.addEventListener('storage',event => {
    if (![storageKey,legacyStorageKey].includes(event.key) || !event.newValue) return;
    try {
      current = mergeState(current,readState(JSON.parse(event.newValue)));
      onChange('','tab');
    } catch {
      onChange('The progress update from another tab could not be read.','tab');
    }
  });

  return {readInitial, get value(){ return current; }, commit, flush:(edit) => update(edit,'draft')};
}
