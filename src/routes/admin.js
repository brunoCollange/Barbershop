const express = require('express');
const router = express.Router();
const { query, run } = require('../database');
const { requireAdmin } = require('../middleware/auth');

router.use(requireAdmin);

// Dashboard
router.get('/', (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  const todayAppts = query(`
    SELECT a.id, a.date, a.time, a.status, u.name as client_name, u.phone as client_phone
    FROM appointments a
    JOIN users u ON a.user_id = u.id
    WHERE a.date = ? AND a.status != 'cancelled'
    ORDER BY a.time
  `, [today]);

  const stats = {
    todayCount: todayAppts.length,
    totalClients: query(`SELECT COUNT(*) as cnt FROM users WHERE role = 'client'`)[0]?.cnt || 0,
    monthCount: query(`SELECT COUNT(*) as cnt FROM appointments WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now') AND status != 'cancelled'`)[0]?.cnt || 0,
    pendingCount: query(`SELECT COUNT(*) as cnt FROM appointments WHERE status = 'pending'`)[0]?.cnt || 0,
  };

  res.render('admin/dashboard', { title: 'Dashboard — Admin', todayAppts, stats, today, messages: req.flash() });
});

// All appointments
router.get('/agendamentos', (req, res) => {
  const { date, status } = req.query;
  let sql = `
    SELECT a.id, a.date, a.time, a.status, a.notes,
           u.name as client_name, u.phone as client_phone, u.email as client_email
    FROM appointments a
    JOIN users u ON a.user_id = u.id
    WHERE 1=1
  `;
  const params = [];
  if (date) { sql += ' AND a.date = ?'; params.push(date); }
  if (status) { sql += ' AND a.status = ?'; params.push(status); }
  sql += ' ORDER BY a.date DESC, a.time DESC LIMIT 100';

  const appointments = query(sql, params);
  res.render('admin/appointments', { title: 'Agendamentos — Admin', appointments, filters: { date, status }, messages: req.flash() });
});

// Update appointment status
router.post('/agendamentos/:id/status', (req, res) => {
  run('UPDATE appointments SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
  req.flash('success', 'Status atualizado.');
  res.redirect('/admin/agendamentos');
});

// Clients list
router.get('/clientes', (req, res) => {
  const clients = query(`
    SELECT u.*, COUNT(a.id) as total_appointments
    FROM users u
    LEFT JOIN appointments a ON a.user_id = u.id AND a.status != 'cancelled'
    WHERE u.role = 'client'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `);
  res.render('admin/clients', { title: 'Clientes — Admin', clients, messages: req.flash() });
});

// Services
router.get('/servicos', (req, res) => {
  const services = query('SELECT * FROM services ORDER BY id');
  res.render('admin/services', { title: 'Serviços — Admin', services, messages: req.flash() });
});

router.post('/servicos', (req, res) => {
  const { name, description, price, duration_minutes } = req.body;
  run('INSERT INTO services (name, description, price, duration_minutes) VALUES (?, ?, ?, ?)',
    [name, description, parseFloat(price), parseInt(duration_minutes)]);
  req.flash('success', 'Serviço criado.');
  res.redirect('/admin/servicos');
});

router.post('/servicos/:id', (req, res) => {
  const { name, description, price, duration_minutes, active } = req.body;
  run('UPDATE services SET name=?, description=?, price=?, duration_minutes=?, active=? WHERE id=?',
    [name, description, parseFloat(price), parseInt(duration_minutes), active ? 1 : 0, req.params.id]);
  req.flash('success', 'Serviço atualizado.');
  res.redirect('/admin/servicos');
});

// Availability
router.get('/disponibilidade', (req, res) => {
  const availability = query('SELECT * FROM availability ORDER BY day_of_week');
  res.render('admin/availability', { title: 'Disponibilidade — Admin', availability, messages: req.flash() });
});

router.post('/disponibilidade/:id', (req, res) => {
  const { start_time, end_time, active } = req.body;
  run('UPDATE availability SET start_time=?, end_time=?, active=? WHERE id=?',
    [start_time, end_time, active ? 1 : 0, req.params.id]);
  req.flash('success', 'Disponibilidade atualizada.');
  res.redirect('/admin/disponibilidade');
});

// Blocked dates
router.get('/bloqueios', (req, res) => {
  const blocked = query('SELECT * FROM blocked_dates ORDER BY date DESC');
  res.render('admin/blocked', { title: 'Datas Bloqueadas — Admin', blocked, messages: req.flash() });
});

router.post('/bloqueios', (req, res) => {
  const { date, reason } = req.body;
  run('INSERT INTO blocked_dates (date, reason) VALUES (?, ?)', [date, reason]);
  req.flash('success', 'Data bloqueada.');
  res.redirect('/admin/bloqueios');
});

router.post('/bloqueios/:id/delete', (req, res) => {
  run('DELETE FROM blocked_dates WHERE id = ?', [req.params.id]);
  req.flash('success', 'Bloqueio removido.');
  res.redirect('/admin/bloqueios');
});

module.exports = router;
