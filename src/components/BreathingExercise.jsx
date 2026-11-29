import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Wind } from 'lucide-react';

const PHASES = [
  {
    key: 'inhale',
    label: 'Hít vào chậm qua mũi',
    seconds: 4,
    scale: 1.24,
  },
  {
    key: 'hold',
    label: 'Giữ hơi nhẹ nhàng',
    seconds: 7,
    scale: 1.24,
  },
  {
    key: 'exhale',
    label: 'Thở ra từ từ qua miệng',
    seconds: 8,
    scale: 0.8,
  },
];

/**
 * Công cụ tập thở 4-7-8 tương tác:
 * - Điểm nhấn trực quan (moment) của màn hình học sinh trên nền giấy trung tính tĩnh
 * - Dùng CSS transform GPU-accelerated để mượt mà trên điện thoại yếu
 */
export default function BreathingExercise() {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PHASES[0].seconds);
  const [cycles, setCycles] = useState(0);

  const currentPhase = PHASES[phaseIdx];

  useEffect(() => {
    if (!running) return undefined;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((currIdx) => {
          const nextIdx = (currIdx + 1) % PHASES.length;
          if (nextIdx === 0) {
            setCycles((c) => c + 1);
          }
          setSecondsLeft(PHASES[nextIdx].seconds);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecondsLeft(PHASES[0].seconds);
    setCycles(0);
  };

  const orbScale = running ? currentPhase.scale : 0.92;
  const transitionMs = running ? currentPhase.seconds * 1000 : 400;

  return (
    <div className="rounded-2xl border border-stone-200/85 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#181b19]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Wind className="h-5 w-5 shrink-0 text-stone-500 dark:text-[#828783]" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h3 className="text-base font-semibold text-stone-900 dark:text-[#ededec]">
              Bài tập thở 4-7-8 dịu tâm trí
            </h3>
            <p className="text-xs text-stone-600 dark:text-[#a3a8a4]">
              Giúp hạ nhịp tim và giảm lo âu sau 3 chu kỳ
            </p>
          </div>
        </div>
        <span className="rounded-md border border-stone-200 bg-[#f3f1ec] px-2.5 py-1 font-mono text-xs font-medium tabular-nums text-stone-700 dark:border-white/10 dark:bg-[#212523] dark:text-[#a3a8a4]">
          {cycles} chu kỳ
        </span>
      </div>

      <div className="my-6 flex flex-col items-center justify-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-dashed border-stone-300 dark:border-white/15"
          />
          <div
            aria-hidden="true"
            className="breathing-orb h-28 w-28 rounded-full bg-sage-500/20 dark:bg-sage-400/20"
            style={{
              transform: `scale(${orbScale})`,
              transitionDuration: `${transitionMs}ms`,
            }}
          />
          <div
            className="breathing-orb absolute flex h-24 w-24 flex-col items-center justify-center rounded-full bg-sage-600 text-white dark:bg-sage-500 dark:text-stone-950"
            style={{
              transform: `scale(${running ? (orbScale + 1) / 2 : 1})`,
              transitionDuration: `${transitionMs}ms`,
            }}
          >
            <span className="text-2xl font-semibold tabular-nums">
              {running ? secondsLeft : '4-7-8'}
            </span>
            <span className="text-xs font-medium opacity-90">
              {running ? 'giây' : 'sẵn sàng'}
            </span>
          </div>
        </div>

        <p
          aria-live="polite"
          className="mt-3 text-center text-sm font-medium text-stone-900 dark:text-[#ededec]"
        >
          {running ? currentPhase.label : 'Bấm Bắt đầu để hít thở theo nhịp'}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
          {PHASES.map((p, idx) => (
            <span
              key={p.key}
              className={`rounded-md px-2.5 py-1 font-mono font-medium tabular-nums transition-colors duration-150 ${
                running && idx === phaseIdx
                  ? 'bg-sage-600 text-white dark:bg-sage-500 dark:text-stone-950'
                  : 'bg-[#f3f1ec] text-stone-600 dark:bg-[#212523] dark:text-[#a3a8a4]'
              }`}
            >
              {p.key === 'inhale' ? 'Hít 4s' : p.key === 'hold' ? 'Giữ 7s' : 'Thở 8s'}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((prev) => !prev)}
          className="inline-flex min-h-[44px] min-w-[144px] items-center justify-center gap-2 rounded-lg bg-sage-600 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-sage-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 dark:bg-sage-500 dark:text-stone-950 dark:hover:bg-sage-400"
        >
          {running ? (
            <>
              <Pause className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Tạm dừng
            </>
          ) : (
            <>
              <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {cycles > 0 || secondsLeft !== 4 ? 'Tiếp tục' : 'Bắt đầu tập thở'}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-lg border border-stone-200 bg-[#f3f1ec] px-4 py-2.5 text-sm font-medium text-stone-700 transition-colors duration-150 hover:bg-stone-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600 dark:border-white/10 dark:bg-[#212523] dark:text-[#ededec] dark:hover:bg-white/10"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Đặt lại
        </button>
      </div>
    </div>
  );
}
