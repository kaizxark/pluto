export default function PlutoLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pluto-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#121826" />
          <stop offset="100%" stopColor="#07090f" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        fill="url(#pluto-bg)"
        stroke="#38bdf8"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      {/* Faceted Pluto orbit & sonic wave mark */}
      <ellipse
        cx="20"
        cy="20"
        rx="12.5"
        ry="5.2"
        transform="rotate(-26 20 20)"
        stroke="#38bdf8"
        strokeOpacity="0.55"
        strokeWidth="1.6"
      />
      <circle cx="20" cy="20" r="7.5" fill="#f8fafc" />
      <path d="M16.2 15.2a7.5 7.5 0 0 1 9.6 9.6A7.5 7.5 0 0 1 16.2 15.2Z" fill="#38bdf8" fillOpacity="0.28" />
      <polygon points="18,16 24.5,20 18,24" fill="#07090f" />
      <circle cx="29.5" cy="14.5" r="2.1" fill="#38bdf8" />
    </svg>
  );
}
