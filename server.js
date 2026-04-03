/**
 * server.js — Task Manager API
 * Simple Express REST API, no database, no auth.
 * Tasks stored in memory (resets on server restart).
 */

const express = require('express');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────
app.use(express.json());

// Serve the frontend files from the /public folder
app.use(express.static(path.join(__dirname, 'public')));

// ── In-Memory Task Store ────────────────────────────
// Each task: { id, title, completed, createdAt }
let tasks  = [];
let nextId = 1; // Simple auto-increment ID

// ── Helper ─────────────────────────────────────────
const findTask = (id) => tasks.find(t => t.id === parseInt(id));

// ── Routes ─────────────────────────────────────────

// GET /tasks — Return all tasks (newest first)
app.get("/tasks", (req, res) => {
  res.json(tasks); 
});

// POST /tasks — Create a new task
app.post("/tasks", (req, res) => {
  try {
    const { title } = req.body;

    if (!title) {
      return res.status(400).json({ error: "Task required" });
    }

    const newTask = {
      id: Date.now(),
      title,
      completed: false
    };

    tasks.push(newTask);

    res.json(newTask); 
  } catch (err) {
    res.status(500).json({ error: "Server error" }); 
  }
});

// PUT /tasks/:id — Toggle or update a task
app.put('/tasks/:id', (req, res) => {
  const task = findTask(req.params.id);

  if (!task) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  // Allow updating title and/or completed
  if (typeof req.body.completed === 'boolean') task.completed = req.body.completed;
  if (req.body.title && req.body.title.trim())  task.title    = req.body.title.trim();

  res.json({ success: true, data: task });
});

// DELETE /tasks/:id — Remove a task
app.delete('/tasks/:id', (req, res) => {
  const index = tasks.findIndex(t => t.id === parseInt(req.params.id));

  if (index === -1) {
    return res.status(404).json({ success: false, error: 'Task not found.' });
  }

  const [removed] = tasks.splice(index, 1);
  res.json({ success: true, data: removed });
});

// 404 fallback for unknown API routes
app.use('/tasks', (req, res) => {
  res.status(404).json({ success: false, error: 'Route not found.' });
});

// ── Start ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n✅ Task Manager running → http://localhost:${PORT}\n`);
});
