import { beforeEach, describe, expect, it } from 'vitest';

import { createTask } from '../src/task';
import { TaskStore } from '../src/taskStore';
import {
  DEFAULT_FILTER_CRITERIA,
  EMPTY_FILTER_CRITERIA,
  getVisibleTaskIds,
  isFilterEmpty,
  taskMatchesFilter,
  type FilterCriteria,
} from '../src/ui/searchFilter';

const NOW = new Date('2030-01-10T00:00:00');

describe('taskMatchesFilter', () => {
  it('matches everything when criteria is empty', () => {
    const task = createTask({ title: 'Write report', description: 'For the board' });
    expect(taskMatchesFilter(task, EMPTY_FILTER_CRITERIA, NOW)).toBe(true);
  });

  it('matches text against the title case-insensitively', () => {
    const task = createTask({ title: 'Write Quarterly Report' });
    const criteria: FilterCriteria = { ...EMPTY_FILTER_CRITERIA, text: 'quarterly' };
    expect(taskMatchesFilter(task, criteria, NOW)).toBe(true);
    expect(taskMatchesFilter(createTask({ title: 'Unrelated' }), criteria, NOW)).toBe(false);
  });

  it('matches text as a substring against the description', () => {
    const task = createTask({ title: 'Task', description: 'Includes a budget spreadsheet' });
    const criteria: FilterCriteria = { ...EMPTY_FILTER_CRITERIA, text: 'budget' };
    expect(taskMatchesFilter(task, criteria, NOW)).toBe(true);
  });

  it('filters by priority', () => {
    const task = createTask({ title: 'Task', priority: 'high' });
    expect(taskMatchesFilter(task, { ...EMPTY_FILTER_CRITERIA, priority: 'high' }, NOW)).toBe(true);
    expect(taskMatchesFilter(task, { ...EMPTY_FILTER_CRITERIA, priority: 'low' }, NOW)).toBe(false);
  });

  it('filters by status (active/completed)', () => {
    const active = createTask({ title: 'Active task' });
    const completed = { ...createTask({ title: 'Completed task' }), completed: true };
    expect(taskMatchesFilter(active, { ...EMPTY_FILTER_CRITERIA, status: 'active' }, NOW)).toBe(
      true,
    );
    expect(taskMatchesFilter(completed, { ...EMPTY_FILTER_CRITERIA, status: 'active' }, NOW)).toBe(
      false,
    );
    expect(
      taskMatchesFilter(completed, { ...EMPTY_FILTER_CRITERIA, status: 'completed' }, NOW),
    ).toBe(true);
    expect(taskMatchesFilter(active, { ...EMPTY_FILTER_CRITERIA, status: 'completed' }, NOW)).toBe(
      false,
    );
  });

  it('filters by due-date bucket using getDueStatus', () => {
    const overdue = createTask({ title: 'Overdue task', dueDate: '2030-01-01' });
    const dueSoon = createTask({ title: 'Due soon task', dueDate: '2030-01-11' });
    const upcoming = createTask({ title: 'Upcoming task', dueDate: '2030-02-01' });
    const noDueDate = createTask({ title: 'No due date task' });

    expect(taskMatchesFilter(overdue, { ...EMPTY_FILTER_CRITERIA, dueDate: 'overdue' }, NOW)).toBe(
      true,
    );
    expect(taskMatchesFilter(dueSoon, { ...EMPTY_FILTER_CRITERIA, dueDate: 'due-soon' }, NOW)).toBe(
      true,
    );
    expect(
      taskMatchesFilter(upcoming, { ...EMPTY_FILTER_CRITERIA, dueDate: 'upcoming' }, NOW),
    ).toBe(true);
    expect(taskMatchesFilter(noDueDate, { ...EMPTY_FILTER_CRITERIA, dueDate: 'none' }, NOW)).toBe(
      true,
    );
    expect(taskMatchesFilter(overdue, { ...EMPTY_FILTER_CRITERIA, dueDate: 'upcoming' }, NOW)).toBe(
      false,
    );
  });

  it('requires ALL active criteria to match simultaneously', () => {
    const task = createTask({
      title: 'Write report',
      description: 'quarterly budget',
      priority: 'high',
      dueDate: '2030-01-01',
    });
    const matchingCriteria: FilterCriteria = {
      text: 'budget',
      priority: 'high',
      status: 'active',
      dueDate: 'overdue',
      hideCompleted: false,
    };
    expect(taskMatchesFilter(task, matchingCriteria, NOW)).toBe(true);

    // Flip a single criterion so it no longer matches; the rest still match.
    expect(taskMatchesFilter(task, { ...matchingCriteria, priority: 'low' }, NOW)).toBe(false);
    expect(taskMatchesFilter(task, { ...matchingCriteria, text: 'nonexistent' }, NOW)).toBe(false);
    expect(taskMatchesFilter(task, { ...matchingCriteria, status: 'completed' }, NOW)).toBe(false);
    expect(taskMatchesFilter(task, { ...matchingCriteria, dueDate: 'upcoming' }, NOW)).toBe(false);
  });

  it('hides completed tasks when hideCompleted is true', () => {
    const completed = { ...createTask({ title: 'Completed task' }), completed: true };
    const active = createTask({ title: 'Active task' });
    expect(
      taskMatchesFilter(completed, { ...EMPTY_FILTER_CRITERIA, hideCompleted: true }, NOW),
    ).toBe(false);
    expect(
      taskMatchesFilter(active, { ...EMPTY_FILTER_CRITERIA, hideCompleted: true }, NOW),
    ).toBe(true);
  });

  it('shows completed tasks when hideCompleted is true but status is explicitly "completed"', () => {
    const completed = { ...createTask({ title: 'Completed task' }), completed: true };
    expect(
      taskMatchesFilter(
        completed,
        { ...EMPTY_FILTER_CRITERIA, hideCompleted: true, status: 'completed' },
        NOW,
      ),
    ).toBe(true);
  });
});

