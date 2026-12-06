const tg = window.Telegram?.WebApp;

// Expand Telegram Mini App on iOS/Android; leave desktop sizing to Telegram.
if (tg) {
  tg.ready();

  const isMobileTelegram = ['ios', 'android'].includes(String(tg.platform || '').toLowerCase())
    || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const requestAppFullscreen = () => {
    if (!isMobileTelegram) return;
    try {
      if (typeof tg.requestFullscreen === 'function' && tg.isFullscreen !== true) {
        const result = tg.requestFullscreen();
        if (result && typeof result.catch === 'function') result.catch(() => {
          try { tg.expand?.(); } catch (_) {}
        });
      } else if (typeof tg.expand === 'function') {
        tg.expand();
      }
    } catch (_) {
      try { tg.expand?.(); } catch (__) {}
    }
  };

  // First request on launch, then retry once from a user gesture if Telegram
  // deferred the fullscreen transition until interaction.
  requestAppFullscreen();
  const retryFullscreen = () => {
    if (tg.isFullscreen !== true) requestAppFullscreen();
    if (tg.isFullscreen === true) {
      window.removeEventListener('pointerdown', retryFullscreen, true);
      window.removeEventListener('touchstart', retryFullscreen, true);
    }
  };
  window.addEventListener('pointerdown', retryFullscreen, true);
  window.addEventListener('touchstart', retryFullscreen, { capture: true, passive: true });

  try {
    if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
  } catch (e) {}
  if (tg.setHeaderColor) tg.setHeaderColor('#12141a');
  if (tg.BackButton) {
    tg.BackButton.show();
    tg.BackButton.onClick(() => {
      const active = document.querySelector('.page.active');
      if (active && active.id !== 'page-cases') switchPage('cases');
      else if (tg.close) tg.close();
    });
  }
}

// Keep Telegram's native top controls clear of the app profile header.
(function initTelegramViewportLayout() {
  const root = document.documentElement;
  const syncInsets = () => {
    const safeTop = Number(tg?.safeAreaInset?.top) || 0;
    const contentTop = Number(tg?.contentSafeAreaInset?.top) || 0;
    const safeBottom = Number(tg?.safeAreaInset?.bottom) || 0;
    const contentBottom = Number(tg?.contentSafeAreaInset?.bottom) || 0;
    root.style.setProperty('--shiro-safe-top', Math.max(safeTop, contentTop) + 'px');
    root.style.setProperty('--shiro-safe-bottom', Math.max(safeBottom, contentBottom) + 'px');
    root.classList.toggle('shiro-tg-fullscreen', tg?.isFullscreen === true);
  };
  syncInsets();
  try {
    tg?.onEvent?.('safeAreaChanged', syncInsets);
    tg?.onEvent?.('contentSafeAreaChanged', syncInsets);
    tg?.onEvent?.('viewportChanged', syncInsets);
    tg?.onEvent?.('fullscreenChanged', syncInsets);
  } catch (e) {}
  window.addEventListener('orientationchange', () => requestAnimationFrame(syncInsets), { passive: true });
})();

let vibrationEnabled = true;
try { vibrationEnabled = localStorage.getItem('shiro_vibration') !== 'off'; } catch(e) {}
function syncVibrationToggle() {
  const toggle = document.getElementById('vibrationToggle');
  if (toggle) toggle.checked = vibrationEnabled;
}
function toggleVibration() {
  vibrationEnabled = !!document.getElementById('vibrationToggle')?.checked;
  try { localStorage.setItem('shiro_vibration', vibrationEnabled ? 'on' : 'off'); } catch(e) {}
}
let profileReturnPage = 'cases';
function openInventoryFromAvatar() {
  const activePage = document.querySelector('.page.active');
  const currentPage = activePage?.id?.replace(/^page-/, '') || 'cases';
  if (currentPage === 'inventory') {
    const returnPage = profileReturnPage && profileReturnPage !== 'inventory' ? profileReturnPage : 'cases';
    switchPage(returnPage);
    return;
  }
  profileReturnPage = currentPage;
  switchPage('inventory');
}
let appTheme = 'dark';
function setAppTheme(theme) {
  appTheme = 'dark';
  document.documentElement.classList.add('theme-dark');
  document.documentElement.style.colorScheme = 'dark';
  document.body.classList.add('theme-dark');
  try { localStorage.setItem('shiro_theme', appTheme); } catch(e) {}
  const toggle = document.getElementById('themeToggleBtn');
  const icon = document.getElementById('themeToggleIcon');
  if (icon) icon.textContent = appTheme === 'dark' ? '☀️' : '🌙';
  if (toggle) {
    toggle.setAttribute('aria-label', appTheme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    toggle.setAttribute('aria-pressed', appTheme === 'dark' ? 'true' : 'false');
  }
  try {
    if (tg?.setHeaderColor) tg.setHeaderColor(appTheme === 'dark' ? '#080c14' : '#38558f');
    if (tg?.setBackgroundColor) tg.setBackgroundColor(appTheme === 'dark' ? '#080c14' : '#514b91');
  } catch(e) {}
}
function toggleAppTheme() {
  setAppTheme('dark');
}
function haptic(type) {
  if (!vibrationEnabled || !tg?.HapticFeedback) return;
  try {
    if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
    else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
    else tg.HapticFeedback.impactOccurred('light');
  } catch(e) {}
}

// Upgrade Lab sound is enabled by default on every device; do not inherit stale per-device mute state.
let soundEnabled = true;
let audioContext = null;
let rouletteSoundFrame = 0;
let lastRouletteTickAt = 0;
function playRouletteTick() {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioContext = audioContext || new Ctx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime;

    // Short, rounded key-click: a muted low tap with a tiny dry upper click.
    const body = audioContext.createOscillator();
    const bodyGain = audioContext.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(205, now);
    body.frequency.exponentialRampToValueAtTime(125, now + 0.022);
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.018, now + 0.0015);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    body.connect(bodyGain);
    bodyGain.connect(audioContext.destination);
    body.start(now);
    body.stop(now + 0.026);

    const click = audioContext.createOscillator();
    const clickGain = audioContext.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(1480, now);
    click.frequency.exponentialRampToValueAtTime(820, now + 0.012);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.exponentialRampToValueAtTime(0.012, now + 0.001);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
    click.connect(clickGain);
    clickGain.connect(audioContext.destination);
    click.start(now);
    click.stop(now + 0.018);
  } catch(e) {}
}
function stopRouletteTicking() {
  if (rouletteSoundFrame) cancelAnimationFrame(rouletteSoundFrame);
  rouletteSoundFrame = 0;
}
function startRouletteTicking(strips) {
  stopRouletteTicking();
  if (!soundEnabled || !strips.length) return;
  const lastIndexes = new Map();
  const tickFrame = () => {
    let crossed = false;
    strips.forEach(strip => {
      const wrap = strip.parentElement;
      if (!wrap) return;
      const transform = getComputedStyle(strip).transform;
      let translateX = 0;
      if (transform && transform !== 'none') {
        const values = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
        if (values) {
          const parts = values[1].split(',').map(Number);
          translateX = parts.length === 16 ? parts[12] : parts[4];
        }
      }
      const center = wrap.clientWidth / 2 - translateX;
      const items = strip.children;
      let nearest = -1, distance = Infinity;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
        if (d < distance) { distance = d; nearest = i; }
      }
      if (nearest >= 0 && lastIndexes.get(strip) !== nearest) {
        if (lastIndexes.has(strip)) crossed = true;
        lastIndexes.set(strip, nearest);
      }
    });
    const now = performance.now();
    if (crossed && now - lastRouletteTickAt > 48) {
      lastRouletteTickAt = now;
      playRouletteTick();
    }
    rouletteSoundFrame = requestAnimationFrame(tickFrame);
  };
  rouletteSoundFrame = requestAnimationFrame(tickFrame);
}
function syncSoundButton() {
  const button = document.getElementById('soundToggle');
  if (!button) return;
  button.textContent = soundEnabled ? '🔊' : '🔇';
  button.setAttribute('aria-label', soundEnabled ? 'Звук включён' : 'Звук выключен');
}
function toggleSound() {
  soundEnabled = !soundEnabled;
  syncSoundButton();
  if (soundEnabled) playUiSound('preview');
}
function playUiSound(kind) {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioContext = audioContext || new Ctx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const now = audioContext.currentTime;
    if (kind === 'spin') {
      // A soft roulette rattle that gradually slows with the spinning reels.
      let at = 0.04;
      for (let i = 0; i < 23; i++) {
        const osc = audioContext.createOscillator(), gain = audioContext.createGain();
        const when = now + at, strength = 0.018 + (i / 23) * 0.012;
        osc.type = 'square';
        osc.frequency.setValueAtTime(1150 + (i % 3) * 170, when);
        gain.gain.setValueAtTime(0.0001, when);
        gain.gain.exponentialRampToValueAtTime(strength, when + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
        osc.connect(gain); gain.connect(audioContext.destination);
        osc.start(when); osc.stop(when + 0.04);
        at += 0.075 + (i / 22) * 0.105;
      }
      return;
    }
    const notes = kind === 'win' ? [660, 880, 1100] : [520];
    notes.forEach((frequency, index) => {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now + index * 0.09);
      gain.gain.setValueAtTime(0.0001, now + index * 0.09);
      gain.gain.exponentialRampToValueAtTime(kind === 'win' ? 0.08 : 0.035, now + index * 0.09 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.09 + 0.24);
      osc.connect(gain); gain.connect(audioContext.destination);
      osc.start(now + index * 0.09); osc.stop(now + index * 0.09 + 0.26);
    });
  } catch(e) {}
}


// Upgrade Lab audio: resume the Web Audio context before scheduling any sound.
// Mobile Safari/Telegram WebView can silently drop nodes scheduled while the context is suspended.
function playUpgradeSound(kind) {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioContext || audioContext.state === 'closed') audioContext = new Ctx();
    const ctx = audioContext;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    const baseVolume = kind === 'select' ? 0.24 : 0.82;
    master.gain.setValueAtTime(baseVolume, now);
    master.connect(ctx.destination);

    const tone = (frequency, endFrequency, offset, duration, volume, type = 'sine') => {
      const startAt = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, frequency), startAt);
      if (endFrequency && endFrequency !== frequency) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), startAt + duration);
      }
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.min(0.025, duration * 0.18));
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.025);
    };

    // Schedule immediately during the user's tap. If iOS has suspended the
    // context, the nodes remain queued and become audible as soon as resume succeeds.
    if (kind === 'select') {
      tone(620, 480, 0, 0.095, 0.055, 'sine');
      tone(1240, 980, 0.008, 0.075, 0.018, 'sine');
    } else if (kind === 'start') {
      tone(130, 210, 0, 2.35, 0.13, 'sine');
      tone(294, 587, 0.025, 2.1, 0.085, 'triangle');
      tone(880, 1320, 0.08, 1.2, 0.045, 'sine');
      [0.18, 0.56, 1.02, 1.55, 2.05].forEach((offset, index) => {
        tone(520 + index * 72, 760 + index * 84, offset, 0.18, 0.06, 'sine');
      });
    } else if (kind === 'win') {
      // Original firework-like win: a rising celebratory chime plus three soft
      // sparkling bursts. No external recording or platform-specific audio file.
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, index) => {
        tone(frequency, frequency * 1.018, index * 0.085, 0.42, 0.105, 'sine');
      });
      tone(1568, 2093, 0.34, 0.62, 0.065, 'triangle');
      const burst = (offset, peak) => {
        const length = Math.max(1, Math.floor(ctx.sampleRate * 0.22));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.2);
        const source = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        source.buffer = buffer;
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(1800, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
        source.connect(filter); filter.connect(gain); gain.connect(master);
        source.start(now + offset); source.stop(now + offset + 0.23);
      };
      burst(0.12, 0.075); burst(0.38, 0.06); burst(0.68, 0.045);
    } else if (kind === 'fail') {
      tone(310, 226, 0, 0.26, 0.13, 'sine');
      tone(196, 146, 0.14, 0.36, 0.11, 'sine');
      tone(98, 82, 0.19, 0.4, 0.07, 'triangle');
    }

    const total = kind === 'start' ? 2.65 : kind === 'win' ? 1.25 : kind === 'fail' ? 0.7 : 0.22;
    master.gain.setValueAtTime(baseVolume, now + Math.max(0.03, total - 0.09));
    master.gain.exponentialRampToValueAtTime(0.0001, now + total);
    const resumed = ctx.resume();
    if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    window.setTimeout(() => { try { master.disconnect(); } catch (_) {} }, Math.ceil((total + 0.35) * 1000));
  } catch (error) {
    // Audio is non-critical: never interrupt the upgrade flow if a device blocks it.
    console.warn('[ShiroGifts] Upgrade audio unavailable:', error);
  }
}

// Premium original spin bed: a soft harmonic rise with increasingly frequent glass-like ticks.
// Its duration follows the wheel's actual transition duration, including fast mode.
// Classic, restrained roulette ticks. The cadence accelerates with the wheel and
// ends just before the wheel stops; no sustained synth pad or electronic sweep.
// Mechanical roulette sound follows the pointer's real rendered rotation.
// Each click is emitted only when the pointer crosses the same angular step,
// so the cadence naturally slows with the CSS easing curve.
let upgradeSpinAudioFrame = 0;
function stopUpgradeSpinSound() {
  if (upgradeSpinAudioFrame) cancelAnimationFrame(upgradeSpinAudioFrame);
  upgradeSpinAudioFrame = 0;
}
function playUpgradeSpinSound(durationMs, pointer) {
  stopUpgradeSpinSound();
  if (!soundEnabled || !pointer) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioContext || audioContext.state === 'closed') audioContext = new Ctx();
    const ctx = audioContext;
    // Resume even from iOS "interrupted" state. The gesture unlock happens
    // before the network request; this second resume recovers the same context.
    const resumed = ctx.resume();
    if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});

    let previousAngle = null;
    let accumulated = 0;
    const step = 18; // finer angular steps make the sound follow the pointer more closely
    const tick = (speed) => {
      if (ctx.state !== 'running') return;
      const at = ctx.currentTime;
      const strength = Math.max(0.055, Math.min(0.12, 0.055 + speed * 0.018));
      // A classic, dry roulette ratchet: short bright click with a small wooden body.
      const click = ctx.createOscillator();
      const clickGain = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(920, at);
      click.frequency.exponentialRampToValueAtTime(610, at + 0.016);
      clickGain.gain.setValueAtTime(0.0001, at);
      clickGain.gain.exponentialRampToValueAtTime(strength, at + 0.001);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.032);
      click.connect(clickGain); clickGain.connect(ctx.destination);
      click.start(at); click.stop(at + 0.034);

      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'sine';
      body.frequency.setValueAtTime(175, at);
      body.frequency.exponentialRampToValueAtTime(118, at + 0.024);
      bodyGain.gain.setValueAtTime(0.0001, at);
      bodyGain.gain.exponentialRampToValueAtTime(strength * 0.38, at + 0.002);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.03);
      body.connect(bodyGain); bodyGain.connect(ctx.destination);
      body.start(at); body.stop(at + 0.032);
    };

    const frame = () => {
      if (!pointer.isConnected || !soundEnabled) { stopUpgradeSpinSound(); return; }
      const transform = getComputedStyle(pointer).transform;
      let angle = 0;
      if (transform && transform !== 'none') {
        const match = transform.match(/^matrix(3d)?\(([^)]+)\)$/);
        if (match) {
          const values = match[2].split(',').map(Number);
          angle = Math.atan2(values[1], values[0]) * 180 / Math.PI;
        }
      }
      if (previousAngle !== null) {
        let delta = angle - previousAngle;
        if (delta < -180) delta += 360;
        else if (delta > 180) delta -= 360;
        if (delta > 0) {
          accumulated += delta;
          while (accumulated >= step) {
            accumulated -= step;
            tick(delta);
          }
        }
      }
      previousAngle = angle;
      upgradeSpinAudioFrame = requestAnimationFrame(frame);
    };
    upgradeSpinAudioFrame = requestAnimationFrame(frame);
    window.setTimeout(stopUpgradeSpinSound, Math.max(500, Number(durationMs) + 250));
  } catch (error) {
    console.warn('[ShiroGifts] Upgrade spin audio unavailable:', error);
  }
}

// Unlock/recover Web Audio on every genuine user gesture. Some iOS WebViews report
// "interrupted" rather than "suspended", so resume must not be limited to one state.
function unlockUpgradeAudioFromGesture() {
  if (!soundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioContext || audioContext.state === 'closed') audioContext = new Ctx();
    const ctx = audioContext;
    const resumed = ctx.resume();
    if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
  } catch (_) {}
}

['pointerdown', 'touchend', 'keydown'].forEach(eventName => {
  document.addEventListener(eventName, unlockUpgradeAudioFromGesture, { capture: true, passive: true });
});

const S=b=>`<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="#0a0c12" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const chest=(a,b)=>`<svg class="ic case-chest-art" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="chestBody" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="${b}"/><stop offset=".48" stop-color="${a}"/><stop offset="1" stop-color="#171522"/></linearGradient>
    <linearGradient id="chestLid" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${b}"/><stop offset=".55" stop-color="${a}"/><stop offset="1" stop-color="#211b27"/></linearGradient>
    <linearGradient id="chestGold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff0b2"/><stop offset=".45" stop-color="#e7b95f"/><stop offset="1" stop-color="#8d572b"/></linearGradient>
    <linearGradient id="chestGem" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".35" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>
  </defs>
  <ellipse cx="48" cy="84" rx="34" ry="6" fill="#050711" opacity=".5"/>
  <path d="M12 39h72v31a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8z" fill="url(#chestBody)" stroke="#171522" stroke-width="3"/>
  <path d="M17 48h62v21a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z" fill="#080d1b" opacity=".2"/>
  <path d="M10 37h76v-8a15 15 0 0 0-15-15H25a15 15 0 0 0-15 15z" fill="url(#chestLid)" stroke="#171522" stroke-width="3"/>
  <path d="M12 31h72M18 39v29m60-29v29" stroke="url(#chestGold)" stroke-width="4" stroke-linecap="round"/>
  <path d="M21 18h54M17 25h62" stroke="#fff" stroke-width="1.8" opacity=".28" stroke-linecap="round"/>
  <path d="M22 43h8v29h-8zm44 0h8v29h-8z" fill="url(#chestGold)" stroke="#513b2b" stroke-width="1.5"/>
  <path d="M39 38h18v38H39z" rx="3" fill="url(#chestGold)" stroke="#513b2b" stroke-width="2"/>
  <path d="M34 42h28v20H34z" rx="5" fill="#182035" stroke="url(#chestGold)" stroke-width="3"/>
  <path d="M48 44l8 8-8 8-8-8z" fill="url(#chestGem)" stroke="#fff0c2" stroke-width="1.5"/>
  <path d="M45 51l3-4 3 4-3 4z" fill="#fff" opacity=".55"/>
  <circle cx="16" cy="43" r="2" fill="#fff0b2"/><circle cx="80" cy="43" r="2" fill="#fff0b2"/>
  <path d="M19 78l-4 5h10m52-5 4 5H71" fill="none" stroke="url(#chestGold)" stroke-width="3" stroke-linecap="round"/>
  <path d="M34 11l2-5m26 5-2-5" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>
