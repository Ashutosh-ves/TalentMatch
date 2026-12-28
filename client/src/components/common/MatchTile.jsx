const clampPct = (val) => {
  if (typeof val !== 'number' || Number.isNaN(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
};

/**
 * Signature match tile matching design-reference/*.html.
 * - With `breakdown`: 3 blocks — Skills (large left, 60%), GitHub languages (top right, 25%),
 *   Availability (bottom right, 15%). Each block fills vertically to that part's server score.
 *   Components with `applicable === false` render a hatched block labelled "Not counted".
 * - Without `breakdown`: 1 single block filled vertically to `score`.
 * - Animates `height` only (disabled under `prefers-reduced-motion: reduce`).
 */
export function MatchTile({
  score = 0,
  breakdown = null,
  size = 64,
  variant = 'default', // 'default' | 'hero' | 'float'
  className = '',
}) {
  const safeScore = clampPct(score);
  const dimension = typeof size === 'number' ? `${size}px` : size;
  const showInlineNotCounted = typeof size === 'number' && size >= 140;

  const animationClass =
    variant === 'hero'
      ? 'tm-tile-hero'
      : variant === 'float'
      ? 'tm-tile-float'
      : '';

  // Single-block mode when no breakdown object is supplied
  if (!breakdown) {
    return (
      <span
        className={`tm-tile-single ${animationClass} ${className}`}
        style={{ width: dimension }}
        role="img"
        aria-label={`Match score ${safeScore}%`}
        data-testid="match-tile"
      >
        <span className="tm-block" data-part="score" data-applicable="true">
          <i className="tm-fill" style={{ height: `${safeScore}%` }} />
        </span>
      </span>
    );
  }

  const skillsApplicable = breakdown.skills
    ? breakdown.skills.applicable !== false
    : false;
  const githubApplicable = breakdown.github
    ? breakdown.github.applicable !== false
    : false;
  const availabilityApplicable = breakdown.availability
    ? breakdown.availability.applicable !== false
    : false;

  const skillsPct = skillsApplicable ? clampPct(breakdown.skills?.score) : 0;
  const githubPct = githubApplicable ? clampPct(breakdown.github?.score) : 0;
  const availabilityPct = availabilityApplicable
    ? clampPct(breakdown.availability?.score)
    : 0;

  const ariaLabel = [
    skillsApplicable ? `Skills ${skillsPct}%` : 'Skills not counted',
    githubApplicable
      ? `GitHub languages ${githubPct}%`
      : 'GitHub languages not counted',
    availabilityApplicable
      ? `availability ${availabilityPct}%`
      : 'availability not counted',
  ].join(', ');

  const renderBlock = (part, applicable, pct, showLabel = true) => (
    <span
      key={part}
      className={`tm-block ${applicable ? '' : 'tm-block-na flex items-center justify-center'}`}
      data-part={part}
      data-applicable={String(applicable)}
      title={applicable ? undefined : 'Not counted'}
    >
      {applicable ? (
        <i className="tm-fill" style={{ height: `${pct}%` }} />
      ) : (
        showLabel &&
        showInlineNotCounted && (
          <span className="font-mono text-[10px] leading-tight text-white bg-[#0e0e10]/85 px-1.5 py-0.5 rounded text-center">
            Not counted
          </span>
        )
      )}
    </span>
  );

  return (
    <span
      className={`tm-tile ${animationClass} ${className}`}
      style={{ width: dimension }}
      role="img"
      aria-label={ariaLabel}
      data-testid="match-tile"
    >
      {renderBlock('skills', skillsApplicable, skillsPct)}
      {renderBlock('github', githubApplicable, githubPct)}
      {renderBlock('availability', availabilityApplicable, availabilityPct)}
    </span>
  );
}

export default MatchTile;
