/**
 * Builds the "add task" form, reused both for top-level tasks and for
 * sub-tasks (via `parentId`). Split out of `ui.ts` (see
 * [issue #23](https://github.com/rydevops/taskmanager/issues/23)) so the
 * various feature slices (markdown editing, styling, search/filter,
 * settings) can be developed with minimal overlap in a single large file.
 */
import { TASK_PRIORITIES, type TaskPriority } from '../task';
import type { TaskStore } from '../taskStore';

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  none: 'No priority',
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export interface TaskFormOptions {
  readonly store: TaskStore;
  /** When set, the created task is a sub-task of this task id. */
  readonly parentId?: string;
  readonly submitLabel?: string;
  readonly onCreated: () => void;
}

/** Builds a priority `<select>` populated with every `TaskPriority` option. */
export function buildPrioritySelect(initial: TaskPriority, ariaLabel: string): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'task-priority-select';
  select.setAttribute('aria-label', ariaLabel);
  for (const priority of TASK_PRIORITIES) {
    const option = document.createElement('option');
    option.value = priority;
    option.textContent = PRIORITY_LABELS[priority];
    if (priority === initial) {
      option.selected = true;
    }
    select.appendChild(option);
  }
  return select;
}

/** Builds a form for creating a new task (optionally a sub-task of `parentId`). */
export function buildTaskForm(options: TaskFormOptions): HTMLFormElement {
  const { store, parentId, onCreated } = options;
  const form = document.createElement('form');
  form.className = 'task-form';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.placeholder = 'Task title';
  titleInput.required = true;
  titleInput.className = 'task-form__title';
  titleInput.setAttribute('aria-label', 'Task title');

  const descriptionInput = document.createElement('textarea');
  descriptionInput.placeholder = 'Description (optional, multi-line)';
  descriptionInput.className = 'task-form__description';
  descriptionInput.rows = 3;
  descriptionInput.setAttribute('aria-label', 'Task description');

  const fieldsRow = document.createElement('div');
  fieldsRow.className = 'task-form__fields';

  const prioritySelect = buildPrioritySelect('none', 'Task priority');

  const dueDateLabel = document.createElement('label');
  dueDateLabel.className = 'task-form__field-label';
  dueDateLabel.textContent = 'Due date';
  const dueDateInput = document.createElement('input');
  dueDateInput.type = 'date';
  dueDateInput.className = 'task-form__due-date';
  dueDateInput.setAttribute('aria-label', 'Due date');
  dueDateLabel.appendChild(dueDateInput);

  const reminderDateLabel = document.createElement('label');
  reminderDateLabel.className = 'task-form__field-label';
  reminderDateLabel.textContent = 'Reminder date';
  const reminderDateInput = document.createElement('input');
  reminderDateInput.type = 'date';
  reminderDateInput.className = 'task-form__reminder-date';
  reminderDateInput.setAttribute('aria-label', 'Reminder date');
  reminderDateLabel.appendChild(reminderDateInput);

  fieldsRow.appendChild(prioritySelect);
  fieldsRow.appendChild(dueDateLabel);
  fieldsRow.appendChild(reminderDateLabel);

  const submitButton = document.createElement('button');
  submitButton.type = 'submit';
  submitButton.textContent = options.submitLabel ?? 'Add Task';

  form.appendChild(titleInput);
  form.appendChild(descriptionInput);
  form.appendChild(fieldsRow);
  form.appendChild(submitButton);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (title.length === 0) {
      return;
    }
    store.addTask({
      title,
      description: descriptionInput.value,
      priority: prioritySelect.value as TaskPriority,
      dueDate: dueDateInput.value.length > 0 ? dueDateInput.value : null,
      reminderDate: reminderDateInput.value.length > 0 ? reminderDateInput.value : null,
      parentId: parentId ?? null,
    });
    form.reset();
    onCreated();
  });

  return form;
}
