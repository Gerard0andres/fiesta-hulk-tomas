const eventData = JSON.parse(document.querySelector('#event-data').textContent);
const visibleDate = new Date(eventData.date + 'T12:00:00Z');
const dateFormatter = options => new Intl.DateTimeFormat('es-CL', {...options, timeZone: 'UTC'});
const countdownTarget = Date.parse(eventData.startsAt);
const units = ['days', 'hours', 'minutes', 'seconds'].map(id => document.getElementById(id));
const countNote = document.querySelector('#count-note');
const countdownScene = document.querySelector('#cuenta');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((countdownTarget - Date.now()) / 1000));
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60, remaining % 60];
  units.forEach((unit, index) => {
    const value = String(values[index]).padStart(2, '0');
    if (unit.textContent === value) return;
    unit.textContent = value;
    if (countdownScene.classList.contains('is-visible') && !motionPreference.matches && unit.animate) {
      unit.animate([
        {transform:'translateY(5px) scale(.93)', opacity:.58},
        {transform:'translateY(0) scale(1)', opacity:1}
      ], {duration:250, easing:'ease-out'});
    }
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
  musicButton.classList.toggle('is-playing', !soundtrack.paused);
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

function celebrateFarewell(container) {
  if (motionPreference.matches) return;
  const colors = ['#d6fa69', '#b38bf7', '#fff2cf', '#9be562'];
  const pieces = document.createDocumentFragment();
  for (let index = 0; index < 24; index++) {
    const piece = document.createElement('i');
    const angle = index * 2.4;
    piece.style.setProperty('--x', (Math.cos(angle) * (28 + index % 9 * 3)) + 'vw');
    piece.style.setProperty('--y', (Math.sin(angle) * 155 - 58) + 'px');
    piece.style.setProperty('--spin', (index % 2 ? 1 : -1) * (115 + index * 19) + 'deg');
    piece.style.setProperty('--delay', (index % 4 * 32) + 'ms');
    piece.style.backgroundColor = colors[index % colors.length];
    piece.addEventListener('animationend', () => piece.remove(), {once:true});
    pieces.append(piece);
  }
  container.append(pieces);
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting, intersectionRatio} of entries) {
      target.classList.toggle('is-visible', isIntersecting);
      const isFinale = target.classList.contains('finale');
      if (intersectionRatio < (isFinale ? .42 : .19) || target.classList.contains('has-entered')) continue;
      target.classList.add('has-entered');
      if (isFinale) celebrateFarewell(target.querySelector('.confetti'));
      if (target !== countdownScene) observer.unobserve(target);
    }
  }, {threshold:[.19,.42]});
  document.querySelectorAll('.scene').forEach(section => observer.observe(section));
}

const cover = document.querySelector('#inicio');
const coverMotionToggle = cover.querySelector('.cover-motion-toggle');
let letterIndex = 0;
cover.querySelectorAll('.cover-word').forEach(word => {
  const phrase = word.textContent;
  const spoken = document.createElement('span');
  spoken.className = 'cover-spoken';
  spoken.textContent = phrase;
  const line = document.createElement('span');
  line.setAttribute('aria-hidden', 'true');
  for (const glyph of phrase) {
    const letter = document.createElement('span');
    letter.className = 'cover-letter';
    letter.textContent = glyph;
    letter.style.setProperty('--letter-delay', (letterIndex++ * 58) + 'ms');
    line.append(letter);
  }
  word.replaceChildren(spoken, line);
});
cover.classList.add('has-motion');
coverMotionToggle.hidden = false;
coverMotionToggle.addEventListener('click', () => {
  const paused = cover.classList.toggle('motion-paused');
  coverMotionToggle.textContent = paused ? 'Reanudar animación' : 'Pausar animación';
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    cover.classList.toggle('cover-offscreen', !entry.isIntersecting);
  }).observe(cover);
}

const wallIntro = cover.querySelector('.wall-intro');
const wallControls = wallIntro.querySelector('.wall-controls');
const coverPortrait = cover.querySelector('.cover-frame');
const invitation = cover.closest('main');
let portraitShake;

coverPortrait.addEventListener('click', () => {
  navigator.vibrate?.([75, 45, 115]);
  if (motionPreference.matches || !invitation.animate) return;
  portraitShake?.cancel();
  portraitShake = invitation.animate([
    {transform:'none'},
    {transform:'translate(-8px, 3px)', offset:.13},
    {transform:'translate(7px, -4px)', offset:.26},
    {transform:'translate(-6px, 2px)', offset:.39},
    {transform:'translate(5px, 2px)', offset:.54},
    {transform:'translate(-3px, -1px)', offset:.72},
    {transform:'translate(2px, 1px)', offset:.87},
    {transform:'none'}
  ], {duration:460, easing:'ease-out'});
});

function playWallImpact() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    const context = new AudioEngine();
    const duration = .41;
    const buffer = context.createBuffer(1, Math.floor(duration * context.sampleRate), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / context.sampleRate;
      const hit = Math.sin(2 * Math.PI * (84 * t - 55 * t * t));
      samples[i] = ((Math.random() * 2 - 1) * .25 + hit * .56) * Math.exp(-t * 13);
    }
    const effect = context.createBufferSource();
    effect.buffer = buffer;
    effect.connect(context.destination);
    effect.onended = () => context.close();
    context.resume().then(() => effect.start(context.currentTime + .22)).catch(() => context.close());
  } catch {
    // The visual transition still runs if sound is unavailable.
  }
}

function closeWallIntro() {
  cover.classList.remove('intro-ready', 'wall-breaking');
  document.body.classList.remove('intro-locked');
  wallIntro.hidden = true;
  coverPortrait.disabled = false;
  cover.querySelector('.scroll').focus({preventScroll:true});
}

