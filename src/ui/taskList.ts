/**
 * Builds the root task list. Split out of `ui.ts` (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)). Also
 * applies the search/filter bar's criteria, hiding non-matching tasks while
 * keeping ancestors of a matching sub-task visible (see
 * `./searchFilter.ts`).
 */
import type { TaskStore } from '../taskStore';
import { EMPTY_FILTER_CRITERIA, getVisibleTaskIds, type FilterCriteria } from './searchFilter';
import { buildTaskItem } from './taskItem';

/**
 * Builds the `<ul>` of root-level tasks (sub-tasks render nested inside each
 * item). When `criteria` filters out tasks, only tasks that match the
 * criteria (or have a matching descendant) are rendered; if there are tasks
 * but none are visible, a distinct "no results" message is shown instead of
 * the regular empty-list message.
 *
 * `expandedIds` is the set of task ids currently expanded (see
 * [issue #35](https://github.com/rydevops/taskmanager/issues/35) and
 * `taskItem.ts`'s `buildTaskItem`); every task defaults to collapsed
 * (absent from the set). Callers that rebuild the list on every change
 * (e.g. `ui.ts`'s `renderApp`) must pass the *same* `Set` instance across
 * rebuilds so expand/collapse state survives unrelated re-renders.
 */
export function buildTaskList(
  store: TaskStore,
  onChanged: () => void,
  criteria: FilterCriteria = EMPTY_FILTER_CRITERIA,
  expandedIds: Set<string> = new Set(),
): HTMLUListElement {
  const list = document.createElement('ul');
  list.className = 'task-list';

  const allTasks = store.getTasks();
  if (allTasks.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'task-list__empty';
    empty.textContent = 'No tasks yet. Add one above to get started.';
    list.appendChild(empty);
    return list;
  }

  const visibleIds = getVisibleTaskIds(store, criteria);
  const tasks = store.getRootTasks().filter((task) => visibleIds.has(task.id));
  if (tasks.length === 0) {
    const noResults = document.createElement('li');
    noResults.className = 'task-list__no-results';
    noResults.textContent = 'No tasks match your search/filters.';
    list.appendChild(noResults);
    return list;
  }
  for (const task of tasks) {
    list.appendChild(buildTaskItem(task, store, onChanged, visibleIds, expandedIds));
  }
  return list;
}
