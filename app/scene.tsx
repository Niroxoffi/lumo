"use client";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Move3d } from "lucide-react";
type Sensor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<string>;
};
function Layer({
  name,
  x,
  y,
  depth,
  children,
}: {
  name: string;
  x: MotionValue<number>;
  y: MotionValue<number>;
  depth: number;
  children?: React.ReactNode;
}) {
  const dx = useTransform(x, (v) => v * depth),
    dy = useTransform(y, (v) => v * depth);
  return (
    <motion.div className={"layer " + name} style={{ x: dx, y: dy }}>
      <div
        className="plane"
        style={
          name === "objects"
            ? {}
            : { backgroundImage: "url(/login/" + name + ".webp)" }
        }
      >
        {children}
      </div>
    </motion.div>
  );
}
function Wordmark() {
  return (
      <div className="wordmark" aria-label="lumo">
        <div>
          <svg viewBox="0 0 64 58" aria-hidden>
            <path
              fill="white"
              d="M26 6Q32 -3 38 6L46 19L60 27Q67 32 59 38L46 43L37 55Q32 61 26 55L18 43L5 37Q-2 32 5 27L18 20Z"
            />
            <g
              stroke="#1262e7"
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
            >
              <path className="eyes" d="M18 30q4-8 9 0M37 30q4-8 9 0" />
              <path className="smile" d="M28 37q4 6 8 0" />
            </g>
          </svg>
          lumo
        </div>
      </div>
  );
}

type SceneProps = { reduced: boolean; success: boolean; signup: boolean };

export default function Scene(props: SceneProps) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (failed) return <IllustratedScene {...props} />;
  return (
    <div className="golf">
      <video
        aria-hidden="true"
        poster="/login/poster.webp"
        src={ready && !props.reduced ? "/login/lumo.mp4" : undefined}
        autoPlay
        muted
        loop
        playsInline
        onError={() => setFailed(true)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
      />
      <Wordmark />
    </div>
  );
}

function IllustratedScene({
  reduced,
  success,
  signup,
}: SceneProps) {
  const [ask, setAsk] = useState(false),
    [enabled, enable] = useState(false);
  const mx = useMotionValue(0),
    my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 90, damping: 20 }),
    y = useSpring(my, { stiffness: 90, damping: 20 });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const visibility = () => {
      el.closest("section")?.classList.toggle("paused", document.hidden);
      document
        .getAnimations()
        .filter(
          (a) =>
            a instanceof Animation &&
            (a.effect as KeyframeEffect)?.target?.closest(".access"),
        )
        .forEach((a) => (document.hidden ? a.pause() : a.play()));
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    if (reduced) {
      mx.set(0);
      my.set(0);
      return;
    }
    const sensor = window.DeviceOrientationEvent as Sensor | undefined;
    if (sensor?.requestPermission && !enabled) setAsk(true);
    let base: number | undefined;
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const tilt = (e: DeviceOrientationEvent) => {
      if (document.hidden || e.beta === null || e.gamma === null) return;
      base ??= e.beta;
      mx.set(clamp(e.gamma / 24));
      my.set(clamp((e.beta - base) / 24));
    };
    const scroll = () => my.set(clamp(-window.scrollY / 150));
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        mx.set((2 * e.clientX) / innerWidth - 1);
        my.set((2 * e.clientY) / innerHeight - 1);
      }
    };
    if (!sensor?.requestPermission || enabled)
      window.addEventListener("deviceorientation", tilt);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("deviceorientation", tilt);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("pointermove", move);
    };
  }, [reduced, enabled, mx, my]);
  return (
    <div ref={ref} className="golf">
      <motion.div
        className="vista"
        aria-hidden
        initial={false}
        animate={{ scale: signup && !reduced ? 1.025 : 1 }}
        transition={{ duration: 0.55 }}
      >
        {["sky", "cloud1", "cloud2", "village", "cypress", "green"].map(
          (n, i) => (
            <Layer key={n} name={n} depth={i} x={x} y={y}>
              {n === "sky" && (
                <svg className="boat" viewBox="0 0 30 30">
                  <path
                    fill="white"
                    d="M1 22H29L23 27H6ZM13 1V20H2ZM15 6V20H26Z"
                  />
                </svg>
              )}
            </Layer>
          ),
        )}
        <Layer name="objects" depth={5} x={x} y={y}>
          <div className="cup" />
          <div className="pole" />
          <div className="pennant" key={String(success)} />
          <div className="putt" key={"ball" + success}>
            <div />
          </div>
          {!reduced &&
            Array.from({ length: success ? 24 : 9 }, (_, i) => (
              <b
                key={i}
                className={success ? "confetti" : "glint"}
                style={
                  {
                    left: success ? "77%" : 8 + ((i * 37) % 85) + "%",
                    top: success ? "75%" : 38 + ((i * 29) % 53) + "%",
                    animationDelay:
                      (success ? 0.38 + i * 0.009 : i * 0.61) + "s",
                    "--dx": ((i * 53) % 210) - 130 + "px",
                    "--dy": -35 - ((i * 37) % 150) + "px",
                  } as React.CSSProperties
                }
              />
            ))}
        </Layer>
        <svg className="birds" viewBox="0 0 64 24">
          <path
            d="M0 4Q6 3 10 10Q14 2 21 3M29 15Q35 14 39 21Q43 13 50 14"
            stroke="#285584"
            fill="none"
            strokeWidth="2"
          />
        </svg>
      </motion.div>
      <Wordmark />
      {ask && !reduced && (
        <button
          type="button"
          className="tilt"
          aria-label="Activer la parallaxe par inclinaison"
          onClick={async () => {
            setAsk(false);
            try {
              enable(
                (await (
                  DeviceOrientationEvent as Sensor
                ).requestPermission?.()) === "granted",
              );
            } catch {
              enable(false);
            }
          }}
        >
          <Move3d />
        </button>
      )}
    </div>
  );
}
