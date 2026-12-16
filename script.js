/* MediCare – Hospital Appointment System (DEMO) – vanilla JS */
'use strict';

/* ============ 1. DATA ============ */
const DEPARTMENTS = [
  { name: 'Cardiology', icon: '🫀', text: 'Heart health, ECG, blood pressure and cardiac check-ups.' },
  { name: 'Neurology', icon: '🧠', text: 'Care for headaches, nerve disorders, stroke follow-up.' },
  { name: 'Orthopedics', icon: '🦴', text: 'Bone, joint and muscle problems, fractures and sports injuries.' },
  { name: 'Pediatrics', icon: '👶', text: 'Healthcare, vaccination and growth monitoring for children.' },
  { name: 'Dermatology', icon: '🧴', text: 'Skin, hair and nail conditions and cosmetic skin care.' },
  { name: 'General Medicine', icon: '🩺', text: 'Primary care for common illnesses and routine health checks.' },
  { name: 'Dentistry', icon: '🦷', text: 'Dental check-ups, cleaning, fillings and oral care.' },
  { name: 'Ophthalmology', icon: '👁️', text: 'Eye examinations, vision care and eye disease treatment.' }
];
// days: 0 = Sunday … 6 = Saturday. All doctors are FICTIONAL demonstration profiles.
const DOCTORS = [
  { id: 1, name: 'Dr. Arjun Kumar', dept: 'Cardiology', title: 'Cardiologist', exp: 15, qual: 'MD, DM (Cardiology)', fee: 800, days: [1, 2, 3, 4, 5, 6] },
  { id: 2, name: 'Dr. Priya Sharma', dept: 'Dermatology', title: 'Dermatologist', exp: 9, qual: 'MD (Dermatology)', fee: 600, days: [1, 2, 3, 4, 5] },
  { id: 3, name: 'Dr. Rahul Verma', dept: 'Neurology', title: 'Neurologist', exp: 12, qual: 'MD, DM (Neurology)', fee: 900, days: [1, 3, 5, 6] },
  { id: 4, name: 'Dr. Meena Raj', dept: 'Pediatrics', title: 'Pediatrician', exp: 10, qual: 'MD (Pediatrics)', fee: 500, days: [1, 2, 3, 4, 5, 6] },
  { id: 5, name: 'Dr. Karthik Anand', dept: 'Orthopedics', title: 'Orthopedic Specialist', exp: 14, qual: 'MS (Orthopaedics)', fee: 700, days: [1, 2, 4, 5, 6] },
  { id: 6, name: 'Dr. Nisha Devi', dept: 'General Medicine', title: 'General Physician', exp: 8, qual: 'MBBS, MD (Medicine)', fee: 400, days: [1, 2, 3, 4, 5, 6] },
  { id: 7, name: 'Dr. Sanjay Kumar', dept: 'Dentistry', title: 'Dentist', exp: 11, qual: 'BDS, MDS', fee: 450, days: [1, 2, 3, 4, 5, 6] },
  { id: 8, name: 'Dr. Anitha Rao', dept: 'Ophthalmology', title: 'Ophthalmologist', exp: 13, qual: 'MS (Ophthalmology)', fee: 650, days: [2, 3, 4, 5, 6] },
  { id: 9, name: 'Dr. Kavya Nair', dept: 'Cardiology', title: 'Cardiologist', exp: 7, qual: 'MD, DNB (Cardiology)', fee: 750, days: [1, 2, 3, 4, 5] },
  { id: 10, name: 'Dr. Imran Khan', dept: 'General Medicine', title: 'General Physician', exp: 6, qual: 'MBBS', fee: 350, days: [1, 2, 3, 4, 5, 6] }
];
const SLOTS = [['09:00', '09:00 AM'], ['10:00', '10:00 AM'], ['11:00', '11:00 AM'], ['12:00', '12:00 PM'], ['14:00', '02:00 PM'], ['15:00', '03:00 PM'], ['16:00', '04:00 PM'], ['17:00', '05:00 PM']];
const DEPT_COLORS = { Cardiology: ['#e11d48', '#fda4af'], Neurology: ['#7c3aed', '#c4b5fd'], Orthopedics: ['#ea580c', '#fdba74'], Pediatrics: ['#db2777', '#f9a8d4'], Dermatology: ['#0891b2', '#67e8f9'], 'General Medicine': ['#0369a1', '#7dd3fc'], Dentistry: ['#059669', '#6ee7b7'], Ophthalmology: ['#4f46e5', '#a5b4fc'] };
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const BOOKING_WINDOW_DAYS = 30;
const KEYS = { appts: 'medicare-appointments', theme: 'medicare-theme' };