</svg>`;
function imageAsset(url, alt) { return '<img src="' + url + '" alt="' + alt + '" loading="lazy" decoding="async">'; }
function tgAnimatedNft(name, alt) {
  // NFT gifts are intentionally rendered as optimized static WebP images.
  const webp = 'https://cdn.jsdelivr.net/gh/ssamy2/TG_Photos@main/webp/by_name/' + name + '.webp';
  return imageAsset(webp, alt);
}
// NFT/TGS playback manager removed: gifts are rendered as static WebP assets.
const CHEST_ART = 'https://dunb17ur4ymx4.cloudfront.net/packages/images/7db02202c553ac1308c93406bfc6508d325462c2.png';
const FIGURINES_CASE_ART = '/figurki-case.webp';
const SILVER_CASE_ART = '/silver-case.webp';
const casePhoto = imageAsset(CHEST_ART, '3D сундук кейса');
// Свои иллюстрации в стиле TG-стикеров. Реальные картинки подарков подставляются в GIFTS[key].img как <img src=...> (см. getAvailableGifts).
const IC={
bear:S('<circle cx="17" cy="19" r="8" fill="#b96a1f"/><circle cx="47" cy="19" r="8" fill="#b96a1f"/><circle cx="32" cy="36" r="21" fill="#e0902e"/><ellipse cx="32" cy="43" rx="9" ry="7" fill="#ffd08a"/><circle cx="24" cy="31" r="2.5" fill="#0a0c12"/><circle cx="40" cy="31" r="2.5" fill="#0a0c12"/><ellipse cx="32" cy="40" rx="3" ry="2" fill="#0a0c12"/>'),
heart:S('<path d="M32 56C10 40 6 24 14 15c7-7 15-3 18 4 3-7 11-11 18-4 8 9 4 25-18 41z" fill="#ff3b57"/><path d="M17 22c2-4 6-5 9-3" stroke="#fff" stroke-width="3"/>'),
rose:S('<path d="M32 36v22" /><path d="M32 50c-9-1-12-6-12-9 7 0 11 3 12 9z" fill="#2fd46b"/><circle cx="32" cy="22" r="15" fill="#ff3b57"/><path d="M25 22c0-8 14-8 14 0s-10 8-10 2" stroke-width="3"/>'),
cake:S('<rect x="9" y="38" width="46" height="18" rx="5" fill="#ff9f1c"/><rect x="13" y="24" width="38" height="16" rx="5" fill="#ff4d8d"/><rect x="29" y="12" width="6" height="12" fill="#3d7bff"/><path d="M32 3c4 4 3 7 0 8-3-1-4-4 0-8z" fill="#ffc42e"/>'),
bouquet:S('<path d="M32 60L16 32h32z" fill="#2fd46b"/><circle cx="20" cy="22" r="9" fill="#ff3b57"/><circle cx="44" cy="22" r="9" fill="#ffc42e"/><circle cx="32" cy="14" r="9" fill="#a259ff"/>'),
rocket:S('<path d="M32 4c12 8 14 22 12 36H20C18 26 20 12 32 4z" fill="#d8c5a6"/><circle cx="32" cy="24" r="6" fill="#6e5435"/><path d="M20 34L8 48l12-3zM44 34l12 14-12-3z" fill="#6f4a2a"/><path d="M26 44h12l-6 14z" fill="#d9b77a"/>'),
champ:S('<path d="M26 22h12v10l4 6v20H22V38l4-6z" fill="#2fd46b"/><rect x="27" y="8" width="10" height="14" fill="#ffc42e"/><rect x="25" y="4" width="14" height="6" rx="2" fill="#ff4d5e"/><rect x="22" y="42" width="20" height="8" fill="#fff"/>'),
cup:S('<path d="M18 14H8c0 10 4 14 11 15M46 14h10c0 10-4 14-11 15"/><path d="M18 8h28v14c0 10-6 16-14 16S18 32 18 22z" fill="#ffc42e"/><rect x="28" y="38" width="8" height="10" fill="#ffc42e"/><rect x="18" y="48" width="28" height="10" rx="3" fill="#ff9f1c"/>'),
ring:S('<circle cx="32" cy="40" r="15" stroke="#0a0c12" stroke-width="12"/><circle cx="32" cy="40" r="15" stroke="#ffc42e" stroke-width="5"/><path d="M24 20l8-10 8 10-8 8z" fill="#3dd5ff"/>'),
diamond:S('<path d="M18 10h28l12 16-26 32L6 26z" fill="#3dd5ff"/><path d="M6 26h52M24 10l-6 16 14 32M40 10l6 16-14 32" stroke-width="2.5"/>'),
nft:S('<rect x="8" y="26" width="48" height="32" rx="6" fill="#8a3dff"/><rect x="5" y="16" width="54" height="14" rx="5" fill="#b05cff"/><path d="M32 16v42" stroke="#ffc42e" stroke-width="7"/><path d="M32 16c-10-12-20 2-8 2M32 16c10-12 20 2 8 2" fill="#ffc42e"/>'),
lock:S('<rect x="12" y="28" width="40" height="28" rx="6" fill="#8b93a5"/><path d="M20 28v-8a12 12 0 0124 0v8"/><circle cx="32" cy="42" r="4" fill="#0a0c12"/>'),
bag:S('<rect x="14" y="20" width="36" height="38" rx="10" fill="#ff9f1c"/><path d="M24 20v-6a8 8 0 0116 0v6"/><rect x="22" y="38" width="20" height="12" rx="4" fill="#ffc42e"/>'),
up:S('<path d="M32 6L10 32h14v22h16V32h14z" fill="#2fd46b"/>'),
chestN:chest('#e07a1f','#ffa23d'),
ton:'<img class="currency-logo ton-logo" src="https://cdn.simpleicons.org/ton/0098EA" alt="TON" loading="eager" onerror="this.style.display=\'none\'">',
promo:S('<path d="M12 19.5H52V44.5H12Z" fill="#d9b875" stroke="#fff1cf" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 19.5V44.5M44 19.5V44.5" stroke="#6b4c27" stroke-width="3" stroke-dasharray="3 3"/><path d="M25 27H39M25 36H36" stroke="#49331d" stroke-width="3.2" stroke-linecap="round"/> '),
star:'<img class="currency-logo stars-logo" src="https://raw.githubusercontent.com/twitter/twemoji/master/assets/72x72/2b50.png" alt="Telegram Stars" loading="eager" onerror="this.onerror=null;this.src=\'https://raw.githubusercontent.com/twitter/twemoji/master/assets/72x72/2b50.png\'">',
brand:S('<path d="M17 14h21a11 11 0 010 22H26a10 10 0 000 20h21" fill="none" stroke="#d8b77a" stroke-width="7" stroke-linecap="round"/>'),
user:S('<circle cx="32" cy="20" r="12" fill="#d8b77a"/><path d="M10 58c1-13 9-21 22-21s21 8 22 21" fill="#d8b77a"/>')
};

const tgGift = (id, alt) => imageAsset('https://cdn.jsdelivr.net/gh/ssamy2/TG_Photos@main/webp/by_name/gift_' + id + '.webp', alt);
const tgNft = (name, alt) => imageAsset('https://cdn.jsdelivr.net/gh/ssamy2/TG_Photos@main/webp/by_name/' + name + '.webp', alt);
const nftStack = () => '<div class="nft-stack">' +
  ['plush_pepe','diamond_ring','durovs_glasses','vice_cream','snoop_dogg'].map((name,i) =>
    '<img class="nft-stack-item nft-stack-'+i+'" src="https://cdn.jsdelivr.net/gh/ssamy2/TG_Photos@main/webp/by_name/'+name+'.webp" alt="Telegram NFT" loading="lazy" onerror="this.style.display=\'none\'">').join('') +
  '</div>';
// NFT images and floor-price seeds follow the Telegram gift asset catalogue; live values sync from the backend on account load.
const GIFTS = {
  bear: { name: 'Мишка', price: 15, img: tgGift('5170233102089322756','Telegram подарок — плюшевый мишка'), rarity: 'Обычный' },
  heart: { name: 'Сердце', price: 15, img: tgGift('5170145012310081615','Telegram подарок — сердце'), rarity: 'Обычный' },
  rose: { name: 'Роза', price: 25, img: tgGift('5168103777563050263','Telegram подарок — роза'), rarity: 'Обычный' },
  cake: { name: 'Торт', price: 50, img: tgGift('5170144170496491616','Telegram подарок — торт'), rarity: 'Редкий' },
  bouquet: { name: 'Букет', price: 50, img: tgGift('5170314324215857265','Telegram подарок — букет'), rarity: 'Редкий' },
  rocket: { name: 'Ракета', price: 50, img: tgGift('5170564780938756245','Telegram подарок — ракета'), rarity: 'Редкий' },
  champ: { name: 'Шампанское', price: 50, img: tgGift('6028601630662853006','Telegram подарок — шампанское'), rarity: 'Редкий' },
  cup: { name: 'Кубок', price: 100, img: tgGift('5168043875654172773','Telegram подарок — кубок'), rarity: 'Эпический' },
  ring: { name: 'Кольцо', price: 100, img: tgGift('5170690322832818290','Telegram подарок — кольцо'), rarity: 'Эпический' },
  diamond: { name: 'Бриллиант', price: 100, img: tgGift('5170521118301225164','Telegram подарок — бриллиант'), rarity: 'Легендарный' },
  random_nft: { name: 'Рандомный NFT', price: 350, img: tgAnimatedNft('bday_candle','B-Day Candle NFT').replace('<img ', '<img class="random-nft-art" '), rarity: 'NFT' },
  plush_pepe: { name: 'Plush Pepe NFT', price: 480702, img: tgAnimatedNft('plush_pepe','Plush Pepe NFT'), rarity: 'NFT · Мифический' },
  plush_pepe_royal: { name: 'Plush Pepe', price: 480702, img: tgAnimatedNft('plush_pepe','Plush Pepe NFT').replace('<img ', '<img class="plush-royal" '), rarity: 'NFT · ДЖЕКПОТ' },
  diamond_ring: { name: 'Diamond Ring NFT', price: 2305, img: tgAnimatedNft('diamond_ring','Diamond Ring NFT'), rarity: 'NFT' },
  durovs_glasses: { name: 'Durov’s Glasses NFT', price: 20000, img: tgAnimatedNft('durovs_glasses','durovs glasses'), rarity: 'NFT' },
  durovs_cap: { name: 'Durov’s Cap NFT', price: 46400, img: tgAnimatedNft('durovs_cap','durovs cap'), rarity: 'NFT' },
  resistance_dog: { name: 'Resistance Dog NFT', price: 35000, img: tgAnimatedNft('resistance_dog','Resistance Dog NFT'), rarity: 'NFT' },
  precious_peach: { name: 'Precious Peach NFT', price: 19572, img: tgAnimatedNft('precious_peach','Precious Peach NFT'), rarity: 'NFT' },
  scared_cat: { name: 'Scared Cat NFT', price: 19099, img: tgAnimatedNft('scared_cat','Scared Cat NFT'), rarity: 'NFT' },
  heroic_helmet: { name: 'Heroic Helmet NFT', price: 14629, img: tgAnimatedNft('heroic_helmet','Heroic Helmet NFT'), rarity: 'NFT' },
  astral_shard: { name: 'Astral Shard NFT', price: 9819, img: tgAnimatedNft('astral_shard','Astral Shard NFT'), rarity: 'NFT' },
  loot_bag: { name: 'Loot Bag NFT', price: 10688, img: tgAnimatedNft('loot_bag','Loot Bag NFT'), rarity: 'NFT' },
  vice_cream: { name: 'Vice Cream NFT', price: 650, img: tgAnimatedNft('vice_cream','Vice Cream NFT'), rarity: 'NFT' },
  lol_pop: { name: 'Lol Pop NFT', price: 700, img: tgAnimatedNft('lol_pop','Lol Pop NFT'), rarity: 'NFT' },
  bunny_muffin: { name: 'Bunny Muffin NFT', price: 999, img: tgAnimatedNft('bunny_muffin','Bunny Muffin NFT'), rarity: 'NFT' },
  jolly_chimp: { name: 'Jolly Chimp NFT', price: 922, img: tgAnimatedNft('jolly_chimp','Jolly Chimp NFT'), rarity: 'NFT' },
  ginger_cookie: { name: 'Ginger Cookie NFT', price: 571, img: tgAnimatedNft('ginger_cookie','Ginger Cookie NFT'), rarity: 'NFT' },
  chill_flame: { name: 'Chill Flame NFT', price: 900, img: tgAnimatedNft('chill_flame','Chill Flame NFT'), rarity: 'NFT' },
  mirage_lamp: { name: 'Mirage Lamp NFT', price: 950, img: tgAnimatedNft('vice_cream','Mirage Lamp NFT'), rarity: 'NFT' },
  snoop_dogg: { name: 'Snoop Dogg NFT', price: 1000, img: tgAnimatedNft('snoop_dogg','Snoop Dogg NFT'), rarity: 'NFT' },
  bday_candle: { name: 'B-Day Candle NFT', price: 567, img: tgAnimatedNft('bday_candle','B-Day Candle NFT'), rarity: 'NFT · Средний' },
  desk_calendar: { name: 'Desk Calendar NFT', price: 642, img: tgAnimatedNft('desk_calendar','Desk Calendar NFT'), rarity: 'NFT · Средний' },
  jelly_bunny: { name: 'Jelly Bunny NFT', price: 1060, img: tgAnimatedNft('jelly_bunny','Jelly Bunny NFT'), rarity: 'NFT · Средний' },
  jack_in_the_box: { name: 'Jack-in-the-Box NFT', price: 514, img: tgAnimatedNft('jack_in_the_box','Jack-in-the-Box NFT'), rarity: 'NFT · Средний' },
  jester_hat: { name: 'Jester Hat NFT', price: 502, img: tgAnimatedNft('jester_hat','Jester Hat NFT'), rarity: 'NFT · Средний' },
  joyful_bundle: { name: 'Joyful Bundle NFT', price: 953, img: tgAnimatedNft('joyful_bundle','Joyful Bundle NFT'), rarity: 'NFT · Средний' },
  love_candle: { name: 'Love Candle NFT', price: 1310, img: tgAnimatedNft('love_candle','Love Candle NFT'), rarity: 'NFT · Средний' },
  party_sparkler: { name: 'Party Sparkler NFT', price: 587, img: tgAnimatedNft('party_sparkler','Party Sparkler NFT'), rarity: 'NFT · Средний' },
  pet_snake: { name: 'Pet Snake NFT', price: 502, img: tgAnimatedNft('pet_snake','Pet Snake NFT'), rarity: 'NFT · Средний' },
  bunny_muffin: { name: 'Bunny Muffin NFT', price: 999, img: tgAnimatedNft('bunny_muffin','Bunny Muffin NFT'), rarity: 'NFT · Средний' },
  jolly_chimp: { name: 'Jolly Chimp NFT', price: 922, img: tgAnimatedNft('jolly_chimp','Jolly Chimp NFT'), rarity: 'NFT · Средний' },
  ginger_cookie: { name: 'Ginger Cookie NFT', price: 571, img: tgAnimatedNft('ginger_cookie','Ginger Cookie NFT'), rarity: 'NFT · Средний' },
  snow_globe: { name: 'Snow Globe NFT', price: 882, img: tgAnimatedNft('snow_globe','Snow Globe NFT'), rarity: 'NFT · Средний' },
  moon_pendant: { name: 'Moon Pendant NFT', price: 777, img: tgAnimatedNft('moon_pendant','Moon Pendant NFT'), rarity: 'NFT · Средний' },
  input_key: { name: 'Input Key NFT', price: 775, img: tgAnimatedNft('input_key','Input Key NFT'), rarity: 'NFT · Средний' },
  faith_amulet: { name: 'Faith Amulet NFT', price: 700, img: tgAnimatedNft('faith_amulet','Faith Amulet NFT'), rarity: 'NFT · Средний' },
  top_hat: { name: 'Top Hat NFT', price: 1110, img: tgAnimatedNft('top_hat','Top Hat NFT'), rarity: 'NFT · Средний' },
  easter_egg: { name: 'Easter Egg NFT', price: 536, img: tgAnimatedNft('easter_egg','Easter Egg NFT'), rarity: 'NFT · Средний' },
  mousse_cake: { name: 'Mousse Cake NFT', price: 578, img: tgAnimatedNft('mousse_cake','Mousse Cake NFT'), rarity: 'NFT · Средний' },
  money_pot: { name: 'Money Pot NFT', price: 581, img: tgAnimatedNft('money_pot','Money Pot NFT'), rarity: 'NFT · Средний' },
  holiday_drink: { name: 'Holiday Drink NFT', price: 551, img: tgAnimatedNft('holiday_drink','Holiday Drink NFT'), rarity: 'NFT · Средний' },
  winter_wreath: { name: 'Winter Wreath NFT', price: 590, img: tgAnimatedNft('winter_wreath','Winter Wreath NFT'), rarity: 'NFT · Средний' },
  love_potion: { name: 'Love Potion NFT', price: 1820, img: tgAnimatedNft('love_potion','Love Potion NFT'), rarity: 'NFT · Средний' },
  snoop_cigar: { name: 'Snoop Cigar NFT', price: 2100, img: tgAnimatedNft('snoop_cigar','snoop cigar'), rarity: 'NFT · Средний' },
  crystal_ball: { name: 'Crystal Ball NFT', price: 1510, img: tgAnimatedNft('crystal_ball','Crystal Ball NFT'), rarity: 'NFT · Средний' },
  sky_stilettos: { name: 'Sky Stilettos NFT', price: 2480, img: tgAnimatedNft('sky_stilettos','Sky Stilettos NFT'), rarity: 'NFT · Средний' },
  ufc_strike: { name: 'UFC Strike NFT', price: 2010, img: tgAnimatedNft('ufc_strike','UFC Strike NFT'), rarity: 'NFT · Средний' },
  ionic_dryer: { name: 'Ionic Dryer NFT', price: 1910, img: tgAnimatedNft('ionic_dryer','Ionic Dryer NFT'), rarity: 'NFT · Средний' },
  neko_helmet: { name: 'Neko Helmet NFT', price: 4520, img: tgAnimatedNft('neko_helmet','Neko Helmet NFT'), rarity: 'NFT · Средний' },
  swiss_watch: { name: 'Swiss Watch NFT', price: 8000, img: tgAnimatedNft('swiss_watch','swiss watch'), rarity: 'NFT · Средний' },
  perfume_bottle: { name: 'Perfume Bottle NFT', price: 9050, img: tgAnimatedNft('perfume_bottle','Perfume Bottle NFT'), rarity: 'NFT · Средний' },
  gift_box: { name: 'Подарочная коробка', price: 25, img: tgGift('5170250947678437525','Telegram подарок — подарочная коробка'), rarity: 'Обычный' },
  artisan_brick: { name: "Artisan Brick NFT", price: 7900, img: tgAnimatedNft('artisan_brick', 'Artisan Brick NFT'), rarity: "NFT · Легендарный" },
  berry_box: { name: "Berry Box NFT", price: 975, img: tgAnimatedNft('berry_box', 'Berry Box NFT'), rarity: "NFT · Эпический" },
  big_year: { name: "Big Year NFT", price: 480, img: tgAnimatedNft('big_year', 'Big Year NFT'), rarity: "NFT · Эпический" },
  bling_binky: { name: "Bling Binky NFT", price: 2900, img: tgAnimatedNft('bling_binky', 'Bling Binky NFT'), rarity: "NFT · Эпический" },
  bonded_ring: { name: "Bonded Ring NFT", price: 4773, img: tgAnimatedNft('bonded_ring', 'Bonded Ring NFT'), rarity: "NFT · Эпический" },
  bow_tie: { name: "Bow Tie NFT", price: 800, img: tgAnimatedNft('bow_tie','bow tie'), rarity: "NFT · Эпический" },
  candy_cane: { name: "Candy Cane NFT", price: 470, img: tgAnimatedNft('candy_cane', 'Candy Cane NFT'), rarity: "NFT · Эпический" },
  clover_pin: { name: "Clover Pin NFT", price: 580, img: tgAnimatedNft('clover_pin', 'Clover Pin NFT'), rarity: "NFT · Эпический" },
  cookie_heart: { name: "Cookie Heart NFT", price: 580, img: tgAnimatedNft('cookie_heart', 'Cookie Heart NFT'), rarity: "NFT · Эпический" },
  cupid_charm: { name: "Cupid Charm NFT", price: 2449, img: tgAnimatedNft('cupid_charm', 'Cupid Charm NFT'), rarity: "NFT · Эпический" },
  electric_skull: { name: "Electric Skull NFT", price: 3090, img: tgAnimatedNft('electric_skull', 'Electric Skull NFT'), rarity: "NFT · Эпический" },
  eternal_candle: { name: "Eternal Candle NFT", price: 670, img: tgAnimatedNft('eternal_candle', 'Eternal Candle NFT'), rarity: "NFT · Эпический" },
  eternal_rose: { name: "Eternal Rose NFT", price: 3084, img: tgAnimatedNft('eternal_rose', 'Eternal Rose NFT'), rarity: "NFT · Эпический" },
  evil_eye: { name: "Evil Eye NFT", price: 900, img: tgAnimatedNft('evil_eye', 'Evil Eye NFT'), rarity: "NFT · Эпический" },
  flying_broom: { name: "Flying Broom NFT", price: 1370, img: tgAnimatedNft('flying_broom', 'Flying Broom NFT'), rarity: "NFT · Эпический" },
  fresh_socks: { name: "Fresh Socks NFT", price: 512, img: tgAnimatedNft('fresh_socks', 'Fresh Socks NFT'), rarity: "NFT · Эпический" },
  gem_signet: { name: "Gem Signet NFT", price: 7100, img: tgAnimatedNft('gem_signet', 'Gem Signet NFT'), rarity: "NFT · Легендарный" },
  genie_lamp: { name: "Genie Lamp NFT", price: 3780, img: tgAnimatedNft('genie_lamp', 'Genie Lamp NFT'), rarity: "NFT · Эпический" },
  hanging_star: { name: "Hanging Star NFT", price: 1049, img: tgAnimatedNft('hanging_star', 'Hanging Star NFT'), rarity: "NFT · Эпический" },
  happy_brownie: { name: "Happy Brownie NFT", price: 510, img: tgAnimatedNft('happy_brownie', 'Happy Brownie NFT'), rarity: "NFT · Эпический" },
  heart_locket: { name: "Heart Locket NFT", price: 149999, img: tgAnimatedNft('heart_locket', 'Heart Locket NFT'), rarity: "NFT · Мифический" },
  hex_pot: { name: "Hex Pot NFT", price: 563, img: tgAnimatedNft('hex_pot', 'Hex Pot NFT'), rarity: "NFT · Эпический" },
  homemade_cake: { name: "Homemade Cake NFT", price: 580, img: tgAnimatedNft('homemade_cake', 'Homemade Cake NFT'), rarity: "NFT · Эпический" },
  hypno_lollipop: { name: "Hypno Lollipop NFT", price: 520, img: tgAnimatedNft('hypno_lollipop', 'Hypno Lollipop NFT'), rarity: "NFT · Эпический" },
  ice_cream: { name: "Ice Cream NFT", price: 472, img: tgAnimatedNft('ice_cream', 'Ice Cream NFT'), rarity: "NFT · Эпический" },
  instant_ramen: { name: "Instant Ramen NFT", price: 466, img: tgAnimatedNft('instant_ramen', 'Instant Ramen NFT'), rarity: "NFT · Эпический" },
  ion_gem: { name: "Ion Gem NFT", price: 7699, img: tgAnimatedNft('ion_gem', 'Ion Gem NFT'), rarity: "NFT · Легендарный" },
  jackinthebox: { name: "Jack-in-the-Box NFT", price: 471, img: tgAnimatedNft('jackinthebox', 'Jack-in-the-Box NFT'), rarity: "NFT · Эпический" },
  jingle_bells: { name: "Jingle Bells NFT", price: 1040, img: tgAnimatedNft('jingle_bells', 'Jingle Bells NFT'), rarity: "NFT · Эпический" },
  khabibs_papakha: { name: "Khabib’s Papakha NFT", price: 2879, img: tgAnimatedNft('khabibs_papakha', 'Khabib’s Papakha NFT'), rarity: "NFT · Эпический" },
  kissed_frog: { name: "Kissed Frog NFT", price: 5559, img: tgAnimatedNft('kissed_frog', 'Kissed Frog NFT'), rarity: "NFT · Легендарный" },
  light_sword: { name: "Light Sword NFT", price: 690, img: tgAnimatedNft('light_sword', 'Light Sword NFT'), rarity: "NFT · Эпический" },
  low_rider: { name: "Low Rider NFT", price: 8000, img: tgAnimatedNft('low_rider', 'Low Rider NFT'), rarity: "NFT · Легендарный" },
  lunar_snake: { name: "Lunar Snake NFT", price: 470, img: tgAnimatedNft('lunar_snake', 'Lunar Snake NFT'), rarity: "NFT · Эпический" },
  lush_bouquet: { name: "Lush Bouquet NFT", price: 650, img: tgAnimatedNft('lush_bouquet', 'Lush Bouquet NFT'), rarity: "NFT · Эпический" },
  mad_pumpkin: { name: "Mad Pumpkin NFT", price: 1365, img: tgAnimatedNft('mad_pumpkin', 'Mad Pumpkin NFT'), rarity: "NFT · Эпический" },
  magic_potion: { name: "Magic Potion NFT", price: 6630, img: tgAnimatedNft('magic_potion', 'Magic Potion NFT'), rarity: "NFT · Легендарный" },
  mighty_arm: { name: "Mighty Arm NFT", price: 13000, img: tgAnimatedNft('mighty_arm', 'Mighty Arm NFT'), rarity: "NFT · Легендарный" },
  mini_oscar: { name: "Mini Oscar NFT", price: 7343, img: tgAnimatedNft('mini_oscar', 'Mini Oscar NFT'), rarity: "NFT · Легендарный" },
  nail_bracelet: { name: "Nail Bracelet NFT", price: 13763, img: tgAnimatedNft('nail_bracelet', 'Nail Bracelet NFT'), rarity: "NFT · Легендарный" },
  pretty_posy: { name: "Pretty Posy NFT", price: 569, img: tgAnimatedNft('pretty_posy', 'Pretty Posy NFT'), rarity: "NFT · Эпический" },
  record_player: { name: "Record Player NFT", price: 1419, img: tgAnimatedNft('record_player', 'Record Player NFT'), rarity: "NFT · Эпический" },
  restless_jar: { name: "Restless Jar NFT", price: 611, img: tgAnimatedNft('restless_jar', 'Restless Jar NFT'), rarity: "NFT · Эпический" },
  sakura_flower: { name: "Sakura Flower NFT", price: 1200, img: tgAnimatedNft('sakura_flower', 'Sakura Flower NFT'), rarity: "NFT · Эпический" },
  santa_hat: { name: "Santa Hat NFT", price: 840, img: tgAnimatedNft('santa_hat', 'Santa Hat NFT'), rarity: "NFT · Эпический" },
  sharp_tongue: { name: "Sharp Tongue NFT", price: 5250, img: tgAnimatedNft('sharp_tongue', 'Sharp Tongue NFT'), rarity: "NFT · Легендарный" },
  signet_ring: { name: "Signet Ring NFT", price: 3780, img: tgAnimatedNft('signet_ring', 'Signet Ring NFT'), rarity: "NFT · Эпический" },
  skull_flower: { name: "Skull Flower NFT", price: 1299, img: tgAnimatedNft('skull_flower', 'Skull Flower NFT'), rarity: "NFT · Эпический" },
  sleigh_bell: { name: "Sleigh Bell NFT", price: 1014, img: tgAnimatedNft('sleigh_bell', 'Sleigh Bell NFT'), rarity: "NFT · Эпический" },
  snake_box: { name: "Snake Box NFT", price: 475, img: tgAnimatedNft('snake_box', 'Snake Box NFT'), rarity: "NFT · Эпический" },
  snow_mittens: { name: "Snow Mittens NFT", price: 890, img: tgAnimatedNft('snow_mittens', 'Snow Mittens NFT'), rarity: "NFT · Эпический" },
  spiced_wine: { name: "Spiced Wine NFT", price: 540, img: tgAnimatedNft('spiced_wine', 'Spiced Wine NFT'), rarity: "NFT · Эпический" },
  spring_basket: { name: "Spring Basket NFT", price: 629, img: tgAnimatedNft('spring_basket', 'Spring Basket NFT'), rarity: "NFT · Эпический" },
  spy_agaric: { name: "Spy Agaric NFT", price: 707, img: tgAnimatedNft('spy_agaric', 'Spy Agaric NFT'), rarity: "NFT · Эпический" },
  star_notepad: { name: "Star Notepad NFT", price: 540, img: tgAnimatedNft('star_notepad', 'Star Notepad NFT'), rarity: "NFT · Эпический" },
  stellar_rocket: { name: "Stellar Rocket NFT", price: 550, img: tgAnimatedNft('stellar_rocket', 'Stellar Rocket NFT'), rarity: "NFT · Эпический" },
  swag_bag: { name: "Swag Bag NFT", price: 630, img: tgAnimatedNft('swag_bag', 'Swag Bag NFT'), rarity: "NFT · Эпический" },
  tama_gadget: { name: "Tama Gadget NFT", price: 590, img: tgAnimatedNft('tama_gadget', 'Tama Gadget NFT'), rarity: "NFT · Эпический" },
  toy_bear: { name: "Toy Bear NFT", price: 3868, img: tgAnimatedNft('toy_bear', 'Toy Bear NFT'), rarity: "NFT · Эпический" },
  trapped_heart: { name: "Trapped Heart NFT", price: 1949, img: tgAnimatedNft('trapped_heart', 'Trapped Heart NFT'), rarity: "NFT · Эпический" },
  valentine_box: { name: "Valentine Box NFT", price: 1397, img: tgAnimatedNft('valentine_box', 'Valentine Box NFT'), rarity: "NFT · Эпический" },
  vintage_cigar: { name: "Vintage Cigar NFT", price: 5290, img: tgAnimatedNft('vintage_cigar','vintage cigar'), rarity: "NFT · Эпический" },
  voodoo_doll: { name: "Voodoo Doll NFT", price: 4300, img: tgAnimatedNft('voodoo_doll', 'Voodoo Doll NFT'), rarity: "NFT · Эпический" },
  westside_sign: { name: "Westside Sign NFT", price: 12500, img: tgAnimatedNft('westside_sign', 'Westside Sign NFT'), rarity: "NFT · Легендарный" },
  whip_cupcake: { name: "Whip Cupcake NFT", price: 469, img: tgAnimatedNft('whip_cupcake', 'Whip Cupcake NFT'), rarity: "NFT · Эпический" },
  witch_hat: { name: "Witch Hat NFT", price: 654, img: tgAnimatedNft('witch_hat', 'Witch Hat NFT'), rarity: "NFT · Эпический" },
  xmas_stocking: { name: "Xmas Stocking NFT", price: 470, img: tgAnimatedNft('xmas_stocking', 'Xmas Stocking NFT'), rarity: "NFT · Эпический" },
  timeless_book: { name: "Timeless Book NFT", price: 520, img: tgAnimatedNft('timeless_book', 'Timeless Book NFT'), rarity: "NFT · Эпический" },
  victory_medal: { name: "Victory Medal NFT", price: 515, img: tgAnimatedNft('victory_medal', 'Victory Medal NFT'), rarity: "NFT · Эпический" },
  pool_float: { name: "Pool Float NFT", price: 478, img: tgAnimatedNft('pool_float', 'Pool Float NFT'), rarity: "NFT · Эпический" },
  surge_board: { name: "Surge Board NFT", price: 750, img: tgAnimatedNft('surge_board', 'Surge Board NFT'), rarity: "NFT · Эпический" },
  mood_pack: { name: "Mood Pack NFT", price: 800, img: tgAnimatedNft('mood_pack','mood pack'), rarity: "NFT · Эпический" },
  rare_bird: { name: "Rare Bird NFT", price: 3171, img: tgAnimatedNft('rare_bird', 'Rare Bird NFT'), rarity: "NFT · Эпический" },
  liberty_figure: { name: "Liberty Figure NFT", price: 642, img: tgAnimatedNft('liberty_figure', 'Liberty Figure NFT'), rarity: "NFT · Эпический" },
  algorithm_cup: { name: "Algorithm Cup NFT", price: 153500, img: tgAnimatedNft('algorithm_cup', 'Algorithm Cup NFT'), rarity: "NFT · Мифический" },
  intelligence_cup: { name: "Intelligence Cup NFT", price: 102400, img: tgAnimatedNft('intelligence_cup', 'Intelligence Cup NFT'), rarity: "NFT · Мифический" },
};
function rarityTierByPrice(price) {
  const value = Number(price) || 0;
  if (value > 10000) return 'Мифический';
  if (value > 1000) return 'Легендарный';
  if (value > 300) return 'Эпический';
  if (value > 40) return 'Редкий';
  return 'Обычный';
}
function nftRarityTierByPrice(price) {
  return rarityTierByPrice(price);
}
Object.values(GIFTS).forEach(gift => {
  const current = String(gift.rarity || '').trim();
  if (/^NFT\s*[·-]\s*ДЖЕКПОТ$/i.test(current)) {
    gift.rarity = 'NFT · Мифический · Джекпот';
  } else if (/NFT/i.test(current)) {
    gift.rarity = 'NFT · ' + nftRarityTierByPrice(gift.price);
  } else if (!current) {
    gift.rarity = rarityTierByPrice(gift.price);
  }
});


const CASES = [
  { id: 'farm', name: 'Фарм', price: 1, icon: chest('#14534f','#36b99d'), drops: ['random_nft','nothing'] },
  { id: 'starter', name: 'Стартовый', price: 10, icon: chest('#74372f','#ff9b6b'), drops: ['bear','heart','rose','stars_5','stars_10','stars_1'] },
  { id: 'mini', name: 'Мини', price: 25, icon: chest('#78521f','#e9b84f'), drops: ['bear','heart','rose','cake','stars_10','stars_25','bouquet'] },
  { id: 'silver', name: 'Серебряный', price: 75, icon: chest('#344d69','#a8c8e7'), drops: ['cup','rose','stars_15','cake','ring','bouquet','stars_75','champ','rocket','stars_35'] },
  { id: 'legend', name: 'Легендарный', price: 200, icon: chest('#452b78','#b38aff'), drops: ['random_nft','stars_100','ring','cup','stars_500','rocket','diamond','stars_50','champ','stars_200'] },
  { id: 'diamond', name: 'Алмазный', price: 500, icon: chest('#155c7b','#67d9f4'), drops: ['stars_250','random_nft','stars_2500','ring','diamond','stars_100','stars_1000','cup','stars_500'] },
  { id: 'pets', name: 'Питомцы', price: 1000, icon: chest('#176c65','#59d3ba'), drops: ['pet_snake','bunny_muffin','jolly_chimp','jelly_bunny','toy_bear','rare_bird','kissed_frog','scared_cat','resistance_dog','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'snoop', name: 'Снуп дог', price: 1500, icon: chest('#42246b','#a778f1'), drops: ['snoop_dogg','snoop_cigar','vintage_cigar','low_rider','westside_sign','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'newyear', name: 'Новогодний', price: 900, limited: true, icon: chest('#7d2c2d','#e9b55b'), drops: ['xmas_stocking','ginger_cookie','winter_wreath','santa_hat','snow_globe','snow_mittens','sleigh_bell','jingle_bells','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'fighting', name: 'MMA', price: 1200, icon: chest('#6f2525','#e46b58'), drops: ['victory_medal','light_sword','ufc_strike','khabibs_papakha','mighty_arm','heroic_helmet','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'collection', name: 'Коллекционный', price: 3000, icon: chest('#493b68','#c5a5f5'), drops: ['love_potion','crystal_ball','sky_stilettos','ionic_dryer','perfume_bottle','mood_pack','liberty_figure','artisan_brick','berry_box','bling_binky','bonded_ring','bow_tie','cupid_charm','electric_skull','eternal_rose','evil_eye','flying_broom','gem_signet','genie_lamp','heart_locket','kissed_frog','magic_potion','mini_oscar','nail_bracelet','record_player','sharp_tongue','signet_ring','toy_bear','valentine_box','voodoo_doll','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'figurines', name: 'Фигурки', price: 1400, icon: chest('#3f5057','#b2c2c4'), drops: ['liberty_figure','toy_bear','rare_bird','mini_oscar','artisan_brick','kissed_frog','algorithm_cup','intelligence_cup','stars_100','stars_200','stars_350','stars_500'] },
  { id: 'nft', name: 'НФТ', price: 750, icon: chest('#5d4426','#e6bd75'), drops: ['plush_pepe', 'diamond_ring', 'durovs_glasses', 'durovs_cap', 'resistance_dog', 'precious_peach', 'scared_cat', 'heroic_helmet', 'astral_shard', 'loot_bag', 'vice_cream', 'lol_pop', 'chill_flame', 'mirage_lamp', 'snoop_dogg', 'love_candle', 'love_potion', 'snoop_cigar', 'crystal_ball', 'sky_stilettos', 'ufc_strike', 'ionic_dryer', 'neko_helmet', 'swiss_watch', 'perfume_bottle', 'stars_38'] },
  { id: 'rich', name: 'Богач', price: 1300, icon: chest('#4b3515','#f5d477'), drops: ['mood_pack','snoop_cigar','vintage_cigar','swiss_watch','durovs_glasses','durovs_cap','bow_tie'] },
  { id: 'nft2', name: 'НФТ 2', price: 600, icon: chest('#274b67','#62c8df'), drops: ['bday_candle', 'desk_calendar', 'jelly_bunny', 'jack_in_the_box', 'jester_hat', 'joyful_bundle', 'party_sparkler', 'pet_snake', 'bunny_muffin', 'jolly_chimp', 'ginger_cookie', 'snow_globe', 'moon_pendant', 'input_key', 'faith_amulet', 'top_hat', 'easter_egg', 'mousse_cake', 'money_pot', 'holiday_drink', 'winter_wreath', 'stars_30'] },
];

const CASE_ODDS = {
  pets: { pet_snake:20, bunny_muffin:20, jolly_chimp:21.47, jelly_bunny:8, toy_bear:0.3, rare_bird:0.1, kissed_frog:0.1, scared_cat:0.02, resistance_dog:0.01, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  snoop: { snoop_dogg:60.8, snoop_cigar:7, vintage_cigar:2, low_rider:0.1, westside_sign:0.1, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  newyear: { xmas_stocking:12.6, ginger_cookie:12.4, winter_wreath:10.9, santa_hat:9.3, snow_globe:9.3, snow_mittens:3.1, sleigh_bell:6.2, jingle_bells:6.2, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  fighting: { victory_medal:40.6, light_sword:15, ufc_strike:10, khabibs_papakha:4, mighty_arm:0.3, heroic_helmet:0.1, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  cigar: { snoop_cigar:60, vintage_cigar:10, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  figurines: { liberty_figure:60.06, toy_bear:3, rare_bird:6, mini_oscar:0.5, artisan_brick:0.2, kissed_frog:0.2, algorithm_cup:0.02, intelligence_cup:0.02, stars_100:12, stars_200:10, stars_350:6, stars_500:2 },
  rich: { mood_pack:99.7, snoop_cigar:0.1, vintage_cigar:0.05, swiss_watch:0.02, durovs_glasses:0.02, durovs_cap:0.11 }
};

const LEGACY_CASE_NAMES = {
  bronze: 'Бронзовый',
  gold: 'Золотой',
  ruby: 'Рубиновый',
  cosmic: 'Космический'
};

let balance = 0;
let ageConfirmed = true;
let inventory = [];
let uidCounter = 1;

let upgradeFromUid = null;
let upgradeToKey = null;
let upgradeBusy = false;
let upgradeDesiredChance = 30;
let upgradeSpinMode = 'gamble';
let upgradeLightningEnabled = false;
try { upgradeLightningEnabled = localStorage.getItem('shiro_upgrade_lightning') === 'on'; } catch (_) {}
function toggleUpgradeLightning() {
  upgradeLightningEnabled = !upgradeLightningEnabled;
  try { localStorage.setItem('shiro_upgrade_lightning', upgradeLightningEnabled ? 'on' : 'off'); } catch (_) {}
  renderUpgradeLightning();
  haptic('light');
}
function renderUpgradeLightning() {
  const button = document.getElementById('upgradeLightningToggle');
  if (!button) return;
  button.classList.toggle('is-on', upgradeLightningEnabled);
  button.setAttribute('aria-pressed', String(upgradeLightningEnabled));
  button.setAttribute('aria-label', upgradeLightningEnabled ? 'Молния включена' : 'Молния выключена');
  button.title = upgradeLightningEnabled ? 'Молния включена' : 'Ускорение выключено';
}

let freeCaseAvailable = false;
let freeCaseCooldownEnd = 0;
let isSubscribed = false;

const STARS_PER_TON = 100;
let currencyMode = (() => { try { return localStorage.getItem('shiro_currency') === 'TON' ? 'TON' : 'STARS'; } catch (_) { return 'STARS'; } })();
function fmt(n) { return Number(n || 0).toLocaleString('ru-RU'); }
function money(n) {
  const value = Number(n) || 0;
  return currencyMode === 'TON'
    ? (value / STARS_PER_TON).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' TON'
    : fmt(value) + ' Stars';
}
function toggleCurrency() {
  currencyMode = currencyMode === 'TON' ? 'STARS' : 'TON';
  try { localStorage.setItem('shiro_currency', currencyMode); } catch (_) {}
  const crashInput = document.getElementById('crashBet');
  if (crashInput && crashInput.value) {
    const oldValue = Number(String(crashInput.value).replace(',', '.'));
    if (Number.isFinite(oldValue)) crashInput.value = currencyMode === 'TON'
      ? (oldValue / STARS_PER_TON).toFixed(2)
      : String(Math.round(oldValue * STARS_PER_TON));
  }
  const minesInput=document.getElementById('minesBetInput');
  if(minesInput&&!minesInput.disabled&&minesInput.value){
    const oldValue=Number(String(minesInput.value).replace(',','.'));
    if(Number.isFinite(oldValue))minesInput.value=currencyMode==='TON'?(oldValue/STARS_PER_TON).toFixed(2):String(Math.round(oldValue*STARS_PER_TON));
  }
  updateBalanceUI();
  renderCases(); renderInventory(); renderUpgrade();
  if (selectedCaseId) openCase(selectedCaseId);
  updateCurrencyCopy();
}
function updateCurrencyCopy() {
  const button = document.getElementById('currencyToggle');
  if (button) button.textContent = currencyMode === 'TON' ? '⭐' : 'TON';
  const crashBetCurrency = document.getElementById('crashBetCurrency');
  const crashBetInput = document.getElementById('crashBet');
  const stakeInput = document.getElementById('crashStakeAmount');
  const currencyIcon = document.getElementById('crashCurrencyBetIcon');
  if(currencyIcon) currencyIcon.innerHTML = currencyMode === 'TON' ? '<path d="M24 4l19 11-19 29L5 15 24 4zm0 0v40M5 15h38" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' : '<path d="M24 4l5.7 12.1L43 18l-9.5 9.2L35.8 41 24 34.6 12.2 41l2.3-13.8L5 18l13.3-1.9L24 4z" fill="currentColor"/>';
  if(stakeInput){stakeInput.step=currencyMode==='TON'?'0.01':'1';stakeInput.min=currencyMode==='TON'?'0.01':'1';}
  const stakeLabel=document.getElementById('crashStakeCurrencyLabel');if(stakeLabel)stakeLabel.textContent=currencyMode==='TON'?'TON':'Stars';
  renderMinesCurrency();
  const crashStarsOption = document.querySelector('#crashWagerMode option[value="stars"]');
  if (crashBetCurrency) crashBetCurrency.textContent = currencyMode === 'TON' ? 'TON' : 'Stars';
  if (crashStarsOption) crashStarsOption.textContent = 'Ставка ' + (currencyMode === 'TON' ? 'TON' : 'Stars');
  if (crashBetInput) {
    crashBetInput.step = currencyMode === 'TON' ? '0.01' : '1';
    crashBetInput.min = currencyMode === 'TON' ? '0.01' : '1';
    crashBetInput.setAttribute('aria-label', 'Размер ставки в ' + (currencyMode === 'TON' ? 'TON' : 'Stars'));
  }
  const promo = document.getElementById('profilePromoBadge');
  if (promo) promo.textContent = '+ ' + money(10) + ' / 24 ч';
  const dailyTitle = document.querySelector('#page-inventory .promo-heading');
  if (dailyTitle) dailyTitle.textContent = '🎁 Награда за ник · ' + money(10);
  const dailyBtn = document.getElementById('dailyNameRewardBtn');
  if (dailyBtn && !dailyBtn.disabled) dailyBtn.textContent = 'Проверить и забрать ' + money(10);
  const dailyText = document.getElementById('dailyNameRewardText');
  if (dailyText) dailyText.textContent = 'Добавь @ShiroGiftsBot в отображаемое имя Telegram и забирай ' + money(10) + ' раз в 24 часа.';
}
function updateBalanceUI() {
  const icon = document.getElementById('balanceCurrencyIcon');
  const value = document.getElementById('balanceVal');
  if (icon) icon.innerHTML = currencyMode === 'TON' ? IC.ton : IC.star;
  if (value) value.textContent = currencyMode === 'TON'
    ? (balance / STARS_PER_TON).toLocaleString('ru-RU', { maximumFractionDigits: 2 })
    : fmt(balance);
  updateCurrencyCopy();
}

async function apiRequest(path, options = {}) {
  const initData = tg?.initData || '';
  if (!initData) throw new Error('Откройте приложение через Telegram, чтобы войти в аккаунт.');
  const response = await fetch(path, {
    ...options,
    headers: {
      'content-type': 'application/json',
      'x-telegram-init-data': initData,
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || 'Ошибка сервера');
  return data;
}

function renderProfile() {
  const user = tg?.initDataUnsafe?.user || {};
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim() || 'Игрок ShiroGifts';
  const nameEl = document.getElementById('profileName');
  const usernameEl = document.getElementById('profileUsername');
  const idEl = document.getElementById('profileTelegramId');
  const headerName = document.getElementById('headerName');
  if (nameEl) nameEl.textContent = displayName;
  if (usernameEl) usernameEl.textContent = user.username ? '@' + user.username : 'Профиль Telegram';
  if (idEl) idEl.textContent = user.id ? 'ID: ' + user.id : '';
  if (headerName) headerName.textContent = user.username ? '@' + user.username : displayName;
  const initials = displayName.split(' ').filter(Boolean).map(x => x[0]).join('').slice(0,2).toUpperCase() || 'S';
  ['profileAvatar','headerAvatar'].forEach(id => {
    const avatarEl = document.getElementById(id);
    if (!avatarEl) return;
    avatarEl.replaceChildren();
    if (user.photo_url) {
      const img = document.createElement('img');
      img.src = user.photo_url; img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onerror = () => { avatarEl.textContent = initials; };
      avatarEl.appendChild(img);
    } else avatarEl.textContent = initials;
  });
}

async function loadAccount() {
  try {
    const data = await apiRequest('/api/me');
    if (data.ageConfirmed) {
      try {
        const catalogData = await apiRequest('/api/upgrade/catalog');
        for (const gift of (catalogData.gifts || [])) {
          if (GIFTS[gift.key]) {
            GIFTS[gift.key].price = Number(gift.value) || GIFTS[gift.key].price;
            GIFTS[gift.key].name = gift.name || GIFTS[gift.key].name;
            GIFTS[gift.key].rarity = gift.rarity || GIFTS[gift.key].rarity;
          }
        }
      } catch (catalogError) {
        console.warn('[UPGRADE CATALOG] Using bundled gift prices:', catalogError.message);
      }
    }
    balance = Number(data.balance) || 0;
    ageConfirmed = true;
    referralsCount = Number(data.referralsCount) || 0;
    renderRef();
    renderProfile();

    const serverInventory = (data.inventory || []).map(item => ({
      uid: String(item.id), gift: item.item_key, status: item.status,
      name: item.name, emoji: item.emoji, rarity: item.rarity,
      price: Number(item.value_stars) || 0
    }));
    if (isOwnerDemoActive() && demoInventorySnapshot) {
      const temporaryDemoItems = inventory.filter(item => item.demo === true);
      inventory = [...serverInventory, ...temporaryDemoItems];
    } else {
      inventory = serverInventory;
    }
    updateBalanceUI();
    renderInventory();
    renderUpgrade();
    renderCrashGiftPicker();
    if (ageConfirmed) loadFreeCaseStatus();
    loadDailyNameRewardStatus();
    if (ageConfirmed) checkPendingTonPayment();
  } catch (error) {
    // Account errors are reported separately; never show an age-confirmation gate.
    toast(error.message, true);
  }
}

async function topUpStars() {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  if (!tg?.initData) return toast('Откройте Mini App через Telegram.', true);
  const balanceBeforePayment = balance;
  const raw = window.prompt('Пополнение баланса через Telegram Stars.\n\nВведите сумму от 5 до 10000 Stars.', '50');
  if (raw === null) return;
  const amount = Number(raw);
  if (!Number.isSafeInteger(amount) || amount < 5 || amount > 10000) {
    return toast('Введите целое число от 5 до 10000.', true);
  }
  try {
    const result = await apiRequest('/api/payments/invoice', {
      method: 'POST', body: JSON.stringify({ amount })
    });
    if (typeof tg.openInvoice !== 'function') {
      window.open(result.invoiceUrl, '_blank');
      return;
    }
    tg.openInvoice(result.invoiceUrl, async status => {
      if (status === 'paid') {
        toast('Платёж подтверждён. Обновляем баланс…');
        for (let i = 0; i < 8; i++) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          await loadAccount();
          if (balance >= balanceBeforePayment + amount) break;
        }
      } else if (status === 'failed') toast('Оплата не прошла.', true);
    });
  } catch (error) {
    toast(error.message, true);
  }
}

let tonConnectUI = null;
let tonPendingCheckInFlight = false;
async function checkPendingTonPayment() {
  if (tonPendingCheckInFlight || !ageConfirmed) return;
  let intentId = null;
  try { intentId = localStorage.getItem('shiro_ton_pending'); } catch (_) {}
  if (!intentId) return;
  tonPendingCheckInFlight = true;
  try {
    const check = await apiRequest('/api/ton/verify', {
      method: 'POST', body: JSON.stringify({ intentId })
    });
    if (check.status === 'paid') {
      balance = Number(check.balance) || balance;
      try { localStorage.removeItem('shiro_ton_pending'); } catch (_) {}
      updateBalanceUI();
      toast('TON-платёж подтверждён. Баланс пополнен!');
    } else if (check.status === 'expired') {
      try { localStorage.removeItem('shiro_ton_pending'); } catch (_) {}
    }
  } catch (_) {
    // Keep the intent so the next app open can retry verification.
  } finally { tonPendingCheckInFlight = false; }
}
function getTonConnectUI() {
  if (tonConnectUI) return tonConnectUI;
  const UI = window.TON_CONNECT_UI && window.TON_CONNECT_UI.TonConnectUI;
  if (!UI) throw new Error('TON Connect не загрузился. Обнови приложение и попробуй ещё раз.');
  tonConnectUI = new UI({ manifestUrl: location.origin + '/tonconnect-manifest.json' });
  return tonConnectUI;
}
async function connectTonWallet() {
  const ui = getTonConnectUI();
  await ui.connectionRestored;
  if (ui.wallet) return ui.wallet;
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {};
    const timeout = setTimeout(() => { unsubscribe(); reject(new Error('Подключение кошелька отменено или истекло.')); }, 120000);
    unsubscribe = ui.onStatusChange(wallet => {
      if (wallet) { clearTimeout(timeout); unsubscribe(); resolve(wallet); }
    });
    ui.openModal().catch(error => { clearTimeout(timeout); unsubscribe(); reject(error); });
  });
}
async function topUpTon() {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  if (!tg?.initData) return toast('Открой приложение через Telegram.', true);
  try {
    const wallet = await connectTonWallet();
    const rawTon = window.prompt('Пополнение через TON.\nКурс: 1 TON = 100 игровых Stars.\nВведите сумму от 0,05 до 100 TON (шаг 0,01).', '0.5');
    if (rawTon === null) return;
    const ton = Number(String(rawTon).replace(',', '.'));
    const amountStars = Math.round(ton * STARS_PER_TON);
    if (!Number.isFinite(ton) || amountStars < 5 || amountStars > 10000 || Math.abs(ton - amountStars / STARS_PER_TON) > 0.000001) {
      return toast('Сумма должна быть от 0,05 до 100 TON с шагом 0,01.', true);
    }
    const intent = await apiRequest('/api/ton/intent', {
      method: 'POST',
      body: JSON.stringify({ amountStars, senderAddress: wallet.account.address })
    });
    try { localStorage.setItem('shiro_ton_pending', intent.intentId); } catch (_) {}
    toast('К отправке: ' + (Number(intent.amountNanotons) / 1e9).toFixed(9) + ' TON. Подтверди перевод в кошельке.', false, 6000);
    await getTonConnectUI().sendTransaction({
      validUntil: Math.floor(Date.now() / 1000) + 300,
      network: '-239',
      messages: [{ address: intent.walletAddress, amount: intent.amountNanotons }]
    });
    toast('Перевод отправлен. Проверяем сеть TON…', false, 5000);
    for (let i = 0; i < 30; i++) {
      await new Promise(resolve => setTimeout(resolve, 4000));
      const check = await apiRequest('/api/ton/verify', {
        method: 'POST', body: JSON.stringify({ intentId: intent.intentId })
      });
      if (check.status === 'paid') {
        balance = Number(check.balance) || balance;
        try { localStorage.removeItem('shiro_ton_pending'); } catch (_) {}
        updateBalanceUI();
        toast('TON-платёж подтверждён. Баланс пополнен!');
        return;
      }
      if (check.status === 'expired') {
        try { localStorage.removeItem('shiro_ton_pending'); } catch (_) {}
        return toast('Срок оплаты истёк. Создай новый платёж.', true);
      }
    }
    toast('Перевод отправлен, но подтверждение ещё не пришло. Нажми «+» позже и проверь статус.', true, 6000);
  } catch (error) {
    toast(error.message || 'Не удалось выполнить TON-платёж.', true, 5000);
  }
}
async function topUp() {
  return currencyMode === 'TON' ? topUpTon() : topUpStars();
}

let toastTimer;
function toast(msg, isError, duration = 2200) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.toggle('error', !!isError);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), duration);
}

function showLoader(text) {
  document.getElementById('loaderText').textContent = text || 'Загрузка...';
  document.getElementById('loader').classList.add('show');
}
function hideLoader() { document.getElementById('loader').classList.remove('show'); }
function mockApi(fn, delay = 450) {
  return new Promise(resolve => setTimeout(() => resolve(fn()), delay));
}

/* ===== ОНЛАЙН-СЧЁТЧИК (только реальные данные) ===== */
// Число приходит с сервера (уникальные активные пользователи за последние ~2 мин).
let demoOnlineOverride = null;
let demoInventorySnapshot = null;
let demoInventoryCounter = 1;
function isOwnerDemoActive() {
  return String(tg?.initDataUnsafe?.user?.id || '') === '8159031701' && !!document.getElementById('demoModeEnabled')?.checked;
}
function addDemoInventoryGift(key) {
  const gift = GIFTS[key];
  if (!gift) return false;
  inventory.push({ uid: 'demo-' + Date.now() + '-' + (demoInventoryCounter++), gift: key, status: 'owned', name: gift.name, emoji: gift.img, rarity: gift.rarity || 'ДЕМО', price: Number(gift.price) || 0, demo: true });
  renderInventory(); renderUpgrade();
  return true;
}
function removeDemoInventoryItem(uid) {
  inventory = inventory.filter(item => item.uid !== uid);
  if (upgradeFromUid === uid) upgradeFromUid = null;
  renderInventory(); renderUpgrade();
}
function setOnline(n) {
  const el = document.getElementById('onlineCount');
  const adminEl = document.getElementById('adminOnlineCount');
  const shown = demoOnlineOverride === null ? n : demoOnlineOverride;
  const value = Number.isFinite(shown) ? fmt(shown) : '—';
  if (el) el.textContent = value;
  if (adminEl) adminEl.textContent = fmt(Number.isFinite(n) ? n : 0);
}
function applyDemoOnline() {
  if (String(tg?.initDataUnsafe?.user?.id || '') !== '8159031701') return;
  const raw = document.getElementById('demoOnlineValue')?.value ?? '';
  demoOnlineOverride = raw === '' ? null : Math.max(0, Math.min(999999, Math.floor(Number(raw)||0)));
  refreshOnlineCount();
}
function clearDemoOnline() {
  demoOnlineOverride = null;
  const input=document.getElementById('demoOnlineValue'); if(input) input.value='';
  refreshOnlineCount();
}
function updateDemoMode() {
  if (String(tg?.initDataUnsafe?.user?.id || '') !== '8159031701') return;
  const enabled=!!document.getElementById('demoModeEnabled')?.checked;
  if (enabled && !demoInventorySnapshot) {
    demoInventorySnapshot = inventory.map(item => ({ ...item }));
  } else if (!enabled && demoInventorySnapshot) {
    inventory = demoInventorySnapshot.map(item => ({ ...item }));
    demoInventorySnapshot = null;
    upgradeFromUid = null; upgradeToKey = null;
    renderInventory(); renderUpgrade();
  }
  document.body.classList.toggle('owner-demo-mode',enabled);
  updateDemoBoostUI();
  toast(enabled ? '🎬 Запись включена: результаты временно добавляются в демо-инвентарь.' : 'Запись выключена: исходный инвентарь восстановлен.');
}
function updateDemoBoostUI() {
  if (String(tg?.initDataUnsafe?.user?.id || '') !== '8159031701') return;
  const enabled = !!document.getElementById('demoBoostEnabled')?.checked;
  const status = document.getElementById('demoBoostStatus');
  const button = document.getElementById('disableDemoBoostBtn');
  if (status) status.textContent = enabled ? 'Подкрутка включена: используются заданные тестовые проценты.' : 'Подкрутка выключена: используются обычные шансы.';
  if (button) button.disabled = !enabled;
  if (document.getElementById('upgradeBtn')) renderUpgrade();
}
function disableDemoBoost() {
  if (String(tg?.initDataUnsafe?.user?.id || '') !== '8159031701') return;
  const toggle = document.getElementById('demoBoostEnabled');
  if (toggle) toggle.checked = false;
  updateDemoBoostUI();
  toast('Подкрутка выключена. Режим записи остался включён.', false, 4500);
}

async function loadSuperModeSetting() {
  const input = document.getElementById('superModeToggle');
  const status = document.getElementById('superModeStatus');
  if (!input || !tg?.initData) return;
  try {
    const response = await fetch('/api/admin/settings/supermode', { cache:'no-store', headers:{'x-telegram-init-data':tg.initData} });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'load_failed');
    input.checked = !!data.enabled;
    if (status) status.textContent = data.enabled ? 'Суперрежим включён · порог 1 000 Stars · множитель ×2' : 'Суперрежим выключен';
  } catch (_) { if (status) status.textContent = 'Не удалось загрузить настройку'; }
}
async function saveSuperModeSetting(enabled) {
  const input = document.getElementById('superModeToggle');
  const status = document.getElementById('superModeStatus');
  if (!tg?.initData) return;
  if (status) status.textContent = 'Сохраняю…';
  try {
    const response = await fetch('/api/admin/settings/supermode', {
      method:'POST', headers:{'content-type':'application/json','x-telegram-init-data':tg.initData},
      body:JSON.stringify({enabled:!!enabled})
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'save_failed');
    if (status) status.textContent = data.enabled ? 'Суперрежим включён · порог 1 000 Stars · множитель ×2' : 'Суперрежим выключен';
  } catch (_) {
    if (input) input.checked = !enabled;
    if (status) status.textContent = 'Не удалось сохранить. Проверь доступ администратора.';
  }
}
loadSuperModeSetting();

let onlineRefreshInFlight = false;
async function refreshOnlineCount() {
  if (document.hidden || onlineRefreshInFlight) return;
  const initData = tg?.initData || '';
  if (!initData) return;
  onlineRefreshInFlight = true;
  try {
    const response = await fetch('/api/online', {
      cache: 'no-store',
      headers: { 'x-telegram-init-data': initData }
    });
    const data = await response.json();
    if (response.ok && data && data.ok) setOnline(Number(data.online));
  } catch (_) {
  } finally {
    onlineRefreshInFlight = false;
  }
}
refreshOnlineCount();
setInterval(() => {
  if (!document.hidden) refreshOnlineCount();
}, 30000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshOnlineCount();
});
tg?.onEvent?.('activated', refreshOnlineCount);

/* ===== БЕСПЛАТНЫЙ КЕЙС ===== */
function formatFreeCaseWait() {
  const ms = Math.max(0, freeCaseCooldownEnd - Date.now());
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  return hours > 0 ? `через ${hours} ч. ${minutes} мин.` : `через ${minutes} мин.`;
}
async function loadFreeCaseStatus() {
  try {
    const data = await apiRequest('/api/cases/free/status');
    freeCaseAvailable = !!data.available;
    freeCaseCooldownEnd = data.nextClaimAt ? new Date(data.nextClaimAt).getTime() : 0;
    renderCases();
  } catch (_) {
    freeCaseAvailable = false;
    renderCases();
  }
}

const CHANNEL_USERNAME = 'ShiroGifts';
let awaitingSub = false;
async function checkSubscription() {
  try {
    const result = await apiRequest('/api/subscription/status');
    isSubscribed = !!result.isMember;
    renderCases();
    if (isSubscribed) {
      awaitingSub = false; haptic('success'); toast('Подписка подтверждена!');
      loadFreeCaseStatus();
    } else {
      toast('Подпишитесь на @' + CHANNEL_USERNAME + ' и нажмите проверку ещё раз.', true);
      awaitingSub = true;
      const url = 'https://t.me/' + CHANNEL_USERNAME;
      if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
    }
  } catch (error) {
    isSubscribed = false; renderCases();
    toast('Не удалось проверить подписку. Попробуйте ещё раз.', true);
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && awaitingSub) { awaitingSub = false; checkSubscription(); } });
tg?.onEvent?.('activated', () => { if (awaitingSub) { awaitingSub = false; checkSubscription(); } });

let pendingFreeCaseRequestId = null;
async function tryFreeCase() {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  if (!isSubscribed) return checkSubscription();
  if (!freeCaseAvailable) {
    await loadFreeCaseStatus();
    if (!freeCaseAvailable) return toast('Бесплатный кейс будет доступен ' + formatFreeCaseWait(), true);
  }
  const c = CASES.find(x => x.id === 'bronze');
  if (!pendingFreeCaseRequestId) pendingFreeCaseRequestId = crypto.randomUUID();
  try {
    const data = await apiRequest('/api/cases/free/open', {
      method: 'POST', body: JSON.stringify({ requestId: pendingFreeCaseRequestId })
    });
    pendingFreeCaseRequestId = null;
    balance = Number(data.balance) || 0;
    updateBalanceUI();
    freeCaseAvailable = false;
    freeCaseCooldownEnd = Date.now() + 72 * 60 * 60 * 1000;
    renderCases();
    haptic('success');
    const winnerKey = data.reward.type === 'stars' ? 'stars_' + data.reward.amount : data.reward.type === 'nothing' ? 'nothing' : data.reward.key;
    showCaseOverlay(c, winnerKey, true, false, caseFastOpen, data.reward.type==='gift'&&data.reward.inventoryId?[String(data.reward.inventoryId)]:[]);
  } catch (error) {
    if (error.message === 'free_case_cooldown') {
      pendingFreeCaseRequestId = null;
      await loadFreeCaseStatus();
      toast('Бесплатный кейс будет доступен ' + formatFreeCaseWait(), true);
    } else if (error.message === 'subscription_required') {
      isSubscribed = false; renderCases(); checkSubscription();
    } else {
      toast(error.message, true);
    }
  }
}

/* ===== ЕЖЕДНЕВНЫЕ 25 STARS ЗА НИК ===== */
let dailyNameRewardNextAt = 0;
let dailyNameRewardBusy = false;
async function loadDailyNameRewardStatus() {
  try {
    const data = await apiRequest('/api/daily-name-reward/status');
    dailyNameRewardNextAt = data.nextClaimAt ? new Date(data.nextClaimAt).getTime() : 0;
    const text = document.getElementById('dailyNameRewardText');
    const button = document.getElementById('dailyNameRewardBtn');
    const status = document.getElementById('dailyNameRewardStatus');
    const promoBadge = document.getElementById('profilePromoBadge');
    if (promoBadge) promoBadge.style.display = data.hasTag ? 'inline-flex' : 'none';
    if (!data.hasTag) {
      text.textContent = 'Добавь @ShiroGiftsBot в отображаемое имя Telegram (именно имя, не @username), затем нажми «Проверить ник».';
      button.disabled = false;
      button.textContent = 'Проверить ник';
      status.textContent = '';
    } else if (!data.canClaim) {
      text.textContent = 'Упоминание бота найдено! Следующая награда доступна через 24 часа после прошлого получения.';
      button.disabled = true;
      button.textContent = money(10) + ' уже получены';
      status.textContent = dailyNameRewardNextAt ? 'Следующая награда: ' + new Date(dailyNameRewardNextAt).toLocaleString('ru-RU') : '';
    } else {
      text.textContent = 'Упоминание @ShiroGiftsBot найдено в имени. Забирай ' + money(10) + '!';
      button.disabled = false;
      button.textContent = 'Забрать ' + money(10);
      status.textContent = '';
    }
  } catch (_) {}
}
async function claimDailyNameReward() {
  if (dailyNameRewardBusy) return;
  const button = document.getElementById('dailyNameRewardBtn');
  dailyNameRewardBusy = true;
  button.disabled = true;
  button.textContent = 'Проверяем…';
  try {
    const data = await apiRequest('/api/daily-name-reward/claim', { method: 'POST', body: '{}' });
    balance = Number(data.balance) || 0;
    updateBalanceUI();
    dailyNameRewardNextAt = data.nextClaimAt ? new Date(data.nextClaimAt).getTime() : Date.now() + 86400000;
    haptic('success');
    toast('Начислено ' + money(10) + '!');
    await loadDailyNameRewardStatus();
  } catch (error) {
    if (error.message === 'daily_name_tag_required') {
      document.getElementById('dailyNameRewardText').textContent = 'Не нашли @ShiroGiftsBot в отображаемом имени Telegram. Добавь его именно в имя профиля, затем нажми «Проверить ник».';
      document.getElementById('dailyNameRewardStatus').textContent = 'Проверка не прошла: одного @username недостаточно. Измени отображаемое имя и повтори проверку.';
      toast('Не нашли @ShiroGiftsBot в отображаемом имени. Добавь его именно в имя профиля Telegram.', true, 8000);
    } else if (error.message === 'daily_reward_cooldown') {
      await loadDailyNameRewardStatus();
      toast('Награду можно получать раз в 24 часа.', true);
    } else toast(error.message, true);
  } finally {
    dailyNameRewardBusy = false;
    await loadDailyNameRewardStatus();
  }
}

function refreshPepeEasterEggs(pageName) {
  document.querySelectorAll('.pepe-easter-egg').forEach(node => node.remove());
  // One tiny, uncommon easter egg at a time. It sits on a panel edge and never intercepts taps.
  if (Math.random() > 0.10) return;
  const selectors = [
    ['.balance', 'balance'],
    ['#page-cases .hero-panel', 'panel'],
    ['#page-inventory .profile-hero', 'panel'],
    ['#page-upgrade .upgrade-box', 'upgrade']
  ];
  const candidates = selectors
    .map(([selector, kind]) => ({ anchor: document.querySelector(selector), kind }))
    .filter(item => item.anchor && item.anchor.getClientRects().length);
  if (!candidates.length) return;
  const selected = candidates[Math.floor(Math.random() * candidates.length)];
  const match = String(GIFTS?.plush_pepe?.img || '').match(/src=["']([^"']+)["']/i);
  if (!match) return;
  const pepe = document.createElement('img');
  pepe.className = 'pepe-easter-egg pepe-on-' + selected.kind;
  pepe.src = match[1];
  pepe.alt = '';
  pepe.setAttribute('aria-hidden', 'true');
  pepe.loading = 'lazy';
  pepe.onerror = () => pepe.remove();
  selected.anchor.appendChild(pepe);
}
function switchPage(name) {
  document.body.classList.toggle('upgrade-page-active', name === 'upgrade');
  if (document.getElementById('casePreview')?.classList.contains('show')) closeCasePreview();
  if (document.getElementById('upgradePickerBackdrop')?.classList.contains('show')) closeUpgradePicker();
  if (document.getElementById('crashGiftPickerBackdrop')?.classList.contains('show')) closeCrashGiftPicker();
  if (document.getElementById('crashStakePickerBackdrop')?.classList.contains('show')) closeCrashStakePicker();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const nextPage = document.getElementById('page-' + name);
  if (nextPage) nextPage.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.page === name));
  requestAnimationFrame(() => {
    document.body.style.overflowY = 'auto';
    document.body.style.overflowX = 'hidden';
    document.documentElement.style.overflowY = 'auto';
    window.scrollTo(0,0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    if (nextPage) nextPage.scrollTop = 0;
  });
  haptic();
  if (name === 'crash') { initCrashCanvas(); startCrashAnimation(); startCrashFeed(); startCrashPolling(); }
  else { stopCrashAnimation(); stopCrashPolling(); }
  if (name === 'inventory') { renderProfile(); renderInventory(); }
  if (name === 'upgrade') renderUpgrade();
  if (name === 'mines') { renderMinesCurrency(); if (ageConfirmed) loadMinesState(); }
  if (name === 'promo') { loadPromoAdminStatus(); togglePromoMode(); }
  refreshPepeEasterEggs(name);
}
async function loadDynamicNftPrices() {
  try {
    const data = await apiRequest('/api/cases/nft/prices');
    for (const [key, price] of Object.entries(data.prices || {})) {
      if (GIFTS[key] && Number(price) > 0) GIFTS[key].price = Number(price);
    }
    renderCases();
  } catch (error) {
    console.warn('[NFT PRICES] Could not load latest price map:', error.message);
  }
}

function renderCases() {
  const grid = document.getElementById('casesGrid');
  let html = '';
  if (isSubscribed) {
    html += `
      <div class="case-card tier-free" onclick="tryFreeCase()" style="grid-column:1/-1;">
        <div class="badge">БЕСПЛАТНО</div>
        <div class="gift-img">${casePhoto}</div>
        <div class="name">Кейс подписчика</div>
        <div class="price">${freeCaseAvailable ? 'Забрать сейчас' : 'Доступен ' + formatFreeCaseWait()}</div>
      </div>`;
  } else {
    html += `
      <div class="case-card tier-lock" onclick="tryFreeCase()" style="grid-column:1/-1;">
        <div class="badge sub">ПОДПИСКА</div>
        <div class="gift-img">${casePhoto}</div>
        <div class="name">Кейс подписчика</div>
        <div class="price">Подпишитесь на канал</div>
      </div>`;
  }
  html += `
      <div class="case-card tier-free" onclick="openPromoCase()" style="border-color:var(--gold)">
        <div class="badge">ПО ПРОМОКОДУ</div>
        <div class="gift-img">${imageAsset(CHEST_ART, 'Бесплатный кейс')}</div>
        <div class="name">Бесплатный кейс</div>
        <div class="price">Ввести промокод</div>
      </div>`;
  html += CASES.slice().sort((a,b) => a.price - b.price).map(c => {
    const hasNft = c.id === 'nft2' || c.drops.some(key => key === 'random_nft' || key.includes('pepe') || key.includes('nft') || String(GIFTS[key]?.rarity || '').toUpperCase().includes('NFT') || ['diamond_ring','durovs_glasses','durovs_cap','resistance_dog','precious_peach','scared_cat','heroic_helmet','astral_shard','loot_bag'].includes(key));
    const jackpot = c.id === 'diamond';
    const tag = c.limited ? '<div class="badge limited">LIMITED</div>' : jackpot ? '<div class="jackpot-tag">ДЖЕКПОТ</div>' : '';
    const nftHint = (hasNft || jackpot) ? '<div class="nft-hint">Можно получить NFT</div>' : '';
    return `
      <div class="case-card tier-${c.id}" onclick="openCase('${c.id}')">
        ${tag}
        <div class="gift-img">${imageAsset(c.id === 'figurines' ? FIGURINES_CASE_ART : c.id === 'silver' ? SILVER_CASE_ART + '?v=2' : CHEST_ART, c.id === 'figurines' ? 'Серебряный чемодан с фигурками' : c.id === 'silver' ? 'Серебряный чемодан с часами и фигуркой' : 'Сундук ' + c.name)}</div>
        <div class="name">${c.name}</div>
        <div class="price">${money(c.price)}</div>
        ${nftHint}
      </div>`;
  }).join('');
  grid.innerHTML = html;
}

function pickWeighted(drops) {
  const total = drops.reduce((s, d) => s + d.weight, 0);
  let r = Math.random() * total;
  for (const d of drops) { r -= d.weight; if (r <= 0) return d.gift; }
  return drops[drops.length - 1].gift;
}

let selectedCaseId = null;
let selectedCaseCount = 1;
let pendingCaseRequestIds = null;
let caseFastOpen = false;
try { caseFastOpen = localStorage.getItem('shiro_fast_case_open') === 'on'; } catch(e) {}
function syncCaseFastToggle() {
  const button=document.getElementById('caseFastOpenToggle');
  if(!button)return;
  button.classList.toggle('is-on',caseFastOpen);
  button.setAttribute('aria-pressed',String(caseFastOpen));
  button.setAttribute('aria-label',caseFastOpen?'Быстрое открытие включено':'Быстрое открытие выключено');
  button.title=caseFastOpen?'Быстрое открытие включено':'Быстрое открытие выключено';
  const label=button.querySelector('.case-lightning-label');
  if(label)label.textContent=caseFastOpen?'Быстрое открытие':'Обычная прокрутка';
}
function setCaseFastOpen(enabled) {
  caseFastOpen = !!enabled;
  try { localStorage.setItem('shiro_fast_case_open', caseFastOpen ? 'on' : 'off'); } catch(e) {}
  syncCaseFastToggle();
  haptic('light');
}
syncCaseFastToggle();
function dropMeta(key) {
  if (key === 'nothing') return { img: '<span class="empty-reward">∅</span>', name: 'Ничего', type: 'nothing' };
  if (key.startsWith('stars_')) {
    const amount = Number(key.slice(6));
    return { img: currencyMode === 'TON' ? IC.ton : IC.star, name: `+${money(amount)}`, amount, type: 'stars' };
  }
  const gift = GIFTS[key];
  return gift ? { img: gift.img, name: gift.name, price: gift.price, rarity: gift.rarity || 'Подарок', type: 'gift' } : { img: '🎁', name: 'Подарок', type: 'gift', rarity: 'Обычный' };
}

function shuffled(items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function dropRarityInfo(item) {
  const rarity = String(item?.rarity || '').toLowerCase();
  if (item?.type === 'nothing') return { cls: 'rarity-empty', label: 'Пусто' };
  if (rarity.includes('мифич')) return { cls: 'rarity-mythic', label: 'Мифический' };
  if (rarity.includes('легендар')) return { cls: 'rarity-legendary', label: 'Легендарный' };
  if (rarity.includes('эпич')) return { cls: 'rarity-epic', label: 'Эпический' };
  if (rarity.includes('редк')) return { cls: 'rarity-rare', label: 'Редкий' };
  if (rarity.includes('nft')) return { cls: rarity.includes('джекпот') ? 'rarity-legendary' : 'rarity-nft', label: rarity.includes('джекпот') ? 'Джекпот NFT' : 'NFT' };
  return { cls: 'rarity-common', label: 'Обычный' };
}
function openCase(caseId, preserveCount = false) {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  const c = CASES.find(x => x.id === caseId);
  if (!c) return;
  selectedCaseId = caseId;
  if (!preserveCount) selectedCaseCount = 1;
  selectedCaseCount = Math.max(1, Math.min(5, Number(selectedCaseCount) || 1));
  document.querySelectorAll("#caseQuantity button").forEach(button => button.classList.toggle("active", Number(button.dataset.count) === selectedCaseCount));
  pendingCaseRequestIds = null;
  document.getElementById('previewTitle').textContent = c.name;
  const previewArt = document.getElementById('previewArt');
  previewArt.className = 'case-preview-art tier-' + c.id;
  previewArt.innerHTML = imageAsset(c.id === 'figurines' ? FIGURINES_CASE_ART : c.id === 'silver' ? SILVER_CASE_ART + '?v=2' : CHEST_ART, c.id === 'figurines' ? 'Серебряный чемодан с фигурками' : c.id === 'silver' ? 'Серебряный чемодан с часами и фигуркой' : 'Сундук ' + c.name);
  const previewTotal = c.price * selectedCaseCount;
  document.getElementById('previewPrice').textContent = money(previewTotal);
  const fastToggle = document.getElementById('caseFastOpenToggle');
  if (fastToggle) fastToggle.checked = caseFastOpen;
  const btn = document.getElementById('previewOpenBtn');
  btn.style.display = '';
  btn.onclick = confirmOpenCase;
  btn.textContent = selectedCaseCount > 1 ? 'Открыть ' + selectedCaseCount + ' · ' + money(previewTotal) : 'Открыть за ' + money(previewTotal);
  btn.disabled = false;
  document.getElementById('caseQuantity').style.display = '';
  document.querySelector('.case-preview-drops-title').style.display = '';
  document.getElementById('previewDrops').style.display = '';
  document.getElementById('promoCaseEntry').style.display = 'none';
  const drops = c.drops.slice().sort((a,b) => {
    const rank = key => { const r=dropRarityInfo(dropMeta(key)).label; return ({'Джекпот NFT':7,'Мифический':6,'Легендарный':5,'NFT':4,'Эпический':3,'Редкий':2,'Обычный':1,'Пусто':0})[r] ?? 0; };
    const rankDiff = rank(b)-rank(a);
    if (rankDiff) return rankDiff;
    const value = key => { const item=dropMeta(key); return item.type === 'stars' ? Number(item.amount)||0 : Number(item.price)||0; };
    return value(b)-value(a);
  });

  const odds = CASE_ODDS[c.id] || {};
  const formatChance = value => Number(value).toLocaleString('ru-RU',{maximumFractionDigits:2}) + '%';
  document.getElementById('previewDrops').innerHTML = drops.map(key => {
    const item = dropMeta(key);
    const rarity = dropRarityInfo(item);
    const priceText = item.type === 'nothing' ? '—' : item.type === 'stars' ? '+' + money(item.amount) : money(item.price || 0);
    const chance = '';
    return `<div class="preview-drop ${rarity.cls}"><div class="drop-price">${priceText}</div><div class="drop-img">${item.img}</div><div class="drop-name">${item.name}</div><div class="drop-rarity">${rarity.label}</div>${chance}${key === 'plush_pepe_royal' ? '<div class="jackpot-item-label">★ ДЖЕКПОТ ★</div>' : ''}</div>`;
  }).join('');
  document.getElementById('page-cases').classList.add('case-preview-active');
  document.getElementById('casePreview').classList.add('show');
  haptic('light'); playUiSound('preview');
}
function selectCaseCount(count) {
  selectedCaseCount = Math.max(1, Math.min(5, Number(count) || 1));
  document.querySelectorAll('#caseQuantity button').forEach(button => button.classList.toggle('active', Number(button.dataset.count) === selectedCaseCount));
  pendingCaseRequestIds = null;
  const c = CASES.find(x => x.id === selectedCaseId);
  if (!c) return;
  const total = c.price * selectedCaseCount;
  document.getElementById('previewPrice').textContent = money(total);
  document.getElementById('previewOpenBtn').textContent = 'Открыть ' + selectedCaseCount + ' · ' + money(total);
}
function closeCasePreview() {
  document.getElementById('casePreview').classList.remove('show');
  document.getElementById('page-cases').classList.remove('case-preview-active');
  document.getElementById('caseQuantity').style.display = '';
  document.querySelector('.case-preview-drops-title').style.display = '';
  document.getElementById('previewDrops').style.display = '';
  document.getElementById('promoCaseEntry').style.display = 'none';
  const openBtn = document.getElementById('previewOpenBtn');
  openBtn.onclick = confirmOpenCase;
  selectedCaseId = null;
  pendingCaseRequestIds = null;
}
function repeatCaseOpen() {
  const caseId = lastOpenedCaseId;
  if (!caseId || !CASES.some(item => item.id === caseId)) return toast('Не удалось определить кейс. Откройте его заново.', true);
  selectedCaseId = caseId;
  selectedCaseCount = Math.max(1, Math.min(5, Number(lastOpenedCaseCount) || 1));
  document.getElementById('caseOverlay').classList.remove('show');
  document.getElementById('rouletteMulti').classList.remove('is-finished');
  openCase(caseId, true);
}
async function confirmOpenCase() {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  const c = CASES.find(x => x.id === selectedCaseId);
  if (!c) return;
  const ownerDemoEnabled = String(tg?.initDataUnsafe?.user?.id || '') === '8159031701'
    && !!document.getElementById('demoModeEnabled')?.checked;
  if (!ownerDemoEnabled && balance < c.price) { haptic('error'); return toast('Недостаточно ' + (currencyMode === 'TON' ? 'TON' : 'Stars') + ' для открытия кейса.', true); }
  const btn = document.getElementById('previewOpenBtn');
  const count = selectedCaseCount;
  if (!ownerDemoEnabled && balance < c.price * count) { haptic('error'); return toast('Недостаточно ' + (currencyMode === 'TON' ? 'TON' : 'Stars') + ' для открытия ' + count + ' кейсов.', true); }
  btn.disabled = true;
  btn.textContent = 'Открываем ' + count + '…';
  if (!pendingCaseRequestIds || pendingCaseRequestIds.length !== count) pendingCaseRequestIds = Array.from({length:count}, () => crypto.randomUUID());
  try {
    const ownerDemo = String(tg?.initDataUnsafe?.user?.id || '') === '8159031701'
      && !!document.getElementById('demoModeEnabled')?.checked;
    if (ownerDemo) {
      const boostEnabled = !!document.getElementById('demoBoostEnabled')?.checked;
      let pool = c.drops;
      if (boostEnabled) {
        const rawChance=Number(document.getElementById('demoCaseChance')?.value);
        const demoChance=Math.max(0,Math.min(100,Number.isFinite(rawChance)?rawChance:30))/100;
        const isNftKey=key=>key==='random_nft'||key.includes('pepe')||key.includes('nft')||
          ['diamond_ring','durovs_glasses','durovs_cap','resistance_dog','precious_peach','scared_cat','heroic_helmet','astral_shard','loot_bag','vice_cream','lol_pop','bunny_muffin','jolly_chimp','ginger_cookie','chill_flame','mirage_lamp','snoop_dogg'].includes(key);
        const nftDrops=c.drops.filter(isNftKey);
        const ordinaryDrops=c.drops.filter(key=>!isNftKey(key));
        pool=Math.random()<demoChance&&nftDrops.length?nftDrops:ordinaryDrops.length?ordinaryDrops:c.drops;
      }
      const starterWeights=[{gift:'bear',weight:15},{gift:'heart',weight:15},{gift:'rose',weight:10},{gift:'stars_5',weight:2},{gift:'stars_10',weight:1},{gift:'stars_1',weight:57}];
      const winnerKeys=Array.from({length:count},()=>c.id==='starter'&&!boostEnabled?pickWeighted(starterWeights):pool[Math.floor(Math.random()*pool.length)]);
      pendingCaseRequestIds=null;
      document.getElementById('casePreview').classList.remove('show');
      document.getElementById('page-cases').classList.remove('case-preview-active');
      showCaseOverlay(c,winnerKeys,false,true,caseFastOpen);
      return;
    }
    const requestIds = pendingCaseRequestIds.slice();
    const data = count === 1
      ? await apiRequest('/api/cases/open',{method:'POST',body:JSON.stringify({caseId:c.id,requestId:requestIds[0]})})
      : await apiRequest('/api/cases/open-multiple',{method:'POST',body:JSON.stringify({caseId:c.id,requestIds})});
    balance = Number(data.balance) || 0; updateBalanceUI();
    const rewards = count === 1 ? [data.reward] : data.rewards;
    const winnerKeys = rewards.map(reward=>reward.type==='stars'?'stars_'+reward.amount:reward.type==='nothing'?'nothing':reward.key);
    const rewardInventoryIds = rewards.map(reward=>reward.type==='gift'&&reward.inventoryId?String(reward.inventoryId):null).filter(Boolean);
    pendingCaseRequestIds=null; document.getElementById('casePreview').classList.remove('show');
    document.getElementById('page-cases').classList.remove('case-preview-active');
    showCaseOverlay(c,winnerKeys,false,false,caseFastOpen,rewardInventoryIds);
  } catch (error) {
    btn.disabled = false;
    btn.textContent = count > 1 ? 'Открыть ' + count + ' · ' + money(c.price * count) : 'Открыть за ' + money(c.price);
    toast(error.message === 'insufficient_balance' ? 'Недостаточно ' + (currencyMode === 'TON' ? 'TON' : 'Stars') : error.message, true);
    if (error.message === 'insufficient_balance') loadAccount();
  }
}
let caseRewardInventoryIds = [];
let lastOpenedCaseId = null;
let lastOpenedCaseCount = 1;
async function sellCaseRewards() {
  const ids = caseRewardInventoryIds.slice();
  if (!ids.length || isOwnerDemoActive()) return;
  const btn=document.getElementById('caseSellRewardsBtn');
  if(btn) btn.disabled=true;
  try {
    const data=await apiRequest('/api/inventory/sell-case-rewards',{method:'POST',body:JSON.stringify({inventoryIds:ids})});
    balance=Number(data.balance)||0;updateBalanceUI();
    document.getElementById('caseOverlay').classList.remove('show');
    document.getElementById('rouletteMulti').classList.remove('is-finished');
    await loadAccount();haptic('success');toast('Подарки проданы · +'+money(data.payout));
  } catch(error) { toast(error.message,true);if(btn)btn.disabled=false; }
}
// В рулетке сохраняем исходное превью подарка, но отключаем запуск TGS/Lottie внутри движущейся ленты.
function rouletteStaticGiftImage(item) {
  return String(item?.img || '🎁')
    .replace(/class=(["'])tg-gift-animation\1/g, 'class=$1roulette-static-gift$1')
    .replace(/\sdata-tgs-url=(["']).*?\1/g, '')
    .replace(/\sdata-tgs-state=(["']).*?\1/g, '')
    .replace(/\sloading=(["'])lazy\1/gi, ' loading="eager"')
    .replace(/\sdecoding=(["'])async\1/gi, '');
}
function showCaseOverlay(c, winnerKeys, free = false, demo = false, skipAnimation = false, inventoryIds = []) {
  const overlay=document.getElementById('caseOverlay'),result=document.getElementById('caseResult'),multi=document.getElementById('rouletteMulti');
  const winners=Array.isArray(winnerKeys)?winnerKeys:[winnerKeys];
  lastOpenedCaseId = c?.id || selectedCaseId;
  lastOpenedCaseCount = Math.max(1, winners.length);
  multi.classList.remove('has-three','has-four','has-five');
  if(winners.length===3)multi.classList.add('has-three');
  else if(winners.length===4)multi.classList.add('has-four');
  else if(winners.length>=5)multi.classList.add('has-five');
  caseRewardInventoryIds=demo?[]:inventoryIds.map(String);
  const againBtn=document.getElementById('caseResultAgainBtn');
  if(againBtn){const repeatCost=Math.max(0,Number(c?.price)||0)*lastOpenedCaseCount;againBtn.textContent='Прокрутить ещё раз · '+money(repeatCost);}
  result.classList.remove('show');multi.classList.remove('is-finished');
  const revealRewards=()=>{
    stopRouletteTicking();
    document.body.classList.remove('case-roulette-running');
    haptic('success');playUiSound('win');
    const rewardGrid=document.getElementById('multiRewards');
    rewardGrid.style.setProperty('--reward-count',winners.length);
    rewardGrid.classList.toggle('has-many',winners.length>3);
    rewardGrid.innerHTML=winners.map(key=>{
      const item=dropMeta(key);if(demo&&item.type==='gift')addDemoInventoryGift(key);
      const valueText=item.type==='gift'?money(item.price||0):item.type==='stars'?'+'+money(item.amount):'Пусто';
      const rarity=dropRarityInfo(item);
      return '<div class="multi-reward '+rarity.cls+'"><span class="reward-rarity-label">'+rarity.label+'</span><div class="big-img">'+item.img+'</div><strong>'+item.name+'</strong><small>'+valueText+'</small></div>';
    }).join('');
    const sellBtn=document.getElementById('caseSellRewardsBtn');
    if(sellBtn){sellBtn.style.display=caseRewardInventoryIds.length&&!demo?'':'none';sellBtn.disabled=false;sellBtn.textContent='Проверяем цену продажи…';if(caseRewardInventoryIds.length&&!demo){apiRequest('/api/inventory/sell-case-rewards-preview',{method:'POST',body:JSON.stringify({inventoryIds:caseRewardInventoryIds})}).then(preview=>{
      if(document.getElementById('caseOverlay').classList.contains('show')&&caseRewardInventoryIds.length){
        sellBtn.textContent='Продать за '+money(preview.payout);
        const valuesById=new Map(preview.items.map(item=>[String(item.id),Number(item.valueStars)]));
        let giftIndex=0;
        document.querySelectorAll('#multiRewards .multi-reward').forEach((card,index)=>{
          const key=winners[index],meta=dropMeta(key);
          if(meta.type!=='gift')return;
          const id=caseRewardInventoryIds[giftIndex++];
          const actual=valuesById.get(String(id));
          if(Number.isFinite(actual))card.querySelector('small').textContent=money(actual);
        });
      }
    }).catch(()=>{sellBtn.textContent='Продать подарки';});}}
    multi.classList.add('is-finished');result.classList.add('show');if(!demo)loadAccount();
  };
  if(skipAnimation){
    multi.innerHTML='';document.getElementById('multiRewards').innerHTML='';
    overlay.classList.add('show');multi.classList.add('is-finished');
    revealRewards();
    return;
  }
  multi.innerHTML=winners.map((winnerKey,rowIndex)=>{
    const winnerIndex=15,items=[];for(let i=0;i<23;i++)items.push(c.drops[Math.floor(Math.random()*c.drops.length)]);items[winnerIndex]=winnerKey;
    return '<div class="roulette-strip-wrap"><div class="roulette-strip" data-row="'+rowIndex+'">'+items.map((key,i)=>{const item=dropMeta(key);const rarity=dropRarityInfo(item);return '<div class="roulette-item '+rarity.cls+'" '+(i===winnerIndex?'data-stop="true"':'')+'><span class="gift-img">'+rouletteStaticGiftImage(item)+'</span><span class="roulette-item-name">'+item.name+'</span></div>';}).join('')+'</div><div class="roulette-pointer"></div></div>';
  }).join('');
  document.getElementById('multiRewards').innerHTML='';overlay.classList.add('show');document.body.classList.add('case-roulette-running');
  let rewardsRevealed=false;
  const finishRoulette=()=>{
    if(rewardsRevealed)return;
    stopRouletteTicking();
    rewardsRevealed=true;
    revealRewards();
  };
  const strips=Array.from(multi.querySelectorAll('.roulette-strip'));
  const animations=[];
  startRouletteTicking(strips);
  requestAnimationFrame(()=>{
    strips.forEach(strip=>{
      const wrap=strip.parentElement;
      const winner=strip.querySelector('.roulette-item[data-stop="true"]');
      if(!wrap||!winner)return;
      const target=Math.max(0,winner.offsetLeft+winner.offsetWidth/2-wrap.clientWidth/2);
      strip.style.transform='translate3d(0,0,0)';
      // Одна непрерывная прокрутка: быстрый ход в начале и ровное, постепенное торможение к выигрышу.
      const animation=strip.animate(
        [{transform:'translate3d(0,0,0)'},{transform:'translate3d(-'+target+'px,0,0)'}],
        {duration:11000,easing:'cubic-bezier(.08,.72,.16,1)',fill:'forwards'}
      );
      animation.onfinish=()=>{
        strip.style.transform='translate3d(-'+target+'px,0,0)';
        animation.cancel();
      };
      animations.push(animation);
    });
    if(!animations.length){finishRoulette();return;}
    Promise.all(animations.map(animation=>animation.finished.catch(()=>null))).then(()=>{
      if(overlay.classList.contains('show'))finishRoulette();
    });
    setTimeout(finishRoulette,11200);
  });
}

function closeCaseOverlay() {
  stopRouletteTicking();
  document.body.classList.remove('case-roulette-running');
  document.getElementById('caseOverlay').classList.remove('show');
  document.getElementById('rouletteMulti').classList.remove('is-finished');
  renderInventory();
  const caseId = lastOpenedCaseId;
  if (caseId && CASES.some(item => item.id === caseId)) {
    selectedCaseId = caseId;
    selectedCaseCount = Math.max(1, Math.min(5, Number(lastOpenedCaseCount) || 1));
    openCase(caseId, true);
  }
}


let activeProfileTab = 'inventory';
const profileHistoryCache = { cases: null, upgrades: null };
function setProfileTab(tab) {
  if (!['inventory','history','upgrades'].includes(tab)) return;
  activeProfileTab = tab;
  const tabs = { inventory:'profileTabInventory', history:'profileTabHistory', upgrades:'profileTabUpgrades' };
  const panels = { inventory:'profilePanelInventory', history:'profilePanelHistory', upgrades:'profilePanelUpgrades' };
  Object.entries(tabs).forEach(([key,id]) => {
    const button = document.getElementById(id);
    if (!button) return;
    const active = key === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  Object.entries(panels).forEach(([key,id]) => {
    const panel = document.getElementById(id);
    if (!panel) return;
    panel.hidden = key !== tab;
    panel.classList.toggle('active', key === tab);
  });
  if (tab === 'history') void loadProfileHistory('cases');
  if (tab === 'upgrades') void loadProfileHistory('upgrades');
}
function profileHistoryDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
async function loadProfileHistory(kind) {
  const cases = kind === 'cases';
  const box = document.getElementById(cases ? 'profileCaseHistory' : 'profileUpgradeHistory');
  if (!box) return;
  if (profileHistoryCache[kind]) { renderProfileHistory(kind, profileHistoryCache[kind]); return; }
  box.innerHTML = '<div class="empty-state">Загружаю историю…</div>';
  try {
    const data = await apiRequest(cases ? '/api/history/cases' : '/api/history/upgrades');
    profileHistoryCache[kind] = Array.isArray(data.items) ? data.items : [];
    renderProfileHistory(kind, profileHistoryCache[kind]);
  } catch (error) {
    box.innerHTML = '<div class="empty-state">Не удалось загрузить историю. <button class="btn" type="button" onclick="loadProfileHistory(\''+kind+'\')">Повторить</button></div>';
  }
}
function renderProfileHistory(kind, items) {
  const cases = kind === 'cases';
  const box = document.getElementById(cases ? 'profileCaseHistory' : 'profileUpgradeHistory');
  if (!box) return;
  if (!items.length) {
    box.innerHTML = '<div class="empty-state">'+(cases?'Открытий кейсов пока нет.':'Апгрейдов пока нет.')+'</div>';
    return;
  }
  box.innerHTML = items.map(item => {
    if (cases) {
      const caseName = CASES.find(c => c.id === item.case_id)?.name || LEGACY_CASE_NAMES[item.case_id] || item.case_id || 'Кейс';
      const rewardName = item.reward_type === 'stars' ? '+'+(Number(item.reward_stars)||0)+' ★' : item.reward_type === 'nothing' ? 'Пусто' : item.reward_name || GIFTS[item.reward_key]?.name || item.reward_key || 'Подарок';
      const art = item.reward_type === 'stars' ? '⭐' : item.reward_type === 'nothing' ? '—' : GIFTS[item.reward_key]?.img || item.reward_emoji || '🎁';
      const cost = Number(item.case_price) || 0;
      const rewardValue = item.reward_type === 'stars' ? Number(item.reward_stars)||0 : Number(item.reward_value)||Number(GIFTS[item.reward_key]?.price)||0;
      const date = profileHistoryDate(item.created_at);
      return '<article class="profile-history-entry"><div class="profile-history-art">'+art+'</div><div class="profile-history-copy"><div class="profile-history-title">'+escapeHtmlText(rewardName)+'</div><div class="profile-history-sub">Из кейса «'+escapeHtmlText(caseName)+'» · стоимость '+money(cost)+'</div><div class="profile-history-meta">'+escapeHtmlText(date)+'</div></div><div class="profile-history-result '+(rewardValue>cost?'win':'')+'">'+(rewardValue?money(rewardValue):'—')+'</div></article>';
    }
    const source = item.source_name || 'Подарок';
    const target = item.target_name || GIFTS[item.target_key]?.name || item.target_key || 'Подарок';
    const chance = Math.max(0,Math.min(100,Number(item.chance)||0))*100;
    const date = profileHistoryDate(item.created_at);
    const status = item.success ? (item.double_reward?'Успех ×2':'Успех') : 'Неудача';
    const sourceValue = Number(item.source_value)||0, targetValue = Number(item.target_value)||Number(GIFTS[item.target_key]?.price)||0;
    return '<article class="profile-history-entry"><div class="profile-history-art">'+(GIFTS[item.target_key]?.img||'🎁')+'</div><div class="profile-history-copy"><div class="profile-history-title">'+escapeHtmlText(source)+' → '+escapeHtmlText(target)+'</div><div class="profile-history-sub">Шанс '+chance.toFixed(2)+'% · '+(sourceValue?money(sourceValue):'—')+' → '+(targetValue?money(targetValue):'—')+'</div><div class="profile-history-meta">'+escapeHtmlText(date)+'</div></div><div class="profile-history-result '+(item.success?'win':'loss')+'">'+status+'</div></article>';
  }).join('');
}

/* Progressive DOM rendering: large inventory/upgrade lists render a small batch first,
   then append more as the user approaches the end of the list. */
const progressiveRenderCleanup = new WeakMap();
function renderProgressiveItems(container, items, renderItem, batchSize = 16) {
  const previousCleanup = progressiveRenderCleanup.get(container);
  if (previousCleanup) previousCleanup();
  container.innerHTML = '';
  if (!items.length) return;
  let rendered = 0;
  const appendNext = () => {
    const end = Math.min(rendered + batchSize, items.length);
    const html = items.slice(rendered, end).map(renderItem).join('');
    if (html) container.insertAdjacentHTML('beforeend', html);
    rendered = end;
  };
  const nearBottom = () => {
    if (container === document.getElementById('invGrid')) {
      const rect = container.getBoundingClientRect();
      return rect.bottom <= window.innerHeight + 700;
    }
    return container.scrollHeight - container.scrollTop - container.clientHeight < 700;
  };
  const onScroll = () => {
    if (rendered < items.length && nearBottom()) appendNext();
  };
  appendNext();
  if (rendered < items.length) {
    const target = container === document.getElementById('invGrid') ? window : container;
    target.addEventListener('scroll', onScroll, {passive:true});
    const cleanup = () => target.removeEventListener('scroll', onScroll);
    progressiveRenderCleanup.set(container, cleanup);
    while (rendered < items.length && nearBottom()) appendNext();
  }
}

function renderInventory() {
  renderRef();
  const grid = document.getElementById('invGrid');
  const owned = inventory.filter(i => i.status === 'owned');
  const sellAllButton = document.getElementById('sellAllInventoryBtn');
  if (sellAllButton) sellAllButton.style.display = owned.length && !isOwnerDemoActive() ? 'block' : 'none';
  if (owned.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="big">🎒</div>Инвентарь пуст.<br>Открой кейс, чтобы получить подарок.</div>`;
    return;
  }
  renderProgressiveItems(grid, owned, item => {
    const g = GIFTS[item.gift] || { img: item.emoji || '🎁', name: item.name || 'Подарок', rarity: item.rarity || '—', price: item.price || 0 };
    return `<div class="inv-item" id="inv-${item.uid}">
      <span class="gift-img">${g.img}</span>
      <div class="name">${g.name}</div>
      <div class="rarity">${g.rarity}</div>${item.gift === 'plush_pepe_royal' ? '<div class="jackpot-item-label">★ ДЖЕКПОТ ★</div>' : ''}
      <div class="value">${money(g.price)}</div>
      ${isOwnerDemoActive() ? '<div class="rarity" style="color:var(--accent)">🎬 ДЕМО · временный предмет</div>' : `<div class="inv-actions">
        <button class="btn btn-sell" onclick="askSell('${item.uid}')">Продать</button>
        <button class="btn btn-withdraw" onclick="askWithdraw('${item.uid}')">Вывести</button>
      </div>`}
    </div>`;
  }, 16);
}

