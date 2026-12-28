import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { openingService } from '../../services/openingService';
import { studentService } from '../../services/studentService';
import { applicationService } from '../../services/applicationService';
import { useDebounce } from '../../hooks/useDebounce';
import { MatchTile } from '../../components/common/MatchTile';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

const SearchIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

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

export function StudentDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectedOpeningId, setSelectedOpeningId] = useState(null);

  const {
    data: recsData,
    isLoading: isRecsLoading,
    error: recsError,
    refetch: refetchRecs,
  } = useQuery({
    queryKey: ['recommendedOpenings'],
    queryFn: openingService.getRecommendations,
  });

  const { data: profileData } = useQuery({
    queryKey: ['myStudentProfile'],
    queryFn: studentService.getMyProfile,
  });

  const { data: appsData } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications,
  });

  const student = profileData?.student;
  const recommendations = useMemo(
    () => recsData?.recommendations || [],
    [recsData?.recommendations]
  );

  const appliedOpeningIds = useMemo(() => {
    const set = new Set();
    (appsData?.applications || []).forEach((app) => {
      const id = app.openingId?._id || app.openingId;
      if (id) set.add(id);
    });
    return set;
  }, [appsData?.applications]);

  const githubActive = Boolean(student?.githubUsername);
  const skillsCount = Array.isArray(student?.skills) ? student.skills.length : 0;

  // Unique required skills across recommended openings for filter pills
  const availableSkills = useMemo(() => {
    const set = new Set();
    recommendations.forEach((op) => {
      (op.requiredSkills || []).forEach((sk) => {
        if (sk && typeof sk === 'string' && sk.trim()) set.add(sk.trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [recommendations]);

  const toggleSkill = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSkills([]);
  };

  // Preserve server ordering while applying search and skill filters
  const filteredRecommendations = useMemo(() => {
    return recommendations.filter((opening) => {
      if (debouncedSearchQuery.trim()) {
        const term = debouncedSearchQuery.toLowerCase();
        const titleMatch = (opening.title || '').toLowerCase().includes(term);
        const companyMatch = (
          opening.companyName ||
          opening.recruiterId?.name ||
          ''
        )
          .toLowerCase()
          .includes(term);
        const descMatch = (opening.description || '').toLowerCase().includes(term);
        const skillMatch = (opening.requiredSkills || []).some((sk) =>
          (sk || '').toLowerCase().includes(term)
        );
        if (!titleMatch && !companyMatch && !descMatch && !skillMatch) {
          return false;
        }
      }

      if (selectedSkills.length > 0) {
        const opSkills = (opening.requiredSkills || []).map((s) =>
          (s || '').toLowerCase().trim()
        );
        const hasAllSelected = selectedSkills.every((s) =>
          opSkills.includes(s.toLowerCase().trim())
        );
        if (!hasAllSelected) return false;
      }

      return true;
    });
  }, [recommendations, debouncedSearchQuery, selectedSkills]);

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedSkills.length > 0);

  // Selected opening defaults to first item in filtered list
  const selectedOpening = useMemo(() => {
    if (filteredRecommendations.length === 0) return null;
    return (
      filteredRecommendations.find((op) => op._id === selectedOpeningId) ||
      filteredRecommendations[0]
    );
  }, [filteredRecommendations, selectedOpeningId]);

  const selectedBreakdown = selectedOpening?.matchBreakdown || null;
  const selectedScore =
    typeof selectedOpening?.matchScore === 'number'
      ? selectedOpening.matchScore
      : null;
  const selectedCompany =
    selectedOpening?.companyName ||
    selectedOpening?.recruiterId?.name ||
    'Company';
  const selectedMatchedSkills = Array.isArray(selectedBreakdown?.skills?.matched)
    ? selectedBreakdown.skills.matched
    : [];
  const selectedMissingSkills = Array.isArray(selectedBreakdown?.skills?.missing)
    ? selectedBreakdown.skills.missing
    : [];
  const selectedHasApplied = Boolean(
    selectedOpening && appliedOpeningIds.has(selectedOpening._id)
  );

  const renderPartLine = (label, part, maxWeight) => {
    if (!part) return null;
    if (part.applicable === false) {
      return (
        <div className="flex justify-between items-center gap-3 text-[14px]">
          <span className="text-[#aaaaaa]">{label}</span>
          <span className="font-mono text-xs text-[#aaaaaa]">Not counted</span>
        </div>
      );
    }
    const pct = typeof part.score === 'number' ? Math.round(part.score) : 0;
    return (
      <div className="flex justify-between items-center gap-3 text-[14px]">
        <span className="text-[#d4d4d8]">
          {label} <span className="font-mono text-xs text-[#aaaaaa]">({maxWeight}%)</span>
        </span>
        <span className="font-mono text-xs text-[#5b97ff] font-medium tabular-nums">
          {pct}%
        </span>
      </div>
    );
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto flex flex-col min-[900px]:flex-row min-[900px]:items-stretch min-h-[calc(100vh-68px)]">
      {/* Left Column: Opening List, Search, Filters */}
      <section className="flex-1 min-w-0 px-4 sm:px-8 py-8 flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
              Your openings
            </h1>
            <p className="font-body text-[15px] text-[#595959] mt-2">
              {recommendations.length > 0 ? (
                <>
                  Ranked by server match score ·{' '}
                  <span className="font-mono text-xs">
                    {filteredRecommendations.length} shown
                  </span>
                </>
              ) : (
                'Roles ranked by your skills, GitHub languages, and availability.'
              )}
            </p>
          </div>

          <Link
            to="/student/profile"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[40px] border-[1.5px] border-[#dcdcdc] bg-white hover:border-[#121212] transition-colors text-[13px] font-mono text-[#121212] self-start sm:self-auto shrink-0"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle
                cx="6"
                cy="6"
                r="4.5"
                fill={githubActive ? '#0055FF' : 'none'}
                stroke={githubActive ? '#0055FF' : '#595959'}
                strokeWidth="1.5"
              />
            </svg>
            <span>
              {githubActive
                ? `${skillsCount} skills · GitHub synced`
                : `${skillsCount} skills · Sync GitHub`}
            </span>
          </Link>
        </header>

        {/* Search & Skill Filters */}
        <div className="flex flex-col gap-3">
          <div className="relative flex items-center">
            <label htmlFor="opening-search" className="sr-only">
              Search openings
            </label>
            <span className="absolute left-3.5 text-[#595959] pointer-events-none">
              <SearchIcon />
            </span>
            <input
              id="opening-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role, company or skill"
              className="tm-input w-full pl-10 pr-10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#595959] hover:text-[#121212] cursor-pointer"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path
                    d="M3 3l8 8M11 3l-8 8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>

          {availableSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by required skill">
              {availableSkills.map((skill) => {
                const isSelected = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleSkill(skill)}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[40px] font-mono text-xs border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#121212] text-white border-[#121212] font-medium'
                        : 'bg-white text-[#121212] border-[#dcdcdc] hover:border-[#121212]'
                    }`}
                  >
                    {isSelected && <CheckIcon />}
                    <span>{skill}</span>
                  </button>
                );
              })}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center min-h-[44px] px-3 font-mono text-xs text-[#0041c9] hover:text-[#121212] underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Loading State */}
        {isRecsLoading && <Skeleton variant="card" count={3} />}

        {/* Error State */}
        {recsError && (
          <EmptyState
            title="Couldn’t load openings"
            description={
              recsError.response?.data?.message ||
              'Check your connection and retry.'
            }
            actionLabel="Retry"
            onAction={() => refetchRecs()}
          />
        )}

        {/* Empty State (No openings from backend) */}
        {!isRecsLoading && !recsError && recommendations.length === 0 && (
          <EmptyState
            title="No openings yet"
            description="There are no active openings right now. Add your skills and sync GitHub so your matches are ready."
            actionLabel="Edit profile"
            actionTo="/student/profile"
          />
        )}

        {/* Empty Filter State */}
        {!isRecsLoading &&
          !recsError &&
          recommendations.length > 0 &&
          filteredRecommendations.length === 0 && (
            <EmptyState
              title="No openings match"
              description="Try removing a skill filter or clearing your search."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          )}

        {/* Opening Rows */}
        {!isRecsLoading && !recsError && filteredRecommendations.length > 0 && (
          <div className="flex flex-col gap-3">
            {filteredRecommendations.map((opening) => {
              const companyName =
                opening.companyName || opening.recruiterId?.name || 'Company';
              const score =
                typeof opening.matchScore === 'number'
                  ? opening.matchScore
                  : null;
              const isSelected = selectedOpening?._id === opening._id;
              const isApplied = appliedOpeningIds.has(opening._id);
              const subtitle = [
                companyName,
                opening.availabilityNeeds || null,
                isApplied ? 'Applied' : null,
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <div key={opening._id}>
                  {/* Desktop (>= 900px): selectable row updating the dark panel */}
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedOpeningId(opening._id)}
                    className={`hidden min-[900px]:flex w-full items-center gap-5 p-5 rounded-[24px] text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white shadow-[0_0_0_2px_#121212]'
                        : 'bg-white border-[1.5px] border-[#dcdcdc] hover:border-[#121212]'
                    }`}
                  >
                    <MatchTile
                      score={score ?? 0}
                      breakdown={opening.matchBreakdown || null}
                      size={72}
                    />
                    <span className="flex flex-col gap-1 flex-1 min-w-0">
                      <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] leading-tight text-[#121212] truncate">
                        {opening.title}
                      </span>
                      <span className="font-body text-[14px] text-[#595959] truncate">
                        {subtitle}
                      </span>
                    </span>
                    <span className="font-display text-[40px] font-extrabold tracking-[-0.04em] leading-none text-[#121212] tabular-nums shrink-0">
                      {score !== null ? `${score}%` : '—'}
                    </span>
                  </button>

                  {/* Mobile / Narrow (< 900px): single-column card linking directly to details */}
                  <Card
                    as="article"
                    padding="md"
                    className="min-[900px]:hidden flex flex-col gap-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] leading-tight text-[#121212]">
                          <Link
                            to={`/student/openings/${opening._id}`}
                            state={{
                              matchScore: score,
                              matchBreakdown: opening.matchBreakdown,
                              companyName: opening.companyName,
                            }}
                            className="hover:text-[#0055ff] transition-colors"
                          >
                            {opening.title}
                          </Link>
                        </h2>
                        <p className="font-body text-[14px] text-[#595959] mt-1">
                          {subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 pt-1">
                      <div className="flex items-center gap-3">
                        <MatchTile
                          score={score ?? 0}
                          breakdown={opening.matchBreakdown || null}
                          size={52}
                        />
                        <span className="font-display text-[28px] font-extrabold tracking-[-0.04em] text-[#121212] tabular-nums">
                          {score !== null ? `${score}%` : '—'}
                        </span>
                      </div>

                      <Button
                        to={`/student/openings/${opening._id}`}
                        state={{
                          matchScore: score,
                          matchBreakdown: opening.matchBreakdown,
                          companyName: opening.companyName,
                        }}
                        variant="outline"
                      >
                        View
                      </Button>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Right Column (Desktop >= 900px): Dark Match Inspector Panel */}
      <aside
        aria-label="Selected opening match details"
        className="hidden min-[900px]:flex w-[400px] xl:w-[440px] shrink-0 bg-[#0e0e10] text-white flex-col gap-5 p-8 xl:p-10 min-h-[720px]"
      >
        {selectedOpening ? (
          <>
            <MatchTile
              score={selectedScore ?? 0}
              breakdown={selectedBreakdown}
              size={200}
            />

            <div
              className="font-display text-[92px] xl:text-[108px] font-extrabold tracking-[-0.045em] leading-[0.9] text-white tabular-nums"
              aria-live="polite"
            >
              {selectedScore !== null ? `${selectedScore}%` : '—'}
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="font-display text-[28px] xl:text-[32px] font-extrabold tracking-[-0.03em] leading-tight text-white">
                {selectedOpening.title}
              </h2>
              <p className="font-body text-[15px] text-[#aaaaaa]">
                {selectedCompany}
                {selectedOpening.availabilityNeeds
                  ? ` · ${selectedOpening.availabilityNeeds}`
                  : ''}
              </p>
            </div>

            {/* Server Breakdown Summary */}
            {selectedBreakdown && (
              <div className="flex flex-col gap-2 py-4 border-y border-[#2c2c32]">
                {renderPartLine('Skills', selectedBreakdown.skills, 60)}
                {renderPartLine('GitHub languages', selectedBreakdown.github, 25)}
                {renderPartLine('Availability', selectedBreakdown.availability, 15)}
              </div>
            )}

            {/* Matched & Missing Skills strictly from server matchBreakdown */}
            {selectedMatchedSkills.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-mono text-xs text-[#aaaaaa]">You have</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMatchedSkills.map((skill) => (
                    <span
                      key={`have-${skill}`}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-[40px] bg-white text-[#121212] font-mono text-xs font-medium"
                    >
                      <CheckIcon />
                      <span>{skill}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedMissingSkills.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-mono text-xs text-[#aaaaaa]">Missing skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMissingSkills.map((skill) => (
                    <span
                      key={`miss-${skill}`}
                      className="inline-flex items-center px-3 py-1 rounded-[40px] border border-dashed border-[#aaaaaa] text-[#e4e4e7] font-mono text-xs"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-auto pt-4 flex flex-wrap gap-3">
              <Button
                to={`/student/openings/${selectedOpening._id}`}
                state={{
                  matchScore: selectedScore,
                  matchBreakdown: selectedBreakdown,
                  companyName: selectedOpening.companyName,
                }}
                tone="dark"
                variant="primary"
                size="lg"
                className="flex-1"
              >
                {selectedHasApplied ? 'View application' : 'View details & apply'}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-start justify-center gap-4 h-full">
            <MatchTile size={140} score={0} />
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-white">
              Select an opening
            </h2>
            <p className="font-body text-[15px] text-[#aaaaaa]">
              Pick a role on the left to inspect its server match breakdown and matched skills.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}

export default StudentDashboard;
