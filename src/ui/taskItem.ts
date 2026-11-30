/**
 * Builds a single task's list item, including its priority/date fields,
 * references editor, sub-task list, and an "Add sub-task" control. Split
 * out of `ui.ts` (see [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import { createTaskReference, type Task, type TaskPriority } from '../task';
import type { TaskStore } from '../taskStore';
import { buildPrioritySelect, buildTaskForm } from './taskForm';

/**
 * Builds the `<li>` for `task`, recursively including its sub-tasks.
 * `visibleIds` restricts which sub-tasks are rendered in the nested list
 * (see `./searchFilter.ts`'s `getVisibleTaskIds`); pass `undefined` (the
 * default) to render every sub-task unfiltered.
 */
export function buildTaskItem(
  task: Task,
  store: TaskStore,
  onChanged: () => void,
  visibleIds?: ReadonlySet<string>,
): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'task-item';
  if (task.completed) {
    item.classList.add('task-item--completed');
  }

  const mainRow = document.createElement('div');
  mainRow.className = 'task-item__main';

  const completedCheckbox = document.createElement('input');
  completedCheckbox.type = 'checkbox';
  completedCheckbox.checked = task.completed;
  completedCheckbox.setAttribute('aria-label', `Mark "${task.title}" complete`);
  completedCheckbox.addEventListener('change', () => {
    store.toggleCompleted(task.id);
    onChanged();
  });

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'task-item__title';
  titleInput.value = task.title;
  titleInput.setAttribute('aria-label', 'Edit task title');
  titleInput.addEventListener('change', () => {
    store.updateTask(task.id, { title: titleInput.value });
    onChanged();
  });

  const prioritySelect = buildPrioritySelect(task.priority, `Priority for "${task.title}"`);
  prioritySelect.addEventListener('change', () => {
    store.updateTask(task.id, { priority: prioritySelect.value as TaskPriority });
    onChanged();
  });

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'task-item__delete';
  deleteButton.textContent = 'Delete';
  deleteButton.setAttribute('aria-label', `Delete "${task.title}"`);
  deleteButton.addEventListener('click', () => {
    store.deleteTask(task.id);
    onChanged();
  });

  mainRow.appendChild(completedCheckbox);
  mainRow.appendChild(titleInput);
  mainRow.appendChild(prioritySelect);
  mainRow.appendChild(deleteButton);

  const descriptionInput = document.createElement('textarea');
  descriptionInput.className = 'task-item__description';
  descriptionInput.rows = 2;
  descriptionInput.value = task.description;
  descriptionInput.setAttribute('aria-label', 'Edit task description');
  descriptionInput.addEventListener('change', () => {
    store.updateTask(task.id, { description: descriptionInput.value });
    onChanged();
  });

  const datesRow = buildDatesRow(task, store, onChanged);
  const referencesSection = buildReferencesSection(task, store, onChanged);
  const subtasksSection = buildSubtasksSection(task, store, onChanged, visibleIds);

  item.appendChild(mainRow);
  item.appendChild(descriptionInput);
  item.appendChild(datesRow);
  item.appendChild(referencesSection);
  item.appendChild(subtasksSection);

  return item;
}

function buildDateField(
  label: string,
  value: string | null,
  ariaLabel: string,
  onChange: (value: string | null) => void,
): HTMLLabelElement {
  const fieldLabel = document.createElement('label');
  fieldLabel.className = 'task-item__field-label';
  fieldLabel.textContent = label;

  const input = document.createElement('input');
  input.type = 'date';
  input.value = value ?? '';
  input.setAttribute('aria-label', ariaLabel);
  input.addEventListener('change', () => {
    onChange(input.value.length > 0 ? input.value : null);
  });

  fieldLabel.appendChild(input);
  return fieldLabel;
}

function buildDatesRow(task: Task, store: TaskStore, onChanged: () => void): HTMLDivElement {
  const row = document.createElement('div');
  row.className = 'task-item__dates';

  const created = document.createElement('span');
  created.className = 'task-item__created';
  created.textContent = `Created: ${task.createdAt.slice(0, 10)}`;

  const dueField = buildDateField('Due', task.dueDate, `Due date for "${task.title}"`, (value) => {
    store.updateTask(task.id, { dueDate: value });
    onChanged();
  });

  const reminderField = buildDateField(
    'Reminder',
    task.reminderDate,
    `Reminder date for "${task.title}"`,
    (value) => {
      store.updateTask(task.id, { reminderDate: value });
      onChanged();
    },
  );

  row.appendChild(created);
  row.appendChild(dueField);
  row.appendChild(reminderField);
  return row;
}

function buildReferencesSection(
  task: Task,
  store: TaskStore,
  onChanged: () => void,
): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'task-item__references';

  const list = document.createElement('ul');
  list.className = 'task-item__reference-list';
  for (const reference of task.references) {
    const entry = document.createElement('li');
    entry.className = 'task-item__reference';

    const link = document.createElement('a');
    link.href = reference.url;
    link.textContent = reference.label;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = 'Remove';
    removeButton.setAttribute('aria-label', `Remove reference "${reference.label}"`);
    removeButton.addEventListener('click', () => {
      store.updateTask(task.id, {
        references: task.references.filter((r) => r.id !== reference.id),
      });
      onChanged();
    });

    entry.appendChild(link);
    entry.appendChild(removeButton);
    list.appendChild(entry);
  }

  const addForm = document.createElement('form');
  addForm.className = 'task-item__reference-form';

  const labelInput = document.createElement('input');
  labelInput.type = 'text';
  labelInput.placeholder = 'Reference label (e.g. Email thread)';
  labelInput.setAttribute('aria-label', 'New reference label');

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.placeholder = 'URL';
  urlInput.setAttribute('aria-label', 'New reference URL');

  const addButton = document.createElement('button');
  addButton.type = 'submit';
  addButton.textContent = 'Add reference';

  addForm.appendChild(labelInput);
  addForm.appendChild(urlInput);
  addForm.appendChild(addButton);

  addForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (labelInput.value.trim().length === 0 || urlInput.value.trim().length === 0) {
      return;
    }
    const reference = createTaskReference(labelInput.value, urlInput.value);
    store.updateTask(task.id, { references: [...task.references, reference] });
    onChanged();
  });

  section.appendChild(list);
  section.appendChild(addForm);
  return section;
}

function buildSubtasksSection(
  task: Task,
  store: TaskStore,
  onChanged: () => void,
  visibleIds: ReadonlySet<string> | undefined,
): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'task-item__subtasks';

  const children = store
    .getChildren(task.id)
    .filter((child) => visibleIds === undefined || visibleIds.has(child.id));
  if (children.length > 0) {
    const childList = document.createElement('ul');
    childList.className = 'task-list task-list--nested';
    for (const child of children) {
      childList.appendChild(buildTaskItem(child, store, onChanged, visibleIds));
    }
    section.appendChild(childList);
  }

  const toggleButton = document.createElement('button');
  toggleButton.type = 'button';
  toggleButton.className = 'task-item__add-subtask-toggle';
  toggleButton.textContent = 'Add sub-task';

  const formContainer = document.createElement('div');
  formContainer.hidden = true;

  toggleButton.addEventListener('click', () => {
    formContainer.hidden = !formContainer.hidden;
    if (!formContainer.hidden && formContainer.childElementCount === 0) {
      formContainer.appendChild(
        buildTaskForm({
          store,
          parentId: task.id,
          submitLabel: 'Add Sub-task',
          onCreated: onChanged,
        }),
      );
    }
  });

  section.appendChild(toggleButton);
  section.appendChild(formContainer);
  return section;
}