let modalAction = null;
let modalActionBusy = false;
const nftContacted = new Set();

function restoreStandardModalActions() {
  const actions = document.querySelector('#modal .modal-actions');
  if (!actions) return;
  // Other modal flows (upgrade result/failure) replace these buttons.
  // Rebuild the standard pair whenever an inventory confirmation opens.
  actions.innerHTML = '<button class="btn btn-sell" type="button" onclick="closeModal()">Отмена</button><button class="btn btn-withdraw" id="modalConfirm" type="button">Подтвердить</button>';
}

function askSell(uid) {
  restoreStandardModalActions();
  const item = inventory.find(i => i.uid === uid && i.status === 'owned');
  if (!item) return;
  const g = GIFTS[item.gift];
  const value = Number(item.price) || Number(g?.price) || 0;
  const payout = value;
  document.getElementById('modalImg').innerHTML = g?.img || '🎁';
  document.getElementById('modalTitle').textContent = 'Продать подарок?';
  document.getElementById('modalText').textContent = `«${g?.name || item.name}» будет продан за ${money(payout)} (100% внутренней стоимости).`;
  document.getElementById('modal').classList.add('show');
  modalAction = async () => {
    closeModal(); showLoader('Продажа...');
    try {
      const result = await apiRequest('/api/inventory/sell', { method:'POST', body:JSON.stringify({ inventoryId:uid }) });
      balance = Number(result.balance) || 0;
      updateBalanceUI(); await loadAccount();
      haptic('success'); toast(`Продано: +${money(result.payout)}`);
    } catch(error) { toast(error.message, true); }
    finally { hideLoader(); }
  };
}


