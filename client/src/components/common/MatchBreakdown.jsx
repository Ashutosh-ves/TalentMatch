// Canonical languages mapping matching server/services/matchService.js
// Used only to display missing language chips when the server breakdown omits a `missing` array.
const PROGRAMMING_LANGUAGES = {
  javascript: 'JavaScript',
  js: 'JavaScript',
  node: 'JavaScript',
  nodejs: 'JavaScript',
  'node.js': 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  python: 'Python',
  py: 'Python',
  python3: 'Python',
  java: 'Java',
  c: 'C',
  'c++': 'C++',
  cpp: 'C++',
  'c#': 'C#',
  csharp: 'C#',
  go: 'Go',
  golang: 'Go',
  rust: 'Rust',
  rs: 'Rust',
  ruby: 'Ruby',
  rb: 'Ruby',
  php: 'PHP',
  swift: 'Swift',
  kotlin: 'Kotlin',
  kt: 'Kotlin',
  dart: 'Dart',
  html: 'HTML',
  html5: 'HTML',
  css: 'CSS',
  css3: 'CSS',
  shell: 'Shell',
  bash: 'Shell',
  sh: 'Shell',
  sql: 'SQL',
};

const getCanonicalLanguage = (str) => {
  if (typeof str !== 'string') return null;
  const key = str.toLowerCase().trim();
  return PROGRAMMING_LANGUAGES[key] || null;
};

const CheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
    <path
      d="M2.2 6.3l2.4 2.4 5.2-5.4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CloseIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
    <path
      d="M2 2l6 6M8 2l-6 6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Reusable 3-row Match Breakdown component matching server matchBreakdown contract:
 * 1. Skills (60%)
 * 2. GitHub languages (25%)
 * 3. Availability (15%)
 *
 * Weights 60/25/15 apply only to parts with applicable=true and are renormalised by the server.
 */
