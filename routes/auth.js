const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");
const router = express.Router();

function redirectIfLoggedIn(req, res, next) {
    if (req.session.user) {
        return res.redirect('/tasks');
    }
    next();
}

router.get("/login", redirectIfLoggedIn, (req, res) => {
    res.render("login"); // Teraz bez { error: ... } bo używamy flash messages
});

router.post("/login", redirectIfLoggedIn, async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    const user = result.rows[0];

    if (user && (await bcrypt.compare(password, user.password))) {
      req.session.user = { id: user.id, username: user.username };
      req.flash('success', 'Zalogowano pomyślnie!'); // Wiadomość sukcesu
      res.redirect("/tasks");
    } else {
      req.flash('error', 'Nieprawidłowy login lub hasło.'); // Wiadomość błędu
      res.redirect('/login');
    }
  } catch (err) {
    console.error(err);
    req.flash('error', 'Błąd podczas logowania.');
    res.redirect('/login');
  }
});

router.get("/register", redirectIfLoggedIn, (req, res) => {
    res.render("register"); // Teraz bez { error: ... }
});

router.post("/register", redirectIfLoggedIn, async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
        req.flash('error', 'Nazwa użytkownika i hasło są wymagane.');
        return res.redirect('/register');
    }

    const existingUser = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    if (existingUser.rows.length > 0) {
      req.flash('error', 'Użytkownik o tej nazwie już istnieje.');
      return res.redirect('/register');
    }

    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    await pool.query("INSERT INTO users (username, password) VALUES ($1, $2)", [username, hashedPassword]);

    req.flash('success', 'Rejestracja zakończona sukcesem! Możesz się teraz zalogować.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Błąd podczas rejestracji.');
    res.redirect('/register');
  }
});

router.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return console.log(err);
    }
    res.redirect("/login");
  });
});

module.exports = router;