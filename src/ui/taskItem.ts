/**
 * Builds a single task's list item, including its priority/date fields,
 * references editor, notes log, sub-task list, and an "Add sub-task"
 * control. Split out of `ui.ts` (see [issue #23](https://github.com/rydevops/taskmanager/issues/23)).
 */
import { renderMarkdown } from '../markdown';
import { createTaskReference, type Task, type TaskPriority } from '../task';
import type { TaskStore } from '../taskStore';
import { getDueStatus } from '../dueStatus';
import { buildPrioritySelect, buildTaskForm } from './taskForm';

/**
 * Builds a view/edit toggle pair for a Markdown-bearing task field (title or
 * description): a rendered (HTML) element shown by default that switches to
 * a raw-source editor (`<input>` or `<textarea>`) when activated by click or
 * keyboard (Enter/Space), and switches back to the rendered view once the
 * edit is committed (blur, or Enter for single-line fields).
 *
 * The rendered element is given `role="button"` and `tabindex="0"` so it is
 * keyboard-reachable and its purpose is announced to assistive tech, since a
 * plain `<div>`/`<span>` with only a click handler would not be.
 */
function buildMarkdownField(options: {
  initialValue: string;
  ariaLabelPrefix: string;
  className: string;
  multiline: boolean;
  onCommit: (value: string) => void;
}): HTMLDivElement {
  const { ariaLabelPrefix, className, multiline, onCommit } = options;
  let currentValue = options.initialValue;

  const wrapper = document.createElement('div');
  wrapper.className = `${className}-wrapper`;

  const rendered = document.createElement('div');
  rendered.className = `${className} ${className}--rendered`;
  rendered.setAttribute('role', 'button');
  rendered.setAttribute('tabindex', '0');
  rendered.setAttribute('aria-label', `${ariaLabelPrefix} (click or press Enter to edit)`);
  rendered.style.whiteSpace = 'pre-wrap';
  rendered.style.cursor = 'pointer';

  const editor: HTMLInputElement | HTMLTextAreaElement = multiline
    ? document.createElement('textarea')
    : document.createElement('input');
  if (editor instanceof HTMLInputElement) {
    editor.type = 'text';
  } else {
    editor.rows = 2;
  }
  editor.className = `${className} ${className}--editor`;
  editor.setAttribute('aria-label', `Edit ${ariaLabelPrefix}`);
  editor.hidden = true;

  function showRendered(): void {
    rendered.innerHTML = currentValue.trim().length > 0 ? renderMarkdown(currentValue) : '';
    rendered.hidden = false;
    editor.hidden = true;
  }

  function showEditor(): void {
    editor.value = currentValue;
    rendered.hidden = true;
    editor.hidden = false;
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
  }

  function commit(): void {
    currentValue = editor.value;
    onCommit(currentValue);
    showRendered();
  }

  rendered.addEventListener('click', showEditor);
  rendered.addEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      showEditor();
    }
  });

  editor.addEventListener('blur', commit);
  if (!multiline) {
    editor.addEventListener('keydown', (event: Event) => {
      if (event instanceof KeyboardEvent && event.key === 'Enter') {
        event.preventDefault();
        editor.blur();
      }
    });
  }

  showRendered();
  wrapper.appendChild(rendered);
  wrapper.appendChild(editor);
  return wrapper;
}

/**
 * Builds the `<li>` for `task`, recursively including its sub-tasks.
 * `visibleIds` restricts which sub-tasks are rendered in the nested list
 * (see `./searchFilter.ts`'s `getVisibleTaskIds`); pass `undefined` (the
 * default) to render every sub-task unfiltered.
 *
 * `expandedIds` is a mutable set of task ids currently expanded (see
 * [issue #35](https://github.com/rydevops/taskmanager/issues/35)); a task id
 * absent from the set renders collapsed (title only). The same `Set`
 * instance is threaded down to every recursively-built sub-task so each
 * task/sub-task's expand/collapse state is independent of its siblings and
 * survives a full list rebuild (e.g. triggered by editing an unrelated
 * task) without needing to re-render the whole app just to toggle one
 * item - the toggle button mutates the set and updates this `<li>`'s own
 * hidden attributes directly, in place.
 */
