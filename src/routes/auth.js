const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { query, run } = require('../database');

// GET /login
router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('auth/login', {
    title: 'Entrar — Armazém Barbearia',
    messages: req.flash()
  });
});

// POST /login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const users = query('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  const user = users[0];

  if (!user || !bcrypt.compareSync(password, user.password)) {
    req.flash('error', 'Email ou senha incorretos.');
    return res.redirect('/login');
  }

  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  if (user.role === 'admin') return res.redirect('/admin');
  res.redirect('/');
});

// GET /cadastro
router.get('/cadastro', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('auth/register', {
    title: 'Criar Conta — Armazém Barbearia',
    messages: req.flash()
  });
});

// POST /cadastro
router.post('/cadastro', async (req, res) => {
  const { name, email, phone, password, password_confirm } = req.body;

  if (!name || !email || !password || !phone) {
    req.flash('error', 'Preencha todos os campos obrigatórios.');
    return res.redirect('/cadastro');
  }

  // Basic email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email)) {
    req.flash('error', 'Informe um email válido.');
    return res.redirect('/cadastro');
  }

  // Check for disposable/fake email domains
  const blockedDomains = ['tempmail.com', 'throwaway.email', 'mailinator.com', 'guerrillamail.com',
    'yopmail.com', 'sharklasers.com', 'guerrillamailblock.com', 'grr.la', 'guerrillamail.info',
    'spam4.me', 'trashmail.com', 'trashmail.me', 'dispostable.com', 'spamgourmet.com', 'maildrop.cc',
    'fakeinbox.com', 'discard.email', 'crazymailing.com', 'mailnull.com', 'spammotel.com'];
  const domain = email.split('@')[1]?.toLowerCase();
  if (blockedDomains.includes(domain)) {
    req.flash('error', 'Por favor use um email real. Emails temporários não são aceitos.');
    return res.redirect('/cadastro');
  }

  if (password !== password_confirm) {
    req.flash('error', 'As senhas não coincidem.');
    return res.redirect('/cadastro');
  }

  if (password.length < 6) {
    req.flash('error', 'A senha deve ter pelo menos 6 caracteres.');
    return res.redirect('/cadastro');
  }

  const existing = query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  if (existing.length) {
    req.flash('error', 'Este email já está cadastrado. Faça login.');
    return res.redirect('/login');
  }

  const hash = bcrypt.hashSync(password, 10);
  run('INSERT INTO users (name, email, phone, password, email_verified) VALUES (?, ?, ?, ?, 1)',
    [name.trim(), email.toLowerCase().trim(), phone || null, hash]);

  req.flash('success', 'Conta criada com sucesso! Faça login para agendar.');
  res.redirect('/login');
});

// GET /logout
router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

module.exports = router;
