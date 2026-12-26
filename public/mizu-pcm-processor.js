class MizuPcmProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = options?.processorOptions || {};
    this._targetRate = opts.targetSampleRate || 16000;
    this._frameSamples = opts.frameSamples || 1600;
    this._ratio = sampleRate / this._targetRate;
    this._resampleCarry = [];
    this._outQueue = [];
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || input.length === 0) return true;

    let energy = 0;
    for (let i = 0; i < input.length; i += 1) {
      const s = input[i];
      energy += s * s;
    }
    const rms = Math.sqrt(energy / input.length);

    if (Math.abs(this._ratio - 1) < 1e-3) {
      for (let i = 0; i < input.length; i += 1) {
        this._outQueue.push(input[i]);
      }
    } else {
      for (let i = 0; i < input.length; i += 1) {
        this._resampleCarry.push(input[i]);
      }
      const outLen = Math.floor(this._resampleCarry.length / this._ratio);
      if (outLen > 0) {
        const consumed = Math.floor(outLen * this._ratio);
        for (let j = 0; j < outLen; j += 1) {
          const pos = j * this._ratio;
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const a = this._resampleCarry[idx] ?? 0;
          const b = this._resampleCarry[idx + 1] ?? a;
          this._outQueue.push(a + (b - a) * frac);
        }
        this._resampleCarry = this._resampleCarry.slice(consumed);
      }
    }

    while (this._outQueue.length >= this._frameSamples) {
      const slice = this._outQueue.splice(0, this._frameSamples);
      const pcm16 = new Int16Array(slice.length);
      for (let i = 0; i < slice.length; i += 1) {
        const clamped = Math.max(-1, Math.min(1, slice[i]));
        pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      }
      this.port.postMessage(
        { type: "pcm", buffer: pcm16.buffer, rms },
        [pcm16.buffer]
      );
    }

    return true;
  }
}

registerProcessor("mizu-pcm-processor", MizuPcmProcessor);
