interface LogoMarkProps {
  className?: string;
}

export function LogoMark({ className = 'h-9 w-9' }: LogoMarkProps) {
  return (
    <img
      src="/logo-square.png"
      alt="Logo Bénin Maisons"
      className={`${className} rounded-xl object-cover shadow-sm ring-1 ring-black/5`}
    />
  );
}
