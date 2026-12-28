import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { openingService } from '../../services/openingService';
import { applicationService } from '../../services/applicationService';
import { useDebounce } from '../../hooks/useDebounce';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { MatchTile } from '../../components/common/MatchTile';
import { MatchBreakdown } from '../../components/common/MatchBreakdown';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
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
  <svg width="13" height="13" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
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
  <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
    <path
      d="M3 3l8 8M11 3l-8 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export function OpeningCandidates() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 300);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [candidateToReject, setCandidateToReject] = useState(null);

  const { data: openingData } = useQuery({
    queryKey: ['opening', id],
    queryFn: () => openingService.getOpeningById(id),
    enabled: Boolean(id),
  });

  const {
    data: candidatesData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['openingRankedCandidates', id],
    queryFn: () => openingService.getOpeningRankedCandidates(id),
    enabled: Boolean(id),
  });

  const opening = openingData?.opening;
  const rawCandidates = candidatesData?.candidates || [];
  const requiredSkillSet = new Set(
    (opening?.requiredSkills || [])
      .map((s) => (typeof s === 'string' ? s.toLowerCase().trim() : ''))
      .filter(Boolean)
  );

  const shortlistMutation = useMutation({
    mutationFn: (appId) => applicationService.shortlistApplication(appId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['openingRankedCandidates', id] });
      setFeedback({
        type: 'success',
        message: res.message || 'Candidate application shortlisted.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to shortlist candidate.',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (appId) => applicationService.rejectApplication(appId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['openingRankedCandidates', id] });
      setFeedback({
        type: 'success',
        message: res.message || 'Candidate application rejected.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to reject candidate.',
      });
    },
  });

  const toggleSkillFilter = (skill) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const filteredCandidates = rawCandidates.filter((cand) => {
    const studentName = cand.studentId?.name || '';
    const studentEmail = cand.studentId?.email || '';
    const matchesSearch =
      studentName.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
      studentEmail.toLowerCase().includes(debouncedSearchQuery.toLowerCase());

    const studentSkills = cand.studentSkills || [];
    const matchesSkills =
      selectedSkills.length === 0 ||
      selectedSkills.every((s) =>
        studentSkills.some(
          (sk) => sk.toLowerCase().trim() === s.toLowerCase().trim()
        )
      );

    const matchesStatus =
      statusFilter === 'all' || cand.status === statusFilter;

    return matchesSearch && matchesSkills && matchesStatus;
  });

  // Mean of server-computed candidate matchScores
  const avgMatch =
    rawCandidates.length > 0
      ? Math.round(
          rawCandidates.reduce((acc, c) => acc + (c.matchScore || 0), 0) /
            rawCandidates.length
        )
      : 0;

  const selectedCandidate = selectedCandidateId
    ? filteredCandidates.find((c) => c._id === selectedCandidateId) || null
    : null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recently';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  const selStudent = selectedCandidate?.studentId || {};
  const selStudentId = selStudent._id || selectedCandidate?._id;
  const selProfile = selectedCandidate?.studentProfile || {};
  const selGithub = selProfile.githubStats || {};
  const selMatchScore =
    typeof selectedCandidate?.matchScore === 'number'
      ? selectedCandidate.matchScore
      : 0;
  const selCanChat =
    selectedCandidate?.status === 'shortlisted' ||
    selectedCandidate?.status === 'accepted';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      {/* Feedback Alert */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-4 px-5 py-3.5 rounded-[24px] border-[1.5px] ${
            feedback.type === 'success'
              ? 'bg-white border-[#121212] text-[#121212]'
              : 'bg-white border-[#ba1a1a] text-[#ba1a1a]'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-[14px] font-medium">
            {feedback.type === 'success' && <CheckIcon />}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 -mr-2 rounded-full hover:bg-[#f3f3f3] cursor-pointer"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      <div className="flex flex-col min-[900px]:flex-row items-stretch min-[900px]:items-start gap-6">
        {/* Left Column: Ranked Candidate List */}
        <section className="flex-1 min-w-0 flex flex-col gap-5">
          <div>
            <Link
              to="/recruiter/dashboard"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-mono text-xs text-[#595959] hover:text-[#0055ff] transition-colors"
            >
              <span aria-hidden="true">←</span>
              <span>Dashboard</span>
            </Link>
            <h1 className="font-display text-[32px] sm:text-[48px] font-extrabold tracking-[-0.045em] leading-[0.98] text-[#121212] mt-1">
              {opening?.title || 'Candidates'}
            </h1>
            <p className="font-body text-[15px] text-[#595959] mt-2">
              {opening?.companyName ? `${opening.companyName} · ` : ''}
              {rawCandidates.length}{' '}
              {rawCandidates.length === 1 ? 'candidate' : 'candidates'} ·{' '}
              {avgMatch}% average match
            </p>
          </div>

          {/* Search & Status Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 flex items-center">
              <label htmlFor="candidate-search" className="sr-only">
                Search candidates
              </label>
              <span className="absolute left-3.5 text-[#595959] pointer-events-none">
                <SearchIcon />
              </span>
              <input
                id="candidate-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or email"
                className="tm-input w-full pl-10"
              />
            </div>

            <div className="flex items-center shrink-0">
              <label htmlFor="status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="tm-input pr-8 cursor-pointer"
              >
                <option value="all">Status: all</option>
                <option value="applied">Status: applied</option>
                <option value="shortlisted">Status: shortlisted</option>
                <option value="accepted">Status: accepted</option>
                <option value="rejected">Status: rejected</option>
              </select>
            </div>
          </div>

          {/* Required Skill Filters (exact button text preserved for tests) */}
          {opening?.requiredSkills && opening.requiredSkills.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter candidates by required skill"
            >
              {opening.requiredSkills.map((skill) => {
                const isSelected = selectedSkills.includes(skill);
                return (
                  <button
                    type="button"
                    key={skill}
                    aria-pressed={isSelected}
                    onClick={() => toggleSkillFilter(skill)}
                    className={`inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[40px] font-mono text-xs border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#121212] text-white border-[#121212] font-medium'
                        : 'bg-white text-[#121212] border-[#dcdcdc] hover:border-[#121212]'
                    }`}
                  >
                    {skill}
                  </button>
                );
              })}
            </div>
          )}

          {/* Loading State */}
          {isLoading && <Skeleton variant="card" count={3} />}

          {/* Error State */}
          {error && (
            <EmptyState
              title="Couldn’t load candidates"
              description={
                error.response?.data?.message ||
                'Check your connection and retry.'
              }
              actionLabel="Retry"
              onAction={() => refetch()}
            />
          )}

          {/* Empty State */}
          {!isLoading && !error && filteredCandidates.length === 0 && (
            <EmptyState
              title="No candidates found"
              description={
                rawCandidates.length === 0
                  ? 'No students have applied to this opening yet.'
                  : 'No candidates matched your search and filter selection.'
              }
              actionLabel={rawCandidates.length > 0 ? 'Clear filters' : null}
              onAction={
                rawCandidates.length > 0
                  ? () => {
                      setSearchQuery('');
                      setSelectedSkills([]);
                      setStatusFilter('all');
                    }
                  : null
              }
            />
          )}

          {/* Ranked Candidate Cards */}
          {!isLoading && !error && filteredCandidates.length > 0 && (
            <div className="flex flex-col gap-3">
              {filteredCandidates.map((candidate, index) => {
                const student = candidate.studentId || {};
                const studentId = student._id || candidate._id;
                const matchScore =
                  typeof candidate.matchScore === 'number'
                    ? candidate.matchScore
                    : 0;
                const isSelected = selectedCandidate?._id === candidate._id;
                const rankLabel = String(index + 1).padStart(2, '0');
                const canChat =
                  candidate.status === 'shortlisted' ||
                  candidate.status === 'accepted';

                return (
                  <article
                    key={candidate._id}
                    onClick={() => setSelectedCandidateId(candidate._id)}
                    className={`rounded-[24px] bg-white p-5 sm:p-6 flex flex-col gap-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-2 border-[#121212]'
                        : 'border-[1.5px] border-[#dcdcdc] hover:border-[#121212]'
                    }`}
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center gap-4 sm:gap-5">
                      <span className="font-mono text-xs text-[#595959] shrink-0 pt-1 sm:pt-0">
                        {rankLabel}
                      </span>

                      <div className="flex-1 min-w-[180px] flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h2 className="font-display text-[19px] font-extrabold tracking-[-0.02em] text-[#121212]">
                            <Link
                              to={`/recruiter/candidates/${studentId}?openingId=${id}`}
                              onClick={(e) => e.stopPropagation()}
                              state={{
                                matchScore,
                                matchBreakdown: candidate.matchBreakdown,
                                openingId: id,
                              }}
                              className="inline-flex items-center min-h-[44px] hover:text-[#0055ff] transition-colors"
                            >
                              {student.name || 'Student Candidate'}
                            </Link>
                          </h2>
                          <StatusBadge status={candidate.status} />
                        </div>

                        <p className="font-body text-[13px] text-[#595959]">
                          {student.email} · Applied {formatDate(candidate.appliedAt)}
                        </p>

                        {/* Candidate's OWN skills — matched required skills use border-match-indicator */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {Array.isArray(candidate.studentSkills) &&
                          candidate.studentSkills.length > 0 ? (
                            candidate.studentSkills.map((skill, idx) => {
                              const isMatched = requiredSkillSet.has(
                                typeof skill === 'string'
                                  ? skill.toLowerCase().trim()
                                  : ''
                              );
                              return (
                                <span
                                  key={`${skill}-${idx}`}
                                  className={`px-3 py-0.5 rounded-[40px] font-mono text-xs border ${
                                    isMatched
                                      ? 'border-match-indicator bg-[#121212] text-white font-medium'
                                      : 'border-border-hairline border-dashed bg-transparent text-[#595959]'
                                  }`}
                                >
                                  {skill}
                                </span>
                              );
                            })
                          ) : (
                            <span className="font-mono text-xs text-[#595959]">
                              No skills listed
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Score + Tile */}
                      <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1.5 shrink-0">
                        <span className="font-display text-[32px] font-extrabold tracking-[-0.04em] leading-none text-[#121212] tabular-nums">
                          {matchScore}%
                        </span>
                        <MatchTile
                          score={matchScore}
                          breakdown={candidate.matchBreakdown || null}
                          size={56}
                        />
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div
                      className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#e5e5e5]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="primary"
                        disabled={
                          candidate.status === 'shortlisted' ||
                          shortlistMutation.isPending
                        }
                        onClick={() => shortlistMutation.mutate(candidate._id)}
                      >
                        {candidate.status === 'shortlisted'
                          ? 'Shortlisted'
                          : 'Shortlist'}
                      </Button>

                      <Button
                        variant="outline"
                        disabled={
                          candidate.status === 'rejected' ||
                          rejectMutation.isPending
                        }
                        onClick={() => setCandidateToReject(candidate)}
                      >
                        {candidate.status === 'rejected' ? 'Rejected' : 'Reject'}
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() =>
                          navigate(
                            `/recruiter/candidates/${studentId}?openingId=${id}`,
                            {
                              state: {
                                matchScore,
                                matchBreakdown: candidate.matchBreakdown,
                                openingId: id,
                              },
                            }
                          )
                        }
                      >
                        Profile →
                      </Button>

                      {canChat && (
                        <Button
                          variant="accent"
                          to={`/chat/${candidate._id}`}
                          className="ml-auto"
                        >
                          Chat
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column (Desktop >= 900px): Dark Side Panel */}
        <aside
          aria-label="Candidate match breakdown"
          className="hidden min-[900px]:flex w-[360px] xl:w-[390px] shrink-0 bg-[#0e0e10] text-white rounded-[24px] p-7 flex-col gap-5 sticky top-[88px]"
        >
          {selectedCandidate ? (
            <>
              <MatchTile
                score={selMatchScore}
                breakdown={selectedCandidate.matchBreakdown || null}
                size={160}
                variant="float"
              />

              <div className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[24px] font-extrabold tracking-[-0.03em] text-white truncate">
                    {selStudent.name || 'Student Candidate'}
                  </span>
                  <span className="font-display text-[28px] font-extrabold text-[#5b97ff] tabular-nums shrink-0">
                    {selMatchScore}%
                  </span>
                </div>
                <span className="font-mono text-xs text-[#aaaaaa] break-all">
                  {selStudent.email}
                  {selProfile.availability ? ` · ${selProfile.availability}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {selCanChat ? (
                  <Button
                    to={`/chat/${selectedCandidate._id}`}
                    tone="dark"
                    variant="primary"
                  >
                    Message
                  </Button>
                ) : (
                  <Button
                    tone="dark"
                    variant="primary"
                    disabled={
                      selectedCandidate.status === 'shortlisted' ||
                      shortlistMutation.isPending
                    }
                    onClick={() =>
                      shortlistMutation.mutate(selectedCandidate._id)
                    }
                  >
                    Shortlist
                  </Button>
                )}

                <Button
                  tone="dark"
                  variant="outline"
                  disabled={
                    selectedCandidate.status === 'rejected' ||
                    rejectMutation.isPending
                  }
                  onClick={() => setCandidateToReject(selectedCandidate)}
                >
                  Reject
                </Button>
              </div>

              <div className="pt-2 border-t border-[#2c2c32]">
                <MatchBreakdown
                  breakdown={selectedCandidate.matchBreakdown || null}
                  requiredSkills={opening?.requiredSkills || []}
                  openingAvailability={opening?.availabilityNeeds || ''}
                  tone="dark"
                />
              </div>

              <p className="font-mono text-xs text-[#aaaaaa]">
                ( {selGithub.repoCount ?? 0} ) public repos · ({' '}
                {selGithub.contributions ?? 0} ) contributions
              </p>

              <Link
                to={`/recruiter/candidates/${selStudentId}?openingId=${id}`}
                state={{
                  matchScore: selMatchScore,
                  matchBreakdown: selectedCandidate.matchBreakdown,
                  openingId: id,
                }}
                className="inline-flex items-center min-h-[44px] font-display font-bold text-[14px] text-white hover:text-[#5b97ff] transition-colors"
              >
                View full profile ↗
              </Link>
            </>
          ) : (
            <div className="flex flex-col items-start gap-4">
              <MatchTile score={avgMatch} size={120} />
              <div className="flex flex-col gap-1">
                <span className="font-mono text-xs text-[#aaaaaa]">
                  Pipeline overview
                </span>
                <span className="font-display text-[44px] font-extrabold tracking-[-0.04em] leading-none text-white tabular-nums">
                  {avgMatch}%
                </span>
                <p className="font-body text-[14px] text-[#aaaaaa] mt-1">
                  Average match across {rawCandidates.length}{' '}
                  {rawCandidates.length === 1 ? 'applicant' : 'applicants'}.
                  Select a candidate card to inspect their breakdown here.
                </p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ConfirmDialog for Reject Candidate */}
      <ConfirmDialog
        isOpen={Boolean(candidateToReject)}
        onClose={() => setCandidateToReject(null)}
        onConfirm={() => {
          if (candidateToReject?._id) {
            rejectMutation.mutate(candidateToReject._id);
            setCandidateToReject(null);
          }
        }}
        title="Reject candidate application?"
        description={
          <span>
            Are you sure you want to mark the application from{' '}
            <strong className="text-[#121212]">
              {candidateToReject?.studentId?.name ||
                candidateToReject?.studentId?.email ||
                'this candidate'}
            </strong>{' '}
            as rejected?
          </span>
        }
        confirmText="Reject application"
        confirmVariant="danger"
        isLoading={rejectMutation.isPending}
      />
    </div>
  );
}

export default OpeningCandidates;
