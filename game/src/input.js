// One job: turn keys into a small, stable set of held and just-pressed actions.
// Flippers are held, the side keys are taps, and Close/Reverse/Ledger/Rules are taps.

const HELD = {
  ArrowLeft: 'left',
  KeyZ: 'left',
  ArrowRight: 'right',
  KeyX: 'right',
  Space: 'launch',
};

const TAP = {
  Digit1: 'long',
  KeyW: 'long',
  ArrowUp: 'long',
  Digit2: 'short',
  KeyS: 'short',
  ArrowDown: 'short',
  Digit3: 'flat',
  KeyF: 'flat',
  KeyC: 'close',
  KeyV: 'reverse',
  KeyN: 'nudge',
  KeyH: 'rules',
  Tab: 'ledger',
  KeyR: 'restart',
  Escape: 'dismiss',
};

export function createInput(target) {
  const held = { left: false, right: false, launch: false };
  const taps = [];

  function onKeyDown(event) {
    if (event.repeat) {
      if (event.code === 'Space' || event.code === 'Tab') event.preventDefault();
      return;
    }
    if (HELD[event.code]) {
      held[HELD[event.code]] = true;
      if (event.code === 'Space') event.preventDefault();
    }
    const tap = TAP[event.code];
    if (tap) {
      taps.push(tap);
      if (event.code === 'Tab' || event.code === 'Space') event.preventDefault();
    }
  }

  function onKeyUp(event) {
    if (HELD[event.code]) held[HELD[event.code]] = false;
  }

  function onBlur() {
    held.left = false;
    held.right = false;
    held.launch = false;
  }

  target.addEventListener('keydown', onKeyDown, { passive: false });
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);

  return {
    left: () => held.left,
    right: () => held.right,
    launch: () => held.launch,
    take() {
      if (taps.length === 0) return [];
      const out = taps.slice();
      taps.length = 0;
      return out;
    },
  };
}
