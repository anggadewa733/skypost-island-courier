// Keyboard, mouse and touch steering, normalised to one pilot-intent object.
export class PilotInput {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.mouse = { x: 0.5, y: 0.5, active: false, down: false };
    this.onAction = onAction;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.onAction(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / r.width;
      this.mouse.y = (e.clientY - r.top) / r.height;
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', (e) => { this.mouse.down = true; this.onAction('pointer'); canvas.setPointerCapture?.(e.pointerId); });
    canvas.addEventListener('pointerup', () => { this.mouse.down = false; });
    canvas.addEventListener('pointerleave', () => { this.mouse.active = false; this.mouse.down = false; });
  }
  intent() {
    const k = this.keys;
    let roll = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    let pitch = (k.has('arrowup') ? 1 : 0) - (k.has('arrowdown') ? 1 : 0);
    if (this.mouse.active && roll === 0 && pitch === 0) {
      roll = Math.max(-1, Math.min(1, (this.mouse.x - 0.5) * 2.6));
      pitch = Math.max(-1, Math.min(1, (0.52 - this.mouse.y) * 2.6));
      if (Math.abs(roll) < 0.08) roll = 0;
      if (Math.abs(pitch) < 0.08) pitch = 0;
    }
    return {
      roll, pitch,
      throttleUp: k.has('w'), throttleDown: k.has('s'),
      boost: k.has(' ') || this.mouse.down,
      brake: k.has('b') || k.has('shift'),
    };
  }
}
