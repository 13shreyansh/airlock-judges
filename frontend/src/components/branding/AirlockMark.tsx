type AirlockMarkProps = {
  className?: string;
};

export default function AirlockMark({ className = "" }: AirlockMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="23" stroke="currentColor" strokeWidth="3.5" />
      <circle
        cx="32"
        cy="32"
        r="15"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="3"
      />
      <path
        d="M32 9v7M32 48v7M9 32h7M48 32h7"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="10.5" stroke="currentColor" strokeWidth="2.75" />
      <path
        d="M32 21.5v21"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
      />
      <path
        d="M27 32h10"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="2.75" fill="currentColor" />
    </svg>
  );
}
