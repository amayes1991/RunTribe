"use client";
import { useEffect, useRef, useState } from "react";

// Screen recordings live in public/videos. Regenerate them with
// scripts/record-demos (see README → "Feature demo videos").
const DEMOS = [
  {
    id: "groups",
    title: "Join a group & RSVP",
    description: "Find running groups near you, join with one click, and let everyone know you're coming to the next run.",
  },
  {
    id: "chat",
    title: "Real-time group chat",
    description: "Every group has its own chat. Messages show up instantly for every member, so it's easy to plan before a run.",
  },
  {
    id: "log-run",
    title: "Log your runs",
    description: "Record distance, time, pace, and how it felt. Your totals and average pace update right away.",
  },
  {
    id: "shoes",
    title: "Track shoe mileage",
    description: "Add each pair with a mileage limit, watch the miles add up, and retire shoes when they're worn out.",
  },
];

export default function FeatureDemos() {
  const [active, setActive] = useState(DEMOS[0].id);
  const [reduceMotion, setReduceMotion] = useState(false);
  const videoRef = useRef(null);
  const demo = DEMOS.find((d) => d.id === active);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(mq.matches);
    const onChange = (e) => setReduceMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || reduceMotion) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  }, [active, reduceMotion]);

  return (
    <section id="demos" className="py-20 bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h3 className="text-4xl font-bold text-[#66ff00] text-center mb-4">See It In Action</h3>
        <p className="text-lg text-gray-300 text-center max-w-2xl mx-auto mb-12">
          Short walkthroughs of what you can do in Run Tribes.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div
            role="tablist"
            aria-label="Feature demos"
            className="flex lg:flex-col gap-3 overflow-x-auto -mx-4 px-4 lg:mx-0 lg:px-0 pb-1 lg:pb-0"
          >
            {DEMOS.map((d) => {
              const selected = d.id === active;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="tab"
                  id={`demo-tab-${d.id}`}
                  aria-selected={selected}
                  aria-controls="demo-panel"
                  onClick={() => setActive(d.id)}
                  className={`shrink-0 lg:shrink text-left rounded-lg border px-4 py-2 lg:p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#66ff00] ${
                    selected
                      ? "border-[#66ff00] bg-[#1a1a1a]"
                      : "border-gray-700 bg-transparent hover:border-gray-500 hover:bg-[#1a1a1a]/60"
                  }`}
                >
                  <span className={`block whitespace-nowrap lg:whitespace-normal text-base lg:text-lg font-semibold ${selected ? "text-[#66ff00]" : "text-white"}`}>
                    {d.title}
                  </span>
                  <span className="hidden lg:block mt-1 text-sm text-gray-400">{d.description}</span>
                </button>
              );
            })}
          </div>

          <div
            id="demo-panel"
            role="tabpanel"
            aria-labelledby={`demo-tab-${demo.id}`}
            className="lg:col-span-2 rounded-xl overflow-hidden border border-gray-700 bg-black shadow-2xl"
          >
            <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#1a1a1a] border-b border-gray-800" aria-hidden="true">
              <span className="w-3 h-3 rounded-full bg-gray-600" />
              <span className="w-3 h-3 rounded-full bg-gray-600" />
              <span className="w-3 h-3 rounded-full bg-gray-600" />
            </div>
            <video
              key={demo.id}
              ref={videoRef}
              className="w-full aspect-[8/5] bg-black"
              poster={`/videos/${demo.id}.jpg`}
              muted
              loop
              playsInline
              autoPlay={!reduceMotion}
              controls={reduceMotion}
              preload="metadata"
              aria-label={`Screen recording: ${demo.title}. ${demo.description}`}
            >
              <source src={`/videos/${demo.id}.webm`} type="video/webm" />
            </video>
            <p className="lg:hidden px-4 py-3 text-sm text-gray-300 bg-[#1a1a1a] border-t border-gray-800">
              {demo.description}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
