import { motion } from 'motion/react';

interface MatchScoreGaugeProps {
  score: number;
}

export function getScoreTier(score: number): {
  label: string;
  strokeColor: string;
  trackColor: string;
  textColor: string;
  badgeClasses: string;
} {
  if (score >= 75) {
    return {
      label: 'Strong Match',
      strokeColor: '#10B981',
      trackColor: '#D1FAE5',
      textColor: 'text-emerald-700',
      badgeClasses: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    };
  }
  if (score >= 50) {
    return {
      label: 'Moderate Match',
      strokeColor: '#F59E0B',
      trackColor: '#FEF3C7',
      textColor: 'text-amber-700',
      badgeClasses: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  }
  return {
    label: 'Low Match',
    strokeColor: '#F43F5E',
    trackColor: '#FFE4E6',
    textColor: 'text-rose-700',
    badgeClasses: 'bg-rose-100 text-rose-800 border border-rose-200',
  };
}

export function MatchScoreGauge({ score }: MatchScoreGaugeProps) {
  const clamped = Math.round(Math.min(100, Math.max(0, score)));
  const size = 144;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (clamped / 100) * circumference;

  const tier = getScoreTier(clamped);

  return (
    <div className="flex items-center gap-5 shrink-0">
      <div
        className="relative flex items-center justify-center w-[144px] h-[144px] rounded-full bg-white/80 shadow-xs"
        role="img"
        aria-label={`Match score ${clamped} out of 100, ${tier.label}`}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tier.trackColor}
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={tier.strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 tabular-nums leading-none">
            {clamped}
          </span>
          <span className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
            of 100
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-indigo-700/80">Match Score</p>
        <div className="mt-1.5 flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${tier.badgeClasses}`}
          >
            {tier.label}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed max-w-[195px]">
          {clamped >= 75
            ? 'Strong alignment across core requirements and role keywords.'
            : clamped >= 50
              ? 'Solid foundation with targeted skill gaps worth addressing.'
              : 'Substantial keyword and experience gaps relative to this role.'}
        </p>
      </div>
    </div>
  );
}
