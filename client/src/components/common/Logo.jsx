/**
 * Talent Match logo mark and wordmark, matching design-reference/Logo.html.
 * The mark is the score: Skills, GitHub languages, and Availability (~60 / 25 / 15 by area).
 */
export function Logo({
  size = 28,
  showWordmark = true,
  wordmarkClassName = 'text-[21px]',
  className = '',
}) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 font-display font-extrabold tracking-[-0.04em] leading-none whitespace-nowrap ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        aria-hidden="true"
        className="shrink-0"
      >
        <path fill="#0055FF" d="M0 0H36V64H0z" />
        <path fill="currentColor" d="M40 0H64V36H40z" />
        <path fill="currentColor" d="M40 40H64V64H40z" />
      </svg>
      {showWordmark && <span className={wordmarkClassName}>talentmatch</span>}
    </span>
  );
}

export default Logo;
