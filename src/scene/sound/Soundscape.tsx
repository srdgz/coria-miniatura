import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import { clattersBetween, settleStorks } from "../../domain/life/storks.ts";
import { chimesBetween } from "../../domain/sound/bells.ts";
import {
  distanceBetween,
  gainAt,
  groundDistance,
  panTowards,
  zoneFade,
  type Falloff,
  type Point,
} from "../../domain/sound/mix.ts";
import { soundUrls } from "../../data/sounds.ts";
import {
  closeSoundBank,
  loopSound,
  openSoundBank,
  playSound,
  resumeOnGesture,
  type SoundBank,
  type Voice,
} from "../../platform/audio.ts";
import { now } from "../../platform/clock.ts";
import { isTestMode } from "../../platform/test-hooks.ts";
import { lifeClock } from "../../state/lifeClock.ts";
import { useAppStore } from "../../state/store.ts";
import { soundStyle } from "../../theme/tokens.ts";

type SoundscapeProps = {
  readonly bells: Point;
  readonly nests: readonly Point[];
  readonly river: Point;
  readonly crowds: readonly Point[];
};

type Targeted = { readonly getTarget: (out: Vector3) => Vector3 };

function lookedAt(controls: unknown, target: Vector3): Point | null {
  if (typeof controls !== "object" || controls === null || !("getTarget" in controls)) return null;
  (controls as Targeted).getTarget(target);
  return [target.x, target.y, target.z];
}

export function Soundscape(props: SoundscapeProps) {
  const on = useAppStore((state) => state.sound);
  return on ? <LiveSound {...props} /> : null;
}

function LiveSound({ bells, nests, river, crowds }: SoundscapeProps) {
  const bank = useRef<SoundBank | null>(null);
  const flowing = useRef<Voice | null>(null);
  const chatting = useRef<Voice | null>(null);
  const lastWall = useRef(now());
  const lastLife = useRef(lifeClock.seconds);
  const storks = useMemo(() => settleStorks(nests), [nests]);
  const right = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);

  useEffect(() => {
    let cancelled = false;
    const stopResuming = resumeOnGesture();
    openSoundBank(soundUrls(), isTestMode())
      .then((opened) => {
        if (opened === null) return;
        if (cancelled) {
          closeSoundBank(opened);
          return;
        }
        bank.current = opened;
        flowing.current = loopSound(opened, "river");
        chatting.current = loopSound(opened, "crowd");
      })
      .catch(() => {
        bank.current = null;
      });
    return () => {
      cancelled = true;
      stopResuming();
      flowing.current?.stop();
      flowing.current = null;
      chatting.current?.stop();
      chatting.current = null;
      if (bank.current !== null) closeSoundBank(bank.current);
      bank.current = null;
    };
  }, []);

  useFrame(({ camera, controls }) => {
    const opened = bank.current;
    const wall = now();
    const life = lifeClock.seconds;
    const fromWall = lastWall.current;
    const fromLife = lastLife.current;
    lastWall.current = wall;
    lastLife.current = life;
    if (opened === null) return;
    const listener: Point = [camera.position.x, camera.position.y, camera.position.z];
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    const side: Point = [right.x, right.y, right.z];
    const heard = (source: Point, falloff: Falloff) => ({
      gain: gainAt(distanceBetween(listener, source), falloff),
      pan: panTowards(listener, side, source, soundStyle.panWidth),
    });
    const looking = lookedAt(controls, target) ?? listener;
    const nearest = Math.min(groundDistance(looking, river), distanceBetween(listener, river));
    flowing.current?.setGain(soundStyle.river.level * zoneFade(nearest, soundStyle.river.zone));
    flowing.current?.setPan(panTowards(listener, side, river, soundStyle.panWidth));
    const nearestCrowd = crowds.reduce<Point | null>(
      (best, spot) =>
        best === null || groundDistance(looking, spot) < groundDistance(looking, best) ? spot : best,
      null,
    );
    const fiesta = useAppStore.getState().fiesta;
    const crowdFade =
      nearestCrowd === null || !fiesta
        ? 0
        : zoneFade(
            Math.min(groundDistance(looking, nearestCrowd), distanceBetween(listener, nearestCrowd)),
            soundStyle.crowd.zone,
          );
    chatting.current?.setGain(soundStyle.crowd.level * crowdFade);
    if (nearestCrowd !== null)
      chatting.current?.setPan(panTowards(listener, side, nearestCrowd, soundStyle.panWidth));
    if (wall - fromWall <= soundStyle.catchUpS * 1000) {
      const bell = heard(bells, soundStyle.bells);
      for (const chime of chimesBetween(fromWall, wall)) playSound(opened, chime.kind, bell.gain, bell.pan);
    }
    const night = useAppStore.getState().lighting === "night";
    if (life >= fromLife && life - fromLife <= soundStyle.catchUpS) {
      for (const clatter of clattersBetween(storks, fromLife, life, night)) {
        const nest = heard(clatter.nest, soundStyle.storks);
        playSound(opened, "storks", nest.gain, nest.pan);
      }
    }
  });

  return null;
}
