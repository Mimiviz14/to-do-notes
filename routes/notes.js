const express = require('express');
const router = express.Router();
const pool = require('../db');

// Middleware sprawdzający czy użytkownik jest zalogowany
function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  next();
}

router.use(requireLogin);

// Wyświetlanie notatek
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM notes WHERE user_id = $1 ORDER BY created_at DESC',
      [req.session.user.id]
    );
    res.render('notes', { notes: rows });
  } catch (error) {
    console.error('Błąd w GET /notes:', error);
    req.flash('error', 'Nie udało się pobrać notatek.');
    res.redirect('/notes');
  }
});

// Dodawanie notatki
router.post('/add', async (req, res) => {
  try {
    const { title, content, category } = req.body;
    if (!title || !content) {
        req.flash('error', 'Tytuł i treść notatki są wymagane.');
        return res.redirect('/notes');
    }
    await pool.query(
      'INSERT INTO notes (title, content, category, user_id, created_at) VALUES ($1, $2, $3, $4, NOW())',
      [title, content, category || 'Brak', req.session.user.id]
    );
    req.flash('success', 'Notatka dodana pomyślnie!');
    res.redirect('/notes');
  } catch (error) {
    console.error('Błąd w POST /notes/add:', error);
    req.flash('error', 'Nie udało się dodać notatki.');
    res.redirect('/notes');
  }
});

// Widok edycji notatki
router.get('/edit/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      'SELECT * FROM notes WHERE id = $1 AND user_id = $2',
      [id, req.session.user.id]
    );
    if (rows.length === 0) {
      req.flash('error', 'Notatka nie znaleziona lub brak dostępu.');
      return res.status(404).redirect('/notes');
    }
    res.render('edit_note', { note: rows[0] });
  } catch (error) {
    console.error('Błąd w GET /notes/edit/:id:', error);
    req.flash('error', 'Nie udało się pobrać notatki do edycji.');
    res.redirect('/notes');
  }
});

// Aktualizacja notatki
router.post('/edit/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, category } = req.body;
    if (!title || !content) {
        req.flash('error', 'Tytuł i treść notatki są wymagane.');
        return res.redirect(`/notes/edit/${id}`);
    }
    await pool.query(
      'UPDATE notes SET title = $1, content = $2, category = $3 WHERE id = $4 AND user_id = $5',
      [title, content, category || 'Brak', id, req.session.user.id]
    );
    req.flash('success', 'Notatka zaktualizowana pomyślnie!');
    res.redirect('/notes');
  } catch (error) {
    console.error('Błąd w POST /notes/edit/:id:', error);
    req.flash('error', 'Nie udało się zaktualizować notatki.');
    res.redirect('/notes');
  }
});

// Usuwanie notatki
router.post('/delete/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM notes WHERE id = $1 AND user_id = $2', [id, req.session.user.id]);
    req.flash('success', 'Notatka usunięta pomyślnie!');
    res.redirect('/notes');
  } catch (error) {
    console.error('Błąd w POST /notes/delete/:id:', error);
    req.flash('error', 'Nie udało się usunąć notatki.');
    res.redirect('/notes');
  }
});

module.exports = router;