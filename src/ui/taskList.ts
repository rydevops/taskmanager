/**
 * Builds the root task list. Split out of `ui.ts` (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import type { TaskStore } from '../taskStore';
import { buildTaskItem } from './taskItem';

/** Builds the `<ul>` of root-level tasks (sub-tasks render nested inside each item). */
export function buildTaskList(store: TaskStore, onChanged: () => void): HTMLUListElement {
  const list = document.createElement('ul');
  list.className = 'task-list';

  const tasks = store.getRootTasks();
  if (tasks.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'task-list__empty';
    empty.textContent = 'No tasks yet. Add one above to get started.';
    list.appendChild(empty);
    return list;
  }
  for (const task of tasks) {
    list.appendChild(buildTaskItem(task, store, onChanged));
  }
  return list;
}
