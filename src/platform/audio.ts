export type SoundBank = {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly buffers: ReadonlyMap<string, AudioBuffer>;
};

export type Voice = {
  readonly setGain: (gain: number) => void;
  readonly setPan: (pan: number) => void;
  readonly stop: () => void;
};

const SMOOTHING_S = 0.15;

let shared: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  shared ??= new AudioContext();
  return shared;
}

export function unlockAudio(): void {
  const context = audioContext();
  if (context?.state === "suspended") void context.resume();
}

export function resumeOnGesture(): () => void {
  const resume = () => {
    unlockAudio();
  };
  window.addEventListener("pointerdown", resume);
  window.addEventListener("keydown", resume);
  return () => {
    window.removeEventListener("pointerdown", resume);
    window.removeEventListener("keydown", resume);
  };
}

function afterGesture(): Promise<void> {
  if (!("userActivation" in navigator) || navigator.userActivation.hasBeenActive) return Promise.resolve();
  return new Promise((resolve) => {
    const go = () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      resolve();
    };
    window.addEventListener("pointerdown", go);
    window.addEventListener("keydown", go);
  });
}

export async function openSoundBank(
  urls: Readonly<Record<string, string>>,
  muted: boolean,
): Promise<SoundBank | null> {
  await afterGesture();
  const context = audioContext();
  if (context === null) return null;
  const entries = await Promise.all(
    Object.entries(urls).map(async ([name, url]) => {
      const response = await fetch(url);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      return [name, buffer] as const;
    }),
  );
  const master = context.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(context.destination);
  return { context, master, buffers: new Map(entries) };
}

export function closeSoundBank(bank: SoundBank): void {
  bank.master.gain.setTargetAtTime(0, bank.context.currentTime, SMOOTHING_S);
  window.setTimeout(() => {
    bank.master.disconnect();
  }, SMOOTHING_S * 5000);
}

function voice(bank: SoundBank, name: string, loop: boolean, gain: number, pan: number): Voice | null {
  const buffer = bank.buffers.get(name);
  if (buffer === undefined) return null;
  const { context } = bank;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  const level = context.createGain();
  level.gain.value = gain;
  const side = context.createStereoPanner();
  side.pan.value = pan;
  source.connect(level).connect(side).connect(bank.master);
  source.addEventListener("ended", () => {
    side.disconnect();
  });
  source.start();
  return {
    setGain: (next) => {
      level.gain.setTargetAtTime(next, context.currentTime, SMOOTHING_S);
    },
    setPan: (next) => {
      side.pan.setTargetAtTime(next, context.currentTime, SMOOTHING_S);
    },
    stop: () => {
      source.stop();
    },
  };
}

export function playSound(bank: SoundBank, name: string, gain: number, pan: number): void {
  voice(bank, name, false, gain, pan);
}

export function loopSound(bank: SoundBank, name: string): Voice | null {
  return voice(bank, name, true, 0, 0);
}
