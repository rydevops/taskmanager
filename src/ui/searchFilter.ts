/**
 * Search/filter bar for the task list: a text search (matches title and
 * description) plus priority/status/due-date dropdown filters, and a
 * "Clear filters" control. Kept separate from `taskList.ts`/`taskItem.ts` so
 * the filter-matching predicate (`taskMatchesFilter`) and the tree-aware
 * visibility computation (`getVisibleTaskIds`) are pure and unit-testable
 * without any DOM involved. See
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23).
 */
import { getDueStatus, type DueStatus } from '../dueStatus';
import { TASK_PRIORITIES, type Task, type TaskPriority } from '../task';
import type { TaskStore } from '../taskStore';

/** Status filter options: `'any'` shows both active and completed tasks. */
export type StatusFilter = 'any' | 'active' | 'completed';

/** Due-date filter options: reuses `DueStatus`'s buckets, plus `'any'`. */
export type DueDateFilter = DueStatus | 'any';

/** The currently selected search/filter criteria. */
export interface FilterCriteria {
  /** Free-text search, matched case-insensitively against title/description. */
  readonly text: string;
  readonly priority: TaskPriority | 'any';
  readonly status: StatusFilter;
  readonly dueDate: DueDateFilter;
  /** When `true`, completed tasks are hidden unless `status` is `'completed'`. */
  readonly hideCompleted: boolean;
}

/** Criteria that does not filter out any task (used as a base for resetting individual fields). */
export const EMPTY_FILTER_CRITERIA: FilterCriteria = {
  text: '',
  priority: 'any',
  status: 'any',
  dueDate: 'any',
  hideCompleted: false,
};

/**
 * The criteria the app starts with: identical to `EMPTY_FILTER_CRITERIA`
 * except `hideCompleted` defaults to `true`, so completed tasks are hidden
 * from the list until the user opts back in (see
 * [issue #41](https://github.com/rydevops/taskmanager/issues/41)).
 */
export const DEFAULT_FILTER_CRITERIA: FilterCriteria = {
  ...EMPTY_FILTER_CRITERIA,
  hideCompleted: true,
};

/** Returns `true` if `criteria` would not filter out any task. */
export function isFilterEmpty(criteria: FilterCriteria): boolean {
  return (
    criteria.text.trim().length === 0 &&
    criteria.priority === 'any' &&
    criteria.status === 'any' &&
    criteria.dueDate === 'any' &&
    !criteria.hideCompleted
  );
}

/**
 * Pure predicate: returns `true` if `task` satisfies every active criterion
 * in `criteria` (criteria set to `'any'`/empty text are ignored). `now` is
 * injectable for deterministic due-date testing, defaulting to the current
 * time.
 */
export function taskMatchesFilter(
  task: Task,
  criteria: FilterCriteria,
  now: Date = new Date(),
): boolean {
  const text = criteria.text.trim().toLowerCase();
  if (text.length > 0) {
    const haystack = `${task.title} ${task.description}`.toLowerCase();
    if (!haystack.includes(text)) {
      return false;
    }
  }
  if (criteria.priority !== 'any' && task.priority !== criteria.priority) {
    return false;
  }
  if (criteria.status === 'active' && task.completed) {
    return false;
  }
  if (criteria.status === 'completed' && !task.completed) {
    return false;
  }
  if (criteria.dueDate !== 'any' && getDueStatus(task, now) !== criteria.dueDate) {
    return false;
  }
  // Explicitly asking for the "Completed" status filter overrides the
  // "hide completed" checkbox, so switching the dropdown always works.
  if (criteria.hideCompleted && criteria.status !== 'completed' && task.completed) {
    return false;
  }
  return true;
}

/**
 * Computes the set of task ids that should be visible in the (tree-shaped)
 * task list under `criteria`: a task is visible if it matches `criteria`
 * itself, or if any of its (possibly nested) sub-tasks is visible. This
 * keeps ancestors of a matching sub-task visible (so the user can find a
 * matching sub-task without its parent being hidden), while hiding tasks
 * that neither match nor have any matching descendant.
 */
export function getVisibleTaskIds(
  store: TaskStore,
  criteria: FilterCriteria,
  now: Date = new Date(),
): Set<string> {
  const allTasks = store.getTasks();
  const childrenByParentId = new Map<string, Task[]>();
  for (const task of allTasks) {
    if (task.parentId !== null) {
      const siblings = childrenByParentId.get(task.parentId) ?? [];
      siblings.push(task);
      childrenByParentId.set(task.parentId, siblings);
    }
  }

  const visible = new Set<string>();
  const inProgress = new Set<string>();

  function isVisible(task: Task): boolean {
    if (visible.has(task.id)) {
      return true;
    }
    if (inProgress.has(task.id)) {
      // Defensive guard against a cyclical parent chain; should not occur
      // since TaskStore.updateTask rejects reparenting into a cycle.
      return false;
    }
    inProgress.add(task.id);
    const children = childrenByParentId.get(task.id) ?? [];
    const matches =
      taskMatchesFilter(task, criteria, now) || children.some((child) => isVisible(child));
    inProgress.delete(task.id);
    if (matches) {
      visible.add(task.id);
    }
    return matches;
  }

  for (const task of allTasks) {
    isVisible(task);
  }
  return visible;
}

