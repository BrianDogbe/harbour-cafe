// The Harbour Café mark: two harbour posts joined by a signal-yellow beam, on harbour blue.
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#0f3d4c" />
      <rect x="10" y="9" width="5" height="22" rx="1.5" fill="#ffffff" />
      <rect x="25" y="9" width="5" height="22" rx="1.5" fill="#ffffff" />
      <rect x="9" y="17.5" width="22" height="5" rx="1.5" fill="#f4b41a" />
      <path d="M7 33.5c2.2 0 2.2-1.6 4.4-1.6s2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6" fill="none" stroke="#8fc6cc" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