function askSellAll() {
  restoreStandardModalActions();
  const owned = inventory.filter(item => item.status === 'owned');
  if (!owned.length || isOwnerDemoActive()) return;
  const estimated = owned.reduce((sum,item) => {
    const gift = GIFTS[item.gift];
    const value = Number(item.price) || Number(gift?.price) || 0;
    return sum + value;
  },0);
  document.getElementById('modalImg').innerHTML = '💰';
  document.getElementById('modalTitle').textContent = 'Продать весь инвентарь?';
  document.getElementById('modalText').textContent = `Будут проданы все ${owned.length} предметов. На баланс поступит примерно ${money(estimated)} (100% внутренней стоимости каждого предмета). Выводимые и уже проданные предметы не затрагиваются.`;
  document.getElementById('modal').classList.add('show');
  modalAction = async () => {
    closeModal(); showLoader('Продаём весь инвентарь...');
    try {
      const result = await apiRequest('/api/inventory/sell-all', { method:'POST', body:JSON.stringify({}) });
      balance = Number(result.balance) || 0;
      updateBalanceUI(); await loadAccount();
      haptic('success');
      toast(`Подарки проданы · +${money(result.payout)}`, false, 3600);
    } catch(error) {
      toast(error.message === 'inventory_empty' ? 'В инвентаре нет предметов для продажи.' : error.message, true);
      await loadAccount();
    } finally { hideLoader(); }
  };
}