describe('isFilterEmpty', () => {
  it('is true only when no criterion is set', () => {
    expect(isFilterEmpty(EMPTY_FILTER_CRITERIA)).toBe(true);
    expect(isFilterEmpty({ ...EMPTY_FILTER_CRITERIA, text: '  ' })).toBe(true);
    expect(isFilterEmpty({ ...EMPTY_FILTER_CRITERIA, text: 'x' })).toBe(false);
    expect(isFilterEmpty({ ...EMPTY_FILTER_CRITERIA, priority: 'high' })).toBe(false);
    expect(isFilterEmpty({ ...EMPTY_FILTER_CRITERIA, hideCompleted: true })).toBe(false);
  });
});

describe('DEFAULT_FILTER_CRITERIA', () => {
  it('matches EMPTY_FILTER_CRITERIA except hideCompleted defaults to true', () => {
    expect(DEFAULT_FILTER_CRITERIA).toEqual({ ...EMPTY_FILTER_CRITERIA, hideCompleted: true });
  });
});

describe('getVisibleTaskIds', () => {
  let store: TaskStore;

  beforeEach(() => {
    window.localStorage.clear();
    store = new TaskStore();
  });

  it('includes every task when criteria is empty', () => {
    const a = store.addTask({ title: 'Task A' });
    const b = store.addTask({ title: 'Task B' });

    const visible = getVisibleTaskIds(store, EMPTY_FILTER_CRITERIA, NOW);

    expect(visible.has(a.id)).toBe(true);
    expect(visible.has(b.id)).toBe(true);
  });

  it('keeps a parent visible when only a nested sub-task matches', () => {
    const parent = store.addTask({ title: 'Parent task' });
    const child = store.addTask({ title: 'Find me', parentId: parent.id });
    const grandchild = store.addTask({ title: 'Deeply nested match', parentId: child.id });
    const unrelated = store.addTask({ title: 'Unrelated parent' });
    const unrelatedChild = store.addTask({ title: 'Unrelated child', parentId: unrelated.id });

    const visible = getVisibleTaskIds(
      store,
      { ...EMPTY_FILTER_CRITERIA, text: 'deeply nested' },
      NOW,
    );

    expect(visible.has(grandchild.id)).toBe(true);
    expect(visible.has(child.id)).toBe(true);
    expect(visible.has(parent.id)).toBe(true);
    expect(visible.has(unrelated.id)).toBe(false);
    expect(visible.has(unrelatedChild.id)).toBe(false);
  });

  it('hides a non-matching sibling sub-task even when its parent matches', () => {
    const parent = store.addTask({ title: 'Target parent' });
    const matchingChild = store.addTask({ title: 'Target parent child', parentId: parent.id });
    const nonMatchingChild = store.addTask({ title: 'Something else', parentId: parent.id });

    const visible = getVisibleTaskIds(
      store,
      { ...EMPTY_FILTER_CRITERIA, text: 'target parent' },
      NOW,
    );

    expect(visible.has(parent.id)).toBe(true);
    expect(visible.has(matchingChild.id)).toBe(true);
    expect(visible.has(nonMatchingChild.id)).toBe(false);
  });
});