const STATUS_LABELS: Record<StatusFilter, string> = {
  any: 'Any status',
  active: 'Active',
  completed: 'Completed',
};

const DUE_DATE_LABELS: Record<DueDateFilter, string> = {
  any: 'Any due date',
  overdue: 'Overdue',
  'due-soon': 'Due soon',
  upcoming: 'Upcoming',
  none: 'No due date',
};

const PRIORITY_LABELS: Record<TaskPriority | 'any', string> = {
  any: 'Any priority',
  none: 'No priority',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function buildSelect<T extends string>(
  className: string,
  ariaLabel: string,
  options: readonly T[],
  labels: Record<T, string>,
): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = className;
  select.setAttribute('aria-label', ariaLabel);
  for (const option of options) {
    const optionElement = document.createElement('option');
    optionElement.value = option;
    optionElement.textContent = labels[option];
    select.appendChild(optionElement);
  }
  return select;
}

/**
 * Builds the search/filter bar. Calls `onChange` with the current
 * `FilterCriteria` whenever any control changes (live, on every keystroke
 * for the text input via the `input` event, and immediately for the
 * dropdowns/checkbox/clear button). The "Hide completed tasks" checkbox
 * starts checked (see `DEFAULT_FILTER_CRITERIA`); "Clear filters" resets it
 * back to checked along with the rest of the controls.
 */
export function buildSearchFilterBar(onChange: (criteria: FilterCriteria) => void): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'search-filter-bar';

  const textInput = document.createElement('input');
  textInput.type = 'search';
  textInput.className = 'search-filter-bar__text';
  textInput.placeholder = 'Search tasks...';
  textInput.setAttribute('aria-label', 'Search tasks');

  const prioritySelect = buildSelect(
    'search-filter-bar__priority',
    'Filter by priority',
    ['any', ...TASK_PRIORITIES],
    PRIORITY_LABELS,
  );

  const statusSelect = buildSelect(
    'search-filter-bar__status',
    'Filter by status',
    ['any', 'active', 'completed'],
    STATUS_LABELS,
  );

  const dueDateSelect = buildSelect(
    'search-filter-bar__due-date',
    'Filter by due date',
    ['any', 'overdue', 'due-soon', 'upcoming', 'none'],
    DUE_DATE_LABELS,
  );

  const hideCompletedLabel = document.createElement('label');
  hideCompletedLabel.className = 'search-filter-bar__hide-completed';

  const hideCompletedCheckbox = document.createElement('input');
  hideCompletedCheckbox.type = 'checkbox';
  hideCompletedCheckbox.className = 'search-filter-bar__hide-completed-input';
  hideCompletedCheckbox.checked = true;

  hideCompletedLabel.appendChild(hideCompletedCheckbox);
  hideCompletedLabel.appendChild(document.createTextNode('Hide completed tasks'));

  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.className = 'search-filter-bar__clear';
  clearButton.textContent = 'Clear filters';

  function currentCriteria(): FilterCriteria {
    return {
      text: textInput.value,
      priority: prioritySelect.value as TaskPriority | 'any',
      status: statusSelect.value as StatusFilter,
      dueDate: dueDateSelect.value as DueDateFilter,
      hideCompleted: hideCompletedCheckbox.checked,
    };
  }

  function emitChange(): void {
    onChange(currentCriteria());
  }

  textInput.addEventListener('input', emitChange);
  prioritySelect.addEventListener('change', emitChange);
  statusSelect.addEventListener('change', emitChange);
  dueDateSelect.addEventListener('change', emitChange);
  hideCompletedCheckbox.addEventListener('change', emitChange);

  clearButton.addEventListener('click', () => {
    textInput.value = '';
    prioritySelect.value = 'any';
    statusSelect.value = 'any';
    dueDateSelect.value = 'any';
    hideCompletedCheckbox.checked = true;
    emitChange();
  });

  bar.appendChild(textInput);
  bar.appendChild(prioritySelect);
  bar.appendChild(statusSelect);
  bar.appendChild(dueDateSelect);
  bar.appendChild(hideCompletedLabel);
  bar.appendChild(clearButton);

  return bar;
}