function askWithdraw(uid) {
  restoreStandardModalActions();
  const item = inventory.find(i => i.uid === uid && i.status === 'owned');
  if (!item) return;
  const g = GIFTS[item.gift];
  const isNFT = (g?.rarity || item.rarity || '').toUpperCase().includes('NFT');
  document.getElementById('modalImg').innerHTML = g?.img || '🎁';

  const submitWithdrawal = async () => {
    closeModal(); showLoader('Создаём заявку...');
    try {
      const result = await apiRequest('/api/inventory/withdraw', { method:'POST', body:JSON.stringify({ inventoryId:uid }) });
      await loadAccount(); haptic('success');
      if (result.delivered) toast('Подарок отправлен вам в Telegram!');
      else if (result.adminRequired) toast('Не удалось отправить автоматически. Заявка передана владельцу.');
      else toast('NFT будет выдано.');
    } catch(error) {
      await loadAccount();
      toast(error.message, true);
    } finally { hideLoader(); }
  };

  if (isNFT && !nftContacted.has(uid)) {
    document.getElementById('modalTitle').textContent = 'Перед выводом NFT';
    document.getElementById('modalText').textContent =
      'Напишите любое сообщение аккаунту @WithdrawEasy, чтобы он мог связаться с вами для передачи NFT. После отправки сообщения вернитесь сюда — окно уже будет готово к подтверждению.';
    document.getElementById('modalConfirm').textContent = 'Написать @WithdrawEasy';
    document.getElementById('modal').classList.add('show');
    modalAction = () => {
      nftContacted.add(uid);
      document.getElementById('modalTitle').textContent = 'Подтвердите заявку на вывод NFT';
      document.getElementById('modalText').textContent =
        'После отправки сообщения @WithdrawEasy нажмите «Подтвердить вывод». Повторно выбирать NFT не нужно.';
      document.getElementById('modalConfirm').textContent = 'Подтвердить вывод';
      modalAction = submitWithdrawal;
      const url = 'https://t.me/WithdrawEasy';
      if (tg?.openTelegramLink) tg.openTelegramLink(url);
      else window.open(url, '_blank');
    };
    return;
  }

  document.getElementById('modalTitle').textContent = isNFT ? 'Подтвердите заявку на вывод NFT' : 'Заявка на вывод подарка';
  document.getElementById('modalText').textContent = isNFT
    ? 'Убедитесь, что вы уже отправили любое сообщение аккаунту @WithdrawEasy. После подтверждения NFT будет выдано.'
    : 'Бот попробует отправить подарок прямо в ваш Telegram с подписью «Выиграно в @shirogiftsbot». Если у бота не хватит Stars или Telegram вернёт ошибку, заявка попадёт владельцу на ручную обработку.';
  document.getElementById('modalConfirm').textContent = isNFT ? 'Подтвердить вывод' : 'Подтвердить';
  document.getElementById('modal').classList.add('show');
  modalAction = submitWithdrawal;
}

function closeModal() {
  document.getElementById('modal').classList.remove('show');
  const confirmButton = document.getElementById('modalConfirm');
  if (confirmButton) {
    confirmButton.textContent = 'Подтвердить';
    confirmButton.disabled = false;
  }
  modalAction = null;
  modalActionBusy = false;
}
document.querySelector('#modal .modal-actions').addEventListener('click', async (event) => {
  const button = event.target.closest('#modalConfirm');
  if (!button) return;
  const action = modalAction;
  if (!action || modalActionBusy || button.disabled) return;
  // Lock synchronously before invoking async sale/withdraw handlers. This prevents
  // rapid taps on iOS from submitting the same inventory operation twice.
  modalActionBusy = true;
  button.disabled = true;
  try {
    await action();
  } catch (error) {
    console.error('[ShiroGifts] Modal action failed:', error);
    toast(error?.message || 'Не удалось выполнить действие', true);
  } finally {
    if (modalAction === action) {
      modalActionBusy = false;
      button.disabled = false;
    }
  }
});

function isOwnerDemoBoostActive() {
  return isOwnerDemoActive() && !!document.getElementById('demoBoostEnabled')?.checked;
}
const MIN_UPGRADE_CHANCE = 0.005; // 0.5%, enforced by both client and server
function calcChance(fromKey, toKey) {
  const from = GIFTS[fromKey];
  const to = GIFTS[toKey];
  if (!from || !to || to.price <= from.price) return 0;
  return Math.min(0.9, (from.price / to.price) * 0.9);
}

function setUpgradeSpinMode(mode) {
  if (!['fast','classic','gamble'].includes(mode)) return;
  upgradeSpinMode = mode;
  try { localStorage.setItem('shiro_upgrade_spin', mode); } catch (_) {}
  document.querySelectorAll('[data-spin-mode]').forEach(button => { const active = button.dataset.spinMode === mode; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
}
function renderUpgrade() {
  upgradeSpinMode = 'gamble';
  setUpgradeSpinMode('gamble');
  renderUpgradeLightning();
  updateUpgradeSlots();
  const fromShort=document.getElementById('fromSelectedShort');
  const toShort=document.getElementById('toSelectedShort');
  const fromItem=upgradeFromUid ? inventory.find(i=>i.uid===upgradeFromUid) : null;
  const fromGift=fromItem ? GIFTS[fromItem.gift] : null;
  const toGift=upgradeToKey ? GIFTS[upgradeToKey] : null;
  if(fromShort) fromShort.textContent=fromGift ? fromGift.name : 'Выбрать предмет';
  if(toShort) toShort.textContent=toGift ? toGift.name : 'Выбрать цель';
  renderWheel();
  updateUpgradeButton();
}
function syncUpgradePickerViewport() {
  const back = document.getElementById('upgradePickerBackdrop');
  if (!back) return;
  // Never size the modal from Telegram's transient half-height viewport.
  back.style.removeProperty('--picker-viewport-height');
}
function openUpgradePicker(which) {
  if (upgradeBusy) return;
  const back = document.getElementById('upgradePickerBackdrop');
  const list = document.getElementById('pickerList');
  if (!back || !list) return;

  if (back.parentElement !== document.body) document.body.appendChild(back);
  document.getElementById('upgradePickerTitle').textContent =
    which === 'from' ? 'Выберите предмет из инвентаря' : 'Выберите желаемый подарок';
  const chanceControl = document.getElementById('upgradeChanceControl');
  if (chanceControl) chanceControl.style.display = which === 'to' ? 'block' : 'none';
  if (which === 'to') {
    const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
    if (fromItem && upgradeToKey && calcChance(fromItem.gift, upgradeToKey) >= MIN_UPGRADE_CHANCE) {
      upgradeDesiredChance = calcChance(fromItem.gift, upgradeToKey) * 100;
    }
    updateUpgradeChanceLabel();
    syncUpgradeChanceButtons();
  }

  // There is deliberately ONE list node. It is populated for the requested
  // mode only, so the inventory and target grids can never stack together.
  if (which === 'from') renderFromPicker();
  else renderToPicker();
  list.style.display = 'grid';
  list.scrollTop = 0;

  document.body.classList.add('upgrade-picker-open');
  try { if (typeof tg?.disableVerticalSwipes === 'function') tg.disableVerticalSwipes(); } catch (e) {}
  back.classList.add('show');

  // Measure only after the fixed overlay is visible.
  back.getBoundingClientRect();
  back.querySelector('.upgrade-picker-sheet')?.getBoundingClientRect();
  list.getBoundingClientRect();
  requestAnimationFrame(() => {
    if (!back.classList.contains('show')) return;
    back.getBoundingClientRect();
    list.getBoundingClientRect();
  });
}
function closeUpgradePicker() {
  document.getElementById('upgradePickerBackdrop')?.classList.remove('show');
  document.body.classList.remove('upgrade-picker-open');
  // Keep Telegram's native swipe-to-minimize gesture disabled after closing the picker.
}
if (tg?.onEvent) tg.onEvent('viewportChanged', syncUpgradePickerViewport);
window.addEventListener('resize', syncUpgradePickerViewport);
window.visualViewport?.addEventListener('resize', syncUpgradePickerViewport);

function renderFromPicker() {
  const wrap = document.getElementById('pickerList');
  const owned = inventory.filter(i => i.status === 'owned');
  if (owned.length === 0) {
    wrap.innerHTML = `<div style="color:var(--text-dim);font-size:12px;padding:8px">Инвентарь пуст</div>`;
    return;
  }
  renderProgressiveItems(wrap, owned, item => {
    const g = GIFTS[item.gift];
    const sel = item.uid === upgradeFromUid ? 'selected' : '';
    return `<div class="inv-item picker-item ${sel}" onclick="selectFrom('${item.uid}')">
      <span class="gift-img">${g.img}</span>
      <div class="name">${g.name}</div>
      <div class="rarity">${g.rarity || 'Подарок'}</div>
      <div class="value">${money(g.price)}</div>
    </div>`;
  }, 16);
}

function isConcreteNftUpgradeTarget(key) {
  return key !== 'random_nft' && String(GIFTS[key]?.rarity || '').toUpperCase().includes('NFT');
}
function eligibleUpgradeTargetKeys(fromItem) {
  if (!fromItem || !GIFTS[fromItem.gift]) return [];
  return Object.keys(GIFTS).filter(key =>
    key !== 'random_nft' &&
    GIFTS[key].price > GIFTS[fromItem.gift].price &&
    calcChance(fromItem.gift, key) >= MIN_UPGRADE_CHANCE
  );
}
function nearestUpgradeTarget(fromItem, desiredPercent) {
  const keys = eligibleUpgradeTargetKeys(fromItem);
  if (!keys.length) return null;
  return keys.reduce((best,key) => {
    const delta = Math.abs(calcChance(fromItem.gift,key)*100 - desiredPercent);
    if (!best || delta < best.delta || (delta === best.delta && GIFTS[key].price < GIFTS[best.key].price)) return {key,delta};
    return best;
  },null)?.key || null;
}
function updateUpgradeChanceLabel() {
  const label = document.getElementById('upgradeDesiredChanceLabel');
  const hint = document.getElementById('upgradeChanceHint');
  const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
  if (label) label.textContent = upgradeDesiredChance.toFixed(1).replace(/\.0$/,'') + '%';
  syncUpgradeChanceButtons();
  if (!hint) return;
  if (!fromItem) {
    hint.textContent = 'Сначала выбери предмет, затем подберём ближайшую цель.';
    return;
  }
  hint.textContent = 'Фильтр: показываем подарки с шансом не выше ' + upgradeDesiredChance + '%.';
}
function syncUpgradeChanceButtons() {
  const presets = [10,30,50,80];
  const selected = presets.reduce((best,value) =>
    Math.abs(value-upgradeDesiredChance) < Math.abs(best-upgradeDesiredChance) ? value : best, presets[0]);
  document.querySelectorAll('#upgradeChanceControl [data-chance]').forEach(button =>
    button.classList.toggle('active', Number(button.dataset.chance) === selected));
}
function setUpgradeDesiredChance(value) {
  const preset = Number(value);
  if (![10,30,50,80].includes(preset)) return;
  // Selecting a chance must not silently select a gift or close the picker.
  // Keep the user in the target picker so they can choose the gift explicitly.
  upgradeDesiredChance = preset;
  upgradeToKey = null;
  updateUpgradeChanceLabel();
  syncUpgradeChanceButtons();
  renderToPicker();
  renderUpgrade();
}
function renderToPicker() {
  const wrap = document.getElementById('pickerList');
  const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
  if (!fromItem) {
    wrap.innerHTML = `<div style="color:var(--text-dim);font-size:12px;padding:8px">Сначала выберите предмет из инвентаря</div>`;
    return;
  }
  const eligible = new Set(eligibleUpgradeTargetKeys(fromItem));
  // Show up to 30 eligible targets closest to the selected chance.
  // This keeps the picker useful even when few gifts fall below the exact percentage.
  const desiredChance = upgradeDesiredChance;
  const keys = [...eligible]
    .sort((a,b) => {
      const deltaA = Math.abs(calcChance(fromItem.gift,a)*100 - desiredChance);
      const deltaB = Math.abs(calcChance(fromItem.gift,b)*100 - desiredChance);
      return deltaA - deltaB || GIFTS[a].price - GIFTS[b].price;
    })
    .slice(0,30);
  if (keys.length === 0) {
    wrap.innerHTML = `<div style="color:var(--text-dim);font-size:12px;padding:8px">Нет подходящих целей</div>`;
    return;
  }
  renderProgressiveItems(wrap, keys, k => {
    const g = GIFTS[k];
    const available = eligible.has(k);
    const chance = available ? calcChance(fromItem.gift,k) : 0;
    const sel = k === upgradeToKey ? 'selected' : '';
    const unavailable = available ? '' : 'upgrade-unavailable';
    const action = available ? `onclick="selectTo('${k}')"` : 'aria-disabled="true"';
    const detail = available
      ? (g.rarity || 'Подарок') + ' · ' + (chance*100).toFixed(2) + '%'
      : (g.rarity || 'NFT') + ' · дешевле выбранного предмета';
    return `<div class="inv-item picker-item ${sel} ${unavailable}" ${action}>
      <span class="gift-img">${g.img}</span>
      <div class="name">${g.name}</div>
      <div class="rarity">${detail}</div>
      <div class="value">${money(g.price)}</div>
    </div>`;
  }, 16);
}

function selectFrom(uid) {
  if (upgradeBusy) return;
  upgradeFromUid = uid;
  closeUpgradePicker();
  haptic();
  playUpgradeSound('select');
  const fromItem = inventory.find(i => i.uid === uid);
  if (!upgradeToKey || GIFTS[upgradeToKey].price <= GIFTS[fromItem.gift].price || calcChance(fromItem.gift, upgradeToKey) < MIN_UPGRADE_CHANCE) upgradeToKey = null;
  renderUpgrade();
}

function selectTo(key) {
  if (upgradeBusy) return;
  const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
  if (!fromItem || !GIFTS[key] || GIFTS[key].price <= GIFTS[fromItem.gift]?.price) {
    haptic('error');
    return toast('Цель должна быть дороже выбранного предмета.', true);
  }
  if (calcChance(fromItem.gift, key) < MIN_UPGRADE_CHANCE) {
    haptic('error');
    return toast('Шанс апгрейда слишком мал.', true);
  }
  upgradeToKey = key;
  upgradeDesiredChance = calcChance(fromItem?.gift || '', key) * 100;
  closeUpgradePicker();
  haptic();
  playUpgradeSound('select');
  renderUpgrade();
}

function updateUpgradeSlots() {
  const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
  const fromGift = fromItem ? GIFTS[fromItem.gift] : null;
  const toGift = upgradeToKey ? GIFTS[upgradeToKey] : null;
  document.getElementById('slotFrom').innerHTML = fromGift
    ? `<span class="gift-img">${fromGift.img}</span><span class="label">${fromGift.name} · ${money(fromGift.price)}</span>`
    : `<span class="gift-img">＋</span><span class="label">Выбрать из инвентаря</span>`;
  document.getElementById('slotTo').innerHTML = toGift
    ? `<span class="gift-img">${toGift.img}</span><span class="label">${toGift.name} · ${money(toGift.price)}</span>`
    : `<span class="gift-img">＋</span><span class="label">Выбрать желаемый</span>`;
}

function showUpgradeDoubleReward(toGift){
  const overlay=document.createElement('div');overlay.className='upgrade-x2-celebration';overlay.setAttribute('role','alertdialog');overlay.setAttribute('aria-modal','true');
  const confetti=Array.from({length:44},(_,i)=>'<i class="x2-confetti-piece" style="--x:'+((i*37)%100)+'%;--delay:'+((i%11)*-.19)+'s;--duration:'+(2.2+(i%6)*.24)+'s;--drift:'+(((i*19)%120)-60)+'px"></i>').join('');
  overlay.innerHTML=`<div class="x2-confetti" aria-hidden="true">${confetti}</div><div class="upgrade-x2-card"><div class="upgrade-x2-title">СЕКРЕТНОЕ УДВОЕНИЕ!</div><div class="upgrade-x2-subtitle">Ты попал в золотой сектор</div><div class="upgrade-x2-gifts"><div class="upgrade-x2-gift">${toGift.img}</div><div class="upgrade-x2-plus">+</div><div class="upgrade-x2-gift">${toGift.img}</div></div><div class="upgrade-x2-name">2 × ${escapeHtmlText(toGift.name)}</div><button class="upgrade-x2-continue" type="button">Забрать оба подарка</button></div>`;
  const close=()=>overlay.remove();overlay.querySelector('button').addEventListener('click',close);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});document.body.appendChild(overlay);haptic('success');
  setTimeout(()=>{if(overlay.isConnected)close();},4200);
}

function renderUpgradeWheelSecret(chance,available){
  const seg=document.getElementById('wheelSegments'),marker=document.getElementById('wheelX2Marker'),wheel=document.getElementById('wheel');
  if(!seg||!marker||!wheel)return;
  const probability=Math.max(0,Math.min(1,Number(chance)||0));
  const circumference=2*Math.PI*106;
  const arcLength=circumference*probability;
  const angle=probability*360;
  // A white SVG stroke with round caps makes the exact win probability readable,
  // even for very small chances. Its midpoint is fixed at the bottom of the wheel.
  seg.style.background='transparent';
  seg.style.setProperty('--success-ring-gradient','transparent');
  const secretWidth=available ? Math.min(41.4, angle) : 0;
  const secretArcLength=circumference*secretWidth/360;
  const successArc=`<circle cx="120" cy="120" r="106" fill="none" stroke="#ffd34e" stroke-width="10" stroke-linecap="butt" stroke-dasharray="${secretArcLength} ${circumference-secretArcLength}" transform="rotate(${90-secretWidth/2} 120 120)" style="filter:drop-shadow(0 0 3px rgba(255,211,78,.85))"/>`;
  seg.innerHTML=probability>0
    ? `<svg viewBox="0 0 240 240" width="100%" height="100%" aria-hidden="true" style="position:absolute;inset:0;overflow:visible;pointer-events:none"><circle cx="120" cy="120" r="106" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${arcLength} ${circumference-arcLength}" transform="rotate(${90-angle/2} 120 120)" style="filter:drop-shadow(0 0 4px rgba(255,255,255,.95)) drop-shadow(0 0 9px rgba(255,255,255,.65))"/>${successArc}</svg>`
    : '';
  marker.style.display='none';
  if(!available||probability<=0)return;
  const angleDeg=180,angleRad=angleDeg*Math.PI/180;
  const radius=wheel.clientWidth/2-18;
  // Белая дуга имеет толщину 10px; круг на 20% крупнее её толщины.
  marker.style.width='12px';
  marker.style.height='12px';
  marker.style.left=`calc(50% + ${Math.sin(angleRad)*radius}px)`;
  marker.style.top=`calc(50% - ${Math.cos(angleRad)*radius}px)`;
  // Keep the question mark upright; only its position follows the bottom of the arc.
  marker.style.transform='translate(-50%,-50%)';
  marker.style.display='grid';
}
function renderWheel(){
  const seg=document.getElementById('wheelSegments'),pointer=document.getElementById('wheelPointer'),chanceEl=document.getElementById('chanceVal');
  pointer.classList.remove('fail');const marker=document.getElementById('wheelX2Marker');if(marker)marker.style.display='none';
  if(!upgradeFromUid||!upgradeToKey){seg.style.background='var(--surface-2)';seg.innerHTML='';chanceEl.textContent='—';chanceEl.classList.remove('fail');return;}
  const fromItem=inventory.find(i=>i.uid===upgradeFromUid);
  if(!fromItem||!GIFTS[fromItem.gift]||!GIFTS[upgradeToKey]){seg.style.background='var(--surface-2)';seg.innerHTML='';chanceEl.textContent='—';chanceEl.classList.remove('fail');return;}
  const chance=calcChance(fromItem.gift,upgradeToKey),pct=(chance*100).toFixed(2);
  // Keep the white probability rim at its real value; the temporary 100% test
  // applies to the yellow success sector during the spin only.
  renderUpgradeWheelSecret(chance,false);
  chanceEl.innerHTML=`${pct}%<small>шанс успеха</small>`;
  chanceEl.classList.remove('fail');
}

function updateUpgradeButton() {
  const btn = document.getElementById('upgradeBtn');
  const fromItem = upgradeFromUid ? inventory.find(i => i.uid === upgradeFromUid) : null;
  const ready = !!(fromItem && GIFTS[fromItem.gift] && upgradeToKey && GIFTS[upgradeToKey] && calcChance(fromItem.gift, upgradeToKey) >= MIN_UPGRADE_CHANCE);
  btn.disabled = !ready || upgradeBusy;
  btn.textContent = ready ? 'Крутить колесо' : 'Выберите предметы';
}