export function buildTaskItem(
  task: Task,
  store: TaskStore,
  onChanged: () => void,
  visibleIds?: ReadonlySet<string>,
  expandedIds: Set<string> = new Set(),
): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'task-item';
  if (task.completed) {
    item.classList.add('task-item--completed');
  }
  // Visually emphasize due-soon/overdue tasks (see `dueStatus.ts`, issue #23).
  const dueStatus = getDueStatus(task);
  if (dueStatus !== 'none') {
    item.classList.add(`task-item--${dueStatus}`);
  }

  const mainRow = document.createElement('div');
  mainRow.className = 'task-item__main';

  const toggleButton = document.createElement('button');
  toggleButton.type = 'button';
  toggleButton.className = 'task-item__toggle';

  const completedCheckbox = document.createElement('input');
  completedCheckbox.type = 'checkbox';
  completedCheckbox.checked = task.completed;
  completedCheckbox.setAttribute('aria-label', `Mark "${task.title}" complete`);
  completedCheckbox.addEventListener('change', () => {
    store.toggleCompleted(task.id);
    onChanged();
  });

  const titleField = buildMarkdownField({
    initialValue: task.title,
    ariaLabelPrefix: `task title "${task.title}"`,
    className: 'task-item__title',
    multiline: false,
    onCommit: (value) => {
      store.updateTask(task.id, { title: value });
      onChanged();
    },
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

  mainRow.appendChild(toggleButton);
  mainRow.appendChild(completedCheckbox);
  mainRow.appendChild(titleField);
  mainRow.appendChild(prioritySelect);
  mainRow.appendChild(deleteButton);

  const descriptionField = buildMarkdownField({
    initialValue: task.description,
    ariaLabelPrefix: `description for "${task.title}"`,
    className: 'task-item__description',
    multiline: true,
    onCommit: (value) => {
      store.updateTask(task.id, { description: value });
      onChanged();
    },
  });

  const datesRow = buildDatesRow(task, store, onChanged);
  const referencesSection = buildReferencesSection(task, store, onChanged);
  const notesSection = buildNotesSection(task, store, onChanged);
  const subtasksSection = buildSubtasksSection(task, store, onChanged, visibleIds, expandedIds);

  item.appendChild(mainRow);
  item.appendChild(descriptionField);
  item.appendChild(datesRow);
  item.appendChild(referencesSection);
  item.appendChild(notesSection);
  item.appendChild(subtasksSection);

  // Collapsed by default (see issue #35): only the toggle, completed
  // checkbox, and title remain visible until the user expands this task.
  // `applyExpanded` is also invoked directly by the toggle button's click
  // handler below, so expanding/collapsing one task never rebuilds (or
  // affects) any other task's DOM/expand state.
  function applyExpanded(expanded: boolean): void {
    item.classList.toggle('task-item--collapsed', !expanded);
    item.classList.toggle('task-item--expanded', expanded);
    toggleButton.setAttribute('aria-expanded', String(expanded));
    toggleButton.setAttribute(
      'aria-label',
      `${expanded ? 'Collapse' : 'Expand'} details for "${task.title}"`,
    );
    toggleButton.textContent = expanded ? '▾' : '▸';
    prioritySelect.hidden = !expanded;
    deleteButton.hidden = !expanded;
    descriptionField.hidden = !expanded;
    datesRow.hidden = !expanded;
    referencesSection.hidden = !expanded;
    notesSection.hidden = !expanded;
    subtasksSection.hidden = !expanded;
  }

  toggleButton.addEventListener('click', () => {
    const next = !expandedIds.has(task.id);
    if (next) {
      expandedIds.add(task.id);
    } else {
      expandedIds.delete(task.id);
    }
    applyExpanded(next);
  });

  applyExpanded(expandedIds.has(task.id));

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

/**
 * Formats a note's ISO `createdAt` timestamp as a readable local
 * date/time (e.g. `2026-01-05 14:32`) for display next to its text.
 */
function formatNoteTimestamp(createdAt: string): string {
  const date = new Date(createdAt);
  const datePart = date.toISOString().slice(0, 10);
  const timePart = `${date.getHours().toString().padStart(2, '0')}:${date
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
  return `${datePart} ${timePart}`;
}

/**
 * Builds the notes section: an ordered (oldest-first), append-only log of
 * free-form notes plus a form to add a new one. See `TaskStore.addNote`'s
 * doc comment for why notes have no edit/delete controls, unlike
 * `references` above.
 */
function buildNotesSection(task: Task, store: TaskStore, onChanged: () => void): HTMLDivElement {
  const section = document.createElement('div');
  section.className = 'task-item__notes';

  const list = document.createElement('ul');
  list.className = 'task-item__note-list';
  for (const note of task.notes) {
    const entry = document.createElement('li');
    entry.className = 'task-item__note';

    const timestamp = document.createElement('span');
    timestamp.className = 'task-item__note-timestamp';
    timestamp.textContent = formatNoteTimestamp(note.createdAt);

    const text = document.createElement('span');
    text.className = 'task-item__note-text';
    text.textContent = note.text;

    entry.appendChild(timestamp);
    entry.appendChild(text);
    list.appendChild(entry);
  }

  const addForm = document.createElement('form');
  addForm.className = 'task-item__note-form';

  const textInput = document.createElement('textarea');
  textInput.rows = 1;
  textInput.placeholder = 'Add a note\u2026';
  textInput.setAttribute('aria-label', `New note for "${task.title}"`);

  const addButton = document.createElement('button');
  addButton.type = 'submit';
  addButton.textContent = 'Add note';

  addForm.appendChild(textInput);
  addForm.appendChild(addButton);

  addForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (textInput.value.trim().length === 0) {
      return;
    }
    store.addNote(task.id, textInput.value);
    textInput.value = '';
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
  expandedIds: Set<string>,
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
      childList.appendChild(buildTaskItem(child, store, onChanged, visibleIds, expandedIds));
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
          // The outer toggle button already reads "Add sub-task" when the
          // form is closed; once it's open the user is actively composing
          // a new sub-task's fields, so the form's own submit button reads
          // "Save Task" to unambiguously mean "commit this entry" rather
          // than implying it starts yet another new sub-task (issue #34).
          submitLabel: 'Save Task',
          onCreated: onChanged,
        }),
      );
    }
  });

  section.appendChild(toggleButton);
  section.appendChild(formContainer);
  return section;
}
