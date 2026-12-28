import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import adminService from '../../services/adminService';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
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

export function AdminDashboard() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // { type: 'approve' | 'reject', recruiter }

  const {
    data: pendingData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['pendingRecruiters'],
    queryFn: () => adminService.getPendingRecruiters(),
  });

  const recruiters = pendingData?.recruiters || [];

  const approveMutation = useMutation({
    mutationFn: (id) => adminService.approveRecruiter(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['pendingRecruiters'] });
      setFeedback({
        type: 'success',
        message: res.message || 'Recruiter account approved successfully.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Failed to approve recruiter.',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminService.rejectRecruiter(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['pendingRecruiters'] });
      setFeedback({
        type: 'success',
        message: res.message || 'Recruiter account marked as rejected.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Failed to reject recruiter.',
      });
    },
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatWebsiteUrl = (url) => {
    if (!url) return '';
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  };

  const isActionPending = approveMutation.isPending || rejectMutation.isPending;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      {/* Header matching design-reference/Admin.html */}
      <header className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
          Recruiter approvals
        </h1>
        {!isLoading && !error && (
          <span className="font-mono text-xs text-[#595959]">
            ( {recruiters.length} ) pending
          </span>
        )}
      </header>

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
          title="Couldn’t load pending registrations"
          description={
            error.response?.data?.message || 'Check your connection and retry.'
          }
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      )}

      {/* Empty State */}
      {!isLoading && !error && recruiters.length === 0 && (
        <EmptyState
          title="No pending registrations"
          description="All recruiter registration requests have been processed."
          showTile={true}
        />
      )}

      {/* Desktop Table (>= 700px) */}
      {!isLoading && !error && recruiters.length > 0 && (
        <>
          <div className="hidden min-[700px]:block bg-white border-[1.5px] border-[#dcdcdc] rounded-[24px] overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="font-mono text-xs text-[#595959] border-b border-[#e5e5e5]">
                  <th className="text-left font-medium px-5 py-3.5">Company</th>
                  <th className="text-left font-medium px-4 py-3.5">Recruiter</th>
                  <th className="text-left font-medium px-4 py-3.5">Website</th>
                  <th className="text-left font-medium px-4 py-3.5">Requested</th>
                  <th className="text-right font-medium px-5 py-3.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5]">
                {recruiters.map((recruiter) => {
                  const companyName =
                    recruiter.companyName || recruiter.name || 'Company';
                  const recruiterName = recruiter.name || 'Recruiter';
                  const rawWebsite = recruiter.websiteUrl || '';
                  const displayUrl = rawWebsite
                    ? formatWebsiteUrl(rawWebsite)
                    : recruiter.email || '—';
                  const href = rawWebsite
                    ? rawWebsite.startsWith('http')
                      ? rawWebsite
                      : `https://${rawWebsite}`
                    : `mailto:${recruiter.email}`;

                  return (
                    <tr
                      key={recruiter._id}
                      className="hover:bg-[#f9f9f9] transition-colors"
                    >
                      <td className="px-5 py-4 font-display font-bold text-[16px] text-[#121212]">
                        {companyName}
                      </td>
                      <td className="px-4 py-4">
                        <div className="text-[15px] text-[#121212]">
                          {recruiterName}
                        </div>
                        {recruiter.email && (
                          <div className="font-mono text-xs text-[#595959]">
                            {recruiter.email}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <a
                          href={href}
                          target={rawWebsite ? '_blank' : undefined}
                          rel="noreferrer"
                          className="inline-flex items-center min-h-[44px] font-mono text-xs text-[#121212] hover:text-[#0055ff] transition-colors truncate max-w-[180px]"
                        >
                          {displayUrl}
                          {rawWebsite ? ' ↗' : ''}
                        </a>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-[#595959] whitespace-nowrap">
                        {formatDate(recruiter.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            disabled={isActionPending}
                            onClick={() =>
                              setPendingAction({ type: 'approve', recruiter })
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            disabled={isActionPending}
                            onClick={() =>
                              setPendingAction({ type: 'reject', recruiter })
                            }
                          >
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (< 700px) */}
          <div className="min-[700px]:hidden flex flex-col gap-3">
            {recruiters.map((recruiter) => {
              const companyName =
                recruiter.companyName || recruiter.name || 'Company';
              const recruiterName = recruiter.name || 'Recruiter';
              const rawWebsite = recruiter.websiteUrl || '';
              const displayUrl = rawWebsite
                ? formatWebsiteUrl(rawWebsite)
                : recruiter.email || '—';
              const href = rawWebsite
                ? rawWebsite.startsWith('http')
                  ? rawWebsite
                  : `https://${rawWebsite}`
                : `mailto:${recruiter.email}`;

              return (
                <Card
                  key={recruiter._id}
                  as="article"
                  padding="md"
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display font-extrabold text-[20px] tracking-[-0.02em] text-[#121212]">
                        {companyName}
                      </h2>
                      <p className="font-body text-[14px] text-[#595959]">
                        {recruiterName}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#595959] shrink-0">
                      {formatDate(recruiter.createdAt)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 text-xs font-mono text-[#595959]">
                    {recruiter.email && <span>{recruiter.email}</span>}
                    <a
                      href={href}
                      target={rawWebsite ? '_blank' : undefined}
                      rel="noreferrer"
                      className="inline-flex items-center min-h-[44px] text-[#0041c9] hover:text-[#121212] underline truncate"
                    >
                      {displayUrl}
                      {rawWebsite ? ' ↗' : ''}
                    </a>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#e5e5e5]">
                    <Button
                      disabled={isActionPending}
                      onClick={() =>
                        setPendingAction({ type: 'approve', recruiter })
                      }
                      className="flex-1"
                    >
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      disabled={isActionPending}
                      onClick={() =>
                        setPendingAction({ type: 'reject', recruiter })
                      }
                      className="flex-1"
                    >
                      Reject
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Accessible ConfirmDialog for Approve / Reject */}
      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.type === 'approve') {
            approveMutation.mutate(pendingAction.recruiter._id);
          } else if (pendingAction.type === 'reject') {
            rejectMutation.mutate(pendingAction.recruiter._id);
          }
          setPendingAction(null);
        }}
        title={
          pendingAction?.type === 'approve'
            ? 'Approve recruiter account?'
            : 'Reject recruiter account?'
        }
        description={
          <span>
            Are you sure you want to{' '}
            {pendingAction?.type === 'approve' ? 'approve' : 'reject'} the
            recruiter registration for{' '}
            <strong className="text-[#121212]">
              {pendingAction?.recruiter?.companyName ||
                pendingAction?.recruiter?.name ||
                'this company'}
            </strong>
            ?
            {pendingAction?.type === 'approve'
              ? ' This will grant full access to post job openings and review candidate rankings.'
              : ' This will reject the account and prevent them from posting openings.'}
          </span>
        }
        confirmText={
          pendingAction?.type === 'approve'
            ? 'Approve account'
            : 'Reject account'
        }
        confirmVariant={
          pendingAction?.type === 'approve' ? 'primary' : 'danger'
        }
        isLoading={isActionPending}
      />
    </div>
  );
}

export default AdminDashboard;