function showUpgradeFailure() {
  const img=document.getElementById('modalImg'),title=document.getElementById('modalTitle'),copy=document.getElementById('modalText');
  const actions=document.querySelector('#modal .modal-actions');
  img.textContent='💔'; img.style.fontSize='76px';
  title.textContent='Неудача';
  copy.textContent='Апгрейд не удался. Попробуйте ещё раз.';
  actions.innerHTML='<button class="btn btn-withdraw" type="button" onclick="closeModal()" style="width:100%">Закрыть</button>';
  document.getElementById('modal').classList.add('show');
}
function showUpgradeOutcome(gift, inventoryIds, doubled, demo) {
  const img=document.getElementById('modalImg'),title=document.getElementById('modalTitle'),copy=document.getElementById('modalText');
  const actions=document.querySelector('#modal .modal-actions');
  img.innerHTML=gift.img || '🎁'; img.style.fontSize='92px';
  title.textContent=doubled ? 'Двойной выигрыш!' : 'Вы выиграли!';
  copy.textContent=(doubled?'2 × ':'')+gift.name+' · стоимость '+money(gift.price)+' за подарок';
  actions.innerHTML='<button class="btn btn-sell" type="button" id="upgradeCollectBtn">Забрать</button><button class="btn btn-withdraw" type="button" id="upgradeSellBtn">Продать за '+money(gift.price*(doubled?2:1))+'</button>';
  document.getElementById('modal').classList.add('show');
  document.getElementById('upgradeCollectBtn').onclick=()=>closeModal();
  const sell=document.getElementById('upgradeSellBtn');
  if(demo || !inventoryIds || !inventoryIds.length){sell.disabled=true;sell.title='Продажа доступна после получения предмета в обычном режиме';}
  else sell.onclick=async()=>{
    sell.disabled=true; showLoader('Продаём подарок...');
    try {
      const ids=inventoryIds.slice();
      let payout=0;
      for(const id of ids){const result=await apiRequest('/api/inventory/sell',{method:'POST',body:JSON.stringify({inventoryId:id})});payout+=Number(result.payout)||0;balance=Number(result.balance)||balance;}
      closeModal(); updateBalanceUI(); await loadAccount(); haptic('success'); toast('Продано · +'+money(payout));
    } catch(error){toast(error.message||'Не удалось продать подарок',true);await loadAccount();}
    finally{hideLoader();}
  };
}
let pendingUpgradeRequestId = null;
let upgradeButtonPlaceholder = null;
async function doUpgrade() {
  if (upgradeBusy || !upgradeFromUid || !upgradeToKey) return;
  // Resume Web Audio synchronously from the tap so iOS Safari permits later playback.
  if (soundEnabled) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioContext = audioContext || new Ctx();
        if (audioContext.state === 'suspended') audioContext.resume();
      }
    } catch (_) {}
  }
  const fromItem = inventory.find(i => i.uid === upgradeFromUid);
  if (!fromItem || fromItem.status !== 'owned') { haptic('error'); return toast('Предмет недоступен', true); }
  const fromGift = GIFTS[fromItem.gift];
  const targetGiftKey = upgradeToKey;
  const toGift = GIFTS[targetGiftKey];
  if (!fromGift || !toGift || toGift.price <= fromGift.price) return toast('Некорректная пара', true);
  if (calcChance(fromItem.gift, upgradeToKey) < MIN_UPGRADE_CHANCE) return toast('Нельзя апгрейдить: шанс ниже 0,5%.', true);

  upgradeBusy = true;
  const upgradeButton = document.getElementById('upgradeBtn');
  // Keep the action button in its original layout slot. Moving it to <body>
  // or fixing it to the viewport makes it jump to the bottom on mobile WebViews.
  document.body.classList.add('upgrade-spinning');
  updateUpgradeButton();
  // Play the opening cue directly inside the tap gesture so iOS Telegram WebView unlocks audio.
  // The tap already unlocks Web Audio; the spin bed starts with the wheel.
  if (!pendingUpgradeRequestId) pendingUpgradeRequestId = crypto.randomUUID();
  const inventoryIdsBeforeSpin = new Set(inventory.map(item => String(item.uid)));
  try {
    const ownerDemo = String(tg?.initDataUnsafe?.user?.id || '') === '8159031701'
      && !!document.getElementById('demoModeEnabled')?.checked;
    let result;
    if (ownerDemo) {
      const actualChance = calcChance(fromItem.gift, upgradeToKey);
      const boostEnabled = !!document.getElementById('demoBoostEnabled')?.checked;
      const configured = Number(document.getElementById('demoUpgradeChance')?.value);
      const demoChance = boostEnabled
        ? (Number.isFinite(configured) ? Math.max(0,Math.min(100,configured))/100 : 0.30)
        : actualChance;
      const demoSuccess=Math.random()<demoChance,x2AppearanceChance=Math.min(1,0.05/actualChance),x2SectorShare=actualChance>0.10?Math.min(1,0.115/actualChance):0,x2Available=actualChance>0.10&&Math.random()<x2AppearanceChance,doubleReward=demoSuccess&&x2Available&&Math.random()<x2SectorShare;
      result = { chance:actualChance,success:demoSuccess,doubleReward,x2Available,x2Chance:actualChance*x2AppearanceChance*x2SectorShare,demo:true };
    } else {
      result = await apiRequest('/api/upgrade', {
        method:'POST',
        body:JSON.stringify({ inventoryId:fromItem.uid, targetKey:upgradeToKey, requestId:pendingUpgradeRequestId })
      });
    }
    const chance = Number(result.chance);
    const success = !!result.success;
    const wheelCenter = document.getElementById('wheelCenter');
    if (wheelCenter) { wheelCenter.innerHTML = toGift.img; wheelCenter.classList.add('has-gift'); }
    const pointer = document.getElementById('wheelPointer');
    const wheel = document.getElementById('wheel');
    const chanceEl = document.getElementById('chanceVal');
    const spin = {ms:upgradeLightningEnabled ? 2125 : 8500,turns:12,ease:'cubic-bezier(.08,.72,.12,1)'}; // Молния ускоряет то же азартное вращение ровно в 4 раза.

    const x2Available=!!result.x2Available,doubleReward=!!result.doubleReward;
    renderUpgradeWheelSecret(chance,x2Available);
    // Restore the yellow success sector to the real calculated probability.
    const blueWidth=Math.max(0,Math.min(360,chance*360)),secretWidth=Math.min(41.4,blueWidth); // золотой сектор шире на 15%
    const successStart=180-blueWidth/2,successEnd=180+blueWidth/2;
    let sectorCenter,sectorSize;
    if(success&&x2Available&&doubleReward){sectorCenter=180;sectorSize=secretWidth;}
    else if(success&&x2Available){
      const secretStart=180-secretWidth/2,secretEnd=180+secretWidth/2;
      const leftSize=secretStart-successStart,rightSize=successEnd-secretEnd;
      if(Math.random()<0.5){sectorCenter=successStart+leftSize/2;sectorSize=leftSize;}
      else{sectorCenter=secretEnd+rightSize/2;sectorSize=rightSize;}
    }
    else if(success){sectorCenter=180;sectorSize=blueWidth;}
    else{sectorCenter=(successEnd+(360-blueWidth)/2)%360;sectorSize=360-blueWidth;}
    const jitter=(Math.random()-0.5)*sectorSize*0.45;
    // The success sector stays fixed at the bottom; the pointer rotates to the matching result angle.
    const finalRotation=360*spin.turns+(sectorCenter+jitter);
    pointer.style.transition = 'none';
    pointer.style.transform = 'rotate(0deg)';
    void pointer.offsetWidth;
    pointer.style.transition = `transform ${spin.ms}ms ${spin.ease}`;
    pointer.style.transform = `rotate(${finalRotation}deg)`;
    playUpgradeSpinSound(spin.ms, pointer);
    await new Promise(resolve => setTimeout(resolve, spin.ms + 100));
    // Keep the pointer on the exact result angle after the animation.
    // It is returned to the top only when the next spin is initiated.
    pointer.style.transition = 'none';
    stopUpgradeSpinSound();
    // Play the outcome exactly when the pointer settles, not after the inventory API refresh.
    playUpgradeSound(success ? 'win' : 'fail');
    if (wheelCenter) { wheelCenter.replaceChildren(); wheelCenter.classList.remove('has-gift'); }

    pointer.classList.toggle('fail', !success);
    chanceEl.classList.toggle('fail', !success);
    chanceEl.innerHTML = `${(chance * 100).toFixed(2)}%<small>шанс успеха</small>`;
    // Результат показываем отдельным окном после синхронизации инвентаря.
    pendingUpgradeRequestId = null;
    if (result.demo) {
      if (success) {
        removeDemoInventoryItem(fromItem.uid);
        addDemoInventoryGift(upgradeToKey);
        if(result.doubleReward)addDemoInventoryGift(upgradeToKey);
      } else {
        removeDemoInventoryItem(fromItem.uid);
        toast('🎬 ДЕМО: предмет сгорел только в записи. Исходный инвентарь восстановится при выключении режима.', true, 5000);
      }
      upgradeFromUid = null;
      upgradeToKey = null;
      upgradeBusy=false; renderInventory(); renderUpgrade();
      if (success) { haptic('success'); showUpgradeOutcome(toGift, null, !!doubleReward, true); }
      else { haptic('error'); showUpgradeFailure(); }
      return;
    }
    // Clear selection before refreshing inventory: a failed upgrade may have removed the source item.
    upgradeFromUid = null;
    upgradeToKey = null;
    await loadAccount();
    void wheel.offsetWidth;
    upgradeFromUid = null;
    upgradeToKey = null;
    if (success) {
      const newRewardIds = inventory.filter(item => !inventoryIdsBeforeSpin.has(String(item.uid)) && item.gift === targetGiftKey && item.status === 'owned').map(item => item.uid);
      haptic('success'); showUpgradeOutcome(toGift, newRewardIds, !!doubleReward, false);
    } else { haptic('error'); showUpgradeFailure(); }
  } catch (error) {
    const messages = {
      inventory_item_not_found:'Предмет уже использован или не принадлежит вам.',
      invalid_upgrade_pair:'Выберите предмет с меньшей стоимостью.',
      invalid_upgrade_target:'Эта цель недоступна для апгрейда.',
      upgrade_chance_below_minimum:'Нельзя апгрейдить на этот предмет: шанс ниже 0,5%.'
    };
    toast(messages[error.message] || 'Не удалось выполнить апгрейд: ' + error.message, true);
    if (error.message !== 'upgrade_failed') pendingUpgradeRequestId = null;
    if (error.message === 'inventory_item_not_found') await loadAccount();
  } finally {
    const wheelCenter = document.getElementById('wheelCenter');
    if (wheelCenter) { wheelCenter.replaceChildren(); wheelCenter.classList.remove('has-gift'); }
    upgradeBusy = false;
    document.body.classList.remove('upgrade-spinning');
    renderUpgrade();
  }
}

