// @ts-ignore — bun:test is available at runtime via bun test
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { MusicEngine } from './musicEngine';

type Deferred = {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
};

function deferred(): Deferred {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

class FakeAudio {
  static instances: FakeAudio[] = [];
  src: string;
  loop = false;
  paused = false;
  readonly attempt = deferred();

  constructor(src: string) {
    this.src = src;
    FakeAudio.instances.push(this);
  }

  play() {
    this.paused = false;
    return this.attempt.promise;
  }

  pause() {
    this.paused = true;
  }
}

function fakeAudioContext(): AudioContext {
  const gain = {
    value: 1,
    cancelScheduledValues() {},
    setValueAtTime() {},
    linearRampToValueAtTime() {},
  };
  return {
    destination: {},
    currentTime: 0,
    createGain: () => ({ gain, connect() {} }),
    createMediaElementSource: () => ({ connect() {}, disconnect() {} }),
  } as unknown as AudioContext;
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('MusicEngine Android interruption recovery', () => {
  const originalAudio = globalThis.Audio;

  beforeEach(() => {
    FakeAudio.instances = [];
    globalThis.Audio = FakeAudio as unknown as typeof Audio;
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
  });

  it('retains the requested track when a pending start rejects after backgrounding', async () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    const initialStart = engine.play('victory_cue', { fadeMs: 0 });
    await flushMicrotasks();
    expect(FakeAudio.instances).toHaveLength(1);

    engine.pause();
    FakeAudio.instances[0].attempt.reject(new DOMException('Interrupted', 'AbortError'));
    await initialStart;

    expect(engine.getCurrentTrack()).toBe('victory_cue');

    engine.resume();
    await flushMicrotasks();
    expect(FakeAudio.instances).toHaveLength(2);

    FakeAudio.instances[1].attempt.resolve();
    await flushMicrotasks();
    expect(engine.getCurrentTrack()).toBe('victory_cue');
  });

  it('invalidates a pending element that resolves late and starts a fresh element', async () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    const initialStart = engine.play('victory_cue', { fadeMs: 0 });
    await flushMicrotasks();
    const interrupted = FakeAudio.instances[0];

    engine.pause();
    engine.resume();
    await flushMicrotasks();
    expect(FakeAudio.instances).toHaveLength(2);
    const replacement = FakeAudio.instances[1];

    interrupted.attempt.resolve();
    await initialStart;
    await flushMicrotasks();
    expect(interrupted.paused).toBe(true);

    replacement.attempt.resolve();
    await flushMicrotasks();
    expect(engine.getCurrentTrack()).toBe('victory_cue');
  });
  it('does not restart a replacement track when backgrounding interrupts its fade-out', async () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    const initialStart = engine.play('victory_cue', { fadeMs: 0 });
    await flushMicrotasks();
    FakeAudio.instances[0].attempt.resolve();
    await initialStart;
    expect(FakeAudio.instances).toHaveLength(1);

    const trackChange = engine.play('defeat_cue', { fadeMs: 25 });
    engine.pause();
    await trackChange;

    // The old track has faded/stopped, but the requested replacement is retained.
    expect(FakeAudio.instances).toHaveLength(1);
    expect(engine.getCurrentTrack()).toBe('defeat_cue');

    engine.resume();
    await flushMicrotasks();
    expect(FakeAudio.instances).toHaveLength(2);
    FakeAudio.instances[1].attempt.resolve();
    await flushMicrotasks();
    expect(engine.getCurrentTrack()).toBe('defeat_cue');
  });

  it('starts the requested replacement if foreground returns before the old fade timer completes', async () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    const initialStart = engine.play('victory_cue', { fadeMs: 0 });
    await flushMicrotasks();
    FakeAudio.instances[0].attempt.resolve();
    await initialStart;

    const replacementStart = engine.play('defeat_cue', { fadeMs: 30 });
    engine.pause();
    engine.resume();

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(FakeAudio.instances).toHaveLength(2);
    expect(FakeAudio.instances[0].paused).toBe(true);

    FakeAudio.instances[1].attempt.resolve();
    await replacementStart;
    expect(engine.getCurrentTrack()).toBe('defeat_cue');
  });

  it('ignores an obsolete fade callback after a newer stop request takes ownership', async () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    const initialStart = engine.play('victory_cue', { fadeMs: 0 });
    await flushMicrotasks();
    FakeAudio.instances[0].attempt.resolve();
    await initialStart;

    const olderStop = engine.stop(40);
    const newerStop = engine.stop(5);
    await newerStop;
    expect(FakeAudio.instances[0].paused).toBe(true);
    await olderStop;
    expect(engine.getCurrentTrack()).toBe(null);
  });

  it('ignores non-finite volume updates and clamps finite values', () => {
    const engine = new MusicEngine();
    engine.init(fakeAudioContext());

    engine.setVolume(Number.NaN);
    expect(engine.getVolume()).toBe(0.8);
    engine.setVolume(Number.POSITIVE_INFINITY);
    expect(engine.getVolume()).toBe(0.8);
    engine.setVolume(Number.NEGATIVE_INFINITY);
    expect(engine.getVolume()).toBe(0.8);
    engine.setVolume(-2);
    expect(engine.getVolume()).toBe(0);
    engine.setVolume(3);
    expect(engine.getVolume()).toBe(1);
  });
});
