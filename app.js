// app.js
const express = require("express");
const session = require("express-session");
const path = require("path");
require('dotenv').config();
const flash = require('connect-flash'); // Dodaj to!

const app = express();

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const notesRoutes = require("./routes/notes");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Konfiguracja sesji musi być PRZED connect-flash
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
      secure: process.env.NODE_ENV === 'production'
  }
}));

// connect-flash musi być użyte PO express-session
app.use(flash());

// Udostępnienie informacji o sesji i flash messages dla wszystkich widoków
// Ta linia udostępnia funkcję 'messages' dla wszystkich EJS templates
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.messages = require('express-messages')(req, res); // Dodaj to!
    next();
});

app.set("view engine", "ejs");

app.get("/", (req, res) => {
  if (req.session.user) {
    res.redirect("/tasks");
  } else {
    res.redirect("/login");
  }
});

app.use("/", authRoutes);
app.use("/tasks", taskRoutes);
app.use("/notes", notesRoutes);

// Globalny handler błędów
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  // Jeśli błąd jest w trakcie renderowania i nagłówki zostały już wysłane, przekaż dalej
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).send('Coś poszło nie tak na serwerze! Spróbuj ponownie później.');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serwer działa na porcie ${PORT}`);
});