import { motion } from 'framer-motion';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

const DEFAULT_STEPS = [
  {
    key: 'search',
    title: 'Searching web & Google Business',
    detail: 'Checking public listings, maps references, and web results',
  },
  {
    key: 'parse',
    title: 'Parsing PDFs, links & price-list images',
    detail: 'Extracting menus, brochures, and photo captions via Gemini Vision',
  },
  {
    key: 'audit',
    title: 'Cross-checking facts',
    detail: 'Detecting duplicate businesses, conflicting numbers, and missing details',
  },
  {
    key: 'layout',
    title: 'Assembling layout',
    detail: 'Composing grounded sections strictly from verified sources',
  },
];

export default function AiThinkingStepper({
  mode = 'intake',
  businessLabel = '',
}) {
  const [intakeIndex, setIntakeIndex] = useState(0);
  const activeIndex = mode === 'build' ? 3 : intakeIndex;

  useEffect(() => {
    if (mode === 'build') {
      return undefined;
    }

    const t0 = setTimeout(() => setIntakeIndex(0), 0);
    const t1 = setTimeout(() => setIntakeIndex(1), 1500);
    const t2 = setTimeout(() => setIntakeIndex(2), 3400);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-xl px-4 py-14 sm:px-6"
    >
      <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600">
            <Sparkles className="h-4 w-4 animate-pulse" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-600">
              {mode === 'build' ? 'Assembling Website' : 'Analyzing Sources'}
            </p>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
              {businessLabel
                ? `Working on ${businessLabel}`
                : 'Gathering & verifying business facts'}
            </h2>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {DEFAULT_STEPS.map((step, idx) => {
            const isDone = idx < activeIndex;
            const isCurrent = idx === activeIndex;
            const isPending = idx > activeIndex;

            return (
              <motion.div
                key={step.key}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.08 }}
                className={`flex items-start gap-3.5 rounded-lg border px-4 py-3 transition ${
                  isCurrent
                    ? 'border-indigo-200 bg-indigo-50/50'
                    : isDone
                      ? 'border-zinc-200 bg-zinc-50/70'
                      : 'border-zinc-100 bg-white opacity-55'
                }`}
              >
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                  {isDone ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : isCurrent ? (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                      <Loader2 className="h-3 w-3 animate-spin" />
                    </span>
                  ) : (
                    <span className="h-2.5 w-2.5 rounded-full border border-zinc-300 bg-white" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm font-medium ${
                        isPending ? 'text-zinc-400' : 'text-zinc-950'
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-zinc-400">
                      {isDone ? 'done' : isCurrent ? 'running' : 'queued'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{step.detail}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <p className="mt-5 font-mono text-[11px] text-zinc-400">
          Golden Rule active · Unverified details will be flagged for your confirmation.
        </p>
      </div>
    </motion.div>
  );
}
