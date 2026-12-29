interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'h-9 w-9' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#FF7A00" />
      <path
        d="M10 19.5L20 11L30 19.5V29.5C30 30.3284 29.3284 31 28.5 31H11.5C10.6716 31 10 30.3284 10 29.5V19.5Z"
        fill="#FFFFFF"
      />
      <path d="M16.5 31V22.5H23.5V31H16.5Z" fill="#00A651" />
      <path
        d="M27.5 14.2V10.8H24.2"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18.2" r="1.6" fill="#FF7A00" />
    </svg>
  );
}
