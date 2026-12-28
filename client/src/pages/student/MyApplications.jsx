import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { applicationService } from '../../services/applicationService';
import { MatchTile } from '../../components/common/MatchTile';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

export function MyApplications() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['myApplications'],
    queryFn: applicationService.getMyApplications,
  });

  const applications = data?.applications || [];

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recently';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      {/* Header matching design-reference/Applications.html */}
      <header className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
            Applications
          </h1>
          <p className="font-body text-[15px] text-[#595959] mt-2">
            Track the live status of your submissions across companies.
          </p>
        </div>
        {!isLoading && !error && applications.length > 0 && (
          <span className="font-mono text-xs text-[#595959]">
            ( {applications.length} ) total
          </span>
        )}
      </header>

      {/* Loading State */}
      {isLoading && (
        <Card padding="none" className="overflow-hidden">
          <Skeleton variant="row" count={3} />
        </Card>
      )}

      {/* Error State */}
      {error && (
        <EmptyState
          title="Couldn’t load applications"
          description={
            error.response?.data?.message || 'Check your connection and retry.'
          }
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      )}

      {/* Empty State matching design-reference/States.html */}
      {!isLoading && !error && applications.length === 0 && (
        <EmptyState
          title="No applications yet"
          description="Openings ranked for you are in Explore."
          actionLabel="Explore openings"
          actionTo="/student/dashboard"
        />
      )}

      {/* Desktop Table (md+) */}
      {!isLoading && !error && applications.length > 0 && (
        <>
          <div className="hidden md:block bg-white border-[1.5px] border-[#dcdcdc] rounded-[24px] overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="font-mono text-xs text-[#595959] border-b border-[#e5e5e5]">
                  <th className="text-left font-medium px-5 py-3.5">Role</th>
                  <th className="text-left font-medium px-4 py-3.5">Applied</th>
                  <th className="text-left font-medium px-4 py-3.5">Match</th>
                  <th className="text-left font-medium px-4 py-3.5">Status</th>
                  <th className="text-right font-medium px-5 py-3.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5]">
                {applications.map((app) => {
                  const opening = app.openingId || {};
                  const recruiter = opening.recruiterId || {};
                  const companyName =
                    opening.companyName || recruiter.name || 'Company';
                  const openingId = opening._id || app.openingId;
                  const canChat =
                    app.status === 'shortlisted' || app.status === 'accepted';
                  const hasScore = typeof app.matchScore === 'number';

                  return (
                    <tr
                      key={app._id}
                      className="hover:bg-[#f9f9f9] transition-colors"
                    >
                      <td className="px-5 py-4">
                        <div className="font-display font-bold text-[16px] text-[#121212]">
                          {openingId ? (
                            <Link
                              to={`/student/openings/${openingId}`}
                              className="inline-flex items-center min-h-[44px] hover:text-[#0055ff] transition-colors"
                            >
                              {opening.title || 'Job Opening'}
                            </Link>
                          ) : (
                            opening.title || 'Job Opening'
                          )}
                        </div>
                        <div className="font-body text-[13px] text-[#595959] -mt-2">
                          {companyName}
                        </div>
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-[#595959] whitespace-nowrap">
                        {formatDate(app.appliedAt)}
                      </td>

                      <td className="px-4 py-4">
                        {hasScore ? (
                          <div className="inline-flex items-center gap-3">
                            <MatchTile
                              score={app.matchScore}
                              breakdown={app.matchBreakdown || null}
                              size={44}
                            />
                            <span className="font-display font-extrabold text-[22px] tracking-[-0.03em] text-[#121212] tabular-nums">
                              {app.matchScore}%
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono text-xs text-[#595959]">
                            —
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={app.status} />
                      </td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {canChat ? (
                          <Link
                            to={`/chat/${app._id}`}
                            className="inline-flex items-center min-h-[44px] px-2 font-display font-bold text-[14px] text-[#121212] hover:text-[#0055ff] transition-colors"
                          >
                            Open chat
                          </Link>
                        ) : openingId ? (
                          <Link
                            to={`/student/openings/${openingId}`}
                            className="inline-flex items-center min-h-[44px] px-2 font-display font-medium text-[14px] text-[#595959] hover:text-[#0055ff] transition-colors"
                          >
                            View
                          </Link>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (< md) */}
          <div className="md:hidden flex flex-col gap-3">
            {applications.map((app) => {
              const opening = app.openingId || {};
              const recruiter = opening.recruiterId || {};
              const companyName =
                opening.companyName || recruiter.name || 'Company';
              const openingId = opening._id || app.openingId;
              const canChat =
                app.status === 'shortlisted' || app.status === 'accepted';
              const hasScore = typeof app.matchScore === 'number';

              return (
                <Card
                  key={app._id}
                  as="article"
                  padding="md"
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display font-extrabold text-[19px] tracking-[-0.02em] text-[#121212]">
                        {opening.title || 'Job Opening'}
                      </h2>
                      <p className="font-body text-[14px] text-[#595959]">
                        {companyName} ·{' '}
                        <span className="font-mono text-xs">
                          {formatDate(app.appliedAt)}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#e5e5e5]">
                    {hasScore ? (
                      <div className="inline-flex items-center gap-2.5">
                        <MatchTile
                          score={app.matchScore}
                          breakdown={app.matchBreakdown || null}
                          size={44}
                        />
                        <span className="font-display font-extrabold text-[22px] text-[#121212] tabular-nums">
                          {app.matchScore}%
                        </span>
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-[#595959]">—</span>
                    )}

                    <div className="flex items-center gap-3">
                      {canChat ? (
                        <Link
                          to={`/chat/${app._id}`}
                          className="inline-flex items-center min-h-[44px] px-4 rounded-[40px] bg-[#121212] text-white font-display font-semibold text-[14px] hover:bg-[#0055ff] transition-colors"
                        >
                          Open chat
                        </Link>
                      ) : openingId ? (
                        <Link
                          to={`/student/openings/${openingId}`}
                          className="inline-flex items-center min-h-[44px] px-4 rounded-[40px] border-[1.5px] border-[#121212] text-[#121212] font-display font-semibold text-[14px] hover:bg-[#f3f3f3] transition-colors"
                        >
                          View
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default MyApplications;
