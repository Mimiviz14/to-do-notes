const express = require("express");
const router = express.Router();
const pool = require("../db");

// Middleware sprawdzający czy użytkownik jest zalogowany
function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) { // Dodano !req.session na wypadek braku sesji
    return res.redirect('/login');
  }
  next();
}

// Użyj middleware dla wszystkich tras w tym pliku
router.use(requireLogin);

// GET / - Wyświetlanie listy zadań
router.get("/", async (req, res) => {
  try {
    const { search } = req.query;
    let queryText = "SELECT * FROM tasks WHERE user_id = $1";
    const queryParams = [req.session.user.id];

    if (search) {
      queryText += " AND content ILIKE $2";
      queryParams.push(`%${search}%`);
    }
    queryText += " ORDER BY created_at DESC"; // Uporządkowanie zadań

    const result = await pool.query(queryText, queryParams);
    res.render("tasks", { tasks: result.rows, query: req.query });
  } catch (error) {
    console.error('Błąd w GET /tasks:', error);
    req.flash('error', 'Nie udało się pobrać zadań.');
    res.redirect('/tasks'); // Przekierowanie lub wyświetlenie strony z błędem
  }
});

// POST /add - Dodawanie nowego zadania
router.post("/add", async (req, res) => {
  try {
    const { content, due_date } = req.body;
    if (!content) {
      req.flash('error', 'Treść zadania nie może być pusta.');
      return res.redirect("/tasks");
    }

    const queryText = `
      INSERT INTO tasks (user_id, content, due_date, created_at)
      VALUES ($1, $2, $3, NOW())
    `;
    const queryParams = [req.session.user.id, content, due_date || null]; // null jeśli brak daty

    await pool.query(queryText, queryParams);
    req.flash('success', 'Zadanie dodane pomyślnie!');
    res.redirect("/tasks");
  } catch (error) {
    console.error('Błąd w POST /tasks/add:', error);
    req.flash('error', 'Nie udało się dodać zadania.');
    res.redirect('/tasks');
  }
});

// GET /edit/:id - Wyświetlanie formularza edycji zadania
router.get("/edit/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM tasks WHERE id = $1 AND user_id = $2", [id, req.session.user.id]);

    if (result.rows.length === 0) {
      req.flash('error', 'Zadanie nie znalezione lub brak dostępu.');
      return res.redirect('/tasks');
    }
    res.render("edit_task", { task: result.rows[0] });
  } catch (error) {
    console.error('Błąd w GET /tasks/edit/:id:', error);
    req.flash('error', 'Nie udało się pobrać zadania do edycji.');
    res.redirect('/tasks');
  }
});

// POST /edit/:id - Aktualizacja zadania
router.post('/edit/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { content, due_date } = req.body;
        const userId = req.session.user.id;

        if (!content) {
          req.flash('error', 'Treść zadania nie może być pusta.');
          return res.redirect(`/tasks/edit/${id}`);
        }

        const queryText = `
          UPDATE tasks
          SET content = $1, due_date = $2
          WHERE id = $3 AND user_id = $4
        `;
        const queryParams = [content, due_date || null, id, userId];

        await pool.query(queryText, queryParams);
        req.flash('success', 'Zadanie zaktualizowane pomyślnie!');
        res.redirect('/tasks');
    } catch (error) {
        console.error('Błąd w POST /tasks/edit/:id:', error);
        req.flash('error', 'Nie udało się zaktualizować zadania.');
        res.redirect('/tasks');
    }
});

// POST /toggle/:id - Przełączanie statusu zadania
router.post('/toggle/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.session.user.id;
    // Zapytanie, które odwraca obecną wartość kolumny 'completed'
    await pool.query(
      "UPDATE tasks SET completed = NOT completed WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
    req.flash('success', 'Status zadania zmieniony!');
    res.redirect('/tasks');
  } catch (error) {
    console.error('Błąd w POST /tasks/toggle/:id:', error);
    req.flash('error', 'Nie udało się zmienić statusu zadania.');
    res.redirect('/tasks');
  }
});

// POST /delete/:id - Usuwanie zadania
router.post('/delete/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.session.user.id;
        await pool.query("DELETE FROM tasks WHERE id = $1 AND user_id = $2", [id, userId]);
        req.flash('success', 'Zadanie usunięte pomyślnie!');
        res.redirect('/tasks');
    } catch (error) {
        console.error('Błąd w POST /tasks/delete/:id:', error);
        req.flash('error', 'Nie udało się usunąć zadania.');
        res.redirect('/tasks');
    }
});

module.exports = router;