/* ============ 2. SINGLE SOURCE OF TRUTH ============ */
const state = {
  appointments: [],               // every booking (status 'booked' | 'cancelled')
  filters: { search: '', dept: 'All', sort: 'default' },
  selectedSlot: '',               // 'HH:MM' chosen in the booking form
  pendingCancel: null
};
const $ = id => document.getElementById(id);
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const getDoctor = id => DOCTORS.find(d => d.id === Number(id));
const slotLabel = t => (SLOTS.find(s => s[0] === t) || [, t])[1];

/* ============ 3. DATE HELPERS (local time) ============ */
const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function parseISO(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; }
const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const minDate = () => toISO(startOfToday()), maxDate = () => toISO(addDays(startOfToday(), BOOKING_WINDOW_DAYS));
const prettyDate = s => parseISO(s)?.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) || s;
function dateProblem(iso) { // returns an error string or ''
  const d = parseISO(iso); if (!d) return 'Please select an appointment date.';
  if (d < startOfToday()) return 'Past dates cannot be selected.';
  if (d > addDays(startOfToday(), BOOKING_WINDOW_DAYS)) return `Bookings are open only for the next ${BOOKING_WINDOW_DAYS} days.`;
  return '';
}
const worksOn = (doc, iso) => { const d = parseISO(iso); return !!d && doc.days.includes(d.getDay()); };
const daysText = doc => doc.days.length === 6 && !doc.days.includes(0) ? 'Mon–Sat' : doc.days.map(d => DAY_NAMES[d].slice(0, 3)).join(', ');

/* ============ 4. STORAGE ============ */
function saveAppointments() { try { localStorage.setItem(KEYS.appts, JSON.stringify(state.appointments)); } catch { /* blocked/full */ } }
function loadAppointments() {
  let raw = []; try { raw = JSON.parse(localStorage.getItem(KEYS.appts)); } catch { raw = []; }
  const ids = new Set();
  state.appointments = (Array.isArray(raw) ? raw : []).filter(a => a && typeof a.id === 'string' && !ids.has(a.id) && getDoctor(a.doctorId) && parseISO(a.date) &&
    SLOTS.some(s => s[0] === a.time) && typeof a.patient === 'string' && (a.status === 'booked' || a.status === 'cancelled') && ids.add(a.id));
}

