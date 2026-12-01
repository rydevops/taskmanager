/**
 * Builds the export/import backup controls: an "Export" button that
 * downloads the current task list as a JSON backup, and an "Import" file
 * picker (accepting `.json`) that restores a previously exported backup,
 * wiping current data on success. `onImported` re-renders the task list.
 *
 * Split out of `ui.ts` (see [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import { downloadBackup, importBackupFile } from '../backup';
import type { TaskStore } from '../taskStore';

export function buildBackupControls(store: TaskStore, onImported: () => void): HTMLDivElement {
  const container = document.createElement('div');
  container.className = 'backup-controls';

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'backup-controls__export';
  exportButton.textContent = 'Export';
  exportButton.addEventListener('click', () => {
    downloadBackup(store.getTasks());
    store.markExported();
  });

  const importLabel = document.createElement('label');
  importLabel.className = 'backup-controls__import-label';
  importLabel.textContent = 'Import';

  const importInput = document.createElement('input');
  importInput.type = 'file';
  importInput.accept = 'application/json,.json';
  importInput.className = 'backup-controls__import';
  importInput.setAttribute('aria-label', 'Import backup file');

  const errorMessage = document.createElement('p');
  errorMessage.className = 'backup-controls__error';
  errorMessage.hidden = true;

  importInput.addEventListener('change', () => {
    const file = importInput.files?.[0];
    importInput.value = '';
    if (!file) {
      return;
    }
    importBackupFile(store, file)
      .then((result) => {
        if (result.success) {
          errorMessage.hidden = true;
          errorMessage.textContent = '';
          onImported();
        } else {
          errorMessage.hidden = false;
          errorMessage.textContent = `Import failed: ${result.error}`;
        }
      })
      .catch(() => {
        errorMessage.hidden = false;
        errorMessage.textContent = 'Import failed: could not read file.';
      });
  });

  importLabel.appendChild(importInput);

  container.appendChild(exportButton);
  container.appendChild(importLabel);
  container.appendChild(errorMessage);

  return container;
}
