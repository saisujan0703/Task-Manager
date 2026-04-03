/**
 * app.js — Task Manager Frontend
 *
 * Responsibilities:
 *  1. Fetch tasks from backend on load
 *  2. Render tasks to the DOM
 *  3. Handle add / complete / delete via REST API calls
 *  4. Filter view (all / active / done)
 *  5. UI feedback (toast, loading, error states)
 */

// ── Config ──────────────────────────────────────────────────
const API = '/tasks';  // Relative URL — backend serves frontend on same port

// ── State ───────────────────────────────────────────────────
let allTasks      = [];  // Single source of truth — always synced from server
let activeFilter  = 'all';

// ── DOM References ───────────────────────────────────────────
const taskInput     = document.getElementById('task-input');
const addBtn        = document.getElementById('add-btn');
const taskList      = document.getElementById('task-list');
const skeletonList  = document.getElementById('skeleton-list');
const emptyState    = document.getElementById('empty-state');
const inputError    = document.getElementById('input-error');
const totalCount    = document.getElementById('total-count');
const doneCount     = document.getElementById('done-count');
const clearDoneBtn  = document.getElementById('clear-done-btn');
const filterBtns    = document.querySelectorAll('.filter-btn');


// ════════════════════════════════════════════════════════════
//  API CALLS
// ════════════════════════════════════════════════════════════

/**
 * Fetch all tasks from the server.
 * Returns an array of task objects or throws on error.
 */
async function fetchTasks() {
  const res = await fetch("/tasks");
  const body = await res.json();

  return body; 
}

/**
 * POST a new task to the server.
 * @param {string} title
 */
async function createTask(title) {
  const res = await fetch("/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ title })
  });

  const data = await res.json(); // 

  return data;
}

/**
 * PUT — toggle a task's completed state.
 * @param {number} id
 * @param {boolean} completed
 */