wallIntro.hidden = false;
cover.classList.add('intro-ready');
document.body.classList.add('intro-locked');
wallIntro.querySelector('.wall-open').addEventListener('click', () => {
  if (motionPreference.matches) {
    closeWallIntro();
    return;
  }
  wallControls.hidden = true;
  cover.classList.remove('intro-ready');
  cover.classList.add('wall-breaking');
  playWallImpact();
  setTimeout(closeWallIntro, 1210);
}, {once:true});

const hulkSticker = document.querySelector('.hulk-sticker');
const cityArt = hulkSticker.closest('.city-art');
let hulkCalmTimer;
hulkSticker.addEventListener('click', () => {
  clearTimeout(hulkCalmTimer);
  if (cityArt.classList.contains('hulk-angry')) {
    cityArt.classList.remove('hulk-angry');
    // Commit the reset so repeated taps replay the animation.
    cityArt.getBoundingClientRect();
  }
  cityArt.classList.add('hulk-angry');
  navigator.vibrate?.([95, 55, 145]);
  hulkCalmTimer = setTimeout(() => cityArt.classList.remove('hulk-angry'), 1100);
});

const scrollProgress = document.querySelector('.scroll-progress');
let progressFrame = 0;
function updateScrollProgress() {
  const available = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = available > 0 ? Math.min(1, Math.max(0, window.scrollY / available)) : 0;
  scrollProgress.style.transform = 'scaleX(' + fraction + ')';
  progressFrame = 0;
}
function queueScrollProgress() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateScrollProgress);
}
window.addEventListener('scroll', queueScrollProgress, {passive:true});
window.addEventListener('resize', queueScrollProgress);
window.addEventListener('load', queueScrollProgress, {once:true});
queueScrollProgress();

function setupHulkRun() {
  const game = document.querySelector('.hulk-run');
  const stage = game.querySelector('.run-stage');
  const wall = stage.querySelector('.run-wall');
  const car = stage.querySelector('.run-car');
  const burst = stage.querySelector('.run-burst');
  const score = game.querySelector('.run-score strong');
  const feedback = game.querySelector('.run-feedback');
  const button = game.querySelector('.run-button');
  const label = button.querySelector('span');
  const goal = 4;
  let hits = 0;
  let phase = 'idle';
  let x = 92;
  let visible = !('IntersectionObserver' in window);
  let previousTime;
  let hitTime = 0;
  let frame = 0;

  function showObstacle() {
    stage.style.setProperty('--obstacle-x', x + '%');
    wall.hidden = hits % 2 !== 0;
    car.hidden = !wall.hidden;
  }

  function finishImpact() {
    burst.hidden = true;
    stage.classList.remove('is-hitting');
    if (hits === goal) {
      phase = 'finished';
      stage.classList.remove('is-moving');
      wall.hidden = car.hidden = true;
      feedback.textContent = '¡Misión cumplida! Superaste los cuatro obstáculos.';
      label.textContent = 'Volver a jugar';
      return;
    }
    phase = 'running';
    x = motionPreference.matches ? 70 : 103;
    showObstacle();
  }

  function hitObstacle() {
    phase = 'hitting';
    hitTime = 0;
    hits++;
    score.textContent = hits + ' / ' + goal;
    stage.classList.remove('is-charged');
    stage.classList.add('is-hitting');
    burst.textContent = car.hidden ? '¡CRASH!' : '¡ZAS!';
    burst.hidden = false;
    const obstacle = car.hidden ? '¡Muro roto!' : '¡Auto lanzado!';
    feedback.textContent = obstacle + ' ' + hits + ' de ' + goal + ' obstáculos superados.';
    if (motionPreference.matches) finishImpact();
  }

  function step(now) {
    frame = 0;
    const elapsed = Math.min(50, now - (previousTime ?? now)) / 1000;
    previousTime = now;
    if (phase === 'hitting') {
      hitTime += elapsed;
      if (hitTime >= .52) finishImpact();
    } else {
      const contact = stage.clientWidth < 440 ? 39 : 33;
      const charged = phase === 'charged';
      x -= elapsed * (charged ? 150 : 29);
      if (charged && x <= contact) {
        x = contact;
        hitObstacle();
      } else if (x < -30) {
        x = 103;
      }
      stage.style.setProperty('--obstacle-x', x + '%');
    }
    updateAnimation();
  }

  function updateAnimation() {
    const playing = !['idle', 'finished'].includes(phase);
    const moving = playing && visible && !document.hidden && !motionPreference.matches;
    stage.classList.toggle('is-moving', moving);
    if (moving && !frame) frame = requestAnimationFrame(step);
    if (!moving) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
    }
  }

  button.addEventListener('click', () => {
    if (phase === 'idle' || phase === 'finished') {
      hits = 0;
      x = motionPreference.matches ? 70 : 92;
      phase = 'running';
      score.textContent = '0 / ' + goal;
      feedback.textContent = '¡Tomás está listo! Activa su poder.';
      label.textContent = '¡Poder Hulk!';
      showObstacle();
    } else if (phase === 'running') {
      if (motionPreference.matches) {
        hitObstacle();
      } else {
        phase = 'charged';
        if (x < 30) x = 80;
        stage.classList.add('is-charged');
      }
    }
    updateAnimation();
  });

  stage.querySelector('img').src = document.querySelector('.birthday-jump').getAttribute('src');
  showObstacle();
  game.hidden = false;
  document.addEventListener('visibilitychange', updateAnimation);
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      if (phase === 'hitting') finishImpact();
      if (phase === 'charged') hitObstacle();
      if (phase === 'running') {
        x = 70;
        showObstacle();
      }
    }
    updateAnimation();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    }).observe(stage);
  }
}

setupHulkRun();
