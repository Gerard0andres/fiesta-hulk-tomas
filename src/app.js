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

function sayCoverGreeting() {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  const greeting = new SpeechSynthesisUtterance('¡Atención, superhéroes!');
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find(item => item.lang.toLowerCase() === 'es-cl') ||
    voices.find(item => item.lang.toLowerCase().startsWith('es'));
  if (voice) greeting.voice = voice;
  greeting.lang = voice?.lang || 'es-CL';
  greeting.rate = .93;
  window.speechSynthesis.speak(greeting);
}

function closeWallIntro() {
  cover.classList.remove('intro-ready', 'wall-breaking');
  document.body.classList.remove('intro-locked');
  wallIntro.hidden = true;
  cover.querySelector('.scroll').focus({preventScroll:true});
}

wallIntro.hidden = false;
cover.classList.add('intro-ready');
document.body.classList.add('intro-locked');
wallIntro.querySelector('.wall-open').addEventListener('click', () => {
  if (motionPreference.matches) {
    closeWallIntro();
    sayCoverGreeting();
    return;
  }
  wallControls.hidden = true;
  cover.classList.remove('intro-ready');
  cover.classList.add('wall-breaking');
  playWallImpact();
  sayCoverGreeting();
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
  const obstacles = Object.fromEntries(['wall', 'car', 'gap', 'robot'].map(
    kind => [kind, stage.querySelector('.run-' + kind)]));
  const burst = stage.querySelector('.run-burst');
  const levelText = game.querySelector('.run-level');
  const score = game.querySelector('.run-score strong');
  const target = game.querySelector('.run-help');
  const feedback = game.querySelector('.run-feedback');
  const start = game.querySelector('.run-start');
  const controls = game.querySelector('.run-controls');
  const expand = game.querySelector('.run-expand');
  const dialog = document.querySelector('.run-dialog');
  const home = document.createComment('Lugar del minijuego');
  game.before(home);

  const actionNames = {jump:'Saltar', smash:'Aplastar', power:'Poder Hulk'};
  const actions = {jump:'¡SALTA!', smash:'¡BOOM!', power:'¡CRASH!'};
  const wall = {name:'Muro', kind:'wall', moves:['power'], cleared:'¡Muro roto!'};
  const car = {name:'Auto de juguete', kind:'car', moves:['power'], cleared:'¡Auto lanzado!'};
  const gap = {name:'Grieta', kind:'gap', moves:['jump'], cleared:'¡Grieta superada!'};
  const drone = {name:'Dron Chispa', kind:'robot', skin:'drone', moves:['power'], cleared:'¡Dron desactivado!'};
  const shield = {name:'Robot Escudo', kind:'robot', skin:'shield', moves:['smash', 'power'], cleared:'¡Robot Escudo vencido!'};
  const boss = {name:'Titán de Acero', kind:'robot', skin:'boss', moves:['jump', 'smash', 'power'], cleared:'¡Titán de Acero vencido!'};
  const levels = [
    {name:'Ciudad Hulk', speed:28, targets:[wall, gap, car]},
    {name:'Laboratorio Chispa', speed:35, targets:[gap, drone, wall]},
    {name:'Fábrica Escudo', speed:42, targets:[car, gap, shield]},
    {name:'Torre del Titán', speed:49, targets:[wall, drone, boss]}
  ];
  let levelIndex = 0;
  let targetIndex = 0;
  let moveIndex = 0;
  let phase = 'idle';
  let x = 76;
  let visible = !('IntersectionObserver' in window);
  let previousTime;
  let hitTime = 0;
  let frame = 0;
  let inlineScroll = 0;

  function showOpponent() {
    const level = levels[levelIndex];
    const opponent = level.targets[targetIndex];
    stage.dataset.level = String(levelIndex + 1);
    stage.dataset.skin = opponent.skin || '';
    stage.style.setProperty('--obstacle-x', x + '%');
    for (const [kind, element] of Object.entries(obstacles)) element.hidden = kind !== opponent.kind;
    levelText.textContent = 'Nivel ' + (levelIndex + 1) + ' · ' + level.name;
    score.textContent = targetIndex + ' / ' + level.targets.length;
    const action = opponent.moves[moveIndex];
    controls.dataset.next = action;
    const defense = opponent.moves.length > 1 ? ' (' + (moveIndex + 1) + '/' + opponent.moves.length + ')' : '';
    target.textContent = opponent.name + defense + ' · ' + actionNames[action];
  }

  function finishImpact() {
    burst.hidden = true;
    stage.classList.remove('is-hitting');
    delete stage.dataset.action;
    const level = levels[levelIndex];
    const opponent = level.targets[targetIndex];
    if (moveIndex + 1 < opponent.moves.length) {
      moveIndex++;
      phase = 'running';
      x = 65;
      showOpponent();
      return;
    }
    moveIndex = 0;
    targetIndex++;
    score.textContent = targetIndex + ' / ' + level.targets.length;
    if (targetIndex < level.targets.length) {
      phase = 'running';
      x = motionPreference.matches ? 72 : 94;
      showOpponent();
      return;
    }
    const finished = levelIndex === levels.length - 1;
    phase = finished ? 'finished' : 'between';
    for (const element of Object.values(obstacles)) element.hidden = true;
    controls.hidden = true;
    start.hidden = false;
    start.textContent = finished ? 'Volver a jugar' : 'Siguiente nivel';
    target.textContent = finished ? '¡Misión cumplida! Tomás salvó la ciudad.' : '¡Nivel superado!';
    feedback.textContent = finished ? 'Completaste los cuatro niveles.' : 'A continuación · ' + levels[levelIndex + 1].name;
    if (game.contains(document.activeElement) || document.activeElement === document.body) {
      start.focus({preventScroll:true});
    }
  }

  function hitOpponent() {
    const opponent = levels[levelIndex].targets[targetIndex];
    phase = 'hitting';
    hitTime = 0;
    stage.classList.remove('is-charged');
    stage.classList.add('is-hitting');
    burst.textContent = actions[opponent.moves[moveIndex]];
    burst.hidden = false;
    feedback.textContent = moveIndex + 1 < opponent.moves.length ? '¡Funcionó! Prepárate para su siguiente ataque.' : opponent.cleared;
    if (motionPreference.matches) finishImpact();
  }

  function step(now) {
    frame = 0;
    const elapsed = Math.min(50, now - (previousTime ?? now)) / 1000;
    previousTime = now;
    if (phase === 'hitting') {
      hitTime += elapsed;
      if (hitTime >= .59) finishImpact();
    } else {
      const contact = stage.clientWidth < 440 ? 41 : 34;
      const charged = phase === 'charged';
      x -= elapsed * (charged ? 150 : levels[levelIndex].speed);
      if (charged && x <= contact) {
        x = contact;
        hitOpponent();
      } else if (x < -30) {
        x = 103;
      }
      stage.style.setProperty('--obstacle-x', x + '%');
    }
    updateAnimation();
  }

  function updateAnimation() {
    const playing = ['running', 'charged', 'hitting'].includes(phase);
    const moving = playing && (visible || dialog.open) && !document.hidden && !motionPreference.matches;
    stage.classList.toggle('is-moving', moving);
    if (moving && !frame) frame = requestAnimationFrame(step);
    if (!moving) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
    }
  }

  start.addEventListener('click', () => {
    levelIndex = phase === 'between' ? levelIndex + 1 : 0;
    targetIndex = moveIndex = 0;
    x = motionPreference.matches ? 72 : 91;
    phase = 'running';
    start.hidden = true;
    controls.hidden = false;
    feedback.textContent = 'Usa el control indicado para superar el obstáculo.';
    showOpponent();
    controls.querySelector('[data-action="jump"]').focus({preventScroll:true});
    updateAnimation();
  });

  controls.addEventListener('click', event => {
    const control = event.target.closest('button[data-action]');
    if (!control || phase !== 'running') return;
    const action = control.dataset.action;
    const expected = levels[levelIndex].targets[targetIndex].moves[moveIndex];
    if (action !== expected) {
      feedback.textContent = 'Prueba con «' + actionNames[expected] + '».';
      return;
    }
    stage.dataset.action = action;
    if (motionPreference.matches) {
      hitOpponent();
    } else {
      phase = 'charged';
      if (x < 30) x = 80;
      stage.classList.add('is-charged');
    }
    updateAnimation();
  });

  expand.hidden = typeof dialog.showModal !== 'function';
  expand.addEventListener('click', () => {
    if (dialog.open) {
      dialog.close();
      return;
    }
    inlineScroll = window.scrollY;
    dialog.append(game);
    dialog.showModal();
    document.documentElement.classList.add('game-expanded');
    expand.textContent = 'Cerrar pantalla';
    expand.setAttribute('aria-expanded', 'true');
    expand.focus({preventScroll:true});
    updateAnimation();
  });
  dialog.addEventListener('close', () => {
    home.after(game);
    document.documentElement.classList.remove('game-expanded');
    expand.textContent = 'Ampliar pantalla';
    expand.setAttribute('aria-expanded', 'false');
    window.scrollTo({top:inlineScroll, behavior:'instant'});
    expand.focus({preventScroll:true});
    updateAnimation();
  });

  stage.querySelector('img').src = document.querySelector('.birthday-jump').getAttribute('src');
  showOpponent();
  target.textContent = 'Supera cuatro niveles y enfrenta al jefe final.';
  game.hidden = false;
  document.addEventListener('visibilitychange', updateAnimation);
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) {
      if (phase === 'hitting') finishImpact();
      if (phase === 'charged') hitOpponent();
      if (phase === 'running') {
        x = 72;
        showOpponent();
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
