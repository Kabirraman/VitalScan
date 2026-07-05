export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="19" className="fill-primary/10" />
      <path
        d="M4 20h6l3-9 5 18 4-13 2 4h12"
        stroke="currentColor"
        className="text-primary"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function PulseLineHero({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 700 100" className={className} preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M0 50 H180 L205 15 L230 85 L255 50 H340 L365 30 L390 70 L415 50 H700"
        stroke="currentColor"
        className="text-primary pulse-line-path"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
