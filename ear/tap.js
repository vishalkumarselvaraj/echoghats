// Runs beside the sound card: passes the microphone's numbers to the page, 1,024 at a time.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.box = new Float32Array(1024); this.n = 0; }
  process(inputs) {
    const x = inputs[0][0]; if (!x) return true;
    this.box.set(x, this.n); this.n += x.length;
    if (this.n >= 1024) { this.port.postMessage(this.box); this.box = new Float32Array(1024); this.n = 0; }
    return true;
  }
});
