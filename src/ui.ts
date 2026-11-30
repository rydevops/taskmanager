/**
 * Plain TypeScript + DOM rendering for the task list UI (no framework, per
 * AGENT.md). Renders a simple form for adding tasks and a list of tasks that
 * supports editing the title/description inline, toggling completion, and
 * deleting tasks.
 */
import type { Task } from './task';
import type { TaskStore } from './taskStore';

/** Mounts the task manager UI into the given container element. */
export function renderApp(container: HTMLElement, store: TaskStore): void {
  container.innerHTML = '';

  const heading = document.createElement('h1');
  heading.textContent = 'Task Manager';
  container.appendChild(heading);

  const form = buildAddTaskForm(() => render());
  container.appendChild(form);

  const list = document.createElement('ul');
  list.className = 'task-list';
  container.appendChild(list);

  function render(): void {
    list.innerHTML = '';
    const tasks = store.getTasks();
    if (tasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'task-list__empty';
      empty.textContent = 'No tasks yet. Add one above to get started.';
      list.appendChild(empty);
      return;
    }
    for (const task of tasks) {
      list.appendChild(buildTaskItem(task, store, () => render()));
    }
  }

  function buildAddTaskForm(onAdded: () => void): HTMLFormElement {
    const addForm = document.createElement('form');
    addForm.className = 'task-form';

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.placeholder = 'Task title';
    titleInput.required = true;
    titleInput.setAttribute('aria-label', 'Task title');

    const descriptionInput = document.createElement('input');
    descriptionInput.type = 'text';
    descriptionInput.placeholder = 'Description (optional)';
    descriptionInput.setAttribute('aria-label', 'Task description');

    const submitButton = document.createElement('button');
    submitButton.type = 'submit';
    submitButton.textContent = 'Add Task';

    addForm.appendChild(titleInput);
    addForm.appendChild(descriptionInput);
    addForm.appendChild(submitButton);

    addForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const title = titleInput.value.trim();
      if (title.length === 0) {
        return;
      }
      store.addTask({ title, description: descriptionInput.value });
      addForm.reset();
      onAdded();
    });

    return addForm;
  }

  render();
}

function buildTaskItem(task: Task, store: TaskStore, onChanged: () => void): HTMLLIElement {
  const item = document.createElement('li');
  item.className = 'task-item';
  if (task.completed) {
    item.classList.add('task-item--completed');
  }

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

  const descriptionInput = document.createElement('input');
  descriptionInput.type = 'text';
  descriptionInput.className = 'task-item__description';
  descriptionInput.value = task.description;
  descriptionInput.setAttribute('aria-label', 'Edit task description');
  descriptionInput.addEventListener('change', () => {
    store.updateTask(task.id, { description: descriptionInput.value });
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

  item.appendChild(completedCheckbox);
  item.appendChild(titleInput);
  item.appendChild(descriptionInput);
  item.appendChild(deleteButton);

  return item;
}
