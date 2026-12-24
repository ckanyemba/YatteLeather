"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { BeltScene } from "./scene";

const TONES = [
  { name: "Tan", leather: "#96562a", thread: "#f0dcb8" },
  { name: "Brown", leather: "#5f2f17", thread: "#dcb885" },
  { name: "Oxblood", leather: "#5a1518", thread: "#d9a98c" },
  { name: "Black", leather: "#1c1816", thread: "#8d7a68" },
];

/** Interactive 3D belt. Three.js loads after the page, and a still picture stands in until (or unless) it runs. */
export default function BeltViewer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BeltScene | null>(null);
  const [tone, setTone] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import("./scene")
      .then(({ createBeltScene }) => {
        if (cancelled || !canvas.current) return;
        scene.current = createBeltScene(canvas.current, TONES[0], {
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onReady: () => setReady(true),
        });
      })
      .catch(() => {}); // No WebGL: the still picture stays.
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  const pick = (i: number) => {
    setTone(i);
    scene.current?.setTone(TONES[i].leather, TONES[i].thread);
  };

  return (
    <div className="relative h-full w-full">
      <Image
        src="/belt.webp"
        alt="Rolled leather belt with contrast stitching and a brass buckle"
        fill
        preload
        sizes="(max-width: 1024px) 100vw, 60vw"
        className={`object-contain transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}
      />
      <canvas
        ref={canvas}
        tabIndex={ready ? 0 : -1}
        role="img"
        aria-label="3D model of a rolled leather belt. Use the left and right arrow keys to turn it."
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          scene.current?.rotateBy(e.key === "ArrowLeft" ? -0.4 : 0.4);
        }}
        className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y rounded-lg transition-opacity duration-500 active:cursor-grabbing ${ready ? "" : "opacity-0"}`}
      />
      {ready && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2">
          <div className="pointer-events-auto flex gap-1" role="group" aria-label="Leather colour">
            {TONES.map((t, i) => (
              <button
                key={t.name}
                type="button"
                onClick={() => pick(i)}
                aria-pressed={i === tone}
                aria-label={t.name}
                className="grid h-10 w-10 place-items-center rounded-full"
              >
                <span
                  className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-sand transition ${i === tone ? "ring-2 ring-espresso" : "ring-1 ring-espresso/20 hover:ring-espresso/60"}`}
                  style={{ backgroundColor: t.leather }}
                />
              </button>
            ))}
          </div>
          <p className="text-sm text-espresso/75">{TONES[tone].name} leather. Drag to turn.</p>
        </div>
      )}
    </div>
  );
}
