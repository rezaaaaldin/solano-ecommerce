export function SolanoMark({ size = 30, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="18" fill="#EA580C" />
      <path
        d="M11 11.5L16.3 16.8V10.5H19.7V16.8L25 11.5L27.4 13.9L21.3 18L27.4 22.1L25 24.5L19.7 19.2V25.5H16.3V19.2L11 24.5L8.6 22.1L14.7 18L8.6 13.9L11 11.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
