/**
 * Accessible status indicator combining a crisp SVG icon + readable text label.
 * Application statuses: applied | shortlisted | accepted | rejected
 * Opening statuses: active | draft | closed
 */
export function StatusBadge({ status, tone = 'light', className = '' }) {
  const normalized = (status || 'applied').toLowerCase();
  const isDark = tone === 'dark';

  const configMap = {
    applied: {
      label: 'Applied',
      classes: isDark
        ? 'text-[#ffffff] border-[#aaaaaa]/50 bg-transparent'
        : 'text-[#121212] border-[#dcdcdc] bg-[#f3f3f3]',
      icon: (
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      ),
    },
    shortlisted: {
      label: 'Shortlisted',
      classes: isDark
        ? 'text-[#5b97ff] border-[#5b97ff]/50 bg-[#0055ff]/15'
        : 'text-[#0041c9] border-[#0055ff]/40 bg-[#0055ff]/8',
      icon: (
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M7 1.5a5.5 5.5 0 0 0 0 11z" fill="currentColor" />
        </svg>
      ),
    },
    accepted: {
      label: 'Accepted',
      classes: isDark
        ? 'text-[#ffffff] border-[#5b97ff] bg-[#0055ff]'
        : 'text-[#ffffff] border-[#0055ff] bg-[#0055ff]',
      icon: (
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
          <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path
            d="M4.3 7.1l1.8 1.9 3.6-3.9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    rejected: {
      label: 'Rejected',
      classes: isDark
        ? 'text-[#d4d4d4] border-[#777777] bg-transparent'
        : 'text-[#595959] border-[#cccccc] bg-[#eeeeee]',
      icon: (
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
          <path
            d="M3 3l8 8M11 3l-8 8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    active: {
      label: 'Active',
      classes: isDark
        ? 'text-[#ffffff] border-[#5b97ff]/60 bg-[#0055ff]/20'
        : 'text-[#121212] border-[#121212] bg-[#ffffff]',
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
          <circle cx="6" cy="6" r="4.5" fill="#0055FF" />
        </svg>
      ),
    },
    draft: {
      label: 'Draft',
      classes: isDark
        ? 'text-[#aaaaaa] border-[#aaaaaa]/50 bg-transparent'
        : 'text-[#595959] border-[#999999] border-dashed bg-transparent',
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
          <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ),
    },
    closed: {
      label: 'Closed',
      classes: isDark
        ? 'text-[#aaaaaa] border-[#777777] bg-transparent'
        : 'text-[#595959] border-[#dcdcdc] bg-[#eeeeee]',
      icon: (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
          <rect x="2" y="2" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      ),
    },
  };

  const config = configMap[normalized] || configMap.applied;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[40px] border font-mono text-[12px] font-medium whitespace-nowrap ${config.classes} ${className}`}
    >
      {config.icon}
      <span>{config.label}</span>
    </span>
  );
}

export default StatusBadge;
