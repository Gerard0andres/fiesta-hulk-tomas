const eventData = JSON.parse(document.querySelector('#event-data').textContent);
const visibleDate = new Date(eventData.date + 'T12:00:00Z');
const dateFormatter = options => new Intl.DateTimeFormat('es-CL', {...options, timeZone: 'UTC'});
const countdownTarget = Date.parse(eventData.startsAt);
const units = ['days', 'hours', 'minutes', 'seconds'].map(id => document.getElementById(id));
const countNote = document.querySelector('#count-note');

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((countdownTarget - Date.now()) / 1000));
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60, remaining % 60];
  units.forEach((unit, index) => {
    const value = String(values[index]).padStart(2, '0');
    if (unit.textContent !== value) unit.textContent = value;
  });
  if (!remaining) countNote.textContent = Date.now() >= Date.parse(eventData.dayAfter)
    ? '¡Gracias por celebrar con nosotros!' : '¡Hoy celebramos a Tomás!';
}
if (eventData.start_time) countNote.textContent = 'Cuenta regresiva al inicio de la fiesta.';
updateCountdown();
setInterval(updateCountdown, 1000);

const dateLabel = document.querySelector('#date-label');
dateLabel.dateTime = eventData.date;
dateLabel.textContent = dateFormatter({weekday: 'long', day: 'numeric', month: 'long'}).format(visibleDate);
document.querySelector('#month-label').textContent =
  dateFormatter({month: 'long', year: 'numeric'}).format(visibleDate);

const grid = document.querySelector('#calendar-days');
const year = visibleDate.getUTCFullYear();
const month = visibleDate.getUTCMonth();
const eventDay = visibleDate.getUTCDate();
const firstDay = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
const rows = Math.ceil((firstDay + lastDay) / 7);
for (let row = 0; row < rows; row++) {
  const line = grid.insertRow();
  for (let column = 0; column < 7; column++) {
    const cell = line.insertCell();
    const day = row * 7 + column - firstDay + 1;
    if (day < 1 || day > lastDay) continue;
    cell.textContent = day;
    if (day === eventDay) {
      cell.setAttribute('aria-current', 'date');
      cell.setAttribute('aria-label', day + ', día de la fiesta');
    }
  }
}

if (eventData.start_time) {
  const end = eventData.end_time ? ' a ' + eventData.end_time : '';
  document.querySelector('#party-hours').textContent = eventData.start_time + end;
}
if (eventData.address) document.querySelector('#address').textContent = eventData.address;
if (eventData.height_cm) document.querySelector('#height').textContent = eventData.height_cm + ' cm';
if (eventData.shoe_size) document.querySelector('#shoe-size').textContent = eventData.shoe_size;

const dateKey = value => value.replaceAll('-', '');
const instantKey = value => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeField = value => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
document.querySelector('#save-calendar').addEventListener('click', () => {
  const fields = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitacion Tomas Ignacio//ES',
    'BEGIN:VEVENT', 'UID:cumple-tomas-ignacio-' + dateKey(eventData.date) + '@invitacion.local',
    'DTSTAMP:' + instantKey(new Date()), 'SUMMARY:Cumpleaños de Tomás Ignacio'
  ];
  if (eventData.start_time) {
    fields.push('DTSTART:' + instantKey(eventData.startsAt));
    if (eventData.endsAt) fields.push('DTEND:' + instantKey(eventData.endsAt));
  } else {
    fields.push('DTSTART;VALUE=DATE:' + dateKey(eventData.date),
      'DTEND;VALUE=DATE:' + dateKey(eventData.nextDate), 'TRANSP:TRANSPARENT');
  }
  const description = ['Tomás Ignacio cumple 4 años.'];
  if (!eventData.start_time) description.push('Horario por definir.');
  if (!eventData.address) description.push('Dirección por definir.');
  else fields.push('LOCATION:' + escapeField(eventData.address));
  fields.push('DESCRIPTION:' + escapeField(description.join(' ')), 'END:VEVENT', 'END:VCALENDAR', '');
  const url = URL.createObjectURL(new Blob([fields.join('\r\n')], {type: 'text/calendar;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cumpleanos-tomas-ignacio.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const mapLink = document.querySelector('#map-link');
const mapUrl = eventData.maps_url || (eventData.address
  ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(eventData.address)
  : '');
if (mapUrl) {
  mapLink.href = mapUrl;
  mapLink.hidden = false;
  document.querySelector('#map-placeholder p').textContent = eventData.address || 'Lugar de la fiesta';
  document.querySelector('#map-note').hidden = true;
}

const giftList = document.querySelector('#gift-list');
eventData.gifts.forEach(name => {
  const item = document.createElement('li');
  const icon = document.createElement('i');
  icon.className = 'spark';
  icon.setAttribute('aria-hidden', 'true');
  item.append(icon, name);
  giftList.append(item);
});

const preview = document.querySelector('#rsvp-preview');
const companions = document.querySelector('#companions');
preview.addEventListener('change', () => {
  const declining = preview.querySelector('[name="attendance"]:checked')?.value === 'no';
  companions.disabled = declining;
  if (declining) companions.value = '0';
});
preview.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelector('#rsvp-feedback').textContent =
    'La vista de prueba funciona. El envío estará disponible cuando se conecte con Google Drive.';
});
if (eventData.google_form_url) {
  const formURL = new URL(eventData.google_form_url);
  const form = document.querySelector('#google-form');
  document.querySelector('#google-form-link').href = formURL.href;
  formURL.searchParams.set('embedded', 'true');
  form.src = formURL.href;
  preview.hidden = true;
  document.querySelector('#rsvp-note').hidden = true;
  document.querySelector('#live-rsvp').hidden = false;
}

const soundtrack = document.querySelector('#soundtrack-audio');
const musicButton = document.querySelector('#soundtrack-toggle');
const musicLabel = musicButton.querySelector('span');
const musicStatus = document.querySelector('#soundtrack-status');

function updateMusicButton() {
  musicLabel.textContent = soundtrack.paused ? 'Reproducir música' : 'Pausar música';
}

function showMusicError() {
  musicStatus.textContent = 'No se pudo reproducir el audio. Toca el botón para volver a intentar.';
  updateMusicButton();
}

musicButton.addEventListener('click', async () => {
  musicStatus.textContent = '';
  if (!soundtrack.paused) {
    soundtrack.pause();
    return;
  }
  try {
    await soundtrack.play();
  } catch (error) {
    if (error.name !== 'AbortError') showMusicError();
  }
});
soundtrack.addEventListener('play', updateMusicButton);
soundtrack.addEventListener('pause', updateMusicButton);
soundtrack.addEventListener('error', showMusicError);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(({target}) => {
      target.classList.add('was-shown');
      observer.unobserve(target);
    });
  }, {threshold: .16});
  document.querySelectorAll('.reveal').forEach(section => observer.observe(section));
}