/* ===== MINES ===== */
let minesGame=null,minesBusy=false,minesTonBetOpen=false,minesSelectedGiftUid=null;
function setMinesCurrency(mode){
  if(minesGame?.status==='active'||minesBusy||mode!=='TON')return;
  if(currencyMode!=='TON')toggleCurrency();
  minesTonBetOpen=true;
  closeMinesGiftPicker();
  renderMinesCurrency();
  haptic('light');
}
function openMinesGiftPicker(){
  if(minesGame?.status==='active'||minesBusy)return;
  const picker=document.getElementById('minesGiftPicker');
  const list=document.getElementById('minesGiftPickerList');
  if(!picker||!list)return;
  const owned=inventory.filter(item=>item.status==='owned');
  list.innerHTML=owned.length?owned.map(item=>{
    const gift=GIFTS[item.gift];
    if(!gift)return '';
    const selected=item.uid===minesSelectedGiftUid?' selected':'';
    return '<button type="button" class="mines-gift-option'+selected+'" onclick="selectMinesGift(\''+String(item.uid).replace(/'/g,'&#39;')+'\')"><span class="gift-img">'+gift.img+'</span><span><b>'+gift.name+'</b><small>'+money(gift.price)+'</small></span></button>';
  }).join(''):'<div class="mines-gift-empty">В инвентаре пока нет доступных подарков</div>';
  picker.hidden=false;
  minesTonBetOpen=false;
  renderMinesCurrency();
  haptic('light');
}
function selectMinesGift(uid){
  const item=inventory.find(entry=>entry.uid===uid&&entry.status==='owned');
  if(!item)return;
  minesSelectedGiftUid=uid;
  const button=document.getElementById('minesGiftChoice');
  const gift=GIFTS[item.gift];
  if(button&&gift)button.querySelector('b').textContent=gift.name;
  closeMinesGiftPicker();
  haptic('success');
}
function closeMinesGiftPicker(){
  const picker=document.getElementById('minesGiftPicker');
  if(picker)picker.hidden=true;
}
function finishMinesBetEdit(){
  const input=document.getElementById('minesBetInput');
  if(input)input.blur();
  minesTonBetOpen=false;
  renderMinesCurrency();
  haptic('light');
}
function adjustMinesBet(direction) {
  const input=document.getElementById('minesBetInput');
  if(!input||input.disabled)return;
  const step=currencyMode==='TON'?0.01:1;
  const min=step,max=currencyMode==='TON'?100:10000;
  const current=Number(String(input.value||min).replace(',','.'));
  const next=Math.max(min,Math.min(max,(Number.isFinite(current)?current:min)+direction*step));
  input.value=currencyMode==='TON'?next.toFixed(2):String(Math.round(next));
  input.dispatchEvent(new Event('input',{bubbles:true}));
  haptic('light');
}
function adjustMinesBetBy(amount){
  const input=document.getElementById('minesBetInput');
  if(!input||input.disabled||currencyMode!=='TON')return;
  const current=Number(String(input.value||'0.01').replace(',','.'));
  const next=Math.max(0.01,Math.min(100,(Number.isFinite(current)?current:0.01)+Number(amount)));
  input.value=next.toFixed(2);
  input.dispatchEvent(new Event('input',{bubbles:true}));
  haptic('light');
}
function adjustMinesCount(direction) {
  const select=document.getElementById('minesCountSelect');
  if(!select||select.disabled)return;
  selectMinesCount(Math.max(3,Math.min(10,(Number(select.value)||5)+direction)));
  renderMinesUI();
}
function selectMinesCount(count) {
  const value = Math.max(3, Math.min(10, Number(count) || 5));
  const select = document.getElementById('minesCountSelect');
  if (select) select.value = String(value);
  const countDisplay=document.getElementById('minesCountValue');if(countDisplay)countDisplay.textContent=String(value);
  document.querySelectorAll('#minesCountPicker [data-mines-count]').forEach(button => {
    button.classList.toggle('active', Number(button.dataset.minesCount) === value);
  });
  document.querySelectorAll('#page-mines .mines-count-presets [data-count]').forEach(button=>button.classList.toggle('active',Number(button.dataset.count)===value));
  haptic('light');
}
function renderMinesCurrency(){
  const tonButton=document.getElementById('minesTonChoice'),giftButton=document.getElementById('minesGiftChoice');
  if(tonButton){tonButton.classList.toggle('active',currencyMode==='TON');tonButton.disabled=!!(minesGame?.status==='active'||minesBusy);}
  if(giftButton)giftButton.disabled=!!(minesGame?.status==='active'||minesBusy);
  const input=document.getElementById('minesBetInput'),label=document.getElementById('minesCurrencyLabel');
  if(input){
    input.step=currencyMode==='TON'?'0.01':'1';input.min=currencyMode==='TON'?'0.01':'1';input.max=currencyMode==='TON'?'100':'10000';
    if(!input.dataset.currencyReady){input.value=currencyMode==='TON'?'0.00':'0';input.dataset.currencyReady='1';}
  }
  if(label)label.textContent=currencyMode==='TON'?'TON':'Stars';
  const menu=document.getElementById('minesTonBetMenu');
  if(menu){
    const locked=!!(minesGame?.status==='active'||minesBusy);
    menu.hidden=currencyMode!=='TON'||!minesTonBetOpen||locked;
    menu.querySelectorAll('button,input').forEach(control=>control.disabled=locked);
  }
}
function minesCurrencySvg(){
  if(currencyMode==='TON')return '<span class="mines-ton-glow" aria-label="TON">'+IC.ton+'</span>';
  return '<svg class="mines-currency-icon stars" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3.5 29.8 17l14.7 1.2-11.2 9.6 3.4 14.4L24 34.6 11.3 42.2l3.4-14.4L3.5 18.2 18.2 17 24 3.5Z" fill="#ffd45c" stroke="#fff0a5" stroke-width="1.5" stroke-linejoin="round"/><path d="m24 10 3.7 9 9.4.8-7.1 6.1 2.2 9.1-8.2-4.9-8.1 4.9 2.2-9.1-7.1-6.1 9.4-.8L24 10Z" fill="#fff0a5" opacity=".3"/></svg>';
}
function minesBombSvg(){
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M28 7c4-5 9-4 12-1-3 1-5 4-5 7" fill="none" stroke="#ffd36c" stroke-width="3.5" stroke-linecap="round"/><path d="M34 4l5 1-2 5" fill="none" stroke="#fff0a8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="27" r="15" fill="#263650" stroke="#8da7d2" stroke-width="2.5"/><path d="M13 21c4-7 14-9 21-3" fill="none" stroke="#a9c2ed" stroke-width="2" stroke-linecap="round"/><path d="M18 27h.1M28 27h.1" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M18 34c3 2 7 2 10 0" fill="none" stroke="#ff8792" stroke-width="2" stroke-linecap="round"/></svg>';
}
function renderMinesUI(){
  const board=document.getElementById('minesBoard');if(!board)return;
  const game=minesGame,active=!!game&&game.status==='active';
  const picked=new Set((game&&game.pickedCells)||[]),mines=new Set((game&&game.minePositions)||[]);
  const safeCount=[...picked].filter(cell=>!mines.has(cell)).length;
  const mineCount=document.getElementById('minesMineCount'),safeEl=document.getElementById('minesSafeCount');
  const multEl=document.getElementById('minesMultiplier'),payoutEl=document.getElementById('minesPayout');
  if(mineCount)mineCount.textContent=game?String(game.mineCount):'—';
  if(safeEl)safeEl.textContent=String(safeCount);
  if(multEl)multEl.textContent='x'+(game?Number(game.multiplier||1).toFixed(2):'1.00');
  if(payoutEl)payoutEl.textContent=game&&game.status==='active'&&safeCount?money(Math.floor(Number(game.betStars)*Number(game.multiplier))):money(game&&game.status==='cashed_out'?game.payoutStars:0);
  board.innerHTML=Array.from({length:25},(_,cell)=>{
    const isPicked=picked.has(cell),isMine=mines.has(cell),revealMine=game&&game.status!=='active'&&isMine;
    let cls='mines-cell',content='<span class="mines-cell-question">✦</span>';
    if(isPicked&&isMine){cls+=' mine-hit';content=minesBombSvg();}
    else if(isPicked){cls+=' safe-open';content=minesCurrencySvg();}
    else if(revealMine){cls+=' mine-reveal';content=minesBombSvg();}
    const disabled=!active||isPicked;
    return '<button type="button" class="'+cls+'" '+(disabled?'disabled':'')+' onclick="pickMinesCell('+cell+')" aria-label="Клетка '+(cell+1)+'">'+content+'</button>';
  }).join('');
  const action=document.getElementById('minesActionBtn');
  const betInput=document.getElementById('minesBetInput'),countInput=document.getElementById('minesCountSelect');
  if(action){action.disabled=minesBusy||(active&&safeCount<1);action.textContent=active?('Забрать '+money(Math.floor(Number(game?.betStars||0)*Number(game?.multiplier||1)))):'Начать игру';action.classList.toggle('mines-action-cashout',active);}
  if(betInput)betInput.disabled=active||minesBusy;
  if(countInput)countInput.disabled=active||minesBusy;
  const countDisplay=document.getElementById('minesCountValue');if(countDisplay)countDisplay.textContent=String(Number(countInput?.value)||5);
  document.querySelectorAll('#page-mines .mines-step-btn').forEach(button=>button.disabled=active||minesBusy);
  document.querySelectorAll('#page-mines .mines-count-presets [data-count]').forEach(button=>{
    button.disabled=active||minesBusy;
    button.classList.toggle('active',Number(button.dataset.count)===(Number(countInput?.value)||5));
  });
  document.querySelectorAll('#minesCountPicker [data-mines-count]').forEach(button=>{
    button.disabled=active||minesBusy;
    button.classList.toggle('active',Number(button.dataset.minesCount)===(Number(countInput?.value)||5));
  });
  const status=document.getElementById('minesStatus'),fair=document.getElementById('minesFairness');
  if(status){
    if(!game)status.textContent='Выбери ставку и количество мин, чтобы начать.';
    else if(game.status==='active')status.textContent=safeCount?'Безопасно! Можешь открыть ещё клетку или забрать выигрыш.':'Поле готово. Выбирай первую клетку.';
    else if(game.status==='lost')status.textContent='Мина! Ставка проиграна. Попробуй ещё раз.';
    else status.textContent='Выигрыш зачислен: '+money(game.payoutStars)+'.';
  }
  if(fair&&game)fair.textContent=game.status==='active'?'Хеш поля: '+String(game.seedHash||'').slice(0,20)+'… · расположение уже зафиксировано.':'Проверочный seed: '+String(game.serverSeed||'').slice(0,22)+'… · хеш: '+String(game.seedHash||'').slice(0,16)+'…';
  renderMinesCurrency();
}
async function loadMinesState(){
  if(!tg?.initData)return;
  try{const data=await apiRequest('/api/mines/state');minesGame=data.game||null;renderMinesUI();}
  catch(error){if(error.message!=='Откройте приложение через Telegram, чтобы войти в аккаунт.')toast('Не удалось загрузить игру «Мины».',true);}
}
async function startMinesGame(){
  if(!ageConfirmed)return toast('Сначала подтвердите возраст 18+.',true);
  if(minesBusy||minesGame?.status==='active')return;
  const selectedGift=inventory.find(item=>String(item.uid)===String(minesSelectedGiftUid)&&item.status==='owned');
  const giftMode=!!selectedGift;
  const entered=Number(String(document.getElementById('minesBetInput')?.value||'').replace(',','.'));
  const betStars=giftMode?0:(currencyMode==='TON'?Math.round(entered*STARS_PER_TON):Math.round(entered));
  const mineCount=Number(document.getElementById('minesCountSelect')?.value||5);
  if(!giftMode&&(!Number.isFinite(entered)||entered<=0||!Number.isSafeInteger(betStars)||betStars<1||betStars>10000||(currencyMode==='TON'&&Math.abs(entered-betStars/STARS_PER_TON)>0.000001)))return toast('Ставка должна быть от 1 Star (0,01 TON) до 10000 Stars.',true);
  if(!giftMode&&minesSelectedGiftUid)return toast('Выбери подарок заново из инвентаря.',true);
  minesTonBetOpen=false;
  minesBusy=true;renderMinesUI();
  try{
    const data=await apiRequest('/api/mines/start',{method:'POST',body:JSON.stringify({betStars,mineCount,...(giftMode?{inventoryId:selectedGift.uid}:{})})});
    minesGame=data.game;await loadAccount();renderMinesUI();haptic('light');toast('Игра началась! Мины уже зафиксированы.');
  }catch(error){
    const messages={insufficient_balance:'Недостаточно средств на балансе.',mines_game_active:'У тебя уже есть незавершённая игра.',invalid_mines_bet:'Некорректная сумма ставки.',invalid_mine_count:'Выбери от 3 до 10 мин.'};
    toast(messages[error.message]||'Не удалось начать игру: '+error.message,true);
  }finally{minesBusy=false;renderMinesUI();}
}
async function pickMinesCell(cell){
  if(minesBusy||!minesGame||minesGame.status!=='active')return;
  minesBusy=true;renderMinesUI();
  try{
    const data=await apiRequest('/api/mines/pick',{method:'POST',body:JSON.stringify({gameId:minesGame.id,cell})});
    minesGame=data.game;renderMinesUI();
    if(data.mineHit){haptic('error');toast('Мина! Ставка проиграна.',true);await loadAccount();}
    else if(data.autoCashout){haptic('success');toast('Все безопасные клетки открыты! Выигрыш '+money(minesGame.payoutStars));await loadAccount();}
    else haptic('light');
  }catch(error){
    toast(error.message==='mines_cell_unavailable'?'Эта клетка уже открыта.':'Не удалось открыть клетку.',true);
    await loadMinesState();
  }finally{minesBusy=false;renderMinesUI();}
}
async function cashoutMines(){
  if(minesBusy||!minesGame||minesGame.status!=='active'||!(minesGame.pickedCells||[]).length)return;
  minesBusy=true;renderMinesUI();
  try{
    const data=await apiRequest('/api/mines/cashout',{method:'POST',body:JSON.stringify({gameId:minesGame.id})});
    minesGame=data.game;renderMinesUI();await loadAccount();haptic('success');toast('Выигрыш зачислен: '+money(minesGame.payoutStars));
  }catch(error){toast(error.message==='mines_cashout_unavailable'?'Сначала открой безопасную клетку.':'Не удалось забрать выигрыш.',true);await loadMinesState();}
  finally{minesBusy=false;renderMinesUI();}
}

/* ===== CRASH ===== */
let crashState = 'idle';
let crashMult = 1.0;
let crashCrashAt = 1.0;
let crashRaf = null;
let crashStart = 0;
let crashPoints = [];
let crashBetAmount = 0;
let crashParticles = [];
let crashCashoutMult = null;
let crashGiftFlightItem = null;
function updateCrashGiftProgress() {
  const el = document.getElementById("crashGiftFlight"); if (!el) return;
  if (!crashGiftFlightItem || !myBet || myBet.cashed !== null || round.phase !== "flying") { el.style.display = "none"; return; }
  const base = Number(crashGiftFlightItem.price) || 0, ceiling = base * crashMult;
  // Ищем самый дорогой доступный подарок напрямую, без создания массива и сортировки каждый кадр.
  let nextGift = null, nextPrice = base;
  for (const key in GIFTS) {
    if (key === "random_nft") continue;
    const candidate = GIFTS[key], price = Number(candidate.price);
    if (price > nextPrice && price <= ceiling) {
      nextGift = candidate;
      nextPrice = price;
    }
  }
  const gift = nextGift || (GIFTS[crashGiftFlightItem.gift] || {});
  const art = gift.img || crashGiftFlightItem.emoji || "🎁";
  el.innerHTML = `<span class="crash-flight-thumb">${art}</span><span class="crash-flight-copy"><b>${nextGift ? "Апгрейд" : "Ставка"}: ${gift.name || crashGiftFlightItem.name || "Подарок"}</b><small>${crashMult.toFixed(2)}x</small></span>`;
  el.style.display = "flex";
}

let crash3D = null;
function initCrash3D() {}
function updateCrash3D() {}

function initCrashCanvas() {
  const c = document.getElementById('crashCanvas');
  const wrap = c.parentElement;
  const width = wrap.clientWidth, height = wrap.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = Math.round(width * dpr);
  c.height = Math.round(height * dpr);
  c.style.width = width + 'px';
  c.style.height = height + 'px';
  const ctx = c.getContext('2d', {alpha:false, desynchronized:true});
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCrash();
}

function crashHeading(t) { const x = 30 + 2.4 * Math.max(0,t); const y = -15 * Math.sqrt(Math.max(0,t)); return Math.atan2(y,x); }

// Use the exact default Telegram "Rocket" gift artwork already used in GIFTS. 
const crashRocketImage = new Image();
crashRocketImage.crossOrigin = 'anonymous';
crashRocketImage.decoding = 'async';
crashRocketImage.src = 'https://cdn.jsdelivr.net/gh/ssamy2/TG_Photos@main/webp/by_name/gift_5170564780938756245.webp';
crashRocketImage.onload = () => { if (document.getElementById('crashCanvas')) drawCrash(); };
function drawRocket(ctx,u){
  ctx.save();
  const h=2.05*u,w=crashRocketImage.naturalWidth ? h*crashRocketImage.naturalWidth/crashRocketImage.naturalHeight : h;
  // Не рисуем отдельное пламя: остаются только частицы выхлопа.
  if(crashRocketImage.complete && crashRocketImage.naturalWidth) ctx.drawImage(crashRocketImage,-w/2,-h/2,w,h);
  ctx.restore();
}

function drawCrash() {
  const c = document.getElementById('crashCanvas');
  const ctx = c.getContext('2d');
  const W = c.parentElement.clientWidth, H = c.parentElement.clientHeight;
  if (!W || !H) return;
  const k = Math.min(W, H) / 250, cx = W / 2, cy = H * 0.52;
  const t = Math.max(0, timeAt(crashMult));
  const crashed = crashState === 'crashed';
  const P = s => ({ x: (30 * s + 1.2 * s * s) * k, y: -10 * Math.pow(s, 1.5) * k });   // траектория в «мире»
  const cur = P(t);
  ctx.clearRect(0, 0, W, H);
  // Космическая сцена: глубокий космос, планеты, пролетающие спутник и НЛО.
  const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#050916');bg.addColorStop(.55,'#0b1730');bg.addColorStop(1,'#101b35');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const neb=ctx.createRadialGradient(W*.7,H*.38,0,W*.7,H*.38,W*.65);neb.addColorStop(0,'rgba(70,105,205,.22)');neb.addColorStop(.55,'rgba(54,73,154,.09)');neb.addColorStop(1,'rgba(40,65,130,0)');ctx.fillStyle=neb;ctx.fillRect(0,0,W,H);
  const sceneT=(round.phase==='flying'?t:Math.max(0,Number(round.startsAt||0)-serverNow())/1000);
  // Tiny stars drift gently to establish motion without noisy particle effects.
  for(let i=0;i<38;i++){const x=((i*73.7+sceneT*(5+i%4)*k)%(W+12))-6,y=(i*47.3+Math.sin(i*1.7)*11*k)%(H-8)+4;ctx.globalAlpha=.22+(i%5)*.11;ctx.fillStyle=i%7===0?'#a8d7ff':'#d9e8ff';ctx.beginPath();ctx.arc(x,y,(i%3?0.65:1.15)*k,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  function planet(x,y,r,base,ring=false){const g=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.08,x,y,r);g.addColorStop(0,'#b8d7ff');g.addColorStop(.35,base);g.addColorStop(1,'#10152c');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();if(ring){ctx.save();ctx.translate(x,y);ctx.rotate(-.22);ctx.strokeStyle='rgba(173,197,255,.55)';ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();ctx.ellipse(0,0,r*1.55,r*.42,0,Math.PI,Math.PI*2);ctx.stroke();ctx.restore()}}
  planet(W*.82,H*.22,Math.max(13,23*k),'#586fc1',true);planet(W*.19,H*.72,Math.max(8,12*k),'#8b5c9d');
  // Refined spacecraft: metallic satellite with solar panels and a softly glowing saucer.
  const sx=((W*.22+sceneT*8*k)%(W+70))-35, sy=H*.29+Math.sin(sceneT*.42)*6*k;
  ctx.save();ctx.translate(sx,sy);ctx.rotate(-.18);
  const panel=(x)=>{const pg=ctx.createLinearGradient(x,-7*k,x,7*k);pg.addColorStop(0,'#5279b8');pg.addColorStop(.5,'#24436f');pg.addColorStop(1,'#142846');ctx.fillStyle=pg;ctx.fillRect(x-11*k,-7*k,22*k,14*k);ctx.strokeStyle='rgba(170,207,255,.55)';ctx.lineWidth=.65*k;for(let n=1;n<4;n++){ctx.beginPath();ctx.moveTo(x-11*k+n*5.5*k,-7*k);ctx.lineTo(x-11*k+n*5.5*k,7*k);ctx.stroke()}ctx.strokeRect(x-11*k,-7*k,22*k,14*k)};
  panel(-22*k);panel(22*k);
  const metal=ctx.createLinearGradient(-7*k,-8*k,7*k,8*k);metal.addColorStop(0,'#f1f5ff');metal.addColorStop(.45,'#8fa8c8');metal.addColorStop(1,'#344c70');ctx.fillStyle=metal;ctx.beginPath();ctx.roundRect(-7*k,-7*k,14*k,14*k,3*k);ctx.fill();ctx.strokeStyle='rgba(220,237,255,.8)';ctx.lineWidth=.8*k;ctx.stroke();ctx.fillStyle='#8fe4ff';ctx.shadowColor='#69cfff';ctx.shadowBlur=7*k;ctx.beginPath();ctx.arc(0,0,2*k,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='rgba(174,207,255,.65)';ctx.lineWidth=k;ctx.beginPath();ctx.moveTo(0,-7*k);ctx.lineTo(0,-13*k);ctx.stroke();ctx.restore();
  const ux=((W*.72-sceneT*10*k)%(W+70))-35, uy=H*.62+Math.sin(sceneT*.58+1.4)*7*k;
  ctx.save();ctx.translate(ux,uy);
  const beam=ctx.createRadialGradient(0,7*k,1*k,0,7*k,25*k);beam.addColorStop(0,'rgba(118,205,255,.17)');beam.addColorStop(1,'rgba(118,205,255,0)');ctx.fillStyle=beam;ctx.beginPath();ctx.ellipse(0,8*k,25*k,12*k,0,0,Math.PI*2);ctx.fill();
  const hull=ctx.createLinearGradient(0,-7*k,0,7*k);hull.addColorStop(0,'#e6f1ff');hull.addColorStop(.38,'#91abc9');hull.addColorStop(1,'#354e70');ctx.fillStyle=hull;ctx.beginPath();ctx.moveTo(-20*k,1*k);ctx.quadraticCurveTo(-16*k,-1*k,-10*k,-3*k);ctx.quadraticCurveTo(0,-7*k,10*k,-3*k);ctx.quadraticCurveTo(17*k,-1*k,20*k,1*k);ctx.quadraticCurveTo(12*k,7*k,0,7*k);ctx.quadraticCurveTo(-12*k,7*k,-20*k,1*k);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(223,240,255,.75)';ctx.lineWidth=.8*k;ctx.stroke();
  const dome=ctx.createLinearGradient(0,-10*k,0,1*k);dome.addColorStop(0,'#dff8ff');dome.addColorStop(.45,'#76bde5');dome.addColorStop(1,'#315d91');ctx.fillStyle=dome;ctx.beginPath();ctx.ellipse(0,-2*k,9*k,6*k,0,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(216,244,255,.8)';ctx.stroke();
  ctx.shadowColor='#8ce5ff';ctx.shadowBlur=8*k;ctx.fillStyle='#9ceaff';for(let j=-1;j<=1;j++){ctx.beginPath();ctx.arc(j*12*k,2*k,1.05*k,0,Math.PI*2);ctx.fill()}ctx.shadowBlur=0;ctx.restore();
  // Milestones are rendered as a single vertical DOM rail on the right.
  // след: плавная кривая, ракета всегда в центре
  const pts = []; const s0 = Math.max(0, t - 9), N = 70;
  for (let i = 0; i <= N; i++) { const p = P(s0 + (t - s0) * i / N); pts.push({ x: cx + p.x - cur.x, y: cy + p.y - cur.y }); }
  if (t > 0.02) {
    // Only the flight trail is drawn; no filled wedge or visible launch-origin point.
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[10 * k, 'rgba(7,16,36,.62)'], [6 * k, '#69caff']].forEach(([w, col]) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); });
  }
  // частицы (выхлоп/взрыв) в экранных координатах
  crashParticles.forEach(p => { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  // Rocket is hidden after a crash. Before launch it approaches the center on its own
  // timer, independent of crashMult; the actual round multiplier starts only on "flying".
  if (!crash3D && !crashed) {
    const rocketSize = 29*k;
    if (round.phase === 'flying') {
      const th = crashHeading(t);
      const gentleRoll = Math.sin(t*3.1)*0.105;
      ctx.save(); ctx.translate(cx,cy); ctx.rotate(th + Math.PI/4 + gentleRoll);
      drawRocket(ctx,rocketSize); ctx.restore();
    } else {
      const startAt = Number(round.startsAt) || serverNow();
      const duration = 1750;
      const progress = Math.max(0,Math.min(1,1-(startAt-serverNow())/duration));
      const eased = progress*progress*(3-2*progress);
      const sx = 28*k, sy = H-30*k;
      const rx = sx+(cx-sx)*eased, ry = sy+(cy-sy)*eased;
      // До начала подлёта ракету не показываем.
      if (progress > 0) {
        // Направление вычисляется по фактическому вектору движения к центру.
        const angle = Math.atan2(cy-ry,cx-rx);
        ctx.save(); ctx.translate(rx,ry); ctx.rotate(angle + Math.PI/4);
        drawRocket(ctx,rocketSize); ctx.restore();
      }
    }
  }
}

function spawnParticles(x, y, crashed) {
  const colors = crashed ? ['#5d76b8','#6ca9e8','#c3d9ff'] : ['#4b9bd8','#7bcaff','#e1f6ff'];
  for (let i = 0; i < 20; i++) {
    crashParticles.push({
      x, y,
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
      r: Math.random() * 3.5 + 1,
      life: 1,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function updateParticles() {
  crashParticles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.03; p.life -= 0.03; });
  crashParticles = crashParticles.filter(p => p.life > 0);
}

/* ===== РАУНДЫ CRASH: один общий раунд для всех игроков ===== */
// Раунд ведёт СЕРВЕР: он решает, когда старт и где краш. Клиент только показывает.
// Точка краша клиентам не отправляется до самого краша: множитель считается по времени сервера.
const BET_WINDOW = 6000, RESULT_PAUSE = 3500;
// Множитель растёт экспоненциально: медленный старт и постепенное ускорение (2x ≈ 4.6 с, 5x ≈ 11 с, 10x ≈ 15 с)
const GROWTH_K = 0.15, multAt = t => Math.exp(GROWTH_K * t), timeAt = m => Math.log(m) / GROWTH_K;
let round = { phase: 'betting', id: 0, startsAt: Date.now() + BET_WINDOW, startedAt: 0 };
let myBet = null;          // { amount, cashed: null | mult }
let myPreorder = null;     // queued wager for the next round
let flightHistory = [];    // последние 5 краш-множителей, новые слева
let serverOffset = 0;      // serverTime - Date.now()
const serverNow = () => Date.now() + serverOffset;
const PHASE_STATE = { betting: 'idle', flying: 'flying', crashed: 'crashed' };

function onRound(e) {      // событие от сервера: {phase:'betting'|'flying'|'crashed', id, startsAt|startedAt|crashMult}
  round = e; crashState = PHASE_STATE[e.phase];
  if (e.phase === 'betting') { myBet = null; crashMult = 1; crashParticles = []; feedClear(); }
  if (e.phase === 'flying') crashMult = 1;
  if (e.phase === 'crashed') {
    crashMult = e.crashMult; haptic('error');
    flightHistory = [e.crashMult, ...flightHistory].slice(0, 12); renderHistory();
    const cw = document.getElementById('crashCanvas').parentElement;
    spawnParticles(cw.clientWidth / 2, cw.clientHeight * 0.52, true); spawnParticles(cw.clientWidth / 2, cw.clientHeight * 0.52, true);
    if (myBet && myBet.cashed === null) { setFeedResult(feedYouRowId, crashMult, 0, true); toast('Краш на ' + crashMult.toFixed(2) + 'x', true); }
    else if (myBet) toast('Краш на ' + crashMult.toFixed(2) + 'x (вы вывели на ' + myBet.cashed.toFixed(2) + 'x)', true);
  }
  renderCrashUI();
}

function renderHistory() {
  // Цвет множителя повторяет палитру редкости подарков: обычный → редкий → эпический → легендарный → мифический.
  document.getElementById('crashHistory').innerHTML = flightHistory.length
    ? flightHistory.map(m => {
        const rarity = m < 1.3 ? 'rarity-common' : m < 2.5 ? 'rarity-rare' : m < 5 ? 'rarity-epic' : m < 10 ? 'rarity-legendary' : 'rarity-mythic';
        return `<span class="h-chip ${rarity}">${m.toFixed(2)}x</span>`;
      }).join('')
    : '<span class="feed-empty" style="padding:0">Пока нет полётов</span>';
}

let crashPersonalHistoryBusy = false;
function closeCrashPersonalHistory() {
  document.getElementById('crashPersonalHistoryBackdrop')?.classList.remove('open');
}
async function openCrashPersonalHistory() {
  const backdrop = document.getElementById('crashPersonalHistoryBackdrop');
  const list = document.getElementById('crashPersonalHistoryList');
  if (!backdrop || !list) return;
  backdrop.classList.add('open');
  list.innerHTML = '<div class="crash-personal-history-empty">Загрузка истории…</div>';
  if (crashPersonalHistoryBusy) return;
  crashPersonalHistoryBusy = true;
  try {
    const data = await apiRequest('/api/crash/history');
    if (!data.bets || !data.bets.length) {
      list.innerHTML = '<div class="crash-personal-history-empty">Пока нет завершённых ставок</div>';
      return;
    }
    list.replaceChildren(...data.bets.map(bet => {
      const won = bet.result === 'win';
      const row = document.createElement('article');
      row.className = 'crash-personal-history-item ' + (won ? 'is-win' : 'is-lose');
      const top = document.createElement('div'); top.className = 'crash-personal-history-top';
      const status = document.createElement('strong'); status.textContent = won ? 'Выигрыш' : 'Проигрыш';
      const date = document.createElement('time');
      const parsedDate = new Date(bet.date);
      date.textContent = Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toLocaleString('ru-RU', {day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
      top.append(status,date);
      const bottom = document.createElement('div'); bottom.className = 'crash-personal-history-bottom';
      const giftName = key => key && GIFTS[key] ? GIFTS[key].name : (key || 'Подарок');
      const isGiftBet = !!bet.giftKey;
      const stake = document.createElement('span');
      stake.textContent = isGiftBet
        ? 'Ставка: ' + (bet.giftEmoji || '🎁') + ' ' + giftName(bet.giftKey)
        : 'Ставка: ' + money(bet.stake);
      const outcome = document.createElement('b');
      if (won && bet.cashoutGiftKey) {
        outcome.textContent = Number(bet.cashoutMultiplier).toFixed(2) + 'x · ' + (bet.giftEmoji || '🎁') + ' ' + giftName(bet.cashoutGiftKey);
      } else if (won) {
        outcome.textContent = Number(bet.cashoutMultiplier).toFixed(2) + 'x · +' + money(bet.payout);
      } else {
        outcome.textContent = 'Краш ' + Number(bet.crashMultiplier).toFixed(2) + 'x · ' + (isGiftBet ? 'подарок потерян' : '−' + money(bet.stake));
      }
      bottom.append(stake,outcome); row.append(top,bottom); return row;
    }));
  } catch (error) {
    list.innerHTML = '';
    const message = document.createElement('div'); message.className = 'crash-personal-history-empty';
    message.textContent = error.message || 'Не удалось загрузить историю';
    list.append(message);
  } finally { crashPersonalHistoryBusy = false; }
}
function updateCrashCashoutLabel() {
  const amountEl = document.getElementById('crashCashoutAmount');
  if (!amountEl) return;
  const activeBet = round.phase === 'flying' && myBet && myBet.cashed === null;
  const payout = activeBet ? Math.floor((Number(myBet.amount) || 0) * Math.max(1, Number(crashMult) || 1)) : 0;
  const label = activeBet ? money(payout) : '';
  if (amountEl.textContent !== label) amountEl.textContent = label;
}

function renderCrashUI() {
  const btn = document.getElementById('crashBtn'), inp = document.getElementById('crashBet');
  const crashPage = document.getElementById('page-crash');
  if (crashPage) {
    crashPage.classList.toggle('crash-round-betting', round.phase === 'betting');
    crashPage.classList.toggle('crash-round-flying', round.phase === 'flying');
  }
  document.getElementById('crashMult').classList.toggle('crashed', round.phase === 'crashed');
  const cash = round.phase === 'flying' && myBet && myBet.cashed === null;
  btn.innerHTML = '<span class="crash-cashout-title">ЗАБРАТЬ</span><strong class="crash-cashout-amount" id="crashCashoutAmount"></strong>';
  btn.disabled = !cash; btn.style.display = 'flex';
  btn.classList.toggle('cashout-mode', !!cash);
  updateCrashCashoutLabel();
  inp.disabled = true;
  const pending = !!(myPreorder && myPreorder.status === 'pending');
  const unavailable = pending || (round.phase === 'betting' && !!myBet);
  document.querySelectorAll('#crashWagerButtons button').forEach(button => { button.disabled = unavailable; });
  const status = document.getElementById('crashPreorderStatus');
  const cancel = document.getElementById('crashPreorderCancel');
  if (pending) {
    status.textContent = myPreorder.type === 'gift' ? 'Подарок закреплён за следующей ставкой.' : 'Ставка на следующий раунд ожидает старта.';
    cancel.style.display = 'block';
  } else {
    status.textContent = myPreorder && myPreorder.status === 'failed'
      ? (myPreorder.error === 'insufficient_balance' ? 'Ставка не прошла: недостаточно Stars на момент старта.' : 'Не удалось активировать ставку.')
      : '';
    cancel.style.display = 'none';
  }
}

function setCrashWagerMode(mode) {
  const giftMode=mode==='gift';document.getElementById('crashBet').style.display=giftMode?'none':'';document.getElementById('crashGiftSelect').style.display='none';document.getElementById('crashGiftSelectButton').style.display=giftMode?'flex':'none';
  document.getElementById('crashGiftStatus').textContent = giftMode ? 'Подарок блокируется на время полёта. Выводите на множителе — получите самый дорогой доступный подарок.' : 'Выберите подарок для полёта: при выводе он улучшится по текущему множителю.';
}
function renderCrashGiftPicker(){
 const select=document.getElementById('crashGiftSelect'),button=document.getElementById('crashGiftSelectButton');if(!select||!button)return;
 const items=inventory.filter(i=>i.status==='owned'&&!i.demo),current=select.value;
 select.innerHTML='<option value="">Выберите подарок</option>'+items.map(i=>'<option value="'+i.uid+'">'+((GIFTS[i.gift]||{}).name||i.name||'Подарок')+'</option>').join('');
 if(items.some(i=>i.uid===current))select.value=current;
 const chosen=items.find(i=>i.uid===select.value);
 if(chosen){const g=GIFTS[chosen.gift]||{},isNft=String(g.rarity||'').toLowerCase().includes('nft')||String(chosen.gift||'').includes('nft');button.innerHTML='<span class="crash-selected-art">'+(g.img||'🎁')+'</span><span class="crash-selected-copy"><b>'+(g.name||chosen.name||'Подарок')+'</b><small>'+(isNft?'<b class="crash-nft-tag">NFT</b> · ':'')+(g.rarity||'Подарок')+' · '+money(Number(chosen.price)||Number(g.price)||0)+'</small></span><span class="crash-selected-change">Изменить</span>'}else button.textContent='🎁 Выбрать подарок из инвентаря';
}
function openCrashGiftPicker(){
 const back=document.getElementById('crashGiftPickerBackdrop'),list=document.getElementById('crashGiftPickerList'),items=inventory.filter(i=>i.status==='owned'&&!i.demo);
 if(!items.length){toast('В инвентаре пока нет доступных подарков.',true);return}
 const selected=document.getElementById('crashGiftSelect').value;
 list.innerHTML=items.map(item=>{const g=GIFTS[item.gift]||{},sel=item.uid===selected?'selected':'';return '<div class="inv-item picker-item '+sel+'" onclick="selectCrashGift(\''+item.uid+'\')"><span class="gift-img">'+(g.img||'🎁')+'</span><div class="name">'+(g.name||item.name||'Подарок')+'</div><div class="rarity">'+(g.rarity||'Подарок')+'</div><div class="value">'+money(Number(item.price)||Number(g.price)||0)+'</div></div>'}).join('');
 const submit=document.getElementById('crashGiftSubmit');if(submit)submit.disabled=!selected;
 back.classList.add('show');document.body.classList.add('upgrade-picker-open');
}
function selectCrashGift(uid){
  const select=document.getElementById('crashGiftSelect');
  if(!select)return;
  select.value=uid;
  // Update the visible cards immediately; changing the hidden select alone
  // does not cause the picker list to re-render.
  const items=inventory.filter(i=>i.status==='owned'&&!i.demo);
  document.querySelectorAll('#crashGiftPickerList .picker-item').forEach((card,index)=>{
    const active=items[index]?.uid===uid;
    card.classList.toggle('selected',active);
    card.setAttribute('aria-pressed',active?'true':'false');
  });
  renderCrashGiftPicker();
  const submit=document.getElementById('crashGiftSubmit');
  if(submit)submit.disabled=false;
}
function closeCrashGiftPicker(){document.getElementById('crashGiftPickerBackdrop')?.classList.remove('show');document.body.classList.remove('upgrade-picker-open')}
let crashAutoCashoutEnabled=false,crashAutoCashoutTarget=2,crashAutoCashoutTriggered=false,crashAutoCashoutBusy=false;
function adjustCrashStake(delta){const input=document.getElementById('crashStakeAmount');if(!input)return;const step=currencyMode==='TON'?delta/STARS_PER_TON:delta;const decimals=currencyMode==='TON'?2:0;input.value=(Math.max(currencyMode==='TON'?0.01:1,Number(input.value||0)+step)).toFixed(decimals);}
function toggleCrashAutoCashout(enabled){crashAutoCashoutEnabled=!!enabled;document.getElementById('crashAutoTargetWrap')?.classList.toggle('active',crashAutoCashoutEnabled);}
function setCrashAutoTarget(value){crashAutoCashoutTarget=Number(value);const input=document.getElementById('crashAutoTarget');if(input)input.value=Number(value).toFixed(1);document.querySelectorAll('.crash-auto-presets button').forEach(b=>b.classList.toggle('active',Number(b.textContent.replace(/^x/i,''))===Number(value)));}
async function maybeCrashAutoCashout(){if(!crashAutoCashoutEnabled||crashAutoCashoutTriggered||crashAutoCashoutBusy||round.phase!=='flying'||!myBet||myBet.cashed!==null||crashMult<crashAutoCashoutTarget)return;crashAutoCashoutTriggered=true;crashAutoCashoutBusy=true;try{const result=await apiRequest('/api/crash/cashout',{method:'POST',body:'{}'});haptic('success');toast(result.upgradedGift?('Авто-вывод: '+result.upgradedGift.name):('Авто-вывод на '+Number(result.multiplier).toFixed(2)+'x'));await loadAccount();await syncCrashState();}catch(error){toast(error.message==='round_already_crashed'?'Авто-вывод не успел сработать — раунд уже завершился.':'Ошибка авто-вывода: '+error.message,true);await syncCrashState().catch(()=>{});}finally{crashAutoCashoutBusy=false;}}
function openCrashStakePicker(){
  if(myPreorder&&myPreorder.status==='pending')return toast('У вас уже есть ставка на следующий раунд.',true);
  const input=document.getElementById('crashStakeAmount');
  if(input)input.value=currencyMode==='TON'?'0.50':'50';
  const auto=document.getElementById('crashAutoCashout');if(auto)auto.checked=crashAutoCashoutEnabled;
  const target=document.getElementById('crashAutoTarget');if(target)target.value=crashAutoCashoutTarget.toFixed(1);
  toggleCrashAutoCashout(crashAutoCashoutEnabled);setCrashAutoTarget(crashAutoCashoutTarget);
  updateCurrencyCopy();
  document.getElementById('crashStakePickerBackdrop')?.classList.add('show');
  document.body.classList.add('upgrade-picker-open');
}
function closeCrashStakePicker(){document.getElementById('crashStakePickerBackdrop')?.classList.remove('show');document.body.classList.remove('upgrade-picker-open')}
async function submitCrashWager(type,payload){
  if(!ageConfirmed)return toast('Сначала подтвердите возраст 18+.',true);
  if(myPreorder&&myPreorder.status==='pending')return toast('У вас уже есть ставка на следующий раунд.',true);
  const isPreorder=round.phase!=='betting'||!!myBet;
  try{
    let result;
    if(type==='gift'){
      result=await apiRequest(isPreorder?'/api/crash/preorder':'/api/crash/bet',{method:'POST',body:JSON.stringify(isPreorder?{type:'gift',inventoryId:payload.inventoryId}:{inventoryId:payload.inventoryId})});
      crashGiftFlightItem=inventory.find(i=>i.uid===payload.inventoryId)||null;
    }else{
      result=await apiRequest(isPreorder?'/api/crash/preorder':'/api/crash/bet',{method:'POST',body:JSON.stringify(isPreorder?{type:'stars',amount:payload.amount,currency:payload.currency}:{amount:payload.amount,currency:payload.currency})});
    }
    closeCrashStakePicker();closeCrashGiftPicker();
    haptic('light');
    toast(isPreorder?'Ставка на следующий раунд создана':type==='gift'?'Подарок отправлен в полёт!':'Ставка принята');
    await loadAccount();await syncCrashState();
    return result;
  }catch(error){
    if(error.message==='round_open_for_bet'){
      try{
        const body=type==='gift'?{inventoryId:payload.inventoryId}:{amount:payload.amount,currency:payload.currency};
        await apiRequest('/api/crash/bet',{method:'POST',body:JSON.stringify(body)});
        closeCrashStakePicker();closeCrashGiftPicker();toast('Ставка принята');await loadAccount();await syncCrashState();return;
      }catch(retryError){error=retryError;}
    }
    const messages={invalid_bet_amount:'Ставка должна быть от 1 до 10000 Stars.',crash_item_not_found:'Подарок уже недоступен в инвентаре.',invalid_crash_item:'Этот подарок нельзя отправить в полёт.',insufficient_balance:'Недостаточно средств на балансе.',preorder_already_exists:'У вас уже есть ставка на следующий раунд.',round_open_for_bet:'Сейчас открыта ставка на текущий раунд.'};
    toast(messages[error.message]||'Ошибка Crash: '+error.message,true);
    await syncCrashState().catch(()=>{});
  }
}
async function submitCrashStake(){
  const target=Number(document.getElementById('crashAutoTarget')?.value||2);if(crashAutoCashoutEnabled&&(!Number.isFinite(target)||target<1.01||target>1000))return toast('Укажите множитель авто-вывода от 1.01x до 1000x.',true);
  crashAutoCashoutTarget=target;crashAutoCashoutTriggered=false;
  const entered=Number(String(document.getElementById('crashStakeAmount').value).replace(',','.'));
  const amount=currencyMode==='TON'?Math.round(entered*STARS_PER_TON):Math.round(entered);
  if(!Number.isFinite(entered)||!Number.isSafeInteger(amount)||amount<1||amount>10000||(currencyMode==='TON'&&Math.abs(entered-amount/STARS_PER_TON)>0.000001))return toast('Ставка минимум 1 Star (0,01 TON).',true);
  await submitCrashWager('stars',{amount,currency:currencyMode});
}
async function submitCrashGift(){
  const inventoryId=document.getElementById('crashGiftSelect').value;
  if(!inventoryId)return toast('Сначала выберите подарок.',true);
  await submitCrashWager('gift',{inventoryId});
}
async function cancelCrashPreorder(){
  try{
    await apiRequest('/api/crash/preorder/cancel',{method:'POST',body:'{}'});
    myPreorder=null;await loadAccount();await syncCrashState();haptic('light');toast('Ставка отменена');
  }catch(error){toast(error.message==='preorder_not_found'?'Ставка уже не ожидает старта.':'Не удалось отменить ставку.',true);await syncCrashState().catch(()=>{});}
}
async function crashAction() {
  if (!ageConfirmed) return toast('Сначала подтвердите возраст 18+.', true);
  try {
    if (round.phase === 'betting' && !myBet) {
      if (document.getElementById('crashWagerMode').value === 'gift') {
        const inventoryId = document.getElementById('crashGiftSelect').value;
        if (!inventoryId) return toast('Сначала выберите подарок из инвентаря.', true);
        crashGiftFlightItem = inventory.find(i => i.uid === inventoryId) || null;
        await apiRequest('/api/crash/bet', { method:'POST', body:JSON.stringify({ inventoryId }) });
        haptic('light'); toast('Подарок отправлен в полёт!');
      } else {
      const enteredAmount = Number(String(document.getElementById('crashBet').value).replace(',', '.'));
      const amount = currencyMode === 'TON' ? Math.round(enteredAmount * STARS_PER_TON) : Number.parseInt(document.getElementById('crashBet').value, 10);
      if (!Number.isFinite(enteredAmount) || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000 || (currencyMode === 'TON' && Math.abs(enteredAmount - amount / STARS_PER_TON) > 0.000001)) return toast('Ставка минимум 1 Star (0,01 TON).', true);
      await apiRequest('/api/crash/bet', { method:'POST', body:JSON.stringify({ amount, currency:currencyMode }) });
      haptic('light'); toast('Ставка принята');
      }
    } else if (round.phase === 'flying' && myBet && myBet.cashed === null) {
      const result = await apiRequest('/api/crash/cashout', { method:'POST', body:'{}' });
      haptic('success');
      toast(result.upgradedGift ? `Улучшено до ${result.upgradedGift.name}!` : `Забрано ${money(result.payout)} на ${Number(result.multiplier).toFixed(2)}x`);
    }
    await loadAccount();
    await syncCrashState();
  } catch (error) {
    const messages = {
      invalid_bet_amount:'Ставка должна быть от 1 до 10000 Stars.',
      crash_item_not_found:'Подарок уже недоступен в инвентаре.',
      invalid_crash_item:'Этот подарок нельзя отправить в полёт.',
      no_upgrade_at_multiplier:'Множитель пока слишком мал для следующего подарка.',
      insufficient_balance:'Недостаточно средств на балансе.',
      betting_closed:'Приём ставок на этот раунд уже закрыт.',
      bet_already_placed:'В этом раунде ставка уже сделана.',
      round_not_flying:'Раунд ещё не начался или уже завершился.',
      bet_not_active:'Активная ставка не найдена.',
      round_already_crashed:'Вывод опоздал — раунд уже достиг точки краша.'
    };
    toast(messages[error.message] || 'Ошибка Crash: ' + error.message, true);
    await syncCrashState().catch(()=>{});
  }
}

let crashAnimationFrameId = 0;
function startCrashAnimation() {
  if (crashAnimationFrameId || document.hidden || !document.getElementById('page-crash')?.classList.contains('active')) return;
  crashAnimationFrameId = requestAnimationFrame(crashFrame);
}
function stopCrashAnimation() {
  if (crashAnimationFrameId) cancelAnimationFrame(crashAnimationFrameId);
  crashAnimationFrameId = 0;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopCrashAnimation();
  else startCrashAnimation();
});

function updateCrashMilestones(value) {
  const track = document.getElementById('crashMilestones');
  if (!track) return;
  // Eight milestones total; only a five-step window is visible at once.
  // The active/nearest milestone stays at the bottom; new milestones enter from above.
  const levels = [1.5, 2, 5, 10, 20, 30, 40, 50];
  const current = Number(value) || 1;
  const found = levels.findIndex(level => current < level);
  const activeIndex = found < 0 ? levels.length - 1 : found;
  const start = Math.min(Math.max(0, activeIndex), levels.length - 5);
  const visible = new Set(Array.from({length: 5}, (_, offset) => start + offset));
  track.querySelectorAll('[data-level]').forEach((node, index) => {
    const isVisible = visible.has(index);
    const isPassed = current >= levels[index];
    node.classList.toggle('is-window-visible', isVisible);
    node.classList.toggle('is-current', isVisible && !isPassed && index === activeIndex);
    node.classList.toggle('is-passed', isPassed);
    node.classList.toggle('is-upcoming', isVisible && !isPassed && index !== activeIndex);
    node.classList.toggle('is-out-of-window', !isVisible);
    node.setAttribute('aria-hidden', isVisible ? 'false' : 'true');
  });
}
function crashFrame() {
  crashAnimationFrameId = 0;
  if (document.hidden || !document.getElementById('page-crash')?.classList.contains('active')) return;
  const multEl = document.getElementById('crashMult');
  if (round.phase === 'flying') {
    crashMult = Math.max(1, multAt((serverNow() - round.startedAt) / 1000));
    multEl.classList.remove('wait'); multEl.textContent = crashMult.toFixed(2) + 'x';
    updateCrashMilestones(crashMult);
    updateCrashCashoutLabel();
    updateCrashGiftProgress();
    maybeCrashAutoCashout();
    const cw = document.getElementById('crashCanvas').parentElement, k = Math.min(cw.clientWidth, cw.clientHeight) / 250;
    const th = crashHeading(timeAt(crashMult)), tx = cw.clientWidth / 2 - Math.cos(th) * 24 * k, ty = cw.clientHeight * 0.52 - Math.sin(th) * 24 * k;
    for (let i = 0; i < 2; i++) crashParticles.push({ x: tx, y: ty, vx: -Math.cos(th) * 2.2 + (Math.random() - .5), vy: -Math.sin(th) * 2.2 + (Math.random() - .5) - 0.1, r: Math.random() * 3 + 2, life: 0.8, color: Math.random() < .5 ? '#ffc42e' : '#ff6a2b' });
  } else if (round.phase === 'betting') {
    multEl.classList.remove('wait'); multEl.textContent = '1.00x';
    updateCrashMilestones(1);
    // Частицы появляются уже во время подлёта ракеты к стартовой точке.
    const cw = document.getElementById('crashCanvas').parentElement, k = Math.min(cw.clientWidth, cw.clientHeight) / 250;
    const startAt = Number(round.startsAt) || serverNow(), duration = 1750;
    const progress = Math.max(0, Math.min(1, 1 - (startAt - serverNow()) / duration));
    const eased = progress * progress * (3 - 2 * progress);
    const sx = 28 * k, sy = cw.clientHeight - 30 * k, cx = cw.clientWidth / 2, cy = cw.clientHeight * 0.52;
    const rx = sx + (cx - sx) * eased, ry = sy + (cy - sy) * eased;
    if (progress > 0) {
      // Выхлоп появляется одновременно с ракетой и строго позади её носа.
      const angle = Math.atan2(cy - sy, cx - sx);
      const tx = rx - Math.cos(angle) * 24 * k, ty = ry - Math.sin(angle) * 24 * k;
      crashParticles.push({ x: tx, y: ty, vx: -Math.cos(angle) * 1.4 + (Math.random() - .5) * .8, vy: -Math.sin(angle) * 1.4 + (Math.random() - .5) * .8, r: Math.random() * 2.2 + 1.5, life: .65, color: Math.random() < .5 ? '#ffc42e' : '#ff6a2b' });
    }
  } else { multEl.classList.remove('wait'); multEl.textContent = crashMult.toFixed(2) + 'x'; }
  const countdown = document.getElementById('crashCountdown');
  if (countdown) {
    const left = round.phase === 'betting' && Number.isFinite(Number(round.startsAt))
      ? (Number(round.startsAt) - serverNow()) / 1000 : Infinity;
    if (left > 0 && left <= 5) {
      if (!countdown.querySelector('.crash-timer-ring')) {
        countdown.innerHTML = '<svg class="crash-timer-ring" viewBox="0 0 112 112" aria-hidden="true"><circle class="crash-timer-track" cx="56" cy="56" r="48"></circle><circle class="crash-timer-progress" cx="56" cy="56" r="48"></circle></svg><span class="crash-timer-number">5</span><span class="crash-timer-caption">ДО ВЗЛЁТА</span>';
      }
      const seconds = Math.min(5, Math.max(1, Math.ceil(left)));
      const number = countdown.querySelector('.crash-timer-number');
      const progress = countdown.querySelector('.crash-timer-progress');
      if (number && countdown.dataset.seconds !== String(seconds)) {
        number.textContent = String(seconds);
        countdown.dataset.seconds = String(seconds);
        countdown.classList.remove('tick');
        void countdown.offsetWidth;
        countdown.classList.add('tick');
      }
      if (progress) progress.style.strokeDashoffset = String(301.59 * (1 - Math.min(1, left / 5)));
      countdown.style.display = 'grid';
      countdown.classList.add('visible');
    } else {
      countdown.style.display = 'none';
      countdown.classList.remove('visible', 'tick');
      countdown.dataset.seconds = '';
    }
  }
  updateParticles();
  if (document.getElementById('page-crash').classList.contains('active')) {
    drawCrash();
    updateCrash3D(timeAt(crashMult), round.phase === 'flying');
  }
  crashAnimationFrameId = requestAnimationFrame(crashFrame);
}

// Эмуляция сервера для макета. В продакшне УДАЛИТЬ: те же события придут по WebSocket → ShiroLive.onRound(...)
const MockServer = {
  start() {
    let id = 0;
    const betting = () => {
      id++; onRound({ phase: 'betting', id, startsAt: Date.now() + BET_WINDOW });
      setTimeout(() => {
        const r = Math.random(), crashAt = Math.min(50, Math.max(1, Math.floor(100 * 0.96 / (1 - r)) / 100));
        onRound({ phase: 'flying', id, startedAt: Date.now() });
        setTimeout(() => { onRound({ phase: 'crashed', id, crashMult: crashAt }); setTimeout(betting, RESULT_PAUSE); }, timeAt(crashAt) * 1000);
      }, BET_WINDOW);
    };
    betting();
  }
};

/* ===== ЛЕНТА СТАВОК CRASH (только реальные игроки) ===== */
let feedYouRowId = null;
let feedRowCounter = 0;
const feedRows = {};

function feedCheckEmpty() {
  const feed = document.getElementById('crashFeed');
  const empty = feed.querySelector('.feed-empty');
  const hasRows = !!feed.querySelector('.feed-row');
  if (hasRows && empty) empty.remove();
  if (!hasRows && !empty) {
    const d = document.createElement('div');
    d.className = 'feed-empty';
    d.textContent = 'Пока нет ставок. Сделай первую!';
    feed.appendChild(d);
  }
}

// Имена — через textContent (никакого innerHTML с данными игроков: защита от XSS)
function crashGiftImageUrl(art) {
  if (typeof art !== 'string') return '';
  const direct = art.match(/^https?:\/\/[^\s"'<>]+/i);
  if (direct) return direct[0];
  const embedded = art.match(/<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
  return embedded && /^https?:\/\//i.test(embedded[1]) ? embedded[1] : '';
}

function addFeedRow({ betId, name, avatar, bet, giftKey, giftEmoji, cashoutGiftKey, isYou }) {
  const feed = document.getElementById('crashFeed');
  const row = document.createElement('div');
  row.className = 'feed-row';
  const mk = (cls, text) => { const e = document.createElement('span'); e.className = cls; e.textContent = text; return e; };
  row.append(mk('f-avatar', isYou ? '👤' : (avatar || '👤')),
             mk('f-name', name || 'Аноним'));
  const wager = mk('f-bet', '');
  if (giftKey) {
    const gift = GIFTS[giftKey] || {};
    const art = gift.img || giftEmoji || '🎁';
    const imageUrl = crashGiftImageUrl(art);
    if (imageUrl) {
      const img = document.createElement('img'); img.src = imageUrl; img.alt = gift.name || 'NFT'; img.className = 'crash-feed-gift'; img.loading = 'lazy'; wager.appendChild(img);
    } else { wager.textContent = giftEmoji || '🎁'; wager.title = gift.name || 'NFT'; }
    wager.classList.add('is-nft');
    wager.dataset.giftKey = giftKey;
  } else wager.textContent = money(bet);
  row.append(wager, mk('f-result', 'в игре...'));
  row.lastChild.style.color = 'var(--text-dim)';
  if (cashoutGiftKey) row.dataset.cashoutGiftKey = cashoutGiftKey;
  feedRows[betId] = row;
  feed.insertBefore(row, feed.firstChild);
  while (feed.querySelectorAll('.feed-row').length > 12) {
    const last = feed.querySelector('.feed-row:last-of-type');
    if (!last) break;
    last.remove();
  }
  feedCheckEmpty();
}

function setFeedResult(betId, mult, win, crashed) {
  const row = feedRows[betId];
  const res = row && row.querySelector('.f-result');
  if (!res) return;
  res.removeAttribute('style');
  if (crashed) { res.className = 'f-result lose'; res.textContent = '💥 ' + mult.toFixed(2) + 'x'; }
  else { res.className = 'f-result win'; res.textContent = `+${money(win)} (${mult.toFixed(2)}x)`; }
}

function setFeedGiftResult(betId, giftKey) {
  const row = feedRows[betId], res = row && row.querySelector('.f-result');
  if (!res) return;
  const gift = GIFTS[giftKey] || {};
  const art = gift.img || gift.emoji || '🎁';
  res.className = 'f-result';
  res.textContent = '';
  const imageUrl = crashGiftImageUrl(art);
  if (imageUrl) {
    const img = document.createElement('img'); img.src = imageUrl; img.alt = gift.name || 'NFT'; img.className = 'crash-feed-gift'; img.loading = 'lazy'; res.appendChild(img);
  } else res.textContent = gift.emoji || '🎁';
  res.title = gift.name || 'NFT';
}
function updateFeedYou(mult, win, crashed) {
  if (!feedYouRowId) return;
  if (crashed) setFeedResult(feedYouRowId, crashMult, 0, true);
  else setFeedResult(feedYouRowId, mult, win, false);
}

function feedClear() { Object.keys(feedRows).forEach(k => delete feedRows[k]); document.getElementById('crashFeed').innerHTML = ''; feedYouRowId = null; feedCheckEmpty(); }
function startCrashFeed() { feedCheckEmpty(); }
let crashPollTimer = null, crashSyncBusy = false;
async function syncCrashState() {
  if (crashSyncBusy || !tg?.initData) return;
  crashSyncBusy = true;
  try {
    const data = await apiRequest('/api/crash/state');
    serverOffset = Number(data.serverTime) - Date.now();
    const incoming = data.round;
    const changed = String(round.id) !== String(incoming.id) || round.phase !== incoming.phase;
    const incomingBet = data.myBet ? { id:String(data.myBet.id), amount:Number(data.myBet.amount), cashed:data.myBet.cashed === null ? null : Number(data.myBet.cashed), payout:data.myBet.payout } : null;
    myPreorder = data.preorder || null;
    if (changed) onRound(incoming);
    else {
      round = incoming;
      crashState = PHASE_STATE[incoming.phase];
      if (incoming.phase === 'flying') crashMult = Number(incoming.currentMult) || 1;
      if (incoming.phase === 'crashed') crashMult = Number(incoming.crashMult) || 1;
    }
    myBet = incomingBet;
    renderCrashUI();
    flightHistory = (data.history || []).slice(0,12).map(Number);
    renderHistory();
    (data.bets || []).forEach(b => {
      const id = String(b.id), isYou = !!myBet && id === String(myBet.id);
      if (!feedRows[id]) addFeedRow({betId:id,name:isYou?'Вы':b.name,bet:b.bet,giftKey:b.giftKey,giftEmoji:b.giftEmoji,cashoutGiftKey:b.cashoutGiftKey,isYou});
      if (b.mult !== null && b.mult !== undefined) {
        if (b.cashoutGiftKey) setFeedGiftResult(id,b.cashoutGiftKey);
        else setFeedResult(id,Number(b.mult),Number(b.win)||0,false);
      } else if (b.crashed) {
        if (b.giftKey) setFeedGiftResult(id,b.giftKey);
        else setFeedResult(id,Number(incoming.crashMult)||1,0,true);
      }
      if (isYou) feedYouRowId = id;
    });
  } catch (error) {
    if (error.message !== 'crash_not_ready') console.warn('[CRASH SYNC]', error.message);
  } finally { crashSyncBusy = false; }
}
function startCrashPolling() {
  if (crashPollTimer) return;
  syncCrashState();
  crashPollTimer = setInterval(syncCrashState, 700);
}
function stopCrashPolling() {
  if (crashPollTimer) clearInterval(crashPollTimer);
  crashPollTimer = null;
}

// ===== Публичный интерфейс для реальных данных (WebSocket/SSE от сервера) =====
// ws.onmessage → ShiroLive.onBet / onResult / setOnline
window.ShiroLive = {
  // { betId, name, avatar, bet }  — другой игрок поставил
  onBet(e) { addFeedRow({ betId: e.betId, name: e.name, avatar: e.avatar, bet: e.bet, giftKey:e.giftKey, giftEmoji:e.giftEmoji, isYou: false }); },
  // { betId, mult, win, crashed } — игрок вывел (crashed=false) или взорвался (crashed=true)
  onResult(e) { if(e.giftKey) setFeedGiftResult(e.betId,e.giftKey); else setFeedResult(e.betId, e.mult, e.win || 0, !!e.crashed); },
  setOnline, onRound,
  setHistory(a) { flightHistory = a.slice(0, 12); renderHistory(); },
  setServerTime(ms) { serverOffset = ms - Date.now(); }
};


async function confirmAge() {
  const checkbox = document.getElementById('ageConfirmCheck');
  const error = document.getElementById('ageGateError');
  if (!checkbox.checked) {
    error.textContent = 'Отметьте подтверждение, если вам уже исполнилось 18 лет.';
    return;
  }
  try {
    await apiRequest('/api/age/confirm', { method: 'POST', body: JSON.stringify({ confirmed: true }) });
    ageConfirmed = true;
    document.getElementById('ageGate').classList.remove('show');
    error.textContent = '';
    haptic('success');
  } catch (e) {
    error.textContent = 'Не удалось подтвердить возраст. Попробуйте ещё раз.';
  }
}
async function loadGiftNotificationSetting() {
  const toggle = document.getElementById('giftNotifyToggle');
  const status = document.getElementById('giftNotifyStatus');
  if (!toggle) return;
  try {
    const data = await apiRequest('/api/admin/settings/gift-notifications');
    toggle.checked = data.enabled !== false;
    if (status) status.textContent = toggle.checked ? 'Бот будет присылать сообщения в Telegram о событиях с подарками.' : 'Сообщения бота о подарках отключены.';
  } catch (error) {
    if (status) status.textContent = 'Не удалось загрузить настройку.';
  }
}
async function sendGiftNotificationTest() {
  const result = document.getElementById('giftNotifyResult');
  const button = document.querySelector('#promoAdminPanel button[onclick="sendGiftNotificationTest()"]');
  if (button) button.disabled = true;
  if (result) result.textContent = 'Отправляю тестовое сообщение…';
  try {
    await apiRequest('/api/admin/settings/gift-notifications/test', { method:'POST', body:JSON.stringify({}) });
    if (result) result.textContent = 'Тестовое сообщение отправлено в этот Telegram-чат. Значит бот может писать тебе.';
    haptic('success');
  } catch (error) {
    const details = error.message === 'telegram_chat_not_started'
      ? 'Сначала открой @ShiroGiftsBot и нажми /start, затем повтори тест.'
      : error.message === 'telegram_bot_not_configured'
        ? 'У бота не настроен токен.'
        : 'Telegram не принял сообщение: ' + error.message;
    if (result) result.textContent = details;
    toast('Не удалось отправить тест.', true);
  } finally { if (button) button.disabled = false; }
}

async function saveGiftNotificationSetting(enabled) {
  const toggle = document.getElementById('giftNotifyToggle');
  const status = document.getElementById('giftNotifyStatus');
  const result = document.getElementById('giftNotifyResult');
  if (toggle) toggle.disabled = true;
  try {
    const data = await apiRequest('/api/admin/settings/gift-notifications', { method:'POST', body:JSON.stringify({ enabled }) });
    if (toggle) toggle.checked = data.enabled;
    if (status) status.textContent = data.enabled ? 'Новые подарки будут приходить владельцу.' : 'Оповещения о новых подарках отключены.';
    if (result) result.textContent = data.enabled ? 'Уведомления включены.' : 'Уведомления выключены.';
    haptic('success');
  } catch (error) {
    if (toggle) toggle.checked = !enabled;
    if (result) result.textContent = error.message === 'admin_only' ? 'Нет прав администратора.' : 'Не удалось сохранить настройку.';
    toast('Не удалось изменить уведомления.', true);
  } finally { if (toggle) toggle.disabled = false; }
}

async function loadPromoAdminStatus() {
  const id = tg?.initDataUnsafe?.user?.id ? String(tg.initDataUnsafe.user.id) : '';
  const idPanel = document.getElementById('promoAdminSetup');
  const idLabel = document.getElementById('promoTelegramId');
  if (idLabel) idLabel.textContent = 'Telegram ID: ' + (id || 'открой приложение через Telegram');
  try {
    const data = await apiRequest('/api/promos/admin/status');
    document.getElementById('promoAdminPanel').style.display = data.isAdmin ? 'block' : 'none';
    if (data.isAdmin) loadGiftNotificationSetting();
    if (idPanel) idPanel.style.display = 'block';
  } catch (_) {}
}
function togglePromoMode() {
  const mode = document.getElementById('promoAdminMode')?.value || 'activations';
  const limit = document.getElementById('promoLimitWrap'), expiry = document.getElementById('promoExpiryWrap');
  if (limit) limit.style.display = mode === 'activations' ? 'block' : 'none';
  if (expiry) expiry.style.display = mode === 'duration' ? 'block' : 'none';
}
function escapeHtmlText(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[char]);
}
async function loadAdminWithdrawals() {
  const box = document.getElementById('adminWithdrawalList');
  if (!box) return;
  box.textContent = 'Загружаю…';
  try {
    const data = await apiRequest('/api/admin/withdrawals');
    if (!data.requests.length) { box.textContent = 'Ожидающих заявок нет.'; return; }
    box.innerHTML = data.requests.map(r => {
      const id = Number(r.id);
      const status = r.status === 'processing' ? 'Автоотправка зависла — проверьте вручную' : r.status === 'approved' ? 'Одобрено' : 'Ожидает решения';
      const note = r.admin_note ? `<div style="margin:6px 0;color:var(--text-dim)">${escapeHtmlText(r.admin_note)}</div>` : '';
      return `<div class="promo-description" style="padding:10px 0;border-bottom:1px solid var(--border)">
        <b>#${id} · ${escapeHtmlText(r.name || r.item_key || 'Подарок')}</b><br>
        Telegram ID: ${escapeHtmlText(r.telegram_id)}<br>
        Статус: ${status}<br>
        Тип: ${escapeHtmlText(r.withdrawal_type)} · ${new Date(r.created_at).toLocaleString('ru-RU')}
        ${note}
        <button class="btn btn-sell" onclick="resolveWithdrawal(${id},'rejected')">Отклонить</button>
        <button class="btn btn-withdraw" onclick="resolveWithdrawal(${id},'sent')">Отметить отправленным</button>
      </div>`;
    }).join('');
  } catch(error) { box.textContent = error.message; }
}
async function resolveWithdrawal(id, action) {
  const note = action === 'sent' ? 'Отправлено владельцем' : 'Отклонено владельцем';
  try {
    await apiRequest('/api/admin/withdrawals/' + id + '/resolve', { method:'POST', body:JSON.stringify({ action, note }) });
    toast(action === 'sent' ? 'Заявка отмечена отправленной' : 'Заявка отклонена');
    await loadAdminWithdrawals();
  } catch(error) { toast(error.message, true); }
}

async function grantReferralCredit() {
  const telegramId = document.getElementById('adminReferralTelegramId').value.trim();
  const result = document.getElementById('adminReferralResult');
  try {
    const data = await apiRequest('/api/admin/referrals/grant', {
      method: 'POST', body: JSON.stringify({ telegramId })
    });
    result.textContent = 'Игрок ' + data.telegramId + ': выдано ' + data.referralsCount + '/' + data.required + ' рефералов. Вывод NFT открыт.';
    haptic('success');
    toast('Игроку выдано 5/5 рефералов');
  } catch (error) {
    const messages = {
      invalid_telegram_id: 'Проверь Telegram ID игрока.',
      admin_only: 'Нет прав администратора.',
      referral_grant_failed: 'Не удалось выдать рефералы.'
    };
    result.textContent = messages[error.message] || 'Не удалось выдать 5/5 рефералов.';
    toast(result.textContent, true);
  }
}

async function grantStars() {
  const telegramId = document.getElementById('adminStarsTelegramId').value.trim();
  const amount = Number(document.getElementById('adminStarsAmount').value);
  const note = document.getElementById('adminStarsNote').value.trim();
  const result = document.getElementById('adminStarsResult');
  try {
    const data = await apiRequest('/api/admin/stars/grant', {
      method:'POST', body:JSON.stringify({telegramId,amount,note})
    });
    result.textContent = 'Начислено ' + money(data.creditedStars) + ' игроку ' + data.telegramId + '. Новый баланс: ' + money(data.balance);
    document.getElementById('adminStarsAmount').value = '';
    document.getElementById('adminStarsNote').value = '';
    haptic('success'); toast('Stars начислены на баланс игрока');
  } catch(error) {
    const messages = {
      invalid_telegram_id:'Проверь Telegram ID игрока.',
      invalid_star_amount:'Укажи целое число Stars от 1 до 1 000 000.',
      admin_only:'Нет прав администратора.'
    };
    result.textContent = messages[error.message] || 'Не удалось начислить Stars.';
    toast(result.textContent,true);
  }
}

function renderAdminGiftOptions() {
  const select = document.getElementById('adminGiftKey');
  if (!select) return;
  const previous = select.value;
  const entries = Object.entries(GIFTS).filter(([key, gift]) => gift && gift.name && Number.isFinite(Number(gift.price)));
  const regular = entries.filter(([key, gift]) => !String(gift.rarity || '').toUpperCase().includes('NFT'));
  const nfts = entries.filter(([key, gift]) => String(gift.rarity || '').toUpperCase().includes('NFT'));
  const appendGroup = (label, items) => {
    if (!items.length) return;
    const group = document.createElement('optgroup');
    group.label = label;
    items.sort((a,b) => Number(a[1].price)-Number(b[1].price) || a[1].name.localeCompare(b[1].name));
    for (const [key, gift] of items) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = gift.name + ' · ' + Number(gift.price).toLocaleString('ru-RU') + ' ★';
      group.appendChild(option);
    }
    select.appendChild(group);
  };
  select.replaceChildren();
  appendGroup('Обычные подарки', regular);
  appendGroup('NFT', nfts);
  if (entries.some(([key]) => key === previous)) select.value = previous;
}

async function grantGift() {
  const telegramId = document.getElementById('adminGiftTelegramId').value.trim();
  const itemKey = document.getElementById('adminGiftKey').value;
  const result = document.getElementById('adminGiftResult');
  try {
    const data = await apiRequest('/api/admin/gifts/grant', { method:'POST', body:JSON.stringify({ telegramId, itemKey }) });
    result.textContent = 'Выдано: ' + data.gift + ' игроку ' + data.telegramId;
    haptic('success'); toast('Подарок добавлен в инвентарь игрока');
  } catch (error) {
    const messages = { invalid_telegram_id:'Проверь Telegram ID игрока.', unknown_gift:'Неизвестный предмет.', admin_only:'Нет прав администратора.' };
    result.textContent = messages[error.message] || 'Не удалось выдать подарок.';
    toast(result.textContent, true);
  }
}
function copyTelegramId() {
  const id = tg?.initDataUnsafe?.user?.id ? String(tg.initDataUnsafe.user.id) : '';
  if (!id) return toast('Открой приложение через Telegram.', true);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(id).then(() => toast('ID скопирован')).catch(() => toast(id));
  else toast(id);
}
async function redeemPromo() {
  const input = document.getElementById('promoCodeInput');
  const code = input.value.trim().toUpperCase();
  if (!code) return toast('Введите промокод.', true);
  try {
    const data = await apiRequest('/api/promos/redeem', { method: 'POST', body: JSON.stringify({ code }) });
    balance = Number(data.balance) || 0;
    updateBalanceUI();
    document.getElementById('promoStatus').textContent = `Готово! Начислено ${money(data.rewardStars)}`;
    input.value = '';
    haptic('success');
    toast('Промокод активирован!');
  } catch (error) {
    const messages = {
      promo_not_found: 'Такого промокода нет.',
      promo_expired: 'Срок действия промокода истёк.',
      promo_limit_reached: 'Лимит активаций исчерпан.',
      promo_already_used: 'Вы уже использовали этот промокод.',
      invalid_promo_code: 'Проверьте формат промокода.'
    };
    document.getElementById('promoStatus').textContent = messages[error.message] || 'Не удалось активировать промокод.';
    toast(messages[error.message] || error.message, true);
  }
}

function openPromoCase() {
  selectedCaseId = 'promo_free';
  selectedCaseCount = 1;
  pendingCaseRequestIds = null;
  document.getElementById('previewTitle').textContent = 'Бесплатный кейс';
  const art = document.getElementById('previewArt');
  art.className = 'case-preview-art tier-free';
  art.innerHTML = imageAsset(CHEST_ART, 'Бесплатный кейс');
  document.getElementById('previewPrice').textContent = 'БЕСПЛАТНО · ПО ПРОМОКОДУ';
  document.getElementById('caseQuantity').style.display = 'none';
  document.querySelector('.case-preview-drops-title').style.display = 'none';
  document.getElementById('previewDrops').style.display = 'none';
  const inputWrap = document.getElementById('promoCaseEntry');
  inputWrap.style.display = 'none';
  document.getElementById('promoCaseCodeInput').value = '';
  document.getElementById('promoCaseStatus').textContent = '';
  const btn = document.getElementById('previewOpenBtn');
  btn.style.display = '';
  btn.disabled = false;
  btn.textContent = 'Ввести промокод';
  btn.onclick = revealPromoCaseInput;
  document.getElementById('page-cases').classList.add('case-preview-active');
  document.getElementById('casePreview').classList.add('show');
  haptic('light'); playUiSound('preview');
}
function revealPromoCaseInput() {
  const wrap = document.getElementById('promoCaseEntry');
  const btn = document.getElementById('previewOpenBtn');
  wrap.style.display = 'block';
  btn.textContent = 'Открыть бесплатный кейс';
  btn.onclick = redeemPromoCase;
  document.getElementById('promoCaseCodeInput')?.focus({preventScroll:true});
}
async function redeemPromoCase() {
  const input = document.getElementById('promoCaseCodeInput');
  const code = input.value.trim().toUpperCase();
  const status = document.getElementById('promoCaseStatus');
  const btn = document.getElementById('previewOpenBtn');
  if (!code) { input.focus(); return toast('Введите промокод.', true); }
  btn.disabled = true;
  btn.textContent = 'Проверяем промокод…';
  try {
    const data = await apiRequest('/api/promos/case/redeem', { method: 'POST', body: JSON.stringify({ code }) });
    balance = Number(data.balance) || 0;
    updateBalanceUI();
    const reward = data.reward || {};
    const winnerKey = reward.type === 'stars' ? 'stars_' + Number(reward.amount) : reward.key;
    if (!winnerKey || (reward.type === 'gift' && !GIFTS[winnerKey])) throw new Error('invalid_promo_reward');
    const promoCase = {id:'promo_free',name:'Бесплатный кейс',price:0,drops:Object.keys(GIFTS).filter(key=>key!=='random_nft').concat(Array.from({length:10},(_,i)=>'stars_'+(i+1)))};
    closeCasePreview();
    showCaseOverlay(promoCase,[winnerKey],false,false,false,reward.inventoryId?[String(reward.inventoryId)]:[]);
    input.value = '';
    if (typeof loadInventory === 'function') await loadInventory().catch(() => {});
    haptic('success');
    if (data.duplicate) toast('Этот промокод уже использован — показан прошлый результат.');
  } catch (error) {
    const messages = {
      promo_not_found: 'Такого промокода нет.',
      promo_expired: 'Срок действия промокода истёк.',
      promo_limit_reached: 'Лимит использований исчерпан.',
      promo_already_used: 'Вы уже использовали этот промокод.',
      invalid_promo_code: 'Проверьте формат промокода.'
    };
    status.textContent = messages[error.message] || 'Не удалось открыть бесплатный кейс.';
    toast(status.textContent, true);
    btn.disabled = false;
    btn.textContent = 'Открыть бесплатный кейс';
  }
}
async function createPromoCase() {
  const code = document.getElementById('promoCaseAdminCode').value.trim().toUpperCase();
  const usageLimit = document.getElementById('promoCaseAdminLimit').value.trim();
  const expiryRaw = document.getElementById('promoCaseAdminExpiry').value;
  const expiresAt = expiryRaw ? new Date(expiryRaw).toISOString() : null;
  try {
    const data = await apiRequest('/api/promos/case/create', { method: 'POST', body: JSON.stringify({ code, usageLimit: usageLimit || null, expiresAt }) });
    document.getElementById('promoCaseAdminResult').textContent = `Создан промокод ${data.promo.code} — бесплатный кейс`;
    haptic('success'); toast('Промокод на кейс создан!');
  } catch (error) {
    const messages = { admin_only: 'Нет прав администратора.', promo_code_exists: 'Такой промокод уже существует.', invalid_promo_code: 'Код: 3–32 символа, латиница, цифры, _ или -.', invalid_usage_limit: 'Проверь лимит использований.', invalid_expiry: 'Укажи будущую дату.' };
    document.getElementById('promoCaseAdminResult').textContent = messages[error.message] || 'Не удалось создать промокод.';
    toast(document.getElementById('promoCaseAdminResult').textContent, true);
  }
}

async function createPromo() {
  const code = document.getElementById('promoAdminCode').value.trim().toUpperCase();
  const rewardStars = Number(document.getElementById('promoAdminStars').value);
  const mode = document.getElementById('promoAdminMode')?.value || 'activations';
  const usageLimit = mode === 'activations' ? document.getElementById('promoAdminLimit').value.trim() : '';
  const expiresRaw = mode === 'duration' ? document.getElementById('promoAdminExpiry').value : '';
  const expiresAt = expiresRaw ? new Date(expiresRaw).toISOString() : null;
  try {
    const data = await apiRequest('/api/promos/admin/create', {
      method: 'POST', body: JSON.stringify({ code, rewardStars, usageLimit: usageLimit || null, expiresAt })
    });
    document.getElementById('promoAdminResult').textContent =
      `Создан: ${data.promo.code} — ${money(Number(data.promo.reward_stars))}`;
    haptic('success');
    toast('Промокод создан!');
  } catch (error) {
    const messages = {
      admin_only: 'Нет прав администратора. Нужна настройка доступа.',
      promo_code_exists: 'Такой промокод уже существует.',
      invalid_promo_code: 'Код: 3–32 символа, латиница, цифры, _ или -.',
      invalid_reward_amount: 'Награда должна быть от 1 до 100000 Stars.',
      invalid_usage_limit: 'Проверьте лимит активаций.',
      invalid_expiry: 'Укажите будущую дату.'
    };
    document.getElementById('promoAdminResult').textContent = messages[error.message] || 'Не удалось создать промокод.';
    toast(messages[error.message] || error.message, true);
  }
}

/* ===== РЕФЕРАЛЫ / ВЫВОД NFT ===== */
const BOT_USERNAME = 'ShiroGiftsBot';
const REF_NEED = 5;
const NFT_WAIT_DAYS = 7;
let referralsCount = 0;
function refLink() {
  const id = tg?.initDataUnsafe?.user?.id || 'demo';
  return `https://t.me/${BOT_USERNAME}/ShiroNft?startapp=ref_${id}`;
}
function renderRef() {
  const count = document.getElementById('refCount');
  const description = document.getElementById('refText');
  if (!count || !description) return;
  count.textContent = Math.min(referralsCount, REF_NEED);
  description.textContent =
    `Пригласи ${REF_NEED} друзей по своей ссылке — и сможешь запросить вывод NFT из инвентаря. ` +
    `Подарок отправим с аккаунта владельца через ${NFT_WAIT_DAYS} дней после запроса. Доплат не требуется.`;
}
function copyRefLink() {
  const link = refLink();
  const done = () => { haptic('success'); toast('Ссылка скопирована'); };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(link).then(done).catch(() => toast(link));
  else toast(link);
}

/* ===== INIT ===== */
syncVibrationToggle();
setAppTheme(appTheme);
renderAdminGiftOptions();
// The upgrade picker is authored directly under <body>, outside animated .page containers.
document.querySelectorAll('[data-ic]').forEach(e => e.innerHTML = IC[e.dataset.ic]);
if (!['8159031701', '836331008'].includes(String(tg?.initDataUnsafe?.user?.id || ''))) document.querySelector('.owner-tools')?.remove();
renderHistory(); renderCrashUI(); renderProfile();
loadFreeCaseStatus();
renderCases();
loadDynamicNftPrices();
setInterval(loadDynamicNftPrices, 60 * 60 * 1000);
renderInventory();
renderUpgrade();
updateBalanceUI();
loadAccount();
loadPromoAdminStatus();
refreshPepeEasterEggs('cases');



window.addEventListener('resize', () => {
  if (document.getElementById('page-crash').classList.contains('active')) initCrashCanvas();
});