async function updateTask(id, completed) {
  const res  = await fetch(`${API}/${id}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ completed }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Could not update task.');
  return body.data;
}

/**
 * DELETE a task.
 * @param {number} id
 */
async function deleteTask(id) {
  const res  = await fetch(`${API}/${id}`, { method: 'DELETE' });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Could not delete task.');
  return body.data;
}


// ════════════════════════════════════════════════════════════
//  RENDER
// ════════════════════════════════════════════════════════════

/**
 * Main render function.
 * Filters allTasks by activeFilter, then rebuilds the task list DOM.
 */
function render() {
  // Filter tasks
  const filtered = allTasks.filter(task => {
    if (activeFilter === 'active')    return !task.completed;
    if (activeFilter === 'completed') return  task.completed;
    return true;
  });

  // Update stats (always based on full list)
  const doneNum  = allTasks.filter(t => t.completed).length;
  const pad      = n => String(n).padStart(2, '0');
  totalCount.textContent = `${pad(allTasks.length)} total`;
  doneCount.textContent  = `${pad(doneNum)} done`;

  // Show / hide empty state
  const isEmpty = filtered.length === 0;
  emptyState.classList.toggle('show', isEmpty);

  // Build task items
  taskList.innerHTML = '';

  filtered.forEach((task, index) => {
    const li = document.createElement('li');
    li.className = `task-card${task.completed ? ' is-done' : ''}`;
    li.dataset.id = task.id;
    li.style.animationDelay = `${index * 40}ms`;

    // Format date
    const date = task.createdAt
      ? new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : '';

    li.innerHTML = `
      <input
        type="checkbox"
        class="task-check"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark task complete"
      />
      <span class="task-text">${escapeHTML(task.title)}</span>
      <span class="task-meta">${date}</span>
      <button class="btn btn-delete" aria-label="Delete task" title="Delete">✕</button>
    `;

    // ── Checkbox: toggle complete ──
    li.querySelector('.task-check').addEventListener('change', async function () {
      const completed = this.checked;
      // Optimistic update — reflect immediately in local state
      task.completed = completed;
      render();

      try {
        await updateTask(task.id, completed);
        showToast(completed ? 'Marked complete ✓' : 'Marked active');
      } catch (err) {
        // Revert on failure
        task.completed = !completed;
        render();
        showToast('⚠ ' + err.message);
      }
    });

    // ── Delete button ──
    li.querySelector('.btn-delete').addEventListener('click', async function () {
      // Animate the card out before removing
      li.classList.add('removing');

      try {
        await deleteTask(task.id);
        // Remove from local state after animation completes
        setTimeout(() => {
          allTasks = allTasks.filter(t => t.id !== task.id);
          render();
          showToast('Task deleted.');
        }, 240);
      } catch (err) {
        // Restore if deletion failed
        li.classList.remove('removing');
        showToast('⚠ ' + err.message);
      }
    });

    taskList.appendChild(li);
  });
}


// ════════════════════════════════════════════════════════════
//  LOAD TASKS (on page load)
// ════════════════════════════════════════════════════════════
async function loadTasks() {
  skeletonList.style.display = 'flex';
  taskList.style.display     = 'none';

  try {
    allTasks = await fetchTasks();
  } catch (err) {
    showToast('⚠ Cannot reach server. Is it running?');
    allTasks = [];
  } finally {
    skeletonList.style.display = 'none';
    taskList.style.display     = 'flex';
    render();
  }
}


// ════════════════════════════════════════════════════════════
//  ADD TASK
// ════════════════════════════════════════════════════════════
async function handleAddTask() {
  const title = taskInput.value.trim();

  // Clear previous error
  inputError.textContent = '';
  taskInput.style.borderColor = '';

  // Validate
  if (!title) {
    inputError.textContent = 'Please enter a task.';
    taskInput.style.borderColor = 'var(--error)';
    taskInput.focus();
    return;
  }

  // Loading state
  addBtn.disabled     = true;
  taskInput.disabled  = true;

  try {
    const newTask = await createTask(title);
    allTasks.unshift(newTask); // Prepend to show at top
    taskInput.value = '';
    render();
    showToast('Task added ✓');
  } catch (err) {
    inputError.textContent = err.message;
  } finally {
    addBtn.disabled    = false;
    taskInput.disabled = false;
    taskInput.focus();
  }
}

// Add button click
addBtn.addEventListener('click', handleAddTask);

// Enter key in input field
taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') handleAddTask();
  // Clear error as user types
  if (inputError.textContent) {
    inputError.textContent = '';
    taskInput.style.borderColor = '';
  }
});


// ════════════════════════════════════════════════════════════
//  FILTERS
// ════════════════════════════════════════════════════════════
filterBtns.forEach(btn => {
  btn.addEventListener('click', function () {
    filterBtns.forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    activeFilter = this.dataset.filter;
    render();
  });
});


// ════════════════════════════════════════════════════════════
//  CLEAR DONE TASKS
// ════════════════════════════════════════════════════════════
clearDoneBtn.addEventListener('click', async () => {
  const doneTasks = allTasks.filter(t => t.completed);
  if (doneTasks.length === 0) {
    showToast('No completed tasks to clear.');
    return;
  }

  // Delete all done tasks in parallel
  clearDoneBtn.disabled  = true;
  clearDoneBtn.textContent = 'Clearing…';

  try {
    await Promise.all(doneTasks.map(t => deleteTask(t.id)));
    allTasks = allTasks.filter(t => !t.completed);
    render();
    showToast(`Cleared ${doneTasks.length} task${doneTasks.length > 1 ? 's' : ''}.`);
  } catch (err) {
    showToast('⚠ Could not clear all tasks.');
    // Re-sync from server to be safe
    allTasks = await fetchTasks().catch(() => allTasks);
    render();
  } finally {
    clearDoneBtn.disabled    = false;
    clearDoneBtn.textContent = 'Clear done';
  }
});


// ════════════════════════════════════════════════════════════
//  UTILITIES
// ════════════════════════════════════════════════════════════

/** Escape user-supplied HTML to prevent XSS */
function escapeHTML(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

/** Show a toast message that auto-dismisses */
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}


// ════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════
loadTasks();
