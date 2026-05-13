// ===== ARMAZÉM BARBEARIA — BOOKING JS =====

const MONTHS_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DAYS_SHORT = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

let selectedDate = null;
let selectedTime = null;
let currentYear, currentMonth;
let availableDays = [];
let blockedDates = [];

async function loadCalendar() {
  try {
    const res = await fetch(`/api/calendar?year=${currentYear}&month=${currentMonth}`);
    const data = await res.json();
    availableDays = data.available || [];
    blockedDates = data.blocked || [];
  } catch (e) {
    console.error('Erro ao carregar calendário:', e);
    availableDays = [];
    blockedDates = [];
  }
  renderCalendar();
}

function renderCalendar() {
  const grid = document.getElementById('cal-grid');
  const monthLabel = document.getElementById('cal-month');
  if (!grid || !monthLabel) return;

  monthLabel.textContent = MONTHS_PT[currentMonth - 1] + ' ' + currentYear;
  grid.innerHTML = '';

  DAYS_SHORT.forEach(function(d) {
    var h = document.createElement('div');
    h.className = 'day-header';
    h.textContent = d;
    grid.appendChild(h);
  });

  var firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
  var daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  var today = new Date();
  today.setHours(0, 0, 0, 0);

  for (var i = 0; i < firstDay; i++) {
    var empty = document.createElement('div');
    empty.className = 'day';
    grid.appendChild(empty);
  }

  for (var d = 1; d <= daysInMonth; d++) {
    (function(day) {
      var mm = String(currentMonth).padStart(2, '0');
      var dd = String(day).padStart(2, '0');
      var dateStr = currentYear + '-' + mm + '-' + dd;
      var dateObj = new Date(currentYear, currentMonth - 1, day);
      var dow = dateObj.getDay();
      var isPast = dateObj < today;
      var isBlocked = blockedDates.indexOf(dateStr) !== -1;
      var isAvailable = availableDays.indexOf(dow) !== -1 && !isPast && !isBlocked;
      var isToday = dateObj.getTime() === today.getTime();

      var el = document.createElement('div');
      el.className = 'day';
      el.textContent = day;

      if (isPast || isBlocked) {
        el.classList.add('past');
      } else if (isAvailable) {
        el.classList.add('available');
        el.addEventListener('click', function() { selectDate(dateStr, el); });
      }
      if (isToday) el.classList.add('today');
      if (selectedDate === dateStr) el.classList.add('selected');

      grid.appendChild(el);
    })(d);
  }
}

function selectDate(dateStr, el) {
  document.querySelectorAll('#cal-grid .day').forEach(function(d) { d.classList.remove('selected'); });
  el.classList.add('selected');
  selectedDate = dateStr;
  selectedTime = null;

  var parts = dateStr.split('-');
  var y = parseInt(parts[0]), m = parseInt(parts[1]), d = parseInt(parts[2]);
  var dateObj = new Date(y, m - 1, d);
  var label = document.getElementById('selected-date-label');
  if (label) label.textContent = DAYS_SHORT[dateObj.getDay()] + ', ' + d + ' de ' + MONTHS_PT[m - 1] + ' de ' + y;

  var stepSlots = document.getElementById('step-slots');
  if (stepSlots) stepSlots.classList.add('active');

  loadSlots();
}

async function loadSlots() {
  var container = document.getElementById('slots-grid');
  if (!container || !selectedDate) return;

  container.innerHTML = '<p style="color:#999;font-size:.85rem;grid-column:1/-1">Carregando horários...</p>';

  try {
    var res = await fetch('/api/slots?date=' + selectedDate + '&service_id=1');
    var data = await res.json();
    container.innerHTML = '';

    if (!data.slots || !data.slots.length) {
      container.innerHTML = '<p style="color:#999;font-size:.85rem;grid-column:1/-1">Nenhum horário disponível nesta data.</p>';
      return;
    }

    data.slots.forEach(function(slot) {
      var el = document.createElement('div');
      el.className = 'slot';
      el.textContent = slot;
      el.addEventListener('click', function() {
        document.querySelectorAll('.slot').forEach(function(s) { s.classList.remove('selected'); });
        el.classList.add('selected');
        selectedTime = slot;
        updateConfirm();
        var stepConfirm = document.getElementById('step-confirm');
        if (stepConfirm) {
          stepConfirm.classList.add('active');
          stepConfirm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
      container.appendChild(el);
    });
  } catch(e) {
    container.innerHTML = '<p style="color:#c00;font-size:.85rem;grid-column:1/-1">Erro ao carregar horários.</p>';
  }
}

function updateConfirm() {
  var parts = selectedDate.split('-');
  var y = parseInt(parts[0]), m = parseInt(parts[1]), d = parseInt(parts[2]);
  var dateObj = new Date(y, m - 1, d);

  var cd = document.getElementById('confirm-date');
  var ct = document.getElementById('confirm-time');
  var hd = document.getElementById('hidden-date');
  var ht = document.getElementById('hidden-time');

  if (cd) cd.textContent = DAYS_SHORT[dateObj.getDay()] + ', ' + d + ' de ' + MONTHS_PT[m - 1] + ' de ' + y;
  if (ct) ct.textContent = selectedTime;
  if (hd) hd.value = selectedDate;
  if (ht) ht.value = selectedTime;
}

document.getElementById('cal-prev') && document.getElementById('cal-prev').addEventListener('click', function() {
  currentMonth--;
  if (currentMonth < 1) { currentMonth = 12; currentYear--; }
  loadCalendar();
});

document.getElementById('cal-next') && document.getElementById('cal-next').addEventListener('click', function() {
  currentMonth++;
  if (currentMonth > 12) { currentMonth = 1; currentYear++; }
  loadCalendar();
});

document.addEventListener('DOMContentLoaded', function() {
  if (!document.getElementById('cal-grid')) return;
  var now = new Date();
  currentYear = now.getFullYear();
  currentMonth = now.getMonth() + 1;
  loadCalendar();
});
