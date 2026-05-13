const express = require('express');
const router = express.Router();
const { query, run } = require('../database');
const { requireAuth } = require('../middleware/auth');

// Home
router.get('/', (req, res) => {
  const services = query('SELECT * FROM services WHERE active = 1');
  res.render('client/home', {
    title: 'Armazém Barbearia',
    services,
    messages: req.flash()
  });
});

// Agendamento page - requires login
router.get('/agendar', requireAuth, (req, res) => {
  res.render('client/booking', {
    title: 'Agendar — Armazém Barbearia',
    messages: req.flash()
  });
});

// Meus agendamentos - requires login
router.get('/meus-agendamentos', requireAuth, (req, res) => {
  const appointments = query(`
    SELECT id, user_id, date, time, status, notes, created_at
    FROM appointments
    WHERE user_id = ?
    ORDER BY date DESC, time DESC
  `, [req.session.user.id]);

  res.render('client/my-appointments', {
    title: 'Meus Agendamentos — Armazém Barbearia',
    appointments,
    messages: req.flash()
  });
});

// POST /agendar
router.post('/agendar', requireAuth, (req, res) => {
  const { date, time } = req.body;
  const userId = req.session.user.id;

  if (!date || !time) {
    req.flash('error', 'Selecione uma data e horário.');
    return res.redirect('/agendar');
  }

  const yearMonth = date.substring(0, 7);
  const monthCount = query(`
    SELECT COUNT(*) as cnt FROM appointments
    WHERE user_id = ? AND strftime('%Y-%m', date) = ? AND status != 'cancelled'
  `, [userId, yearMonth]);

  if (monthCount[0]?.cnt >= 2) {
    req.flash('error', 'Você já possui 2 agendamentos neste mês. Limite atingido.');
    return res.redirect('/agendar');
  }

  const conflict = query(`
    SELECT id FROM appointments
    WHERE date = ? AND time = ? AND status != 'cancelled'
  `, [date, time]);

  if (conflict.length) {
    req.flash('error', 'Este horário não está mais disponível. Escolha outro.');
    return res.redirect('/agendar');
  }

  const blocked = query('SELECT id FROM blocked_dates WHERE date = ?', [date]);
  if (blocked.length) {
    req.flash('error', 'Esta data não está disponível.');
    return res.redirect('/agendar');
  }

  run('INSERT INTO appointments (user_id, date, time, status) VALUES (?, ?, ?, ?)',
    [userId, date, time, 'pending']);

  req.flash('success', 'Agendamento realizado com sucesso! Até lá. ✂');
  res.redirect('/meus-agendamentos');
});

// Cancel appointment
router.post('/agendamento/:id/cancelar', requireAuth, (req, res) => {
  const appt = query('SELECT * FROM appointments WHERE id = ? AND user_id = ?',
    [req.params.id, req.session.user.id]);

  if (!appt.length) {
    req.flash('error', 'Agendamento não encontrado.');
    return res.redirect('/meus-agendamentos');
  }

  run('UPDATE appointments SET status = ? WHERE id = ?', ['cancelled', req.params.id]);
  req.flash('success', 'Agendamento cancelado.');
  res.redirect('/meus-agendamentos');
});

// API: calendar
router.get('/api/calendar', (req, res) => {
  const { year, month } = req.query;
  if (!year || !month) return res.json({ available: [] });

  const blocked = query("SELECT date FROM blocked_dates WHERE strftime('%Y-%m', date) = ?",
    [year + '-' + month.padStart(2, '0')]);
  const blockedDates = blocked.map(r => r.date);

  const availability = query('SELECT day_of_week FROM availability WHERE active = 1');
  const availableDays = availability.map(r => r.day_of_week);

  res.json({ available: availableDays, blocked: blockedDates });
});

// API: slots
router.get('/api/slots', (req, res) => {
  const { date } = req.query;
  if (!date) return res.json({ slots: [] });

  const dateObj = new Date(date + 'T12:00:00');
  const dayOfWeek = dateObj.getDay();

  const avail = query('SELECT * FROM availability WHERE day_of_week = ? AND active = 1', [dayOfWeek]);
  if (!avail.length) return res.json({ slots: [] });

  const SLOT_DURATION = 30;
  const { start_time, end_time } = avail[0];
  const slots = generateSlots(start_time, end_time, SLOT_DURATION);

  const booked = query(
    "SELECT time FROM appointments WHERE date = ? AND status != 'cancelled'",
    [date]
  );
  const bookedTimes = booked.map(b => b.time);
  const freeSlots = slots.filter(slot => !bookedTimes.includes(slot));

  res.json({ slots: freeSlots });
});

function generateSlots(start, end, duration) {
  const slots = [];
  let current = timeToMinutes(start);
  const endMin = timeToMinutes(end);
  while (current + duration <= endMin) {
    slots.push(minutesToTime(current));
    current += duration;
  }
  return slots;
}

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(m) {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

module.exports = router;