export function MatchBreakdown({
  breakdown,
  requiredSkills = [],
  openingAvailability = '',
  tone = 'light', // 'light' | 'dark'
  className = '',
}) {
  const isDark = tone === 'dark';

  const skillsData = breakdown?.skills || null;
  const githubData = breakdown?.github || null;
  const availabilityData = breakdown?.availability || null;

  // 1. Skills Component (60%)
  const isSkillsApplicable = skillsData ? skillsData.applicable !== false : true;
  const skillsScore = typeof skillsData?.score === 'number' ? skillsData.score : null;
  const matchedSkills = Array.isArray(skillsData?.matched) ? skillsData.matched : [];
  const missingSkills = Array.isArray(skillsData?.missing) ? skillsData.missing : [];

  // 2. GitHub Languages Component (25%)
  const isGithubApplicable = githubData ? githubData.applicable !== false : false;
  const githubScore = typeof githubData?.score === 'number' ? githubData.score : null;
  const matchedLanguages = Array.isArray(githubData?.matched) ? githubData.matched : [];

  let missingLanguages = [];
  if (isGithubApplicable) {
    if (Array.isArray(githubData?.missing)) {
      missingLanguages = githubData.missing;
    } else {
      const requiredLangs = [];
      (requiredSkills || []).forEach((s) => {
        const canonical = getCanonicalLanguage(s);
        if (canonical && !requiredLangs.includes(canonical)) {
          requiredLangs.push(canonical);
        }
      });
      const matchedSet = new Set(matchedLanguages.map((l) => l.toLowerCase()));
      missingLanguages = requiredLangs.filter((l) => !matchedSet.has(l.toLowerCase()));
    }
  }

  // 3. Availability Component (15%)
  const isAvailabilityApplicable = availabilityData ? availabilityData.applicable !== false : false;
  const availabilityScore = typeof availabilityData?.score === 'number' ? availabilityData.score : null;
  const studentAvailability = availabilityData?.studentValue || '';
  const openingAvailabilityVal = availabilityData?.openingValue || openingAvailability || '';
  const isAvailabilityMatched = availabilityScore === 100;

  const rows = [
    {
      id: 'skills',
      title: 'Skills (60%)',
      applicable: isSkillsApplicable,
      score: skillsScore,
      matched: matchedSkills,
      missing: missingSkills,
      emptyMessage: 'No specific skills required.',
    },
    {
      id: 'github',
      title: 'GitHub languages (25%)',
      applicable: isGithubApplicable,
      score: githubScore,
      matched: matchedLanguages,
      missing: missingLanguages,
      emptyMessage: 'No verified languages matched.',
    },
    {
      id: 'availability',
      title: 'Availability (15%)',
      applicable: isAvailabilityApplicable,
      score: availabilityScore,
      isAvailability: true,
      studentValue: studentAvailability,
      openingValue: openingAvailabilityVal,
      isMatched: isAvailabilityMatched,
    },
  ];

  const dividerClass = isDark ? 'border-[#2c2c32]' : 'border-[#e5e5e5]';
  const trackClass = isDark ? 'bg-[#2c2c32]' : 'bg-[#e2e2e2]';
  const titleClass = isDark ? 'text-white' : 'text-[#121212]';
  const scoreClass = isDark ? 'text-[#5b97ff]' : 'text-[#0041c9]';
  const mutedClass = isDark ? 'text-[#aaaaaa]' : 'text-[#595959]';
  const matchedChipClass = isDark
    ? 'bg-white text-[#121212]'
    : 'bg-[#121212] text-white';
  const missingChipClass = isDark
    ? 'border border-dashed border-[#aaaaaa] text-[#d4d4d4]'
    : 'border border-dashed border-[#777777] text-[#595959]';
  const naBadgeClass = isDark
    ? 'border border-dashed border-[#aaaaaa]/70 text-[#aaaaaa]'
    : 'border border-dashed border-[#777777] text-[#595959]';

  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      {rows.map((row) => (
        <div
          key={row.id}
          className={`flex flex-col gap-2.5 pb-5 border-b last:border-b-0 last:pb-0 ${dividerClass}`}
        >
          {/* Row Header: Title & Score / Not applicable */}
          <div className="flex justify-between items-center gap-3">
            <span className={`font-display-xl text-[15px] font-bold tracking-[-0.01em] ${titleClass}`}>
              {row.title}
            </span>
            {row.applicable ? (
              <span className={`font-label-mono text-xs font-semibold tabular-nums ${scoreClass}`}>
                {row.score ?? 0}%
              </span>
            ) : (
              <span className={`font-label-mono text-xs px-2.5 py-0.5 rounded-full ${naBadgeClass}`}>
                Not applicable
              </span>
            )}
          </div>

          {/* Blue bar showing matched amount */}
          {row.applicable && typeof row.score === 'number' && (
            <div
              className={`w-full h-2.5 rounded-full overflow-hidden ${trackClass}`}
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#0055ff] rounded-full transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, row.score))}%` }}
              />
            </div>
          )}

          {/* Chips Display */}
          {row.applicable ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {row.isAvailability ? (
                row.isMatched ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-mono text-[12px] font-medium ${matchedChipClass}`}
                  >
                    <CheckIcon />
                    <span>{row.studentValue ? `Aligned: ${row.studentValue}` : 'Aligned'}</span>
                  </span>
                ) : (
                  <>
                    {row.studentValue && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-mono text-[12px] ${missingChipClass}`}
                      >
                        <CloseIcon />
                        <span>Student: {row.studentValue}</span>
                      </span>
                    )}
                    {row.openingValue && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-mono text-[12px] ${missingChipClass}`}
                      >
                        <span>Required: {row.openingValue}</span>
                      </span>
                    )}
                  </>
                )
              ) : (
                <>
                  {row.matched.map((item) => (
                    <span
                      key={`matched-${item}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-mono text-[12px] font-medium ${matchedChipClass}`}
                    >
                      <CheckIcon />
                      <span>{item}</span>
                    </span>
                  ))}
                  {row.missing.map((item) => (
                    <span
                      key={`missing-${item}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-mono text-[12px] ${missingChipClass}`}
                    >
                      <CloseIcon />
                      <span>{item}</span>
                    </span>
                  ))}
                  {row.matched.length === 0 && row.missing.length === 0 && (
                    <span className={`font-label-mono text-xs ${mutedClass}`}>
                      {row.emptyMessage}
                    </span>
                  )}
                </>
              )}
            </div>
          ) : (
            <p className={`font-label-mono text-xs ${mutedClass}`}>
              Not counted in this match score.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export default MatchBreakdown;
