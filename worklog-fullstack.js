/*
  SINGLE-FILE FULL STACK WORKLOG APP
  ---------------------------------
  Frontend : HTML + CSS + browser JavaScript
  Backend  : Node.js + Express
  Database : MongoDB + Mongoose

  Install: npm install express mongoose
  Run:     node worklog-fullstack.js
  Open:    http://localhost:3000

  MongoDB must be running locally, or provide MONGODB_URI as an
  environment variable containing your MongoDB Atlas connection string.
*/

// ================================================================
// 1. IMPORT PACKAGES AND CONFIGURE EXPRESS
// ================================================================
const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/worklog';

// Convert incoming JSON request bodies into JavaScript objects.
// Without this middleware, req.body will not contain the parsed JSON.
app.use(express.json({ limit: '32kb' }));

// ================================================================
// 2. DEFINE THE MONGODB SCHEMA AND MODEL
// ================================================================
const workLogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending'
    }
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt.
);

// Mongoose maps this model to the "worklogs" MongoDB collection.
const WorkLog = mongoose.model('WorkLog', workLogSchema);

// ================================================================
// 3. FRONTEND: HTML, CSS AND CLIENT-SIDE JAVASCRIPT IN ONE STRING
// ================================================================
const html = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WorkLog | Task Manager</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: system-ui, sans-serif; margin: 0; background: #f4f6fa; color: #162039; }
    main { max-width: 800px; margin: 40px auto; padding: 0 20px; }
    h1 { margin-bottom: 4px; }
    p { color: #56637a; }
    form, article { background: white; padding: 20px; border: 1px solid #dce2ec; border-radius: 12px; margin-bottom: 16px; }
    label { display: block; font-weight: 600; margin: 12px 0 5px; }
    input, textarea, select { width: 100%; font: inherit; padding: 10px; border: 1px solid #bfc9d8; border-radius: 7px; }
    textarea { min-height: 80px; resize: vertical; }
    button { font: inherit; border: 0; padding: 9px 15px; border-radius: 7px; background: #2554cb; color: white; cursor: pointer; margin: 12px 8px 0 0; }
    button.secondary { background: #536176; }
    button.danger { background: #ad273b; }
    button:disabled { opacity: .5; cursor: wait; }
    article h3 { margin: 0 0 8px; overflow-wrap: anywhere; }
    article p { white-space: pre-wrap; overflow-wrap: anywhere; }
    .status { display: inline-block; background: #e8eefb; padding: 4px 9px; border-radius: 6px; font-size: 13px; }
    #message { min-height: 24px; }
    #message.error { color: #ad273b; }
    [hidden] { display: none !important; }
  </style>
</head>
<body>
  <main>
    <h1>WorkLog</h1>
    <p>Create, track, update and manage your daily tasks.</p>

    <form id="worklogForm">
      <h2 id="formHeading">Add a task</h2>
      <label for="title">Task title</label>
      <input id="title" required maxlength="100" placeholder="e.g. Build login API">

      <label for="description">Description</label>
      <textarea id="description" maxlength="500" placeholder="What are you working on?"></textarea>

      <label for="status">Status</label>
      <select id="status">
        <option>Pending</option>
        <option>In Progress</option>
        <option>Completed</option>
      </select>

      <button id="saveButton" type="submit">Add task</button>
      <button id="cancelButton" type="button" class="secondary" hidden>Cancel edit</button>
    </form>

    <p id="message" role="status" aria-live="polite"></p>
    <h2>Your tasks</h2>
    <section id="taskList" aria-label="Saved tasks"></section>
  </main>

  <script>
    // This JavaScript runs in the browser, NOT in Node.js.
    const form = document.getElementById('worklogForm');
    const titleInput = document.getElementById('title');
    const descriptionInput = document.getElementById('description');
    const statusInput = document.getElementById('status');
    const taskList = document.getElementById('taskList');
    const message = document.getElementById('message');
    const saveButton = document.getElementById('saveButton');
    const cancelButton = document.getElementById('cancelButton');
    const formHeading = document.getElementById('formHeading');
    let editingId = null;

    function showMessage(text, isError = false) {
      message.textContent = text;
      message.classList.toggle('error', isError);
    }

    // fetch() sends HTTP requests from the frontend to Express.
    // Relative URLs work because Express also serves this HTML page.
    async function api(url, method = 'GET', data) {
      const options = { method };
      if (data !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(data);
      }
      const response = await fetch(url, options);
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Request failed');
      }
      return result;
    }

    // READ: GET /api/worklogs -> display the returned MongoDB documents.
    async function loadTasks() {
      const tasks = await api('/api/worklogs');
      taskList.replaceChildren();
      if (tasks.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No tasks yet. Add your first task above.';
        taskList.appendChild(empty);
        return;
      }

      for (const task of tasks) {
        const article = document.createElement('article');
        const heading = document.createElement('h3');
        const description = document.createElement('p');
        const badge = document.createElement('span');
        const edit = document.createElement('button');
        const remove = document.createElement('button');

        // textContent safely renders user input as text, not HTML.
        heading.textContent = task.title;
        description.textContent = task.description;
        badge.textContent = task.status;
        badge.className = 'status';
        edit.textContent = 'Edit';
        edit.className = 'secondary';
        edit.addEventListener('click', () => startEdit(task));
        remove.textContent = 'Delete';
        remove.className = 'danger';
        remove.addEventListener('click', () => deleteTask(task._id));

        article.append(heading, description, badge, document.createElement('br'), edit, remove);
        taskList.appendChild(article);
      }
    }

    function startEdit(task) {
      editingId = task._id; // MongoDB's unique document ID.
      titleInput.value = task.title;
      descriptionInput.value = task.description;
      statusInput.value = task.status;
      saveButton.textContent = 'Update task';
      formHeading.textContent = 'Edit task';
      cancelButton.hidden = false;
      titleInput.focus();
    }

    function resetForm() {
      editingId = null;
      form.reset();
      saveButton.textContent = 'Add task';
      formHeading.textContent = 'Add a task';
      cancelButton.hidden = true;
    }

    cancelButton.addEventListener('click', resetForm);

    // CREATE or UPDATE: the form sends JSON to the appropriate API.
    form.addEventListener('submit', async (event) => {
      event.preventDefault(); // Prevent the browser from reloading the page.
      const data = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        status: statusInput.value
      };
      const id = editingId;
      saveButton.disabled = true;
      try {
        if (id) {
          await api('/api/worklogs/' + id, 'PUT', data);
        } else {
          await api('/api/worklogs', 'POST', data);
        }
        resetForm();
        showMessage(id ? 'Task updated.' : 'Task created.');
        await loadTasks(); // Read the latest data from MongoDB again.
      } catch (error) {
        showMessage(error.message, true);
      } finally {
        saveButton.disabled = false;
      }
    });

    // DELETE: send the document ID to Express.
    async function deleteTask(id) {
      if (!confirm('Delete this task?')) return;
      try {
        await api('/api/worklogs/' + id, 'DELETE');
        if (editingId === id) resetForm();
        showMessage('Task deleted.');
        await loadTasks();
      } catch (error) {
        showMessage(error.message, true);
      }
    }

    // Load all tasks as soon as the page opens.
    loadTasks().catch(error => showMessage(error.message, true));
  </script>
</body>
</html>`;

// ================================================================
// 4. EXPRESS ROUTE THAT SERVES THE HTML FRONTEND
// ================================================================
app.get('/', (req, res) => {
  res.type('html').send(html);
});

// ================================================================
// 5. SERVER-SIDE VALIDATION AND ASYNC ERROR HANDLING
// ================================================================
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Select only permitted fields. Never trust frontend validation alone.
function validateTask(body) {
  const { title, description = '', status = 'Pending' } = body || {};
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
    throw httpError(400, 'Title must contain 1–100 characters.');
  }
  if (typeof description !== 'string' || description.length > 500) {
    throw httpError(400, 'Description must contain at most 500 characters.');
  }
  if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
    throw httpError(400, 'Invalid task status.');
  }
  return { title: title.trim(), description: description.trim(), status };
}

// Express 4 and 5 compatible: forward rejected promises to middleware.
function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function validateId(req, res, next) {
  if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
    return next(httpError(400, 'Invalid MongoDB document ID.'));
  }
  next();
}

// ================================================================
// 6. REST API: CREATE, READ, UPDATE, DELETE (CRUD)
// ================================================================

// CREATE: insert a document into the MongoDB collection.
app.post('/api/worklogs', asyncRoute(async (req, res) => {
  const data = validateTask(req.body);
  const task = await WorkLog.create(data);
  res.status(201).json(task);
}));

// READ: retrieve all documents, newest first.
app.get('/api/worklogs', asyncRoute(async (req, res) => {
  const tasks = await WorkLog.find().sort({ createdAt: -1 }).lean();
  res.status(200).json(tasks);
}));

// READ ONE: retrieve a document using its MongoDB _id.
app.get('/api/worklogs/:id', validateId, asyncRoute(async (req, res) => {
  const task = await WorkLog.findById(req.params.id).lean();
  if (!task) throw httpError(404, 'Task not found.');
  res.status(200).json(task);
}));

// UPDATE: replace the editable fields of an existing document.
app.put('/api/worklogs/:id', validateId, asyncRoute(async (req, res) => {
  const data = validateTask(req.body);
  const task = await WorkLog.findByIdAndUpdate(
    req.params.id,
    { $set: data },
    { new: true, runValidators: true }
  );
  if (!task) throw httpError(404, 'Task not found.');
  res.status(200).json(task);
}));

// DELETE: permanently remove a document from the collection.
app.delete('/api/worklogs/:id', validateId, asyncRoute(async (req, res) => {
  const task = await WorkLog.findByIdAndDelete(req.params.id);
  if (!task) throw httpError(404, 'Task not found.');
  res.status(200).json({ message: 'Task deleted successfully.' });
}));

// ================================================================
// 7. HANDLE UNKNOWN ROUTES AND SERVER ERRORS
// ================================================================
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

// Express error middleware must have all four parameters.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.name === 'ValidationError' ? 400 : (error.status || 500);
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? 'Internal server error.' : error.message
  });
});

// ================================================================
// 8. CONNECT TO MONGODB, THEN START THE EXPRESS SERVER
// ================================================================
async function startServer() {
  try {
    // Establish the database connection before accepting HTTP requests.
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    console.log('MongoDB connected:', mongoose.connection.name);

    // Express begins listening only after MongoDB connects successfully.
    const server = app.listen(PORT, () => {
      console.log('Express server running at http://localhost:' + PORT);
    });
    server.on('error', async (error) => {
      console.error('HTTP server failed:', error.message);
      await mongoose.disconnect();
      process.exit(1);
    });
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

startServer();

/*
  COMPLETE REQUEST / RESPONSE WORKFLOW
  ------------------------------------
  1. Browser opens http://localhost:3000.
  2. Express GET / sends the embedded HTML to the browser.
  3. Browser renders HTML/CSS and executes the client-side JavaScript.
  4. fetch('/api/worklogs') sends an HTTP GET request to Express.
  5. Express calls WorkLog.find() using the Mongoose model.
  6. Mongoose queries MongoDB and returns the saved documents.
  7. Express returns JSON through res.json().
  8. Browser JavaScript updates the DOM to display the tasks.

  When the user submits the form:
  HTML form -> JavaScript object -> JSON.stringify() -> fetch POST
  -> express.json() -> req.body -> validation -> WorkLog.create()
  -> MongoDB insert -> Express JSON response -> browser refreshes list.

  Update and delete follow the same flow with PUT and DELETE requests.
  The browser never connects directly to MongoDB. Only the backend does.

  This is a local learning/demo app, not a production-ready multi-user
  system. Add authentication, authorization, rate limiting and other
  production safeguards before exposing it publicly.
*/
