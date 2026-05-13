const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const path = require('path');
const { getDb } = require('./src/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'armazem-barbearia-secret-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  next();
});

app.use('/', require('./src/routes/auth'));
app.use('/', require('./src/routes/client'));
app.use('/admin', require('./src/routes/admin'));

app.use((req, res) => {
  res.status(404).render('client/home', {
    title: 'Página não encontrada — Armazém Barbearia',
    services: [],
    messages: { error: ['Página não encontrada.'] }
  });
});

async function start() {
  await getDb();
  app.listen(PORT, () => {
    console.log(`\n✂  Armazém Barbearia rodando em http://localhost:${PORT}`);
    console.log(`\n   Admin: http://localhost:${PORT}/admin`);
    console.log(`   Login: admin@barbearia.com / admin123\n`);
  });
}

start().catch(console.error);
