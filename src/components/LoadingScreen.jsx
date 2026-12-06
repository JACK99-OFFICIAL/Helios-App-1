import { Code2, Database } from 'lucide-react';
import { HeliosLogo } from './HeliosLogo';

const WAVE_COUNT = 18;

export function LoadingScreen() {
  return (
    <main
      className="helios-loading-screen relative isolate flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#030504] px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] text-white"
      role="status"
      aria-label="Loading Helios Database App"
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="helios-wave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b7ff42" stopOpacity="0" />
            <stop offset="0.58" stopColor="#b7ff42" stopOpacity="0.76" />
            <stop offset="1" stopColor="#b7ff42" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="helios-wave-white" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#d9e0df" stopOpacity="0.48" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="helios-wave-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
        </defs>
        <g fill="none" strokeLinecap="round">
          {Array.from({ length: WAVE_COUNT }, (_, index) => {
            const offset = index * 11;
            const d = `M ${178 + offset} -34 C ${76 + offset} 45, ${246 + offset} 82, ${420 + offset} 151 C ${484 + offset} 178, ${400 + offset} 243, ${328 + offset} 304`;
            return (
              <path
                key={`top-${index}`}
                d={d}
                stroke={index % 5 === 0 ? 'url(#helios-wave)' : 'url(#helios-wave-white)'}
                strokeWidth={index % 5 === 0 ? 1.15 : 0.7}
                opacity={0.38 + (index % 4) * 0.1}
              />
            );
          })}
          <path
            d="M 280 -20 C 196 65, 288 102, 452 154"
            stroke="url(#helios-wave)"
            strokeWidth="2.2"
            filter="url(#helios-wave-glow)"
            opacity="0.65"
          />
          {Array.from({ length: WAVE_COUNT }, (_, index) => {
            const offset = index * 10;
            const d = `M ${-34 + offset} 587 C ${42 + offset} 649, ${-20 + offset} 721, ${100 + offset} 786 C ${168 + offset} 825, ${170 + offset} 866, ${252 + offset} 888`;
            return (
              <path
                key={`bottom-${index}`}
                d={d}
                stroke={index % 5 === 1 ? 'url(#helios-wave)' : 'url(#helios-wave-white)'}
                strokeWidth={index % 5 === 1 ? 1.1 : 0.7}
                opacity={0.32 + (index % 4) * 0.1}
              />
            );
          })}
          <path
            d="M -24 710 C 74 786, 9 830, 169 887"
            stroke="url(#helios-wave)"
            strokeWidth="2.2"
            filter="url(#helios-wave-glow)"
            opacity="0.7"
          />
        </g>
      </svg>

      <div className="helios-loading-content relative z-10 flex w-full max-w-lg flex-col items-center text-center">
        <HeliosLogo className="helios-loading-mark mb-3 h-32 w-32 sm:h-36 sm:w-36" />

        <div className="font-serif text-[clamp(3.1rem,13vw,5.5rem)] font-semibold leading-none tracking-[0.075em]">
          HELIOS
        </div>

        <div className="my-5 flex w-full max-w-[290px] items-center gap-4 text-white/90">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-white/80 to-white/90" />
          <Database className="h-9 w-9 stroke-[1.35]" aria-hidden="true" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-white/80 to-white/90" />
        </div>

        <p className="text-[clamp(1.35rem,5vw,2rem)] font-light leading-tight tracking-wide text-white/90">
          Welcome to
        </p>
        <h1 className="mt-1 whitespace-nowrap text-[clamp(1.55rem,6.3vw,2.8rem)] font-bold leading-tight tracking-tight">
          <span>Helios </span>
          <span className="text-[#b7f542]">Database App</span>
        </h1>

        <div className="mt-10 inline-flex max-w-full items-center gap-3 rounded-full border border-[#a8ef31] px-4 py-3 text-[clamp(0.72rem,3.3vw,1.2rem)] shadow-[0_0_18px_rgba(168,239,49,0.08)] sm:px-5">
          <Code2 className="h-6 w-6 shrink-0 text-[#b7f542]" aria-hidden="true" />
          <span className="whitespace-nowrap text-white/90">
            Developed By <strong className="font-semibold text-white">Raajayogapriyan</strong>
          </span>
        </div>

        <div className="mt-9 flex h-3 items-center gap-3" aria-hidden="true">
          <span className="helios-loading-dot" />
          <span className="helios-loading-dot helios-loading-dot-active" />
          <span className="helios-loading-dot" />
        </div>
        <span className="sr-only">Loading HELIOS...</span>
      </div>
    </main>
  );
}
