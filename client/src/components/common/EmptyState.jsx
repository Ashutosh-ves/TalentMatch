import { MatchTile } from './MatchTile';
import { Card } from './Card';
import { Button } from './Button';

/**
 * Shared empty/error/pending state card matching design-reference/States.html.
 */
export function EmptyState({
  title,
  description,
  actionLabel = null,
  actionTo = null,
  onAction = null,
  actionDisabled = false,
  tone = 'light',
  showTile = true,
  tileSize = 56,
  className = '',
}) {
  const isDark = tone === 'dark';

  const emptyBreakdown = {
    skills: { score: 0, applicable: true },
    github: { score: 0, applicable: true },
    availability: { score: 0, applicable: true },
  };

  return (
    <Card
      tone={tone}
      padding="lg"
      className={`flex flex-col items-start gap-[18px] ${className}`}
    >
      {showTile && <MatchTile breakdown={emptyBreakdown} size={tileSize} />}
      <div className="flex flex-col gap-1.5">
        <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-[-0.03em] leading-tight">
          {title}
        </h3>
        {description && (
          <p
            className={`font-body text-[15px] max-w-md ${
              isDark ? 'text-[#aaaaaa]' : 'text-[#595959]'
            }`}
          >
            {description}
          </p>
        )}
      </div>

      {actionLabel && actionTo && !actionDisabled && (
        <Button to={actionTo} tone={tone} variant="primary">
          {actionLabel}
        </Button>
      )}

      {actionLabel && (!actionTo || actionDisabled) && onAction && (
        <Button
          onClick={onAction}
          disabled={actionDisabled}
          tone={tone}
          variant="primary"
        >
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

export default EmptyState;
