import { useState } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { openingService } from '../../services/openingService';
import { applicationService } from '../../services/applicationService';
import { MatchBreakdown } from '../../components/common/MatchBreakdown';
import { MatchTile } from '../../components/common/MatchTile';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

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

export function OpeningDetails() {
  const { id } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [feedback, setFeedback] = useState(null);

  const {
    data: openingData,
    isLoading: isOpeningLoading,
    error: openingError,
    refetch: refetchOpening,
  } = useQuery({
    queryKey: ['opening', id],
    queryFn: () => openingService.getOpeningById(id),
    enabled: Boolean(id),
  });

  const { data: recsData } = useQuery({
    queryKey: ['recommendedOpenings'],
    queryFn: openingService.getRecommendations,
  });

  const { data: appsData } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications,
  });

  const opening = openingData?.opening;
  const applications = appsData?.applications || [];

  const existingApplication = applications.find(
    (app) => (app.openingId?._id || app.openingId) === id
  );
  const hasApplied = Boolean(existingApplication);

  const { data: appDetailData } = useQuery({
    queryKey: ['application', existingApplication?._id],
    queryFn: () => applicationService.getApplicationById(existingApplication._id),
    enabled: Boolean(existingApplication?._id),
  });

  const recommendedOpening = (recsData?.recommendations || []).find(
    (r) => r._id === id
  );

  // Server matchBreakdown & matchScore only (never recomputed client-side)
  const matchBreakdown =
    location.state?.matchBreakdown ||
    recommendedOpening?.matchBreakdown ||
    appDetailData?.application?.matchBreakdown ||
    null;

  const matchScore =
    location.state?.matchScore !== undefined
      ? location.state.matchScore
      : recommendedOpening?.matchScore !== undefined
      ? recommendedOpening.matchScore
      : appDetailData?.application?.matchScore !== undefined
      ? appDetailData.application.matchScore
      : typeof existingApplication?.matchScore === 'number'
      ? existingApplication.matchScore
      : null;

  const applyMutation = useMutation({
    mutationFn: () => applicationService.applyToOpening(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['myApplications'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedOpenings'] });
      setFeedback({
        type: 'success',
        message: res.message || 'Application successfully submitted!',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to submit application.',
      });
    },
  });

  const handleApply = () => {
    setFeedback(null);
    applyMutation.mutate();
  };

  if (isOpeningLoading) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-8">
        <Skeleton variant="card" count={2} />
      </div>
    );
  }

  if (openingError || !opening) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-12 flex flex-col gap-4">
        <EmptyState
          title="Opening not found"
          description={
            openingError?.response?.data?.message ||
            'The requested role does not exist or has been removed.'
          }
          actionLabel={openingError ? 'Retry' : 'Back to Explore'}
          actionTo={openingError ? null : '/student/dashboard'}
          onAction={openingError ? () => refetchOpening() : null}
        />
        {openingError && (
          <Link
            to="/student/dashboard"
            className="inline-flex items-center min-h-[44px] font-mono text-xs text-[#595959] hover:text-[#0055ff] self-start"
          >
            ← Back to Explore
          </Link>
        )}
      </div>
    );
  }

  const companyDisplayName =
    opening.companyName ||
    location.state?.companyName ||
    opening.recruiterId?.name ||
    'Partner Company';
  const recruiterName = opening.recruiterId?.name || '';

  const requiredSkills = Array.isArray(opening.requiredSkills)
    ? opening.requiredSkills
    : [];
  const matchedSkillSet = new Set(
    (matchBreakdown?.skills?.matched || []).map((s) =>
      typeof s === 'string' ? s.toLowerCase().trim() : ''
    )
  );

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Back Link */}
      <div>
        <Link
          to="/student/dashboard"
          className="inline-flex items-center gap-1.5 min-h-[44px] font-mono text-xs text-[#595959] hover:text-[#0055ff] transition-colors"
        >
          <span aria-hidden="true">←</span>
          <span>Back to Explore</span>
        </Link>
      </div>

      {/* Feedback Banner */}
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
        </div>
      )}

      {/* Dark Hero Card */}
      <Card
        tone="dark"
        padding="lg"
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8"
      >
        <div className="flex flex-col gap-3 min-w-0 flex-1">
          <p className="font-mono text-xs uppercase tracking-wider text-[#aaaaaa]">
            {companyDisplayName}
          </p>
          <h1 className="font-display text-[34px] sm:text-[48px] font-extrabold tracking-[-0.045em] leading-[0.98] text-white">
            {opening.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {opening.availabilityNeeds && (
              <span className="px-3 py-1 rounded-[40px] bg-white text-[#121212] font-mono text-xs font-medium">
                {opening.availabilityNeeds}
              </span>
            )}
            <StatusBadge status={opening.status} tone="dark" />
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            {hasApplied ? (
              <div className="inline-flex items-center gap-2 min-h-[52px] px-7 rounded-[40px] bg-white/10 border-[1.5px] border-white/40 text-white font-display font-semibold text-[16px]">
                <CheckIcon />
                <span>Applied</span>
              </div>
            ) : (
              <Button
                onClick={handleApply}
                disabled={applyMutation.isPending || opening.status !== 'active'}
                tone="dark"
                variant="primary"
                size="lg"
              >
                {applyMutation.isPending ? 'Submitting...' : 'Apply now'}
              </Button>
            )}
            {hasApplied &&
              (existingApplication?.status === 'shortlisted' ||
                existingApplication?.status === 'accepted') && (
                <Button
                  to={`/chat/${existingApplication._id}`}
                  tone="dark"
                  variant="outline"
                  size="lg"
                >
                  Open chat
                </Button>
              )}
          </div>
        </div>

        {/* Right: Signature Match Tile + Score */}
        <div className="flex items-center gap-5 shrink-0">
          <MatchTile
            score={matchScore ?? 0}
            breakdown={matchBreakdown}
            size={140}
            variant="float"
          />
          <div className="flex flex-col">
            <span className="font-mono text-xs text-[#aaaaaa]">Match</span>
            <span className="font-display text-[48px] sm:text-[64px] font-extrabold tracking-[-0.045em] leading-none text-white tabular-nums">
              {matchScore !== null ? `${matchScore}%` : '—'}
            </span>
          </div>
        </div>
      </Card>

      {/* Breakdown & Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Match Breakdown Card */}
        <Card padding="lg" className="lg:col-span-1 flex flex-col gap-5">
          <div className="flex justify-between items-baseline border-b border-[#e5e5e5] pb-4">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
              Match breakdown
            </h2>
            {matchScore !== null && (
              <span className="font-display text-2xl font-extrabold text-[#0055ff] tabular-nums">
                {matchScore}%
              </span>
            )}
          </div>

          <MatchBreakdown
            breakdown={matchBreakdown}
            requiredSkills={requiredSkills}
            openingAvailability={opening.availabilityNeeds}
          />
        </Card>

        {/* Description & Stack */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-3">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
              About the role
            </h2>
            <p className="font-body text-[15px] text-[#444748] leading-relaxed whitespace-pre-line">
              {opening.description || 'No detailed description provided for this opening.'}
            </p>
          </Card>

          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
              Required stack
            </h2>
            <div className="flex flex-wrap gap-2">
              {requiredSkills.length > 0 ? (
                requiredSkills.map((skill) => {
                  const isMatched = matchedSkillSet.has(
                    skill.toLowerCase().trim()
                  );
                  return (
                    <span
                      key={skill}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[40px] font-mono text-xs ${
                        isMatched
                          ? 'bg-[#121212] text-white font-medium'
                          : 'border border-dashed border-[#777777] text-[#595959]'
                      }`}
                    >
                      {isMatched && <CheckIcon />}
                      <span>{skill}</span>
                    </span>
                  );
                })
              ) : (
                <span className="font-mono text-xs text-[#595959]">
                  No specific stack keywords specified.
                </span>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Posting Company Card */}
      <Card
        padding="lg"
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5"
      >
        <div>
          <span className="font-mono text-xs text-[#595959]">Posting company</span>
          <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212] mt-1">
            {companyDisplayName}
          </h3>
          {recruiterName && recruiterName !== companyDisplayName && (
            <p className="font-body text-[14px] text-[#595959] mt-0.5">
              Hiring lead: {recruiterName}
            </p>
          )}
        </div>

        <Button to="/student/applications" variant="outline">
          View all applications
        </Button>
      </Card>
    </div>
  );
}

export default OpeningDetails;
