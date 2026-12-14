export function createMarkerSound() {
  const context = new AudioContext();
  const sample = context.createBuffer(1, Math.round(context.sampleRate * 1.2), context.sampleRate);
  const data = sample.getChannelData(0);
  let grain = 0;
  for (let i = 0; i < data.length; i++) {
    grain = .58 * grain + .42 * (Math.random() * 2 - 1);
    data[i] = .8 * grain + .2 * (Math.random() * 2 - 1);
  }
  const texture = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const level = context.createGain();
  texture.buffer = sample;
  texture.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = 1150;
  filter.Q.value = .55;
  level.gain.value = 0;
  texture.connect(filter).connect(level).connect(context.destination);
  texture.start();

  return {
    start() { if (context.state === 'suspended') void context.resume().catch(() => {}); },
    move(speed: number) {
      const now = context.currentTime;
      const intensity = Math.min(1, speed / 1.3);
      filter.frequency.setTargetAtTime(850 + intensity * 1250, now, .035);
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(.025 + .11 * intensity, now, .014);
      level.gain.setTargetAtTime(0, now + .06, .045);
    },
    stop() {
      const now = context.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0, now, .025);
    },
    dispose() { void context.close().catch(() => {}); },
  };
}