/* ============ 5. UI HELPERS ============ */
function showNotification(msg, type = 'success') {
  const t = document.createElement('div'); t.className = `toast ${type}`; t.textContent = msg; $('toasts').append(t); setTimeout(() => t.remove(), 3200);
}
function avatar(doc) { // generated SVG avatar (fictional doctors – no real photos)
  const [a, b] = DEPT_COLORS[doc.dept] || ['#0369a1', '#7dd3fc'], ini = doc.name.replace('Dr. ', '').split(' ').map(w => w[0]).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="200" cy="120" r="52" fill="#fff" opacity=".92"/><path d="M90 300c0-70 50-105 110-105s110 35 110 105z" fill="#fff" opacity=".92"/><text x="200" y="136" font-size="44" font-family="Arial" font-weight="700" text-anchor="middle" fill="${a}">${ini}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const FALLBACK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#cffafe"/><text x="200" y="180" font-size="100" text-anchor="middle">🧑‍⚕️</text></svg>')}`;
function makeImg(doc) { const i = document.createElement('img'); i.src = avatar(doc); i.alt = `${doc.name}, ${doc.title}`; i.loading = 'lazy'; i.addEventListener('error', () => { i.src = FALLBACK; }, { once: true }); return i; }
function fillSelect(sel, items, placeholder) {
  sel.replaceChildren(); const o = document.createElement('option'); o.value = ''; o.textContent = placeholder; sel.append(o);
  items.forEach(([v, t]) => { const x = document.createElement('option'); x.value = v; x.textContent = t; sel.append(x); });
}

/* ============ 6. SLOT AVAILABILITY (one function decides everything) ============ */
function demoTaken(docId, iso, time) { // deterministic "already booked by other patients" sample data
  let h = 7; for (const c of `${docId}|${iso}|${time}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 6 === 0;
}
function isBookedByUser(docId, iso, time) { return state.appointments.some(a => a.status === 'booked' && a.doctorId === Number(docId) && a.date === iso && a.time === time); }
function slotStatus(doc, iso, time) { // 'available' | 'booked' | 'past'
  if (isBookedByUser(doc.id, iso, time) || demoTaken(doc.id, iso, time)) return 'booked';
  if (iso === minDate()) { const [h, m] = time.split(':').map(Number), now = new Date(); if (h * 60 + m <= now.getHours() * 60 + now.getMinutes()) return 'past'; }
  return 'available';
}
function availabilityText(doc) { // for the doctor card badge
  for (let i = 0; i <= BOOKING_WINDOW_DAYS; i++) {
    const d = addDays(startOfToday(), i), iso = toISO(d);
    if (doc.days.includes(d.getDay()) && SLOTS.some(s => slotStatus(doc, iso, s[0]) === 'available'))
      return i === 0 ? { text: 'Available Today', cls: 'today' } : { text: `Next: ${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}`, cls: 'later' };
  }
  return { text: 'No slots in 30 days', cls: 'later' };
}

/* ============ 7. SERVICES & DOCTORS ============ */
function renderServices() {
  $('serviceGrid').replaceChildren();
  DEPARTMENTS.forEach(d => {
    const c = document.createElement('article'); c.className = 'card service';
    c.innerHTML = `<div class="s-ico" aria-hidden="true">${d.icon}</div><h3></h3><p></p><button class="btn btn-outline btn-sm" data-dept="">View Doctors</button>`;
    c.querySelector('h3').textContent = d.name; c.querySelector('p').textContent = d.text; c.querySelector('button').dataset.dept = d.name; $('serviceGrid').append(c);
  });
  $('footServices').innerHTML = ''; DEPARTMENTS.slice(0, 6).forEach(d => { const a = document.createElement('a'); a.href = '#services'; a.textContent = d.name; $('footServices').append(a); });
}
function searchDoctors(list, q) { q = q.trim().toLowerCase(); return q ? list.filter(d => d.name.toLowerCase().includes(q)) : list; }
function filterDoctors(list, dept) { return dept === 'All' ? list : list.filter(d => d.dept === dept); }
function sortDoctors(list, sort) { const l = [...list]; if (sort === 'fee-asc') l.sort((a, b) => a.fee - b.fee); else if (sort === 'fee-desc') l.sort((a, b) => b.fee - a.fee); return l; }
function renderDoctors() {
  const { search, dept, sort } = state.filters, list = sortDoctors(filterDoctors(searchDoctors(DOCTORS, search), dept), sort), grid = $('doctorGrid');
  grid.replaceChildren(); $('docCount').textContent = `Showing ${list.length} of ${DOCTORS.length} doctors`;
  if (!list.length) { grid.innerHTML = '<div class="card empty"><div class="big">🔎</div><h3>No doctors found</h3><p class="muted">Try another name or choose “View All Doctors”.</p></div>'; return; }
  list.forEach(doc => {
    const av = availabilityText(doc), c = document.createElement('article'); c.className = 'card doctor'; c.dataset.id = doc.id;
    c.innerHTML = `<div class="d-img"></div><div class="d-body"><h3></h3><span class="spec"></span><span class="d-meta exp"></span><span class="d-meta qual"></span>
      <span class="fee">${money.format(doc.fee)} <small class="muted">/ consultation</small></span><span class="status ${av.cls}">${av.text}</span><button class="btn btn-primary btn-sm" data-book="${doc.id}">Book Appointment</button></div>`;
    c.querySelector('.d-img').append(makeImg(doc)); c.querySelector('h3').textContent = doc.name; c.querySelector('.spec').textContent = `${doc.title} · ${doc.dept}`;
    c.querySelector('.exp').textContent = `${doc.exp} years experience`; c.querySelector('.qual').textContent = doc.qual; grid.append(c);
  });
}
function setDeptFilter(dept) { state.filters.dept = dept; $('docDept').value = dept; renderDoctors(); }
function resetDoctorFilters() { state.filters = { search: '', dept: 'All', sort: 'default' }; $('docSearch').value = ''; $('docDept').value = 'All'; $('docSort').value = 'default'; renderDoctors(); }

/* ============ 8. BOOKING FORM ============ */
function updateDoctorOptions() {
  const dept = $('fDept').value, current = $('fDoctor').value;
  const list = dept ? DOCTORS.filter(d => d.dept === dept) : DOCTORS;
  fillSelect($('fDoctor'), list.map(d => [d.id, `${d.name} – ${d.title}`]), dept ? 'Select doctor' : 'Select department first');
  if (list.some(d => String(d.id) === current)) $('fDoctor').value = current;
  else if (list.length === 1 && dept) $('fDoctor').value = list[0].id;
  onDoctorChange();
}
function onDoctorChange() {
  const doc = getDoctor($('fDoctor').value);
  if (doc && $('fDept').value !== doc.dept) { $('fDept').value = doc.dept; updateDoctorOptions(); $('fDoctor').value = doc.id; }
  state.selectedSlot = ''; renderDoctorInfo(); updateAvailableSlots();
}
function renderDoctorInfo() {
  const doc = getDoctor($('fDoctor').value), box = $('docInfo'); box.replaceChildren();
  if (!doc) { box.innerHTML = '<div class="big" style="font-size:3rem">🩺</div><h3>Select a doctor</h3><p class="muted small">Doctor details and consultation fee appear here.</p>'; $('dateHint').textContent = `Bookable within the next ${BOOKING_WINDOW_DAYS} days`; return; }
  box.append(makeImg(doc)); const h = document.createElement('h3'); h.textContent = doc.name; box.append(h);
  const dl = document.createElement('dl'); dl.innerHTML = '<div><dt>Specialization</dt><dd></dd></div><div><dt>Experience</dt><dd></dd></div><div><dt>Qualification</dt><dd></dd></div><div><dt>Consults</dt><dd></dd></div><div><dt>Fee</dt><dd></dd></div>';
  [`${doc.title}`, `${doc.exp} years`, doc.qual, daysText(doc), money.format(doc.fee)].forEach((t, i) => { dl.querySelectorAll('dd')[i].textContent = t; }); box.append(dl);
  $('dateHint').textContent = `${doc.name} consults ${daysText(doc)} · next ${BOOKING_WINDOW_DAYS} days only`;
}
function updateAvailableSlots() {
  const grid = $('slotGrid'), doc = getDoctor($('fDoctor').value), iso = $('fDate').value; grid.replaceChildren(); $('slotErr').textContent = '';
  const msg = t => { const p = document.createElement('p'); p.className = 'slot-msg'; p.textContent = t; grid.append(p); };
  if (!doc || !iso) return msg('Select a doctor and a date to see available time slots.');
  const prob = dateProblem(iso); if (prob) return msg(prob);
  if (!worksOn(doc, iso)) return msg(`${doc.name} does not consult on ${DAY_NAMES[parseISO(iso).getDay()]}s. Please choose another date (${daysText(doc)}).`);
  SLOTS.forEach(([val, label]) => {
    const st = slotStatus(doc, iso, val), b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.textContent = label; b.dataset.time = val;
    b.setAttribute('role', 'radio'); b.disabled = st !== 'available'; b.title = st === 'booked' ? 'Already booked' : st === 'past' ? 'Time has passed' : 'Available';
    const on = state.selectedSlot === val && !b.disabled; b.classList.toggle('sel', on); b.setAttribute('aria-checked', String(on)); grid.append(b);
  });
  if (state.selectedSlot && slotStatus(doc, iso, state.selectedSlot) !== 'available') state.selectedSlot = '';
}

const VALIDATORS = {
  name: v => (/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(v) ? '' : 'Enter your full name (letters only, at least 2 characters).'),
  email: v => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter a valid email address (e.g. name@example.com).'),
  phone: v => (/^[6-9]\d{9}$/.test(v) ? '' : 'Enter a valid 10-digit mobile number starting with 6–9.'),
  age: v => (/^\d{1,3}$/.test(v) && +v >= 1 && +v <= 120 ? '' : 'Enter a valid age between 1 and 120.'),
  gender: v => (v ? '' : 'Please select a gender.'),
  department: v => (v ? '' : 'Please select a department.'),
  doctor: v => (v ? '' : 'Please select a doctor.'),
  date: v => dateProblem(v) || (getDoctor($('fDoctor').value) && !worksOn(getDoctor($('fDoctor').value), v) ? 'The selected doctor does not consult on this day.' : ''),
  reason: v => (v.length >= 5 ? '' : 'Please describe your reason for visit (at least 5 characters).')
};
function setError(el, msg) { const l = el.closest('label'); l.classList.toggle('invalid', !!msg); l.querySelector('.err').textContent = msg; }
function validateAppointmentForm(form) {
  let first = null;
  [...form.elements].filter(el => VALIDATORS[el.name]).forEach(el => {
    const err = VALIDATORS[el.name](el.value.trim()); setError(el, err); if (err && !first) first = el;
  });
  const slotErr = !state.selectedSlot ? 'Please select an available time slot.' : ''; $('slotErr').textContent = slotErr;
  if (slotErr && !first) first = $('slotGrid');
  if (first) { first.scrollIntoView({ block: 'center' }); first.focus && first.focus({ preventScroll: true }); }
  return !first;
}

function generateAppointmentId() {
  let id; const t = toISO(new Date()).replace(/-/g, '');
  do { id = `MC-${t}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`; } while (state.appointments.some(a => a.id === id));
  return id;
}
function bookAppointment(data) {
  const doc = getDoctor(data.doctor);
  if (slotStatus(doc, data.date, data.time) !== 'available') return null; // duplicate / unavailable guard
  const appt = { id: generateAppointmentId(), patient: data.name, email: data.email, phone: data.phone, age: Number(data.age), gender: data.gender, reason: data.reason,
    doctorId: doc.id, department: doc.dept, date: data.date, time: data.time, fee: doc.fee, status: 'booked', createdAt: new Date().toISOString() };
  state.appointments.unshift(appt); saveAppointments(); return appt;
}
function handleBookingSubmit(e) {
  e.preventDefault(); const form = e.target;
  if (!validateAppointmentForm(form)) return showNotification('Please fix the highlighted fields.', 'error');
  const btn = $('bookBtn'), label = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Booking…';
  const data = { name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), phone: form.elements.phone.value.trim(), age: form.elements.age.value.trim(),
    gender: form.elements.gender.value, doctor: form.elements.doctor.value, date: form.elements.date.value, time: state.selectedSlot, reason: form.elements.reason.value.trim() };
  setTimeout(() => { // short simulated processing delay (loading indicator)
    btn.disabled = false; btn.textContent = label;
    const appt = bookAppointment(data);
    if (!appt) { updateAvailableSlots(); return showNotification('Sorry, that slot was just taken. Please choose another.', 'error'); }
    resetBookingForm(); renderAppointments(); renderDoctors(); showReceipt(appt); showNotification('Demo appointment booked');
  }, 600);
}
function resetBookingForm() {
  $('bookingForm').reset(); state.selectedSlot = ''; document.querySelectorAll('#bookingForm label.invalid').forEach(l => l.classList.remove('invalid'));
  document.querySelectorAll('#bookingForm .err').forEach(e => { e.textContent = ''; }); updateDoctorOptions();
}
function startBookingFor(doctorId) {
  const doc = getDoctor(doctorId); if (!doc) return;
  $('fDept').value = doc.dept; updateDoctorOptions(); $('fDoctor').value = doc.id; onDoctorChange();
  $('appointment').scrollIntoView(); setTimeout(() => $('bookingForm').elements.name.focus({ preventScroll: true }), 500);
  showNotification(`${doc.name} selected`, 'info');
}

/* ============ 9. APPOINTMENTS ============ */
function renderAppointments() {
  const box = $('apptList'); box.replaceChildren();
  if (!state.appointments.length) { box.innerHTML = '<div class="card empty"><div class="big">📅</div><h3>No appointments yet</h3><p class="muted">Book a demo appointment and it will appear here.</p><a href="#appointment" class="btn btn-primary btn-sm">Book Appointment</a></div>'; return; }
  state.appointments.forEach(a => {
    const doc = getDoctor(a.doctorId), c = document.createElement('article'); c.className = `card appt ${a.status}`; c.dataset.id = a.id;
    c.innerHTML = `<div><span class="appt-id"></span><span class="badge ${a.status}">${a.status === 'booked' ? 'Booked (Demo)' : 'Cancelled'}</span><h3></h3>
      <div class="appt-meta"><span class="m-dept"></span><span class="m-date"></span><span class="m-time"></span><span class="m-fee"></span></div></div>
      <div class="appt-actions">${a.status === 'booked' ? '<button class="btn btn-outline btn-sm" data-cancel>Cancel</button>' : ''}</div>`;
    c.querySelector('.appt-id').textContent = a.id; c.querySelector('h3').textContent = `${a.patient} → ${doc.name}`;
    c.querySelector('.m-dept').textContent = `🏥 ${a.department}`; c.querySelector('.m-date').textContent = `📅 ${prettyDate(a.date)}`;
    c.querySelector('.m-time').textContent = `🕘 ${slotLabel(a.time)}`; c.querySelector('.m-fee').textContent = `💳 ${money.format(a.fee)}`; box.append(c);
  });
}
function cancelAppointment(id) {
  const a = state.appointments.find(x => x.id === id); if (!a || a.status !== 'booked') return;
  a.status = 'cancelled'; saveAppointments(); renderAppointments(); renderDoctors(); updateAvailableSlots(); // slot is freed automatically
  showNotification(`Appointment ${id} cancelled. The time slot is available again.`, 'info');
}

/* ============ 10. MODAL ============ */
function openModal(view) { ['receiptView', 'confirmView'].forEach(v => { $(v).hidden = v !== view; }); $('modal').hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal() { $('modal').hidden = true; document.body.style.overflow = ''; state.pendingCancel = null; }
function showReceipt(a) {
  const doc = getDoctor(a.doctorId);
  $('rId').textContent = a.id; $('rPatient').textContent = a.patient; $('rDoctor').textContent = doc.name; $('rDept').textContent = a.department;
  $('rDate').textContent = prettyDate(a.date); $('rTime').textContent = slotLabel(a.time); $('rFee').textContent = money.format(a.fee); openModal('receiptView'); $('rClose').focus();
}
function askCancel(id) {
  const a = state.appointments.find(x => x.id === id); if (!a) return;
  $('cText').textContent = `Cancel ${a.id} with ${getDoctor(a.doctorId).name} on ${prettyDate(a.date)} at ${slotLabel(a.time)}?`; state.pendingCancel = id; openModal('confirmView'); $('cNo').focus();
}

/* ============ 11. NAV, THEME, CONTACT, EVENTS ============ */
function applyTheme(t) { document.documentElement.dataset.theme = t; $('themeBtn').textContent = t === 'dark' ? '☀️' : '🌙'; }
function toggleTheme() { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; applyTheme(t); try { localStorage.setItem(KEYS.theme, t); } catch { /* ignore */ } }
function updateActiveLink() {
  const secs = ['home', 'about', 'doctors', 'services', 'contact'].map(id => $(id)).filter(Boolean), y = window.scrollY + 120; let cur = 'home';
  secs.forEach(s => { if (s.offsetTop <= y) cur = s.id; });
  if ($('appointment').offsetTop <= y && $('contact').offsetTop > y) cur = '';
  document.querySelectorAll('.nav-links a[data-sec]').forEach(a => a.classList.toggle('active', a.dataset.sec === cur));
  $('toTop').hidden = window.scrollY < 500;
}
function handleContact(e) {
  e.preventDefault(); const f = e.target, rules = { cname: v => (v.length >= 2 ? '' : 'Please enter your name.'), cemail: VALIDATORS.email, cmsg: v => (v.length >= 10 ? '' : 'Message must be at least 10 characters.') };
  let ok = true; [...f.elements].filter(el => rules[el.name]).forEach(el => { const err = rules[el.name](el.value.trim()); setError(el, err); if (err) ok = false; });
  $('contactOk').hidden = true; if (!ok) return showNotification('Please complete the contact form correctly.', 'error');
  f.reset(); $('contactOk').hidden = false; showNotification('Message recorded (demo)'); 
}
function bindEvents() {
  $('serviceGrid').addEventListener('click', e => { const b = e.target.closest('[data-dept]'); if (b) { setDeptFilter(b.dataset.dept); $('doctors').scrollIntoView(); } });
  $('doctorGrid').addEventListener('click', e => { const b = e.target.closest('[data-book]'); if (b) startBookingFor(b.dataset.book); });
  $('docSearch').addEventListener('input', e => { state.filters.search = e.target.value; renderDoctors(); });
  $('docDept').addEventListener('change', e => { state.filters.dept = e.target.value; renderDoctors(); });
  $('docSort').addEventListener('change', e => { state.filters.sort = e.target.value; renderDoctors(); });
  $('docReset').addEventListener('click', resetDoctorFilters);
  $('fDept').addEventListener('change', updateDoctorOptions);
  $('fDoctor').addEventListener('change', onDoctorChange);
  $('fDate').addEventListener('change', () => { state.selectedSlot = ''; setError($('fDate'), VALIDATORS.date($('fDate').value)); updateAvailableSlots(); });
  $('slotGrid').addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b || b.disabled) return; state.selectedSlot = b.dataset.time; $('slotErr').textContent = ''; updateAvailableSlots(); });
  $('bookingForm').addEventListener('submit', handleBookingSubmit);
  $('bookingForm').addEventListener('focusout', e => { const el = e.target; if (VALIDATORS[el.name] && el.name !== 'date' && el.closest('label') && el.value !== '') setError(el, VALIDATORS[el.name](el.value.trim())); });
  $('formReset').addEventListener('click', () => { resetBookingForm(); showNotification('Form cleared', 'info'); });
  $('apptList').addEventListener('click', e => { if (e.target.closest('[data-cancel]')) askCancel(e.target.closest('.appt').dataset.id); });
  $('cYes').addEventListener('click', () => { const id = state.pendingCancel; closeModal(); if (id) cancelAppointment(id); });
  $('cNo').addEventListener('click', closeModal); $('modalClose').addEventListener('click', closeModal); $('rClose').addEventListener('click', closeModal);
  $('printBtn').addEventListener('click', () => window.print());
  $('modal').addEventListener('mousedown', e => { if (e.target === $('modal')) closeModal(); });
  $('contactForm').addEventListener('submit', handleContact);
  $('themeBtn').addEventListener('click', toggleTheme);
  const nav = $('navLinks'), menu = $('menuBtn'), setMenu = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', String(o)); menu.textContent = o ? '✕' : '☰'; };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open'))); nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').hidden) closeModal(); setMenu(false); } });
  window.addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); });
  window.addEventListener('scroll', updateActiveLink, { passive: true }); $('toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ============ 12. INIT ============ */
function init() {
  let saved = null; try { saved = localStorage.getItem(KEYS.theme); } catch { /* ignore */ }
  applyTheme(saved || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  loadAppointments();
  fillSelect($('docDept'), DEPARTMENTS.map(d => [d.name, d.name]), 'All Specializations'); $('docDept').options[0].value = 'All';
  fillSelect($('fDept'), DEPARTMENTS.map(d => [d.name, d.name]), 'Select department');
  $('fDate').min = minDate(); $('fDate').max = maxDate();
  renderServices(); updateDoctorOptions(); renderAppointments(); bindEvents(); updateActiveLink();
  $('doctorGrid').innerHTML = '<div class="skeleton"></div>'.repeat(4); setTimeout(renderDoctors, 450); // loading state
}
document.addEventListener('DOMContentLoaded', init);
