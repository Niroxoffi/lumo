"use client";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, SlidersHorizontal } from "lucide-react";
type Options = { music: boolean; volume: number; effects: boolean };
const defaults = { music: true, volume: 0.3, effects: true };
function engine() {
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    fx = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  fx.connect(ctx.destination);
  function tone(
    target: GainNode,
    hz: number,
    t: number,
    d: number,
    level: number,
    type: OscillatorType = "sine",
  ) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.frequency.value = hz;
    osc.type = type;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + Math.min(0.035, d / 4));
    env.gain.exponentialRampToValueAtTime(0.00001, t + d);
    osc.connect(env).connect(target);
    osc.start(t);
    osc.stop(t + d + 0.02);
  }
  // Voicings and melody in MIDI notes, one bar per row.
  const bars = [
    [41, 52, 57, 60, 67, 72, 76],
    [40, 50, 55, 59, 64, 71, 0],
    [38, 48, 53, 57, 64, 69, 72],
    [43, 53, 57, 60, 62, 67, 0],
    [36, 47, 52, 55, 62, 64, 67],
    [45, 55, 60, 64, 71, 72, 67],
    [38, 48, 53, 57, 64, 65, 69],
    [43, 53, 57, 59, 62, 67, 0],
  ];
  const room = ctx.createDelay();
  const echo = ctx.createGain();
  room.delayTime.value = 0.39;
  echo.gain.value = 0.16;
  room.connect(echo).connect(master);
  echo.connect(room);
  const keys = ctx.createGain();
  keys.connect(master);
  keys.connect(room);
  function key(note: number, time: number, gain: number) {
    if (!note) return;
    const hz = 440 * 2 ** ((note - 69) / 12);
    tone(keys, hz, time, 4.8, gain);
    tone(keys, hz * 1.002, time, 3.6, gain * 0.32);
    tone(keys, hz * 2.001, time, 1.7, gain * 0.25);
    tone(keys, hz * 3.01, time, 0.65, gain * 0.085);
  }
  let beat = 0, next = ctx.currentTime;
  function schedule() {
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + 1.5) {
      const bar = Math.floor(beat / 8);
      const notes = bars[bar % bars.length];
      const step = beat % 8;
      if (step === 0) key(notes[0], next, 0.13);
      if (step === 1 || step === 5) {
        const start = step === 1 ? 1 : 3;
        key(notes[start], next, 0.078);
        key(notes[start + 1], next + 0.055, 0.064);
      }
      if (step === 3 && bar % 3 !== 2) key(notes[5], next, 0.095);
      if (step === 6 && bar % 16 < 8) key(notes[6], next, 0.072);
      next += 60 / 72 / 2;
      beat++;
    }
  }
  schedule();
  const timer = setInterval(schedule, 350);
  if(process.env.NEXT_PUBLIC_LUMO_TRACK==="custom"){
    void fetch("/audio/ambiance.mp3").then(response=>response.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
      if(ctx.state==="closed")return;
      clearInterval(timer);
      const track=ctx.createBufferSource();
      track.buffer=buffer;
      track.loop=true;
      track.connect(master);
      track.start(next);
    }).catch(()=>{ /* Keep the synthesized loop when the file is unavailable. */ });
  }
  return {
    close() {
      clearInterval(timer);
      void ctx.close();
    },
    resume() {
      if (ctx.state === "suspended") void ctx.resume();
    },
    update(opt: Options, fade = false) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(
        opt.music && !document.querySelector("[data-game-audio=true]")
          ? opt.volume * (document.hidden ? 0.12 : 1)
          : 0,
        t + (fade ? 2 : 0.18),
      );
      fx.gain.value = opt.effects && !document.hidden ? 0.15 : 0;
    },
    sound(name: string) {
      const notes: Record<string, number[]> = {
        click: [640],
        success: [523, 659, 784],
        error: [330, 247],
        notification: [880, 1046],
      };
      notes[name]?.forEach((hz, i) =>
        tone(
          fx,
          hz,
          ctx.currentTime + i * 0.095,
          name === "click" ? 0.065 : 0.23,
          0.32,
        ),
      );
    },
  };
}
export default function AudioControls() {
  const [settings, set] = useState(defaults),
    [open, show] = useState(false);
  const audio = useRef<ReturnType<typeof engine> | null>(null),
    prefs = useRef(defaults);
  function change(patch: Partial<Options>) {
    const next = { ...prefs.current, ...patch };
    prefs.current = next;
    set(next);
    audio.current?.update(next);
    try {
      localStorage.setItem("lumo-audio", JSON.stringify(next));
    } catch { /* Le son reste facultatif si le navigateur bloque le stockage. */ }
  }
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem("lumo-audio") || "null");
      if (
        data &&
        typeof data.music === "boolean" &&
        typeof data.effects === "boolean" &&
        data.volume >= 0 &&
        data.volume <= 1
      ) {
        prefs.current = data;
        set(data);
      }
    } catch { /* Le son reste facultatif si le navigateur bloque le stockage. */ }
    function activate(e: Event) {
      if (!e.isTrusted || !window.AudioContext) return;
      if (!audio.current) {
        audio.current = engine();
        audio.current.update(prefs.current, true);
      }
      audio.current.resume();
    }
    function click(e: MouseEvent) {
      if ((e.target as Element)?.closest("button"))
        audio.current?.sound("click");
    }
    function play(e: Event) {
      audio.current?.sound((e as CustomEvent).detail);
    }
    function refresh() {
      audio.current?.update(prefs.current);
    }
    const observer = new MutationObserver(refresh);
    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-game-audio"],
    });
    document.addEventListener("pointerdown", activate);
    document.addEventListener("keydown", activate);
    document.addEventListener("click", click);
    document.addEventListener("lumo-sound", play);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      observer.disconnect();
      audio.current?.close();
      audio.current = null;
      document.removeEventListener("pointerdown", activate);
      document.removeEventListener("keydown", activate);
      document.removeEventListener("click", click);
      document.removeEventListener("lumo-sound", play);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return (
    <aside
      className="audio"
      aria-label="Audio"
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <button
        aria-label={settings.music ? "Couper la musique" : "Activer la musique"}
        onClick={() => change({ music: !settings.music })}
      >
        {settings.music ? <Volume2 size={20} /> : <VolumeX size={20} />}
      </button>
      <button
        aria-label="Réglages audio"
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        <SlidersHorizontal size={17} />
      </button>
      {open && (
        <div>
          <label>
            Volume
            <input
              type="range"
              min="0"
              max="1"
              step=".01"
              value={settings.volume}
              onChange={(e) => change({ volume: +e.target.value })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={settings.effects}
              onChange={(e) => change({ effects: e.target.checked })}
            />{" "}
            Sons d’interface
          </label>
        </div>
      )}
    </aside>
  );
}
