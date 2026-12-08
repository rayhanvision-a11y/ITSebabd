interface BrandLogoProps {
  dark?: boolean;
}

export function BrandLogo({ dark = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Custom Studio + Document + Sparkle SVG Mark */}
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-1.5 shadow-md shadow-emerald-600/20">
        <svg viewBox="0 0 36 36" className="h-full w-full" fill="none">
          {/* Document / Print Sheet Frame */}
          <rect
            x="5"
            y="6"
            width="22"
            height="24"
            rx="4"
            stroke="#ffffff"
            strokeWidth="2.2"
            fill="rgba(255,255,255,0.12)"
          />
          {/* Camera Lens / Studio Focus Circle */}
          <circle
            cx="16"
            cy="18"
            r="5.5"
            stroke="#ffffff"
            strokeWidth="2.2"
            fill="rgba(255,255,255,0.18)"
          />
          <circle cx="16" cy="18" r="2" fill="#fde047" />
          {/* AI Sparkle Star */}
          <path
            d="M29 4l1.1 3.1L33.2 8.2l-3.1 1.1L29 12.4l-1.1-3.1L24.8 8.2l3.1-1.1L29 4z"
            fill="#fde047"
          />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1">
          <span
            className={`text-lg font-extrabold tracking-tight ${dark ? "text-white" : "text-slate-900"
              }`}
          >
            IT<span className="text-emerald-600">Seba</span>
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${dark
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
          >
            BD
          </span>
        </div>
        <span
          className={`mt-0.5 text-[10px] font-semibold ${dark ? "text-slate-400" : "text-slate-500"
            }`}
        >
          Photo • NID • Print Suite
        </span>
      </div>
    </div>
  );
}
