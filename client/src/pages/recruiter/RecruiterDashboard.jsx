import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { openingService } from '../../services/openingService';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { MatchTile } from '../../components/common/MatchTile';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
    <path
      d="M2.5 7.3l3 3 6-6.3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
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

function useOpeningStats(openingId) {
  const { data: candidatesData } = useQuery({
    queryKey: ['openingCandidatesCount', openingId],
    queryFn: () => openingService.getOpeningRankedCandidates(openingId),
    enabled: Boolean(openingId),
  });

  const candidates = candidatesData?.candidates || [];
  const applicantCount = candidatesData?.count ?? 0;

  // Average of server-computed candidate matchScores (no local match formula)
  const scoredCandidates = candidates.filter(
    (c) => typeof c.matchScore === 'number'
  );
  const avgMatch =
    scoredCandidates.length > 0
      ? Math.round(
          scoredCandidates.reduce((sum, c) => sum + c.matchScore, 0) /
            scoredCandidates.length
        )
      : null;

  return { applicantCount, avgMatch };
}

function OpeningTableRow({ opening, onDeleteClick }) {
  const { applicantCount, avgMatch } = useOpeningStats(opening._id);
  const isDraft = opening.status === 'draft';

  return (
    <tr className="hover:bg-[#f9f9f9] transition-colors">
      <td className="px-5 py-4">
        <Link
          to={`/recruiter/openings/${opening._id}/candidates`}
          className="inline-flex items-center min-h-[44px] font-display font-bold text-[16px] text-[#121212] hover:text-[#0055ff] transition-colors"
        >
          {opening.title}
        </Link>
        {(opening.availabilityNeeds || opening.companyName) && (
          <div className="font-body text-[13px] text-[#595959] -mt-2">
            {[opening.companyName, opening.availabilityNeeds]
              .filter(Boolean)
              .join(' · ')}
          </div>
        )}
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={opening.status || 'active'} />
      </td>

      <td className="px-4 py-4 font-mono text-sm text-[#121212] tabular-nums">
        {applicantCount}
      </td>

      <td className="px-4 py-4">
        {avgMatch !== null ? (
          <div className="inline-flex items-center gap-3">
            <MatchTile score={avgMatch} size={44} />
            <span className="font-display font-extrabold text-[22px] tracking-[-0.03em] text-[#121212] tabular-nums">
              {avgMatch}%
            </span>
          </div>
        ) : (
          <span className="font-mono text-sm text-[#595959]">–</span>
        )}
      </td>

      <td className="px-5 py-4">
        <div className="flex items-center justify-end gap-2">
          <Link
            to={
              isDraft
                ? `/recruiter/openings/${opening._id}/edit`
                : `/recruiter/openings/${opening._id}/candidates`
            }
            className="inline-flex items-center min-h-[44px] px-3 font-display font-bold text-[14px] text-[#121212] hover:text-[#0055ff] transition-colors whitespace-nowrap"
          >
            {isDraft ? 'Edit' : 'View candidates'}
          </Link>
          {!isDraft && (
            <Link
              to={`/recruiter/openings/${opening._id}/edit`}
              className="inline-flex items-center min-h-[44px] px-2.5 font-display font-medium text-[14px] text-[#595959] hover:text-[#121212] transition-colors"
            >
              Edit
            </Link>
          )}
          <button
            type="button"
            onClick={() => onDeleteClick(opening)}
            className="inline-flex items-center min-h-[44px] px-2.5 font-display font-medium text-[14px] text-[#595959] hover:text-[#ba1a1a] transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

function OpeningMobileCard({ opening, onDeleteClick }) {
  const { applicantCount, avgMatch } = useOpeningStats(opening._id);
  const isDraft = opening.status === 'draft';

  return (
    <Card as="article" padding="md" className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-extrabold text-[19px] tracking-[-0.02em] text-[#121212]">
            <Link
              to={`/recruiter/openings/${opening._id}/candidates`}
              className="hover:text-[#0055ff] transition-colors"
            >
              {opening.title}
            </Link>
          </h3>
          <p className="font-body text-[14px] text-[#595959] mt-0.5">
            {applicantCount} {applicantCount === 1 ? 'applicant' : 'applicants'}
            {opening.availabilityNeeds ? ` · ${opening.availabilityNeeds}` : ''}
          </p>
        </div>
        <StatusBadge status={opening.status || 'active'} />
      </div>

      <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#e5e5e5]">
        {avgMatch !== null ? (
          <div className="inline-flex items-center gap-2.5">
            <MatchTile score={avgMatch} size={44} />
            <span className="font-display font-extrabold text-[22px] text-[#121212] tabular-nums">
              {avgMatch}%
            </span>
          </div>
        ) : (
          <span className="font-mono text-xs text-[#595959]">No applicants yet</span>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            to={
              isDraft
                ? `/recruiter/openings/${opening._id}/edit`
                : `/recruiter/openings/${opening._id}/candidates`
            }
            variant="primary"
          >
            {isDraft ? 'Edit' : 'View candidates'}
          </Button>
          {!isDraft && (
            <Button to={`/recruiter/openings/${opening._id}/edit`} variant="outline">
              Edit
            </Button>
          )}
          <Button variant="ghost" onClick={() => onDeleteClick(opening)}>
            Delete
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function RecruiterDashboard() {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [openingToDelete, setOpeningToDelete] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Refresh user data on mount to catch status updates from admin
  useEffect(() => {
    refreshUser?.();
  }, [refreshUser]);

  const isPending = user?.status === 'pending';
  const isRejected = user?.status === 'rejected';
  const canPost = !isPending && !isRejected;

  const {
    data: openingsData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['myOpenings'],
    queryFn: openingService.getMyOpenings,
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => openingService.deleteOpening(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myOpenings'] });
      setFeedback({
        type: 'success',
        message: 'Job opening has been deleted successfully.',
      });
      setOpeningToDelete(null);
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Failed to delete opening.',
      });
      setOpeningToDelete(null);
    },
  });

  const openings = openingsData?.openings || [];

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      {/* Header matching design-reference/Dashboard.html */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#595959] mb-1">
            {user?.companyName || user?.name || 'Company'}
          </p>
          <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
            Your openings
          </h1>
        </div>

        {canPost ? (
          <Button to="/recruiter/openings/new" variant="primary">
            Post a job
          </Button>
        ) : (
          <Button
            variant="outline"
            disabled
            title={
              isRejected
                ? 'Posting is disabled because your account registration was rejected.'
                : 'Posting is disabled while your recruiter account is pending review.'
            }
          >
            Post a job
          </Button>
        )}
      </header>

      {/* Rejected Status Banner */}
      {isRejected && (
        <div
          role="alert"
          className="flex items-start gap-3 px-5 py-4 rounded-[24px] bg-white border-[1.5px] border-[#ba1a1a] text-[#ba1a1a]"
        >
          <CloseIcon />
          <p className="font-body text-[14px] leading-snug">
            <strong className="font-bold">Account registration rejected.</strong>{' '}
            Your company account was not approved by an administrator. Posting actions
            are disabled. Please contact support if you believe this is an error.
          </p>
        </div>
      )}

      {/* Pending Approval Banner matching design-reference/States.html */}
      {isPending && (
        <EmptyState
          title="Waiting for approval"
          description="An admin is reviewing your recruiter account. You can post once approved."
          actionLabel="Check again"
          onAction={() => refreshUser?.()}
        />
      )}

      {/* Inline Feedback Banner */}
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

      {/* Loading State */}
      {isLoading && (
        <Card padding="none" className="overflow-hidden">
          <Skeleton variant="row" count={3} />
        </Card>
      )}

      {/* Error State */}
      {error && (
        <EmptyState
          title="Couldn’t load openings"
          description={
            error.response?.data?.message || 'Check your connection and retry.'
          }
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      )}

      {/* Empty State */}
      {!isLoading && !error && openings.length === 0 && (
        <EmptyState
          title="No openings yet"
          description="Create your first role requirement to discover ranked student candidates."
          actionLabel={canPost ? 'Post a job' : null}
          actionTo={canPost ? '/recruiter/openings/new' : null}
        />
      )}

      {/* Desktop Table (md+) */}
      {!isLoading && !error && openings.length > 0 && (
        <>
          <div className="hidden md:block bg-white border-[1.5px] border-[#dcdcdc] rounded-[24px] overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="font-mono text-xs text-[#595959] border-b border-[#e5e5e5]">
                  <th className="text-left font-medium px-5 py-3.5">Opening</th>
                  <th className="text-left font-medium px-4 py-3.5">Status</th>
                  <th className="text-left font-medium px-4 py-3.5">Applicants</th>
                  <th className="text-left font-medium px-4 py-3.5">Avg. match</th>
                  <th className="text-right font-medium px-5 py-3.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5]">
                {openings.map((opening) => (
                  <OpeningTableRow
                    key={opening._id}
                    opening={opening}
                    onDeleteClick={(op) => setOpeningToDelete(op)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (< md) */}
          <div className="md:hidden flex flex-col gap-3">
            {openings.map((opening) => (
              <OpeningMobileCard
                key={opening._id}
                opening={opening}
                onDeleteClick={(op) => setOpeningToDelete(op)}
              />
            ))}
          </div>
        </>
      )}

      {/* Accessible ConfirmDialog for Delete Opening */}
      <ConfirmDialog
        isOpen={Boolean(openingToDelete)}
        onClose={() => setOpeningToDelete(null)}
        onConfirm={() => {
          if (openingToDelete?._id) {
            deleteMutation.mutate(openingToDelete._id);
          }
        }}
        title="Delete job opening?"
        description={
          <span>
            Are you sure you want to delete{' '}
            <strong className="text-[#121212]">{openingToDelete?.title}</strong>?
            This will remove the opening and all associated candidate pipeline
            rankings. This action cannot be undone.
          </span>
        }
        confirmText="Delete opening"
        confirmVariant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default RecruiterDashboard;
