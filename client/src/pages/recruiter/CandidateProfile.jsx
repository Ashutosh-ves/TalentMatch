import { useState } from 'react';
import {
  useParams,
  useSearchParams,
  useLocation,
  Link,
  useNavigate,
} from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import studentService from '../../services/studentService';
import openingService from '../../services/openingService';
import applicationService from '../../services/applicationService';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { MatchBreakdown } from '../../components/common/MatchBreakdown';
import { MatchTile } from '../../components/common/MatchTile';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

const AVAILABILITY_LABELS = {
  immediate: 'Immediate (Ready to start)',
  two_weeks: '2 Weeks Notice',
  one_month: '1 Month Notice',
  summer_2025: 'Summer 2025 Internship',
  part_time: 'Part-time only',
  flexible: 'Flexible / Open to discussion',
};

const formatAvailability = (val) =>
  AVAILABILITY_LABELS[val] || val || 'Actively looking';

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

export function CandidateProfile() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const openingId = searchParams.get('openingId') || location.state?.openingId || '';
  const [feedback, setFeedback] = useState(null);
  const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);

  const {
    data: studentData,
    isLoading: isStudentLoading,
    error: studentError,
    refetch: refetchStudent,
  } = useQuery({
    queryKey: ['student', id],
    queryFn: () => studentService.getStudentById(id),
    enabled: !!id,
  });

  const { data: openingData } = useQuery({
    queryKey: ['opening', openingId],
    queryFn: () => openingService.getOpeningById(openingId),
    enabled: !!openingId,
  });

  const { data: candidatesData } = useQuery({
    queryKey: ['openingRankedCandidates', openingId],
    queryFn: () => openingService.getOpeningRankedCandidates(openingId),
    enabled: !!openingId,
  });

  const { data: applicationsData } = useQuery({
    queryKey: ['openingApplications', openingId],
    queryFn: () => applicationService.getApplicationsByOpening(openingId),
    enabled: !!openingId,
  });

  const student = studentData?.student;
  const user = student?.userId || {};
  const opening = openingData?.opening;

  const candidates = candidatesData?.candidates || [];
  const applications = applicationsData?.applications || [];

  const currentCandidate = candidates.find((app) => {
    const appStudentId = (app.studentId?._id || app.studentId || '').toString();
    const studentUserId = (user._id || '').toString();
    const studentDocId = (student?._id || '').toString();
    return (
      appStudentId === id ||
      appStudentId === studentUserId ||
      app._id === id ||
      studentDocId === id
    );
  });

  const currentApplication =
    currentCandidate ||
    applications.find((app) => {
      const appStudentId = (app.studentId?._id || app.studentId || '').toString();
      const studentUserId = (user._id || '').toString();
      const studentDocId = (student?._id || '').toString();
      return (
        appStudentId === id ||
        appStudentId === studentUserId ||
        app._id === id ||
        studentDocId === id
      );
    });

  const { data: appDetailData } = useQuery({
    queryKey: ['application', currentApplication?._id],
    queryFn: () => applicationService.getApplicationById(currentApplication._id),
    enabled: Boolean(currentApplication?._id),
  });

  // Server matchBreakdown & matchScore only
  const matchBreakdown =
    location.state?.matchBreakdown ||
    currentCandidate?.matchBreakdown ||
    appDetailData?.application?.matchBreakdown ||
    currentApplication?.matchBreakdown ||
    null;

  const matchScore =
    location.state?.matchScore !== undefined
      ? location.state.matchScore
      : currentCandidate?.matchScore !== undefined
      ? currentCandidate.matchScore
      : appDetailData?.application?.matchScore !== undefined
      ? appDetailData.application.matchScore
      : typeof currentApplication?.matchScore === 'number'
      ? currentApplication.matchScore
      : null;

  const shortlistMutation = useMutation({
    mutationFn: (appId) => applicationService.shortlistApplication(appId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['openingApplications', openingId] });
      queryClient.invalidateQueries({ queryKey: ['openingRankedCandidates', openingId] });
      queryClient.invalidateQueries({ queryKey: ['application', currentApplication?._id] });
      setFeedback({
        type: 'success',
        message: res.message || 'Candidate successfully shortlisted!',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Failed to shortlist candidate',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (appId) => applicationService.rejectApplication(appId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['openingApplications', openingId] });
      queryClient.invalidateQueries({ queryKey: ['openingRankedCandidates', openingId] });
      queryClient.invalidateQueries({ queryKey: ['application', currentApplication?._id] });
      setFeedback({
        type: 'success',
        message: res.message || 'Candidate application marked as rejected.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          err.message ||
          'Failed to reject candidate',
      });
    },
  });

  const appStatus = currentApplication?.status;
  const githubStats = student?.githubStats || {
    contributions: 0,
    topLanguages: [],
    repoCount: 0,
  };
  const topLanguagesStr =
    Array.isArray(githubStats.topLanguages) && githubStats.topLanguages.length > 0
      ? githubStats.topLanguages.join(', ')
      : 'None recorded';

  const companyDisplayName =
    opening?.companyName || opening?.recruiterId?.name || 'Company';

  if (isStudentLoading) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-8">
        <Skeleton variant="card" count={2} />
      </div>
    );
  }

  if (studentError || !student) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-12 flex flex-col gap-4">
        <EmptyState
          title="Candidate not found"
          description={
            studentError?.response?.data?.message ||
            'The requested candidate profile does not exist or has been removed.'
          }
          actionLabel={studentError ? 'Retry' : 'Back to candidates'}
          actionTo={
            studentError
              ? null
              : openingId
              ? `/recruiter/openings/${openingId}/candidates`
              : '/recruiter/dashboard'
          }
          onAction={studentError ? () => refetchStudent() : null}
        />
        {studentError && (
          <Link
            to={
              openingId
                ? `/recruiter/openings/${openingId}/candidates`
                : '/recruiter/dashboard'
            }
            className="inline-flex items-center min-h-[44px] font-mono text-xs text-[#595959] hover:text-[#0055ff] self-start"
          >
            ← Back to candidates
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#595959] m-0 p-0 list-none">
          <li>
            <Link
              to={
                openingId
                  ? `/recruiter/openings/${openingId}/candidates`
                  : '/recruiter/dashboard'
              }
              className="inline-flex items-center gap-1 min-h-[44px] hover:text-[#0055ff] transition-colors"
            >
              <span aria-hidden="true">←</span>
              <span>Candidates</span>
            </Link>
          </li>
          {opening && (
            <>
              <li aria-hidden="true">/</li>
              <li className="text-[#121212] font-medium">{opening.title}</li>
              <li aria-hidden="true">·</li>
              <li>{companyDisplayName}</li>
            </>
          )}
        </ol>
      </nav>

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
            <CloseIcon />
          </button>
        </div>
      )}

      {/* Dark Hero Header Card */}
      <Card
        tone="dark"
        padding="lg"
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8"
      >
        <div className="flex flex-col gap-3 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-[40px] bg-white text-[#121212] font-mono text-xs font-medium">
              {formatAvailability(student.availability)}
            </span>
            {appStatus && <StatusBadge status={appStatus} tone="dark" />}
          </div>

          <h1 className="font-display text-[36px] sm:text-[52px] font-extrabold tracking-[-0.045em] leading-[0.98] text-white">
            {user.name || 'Candidate'}
          </h1>

          <p className="font-body text-[15px] text-[#aaaaaa]">
            {student.interests && student.interests.length > 0
              ? student.interests.join(' · ')
              : 'Software engineering'}
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-[#d4d4d8]">
            <span>{user.email || 'No email provided'}</span>
            {student.githubUsername && (
              <a
                href={`https://github.com/${student.githubUsername}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center min-h-[44px] text-[#5b97ff] hover:text-white transition-colors"
              >
                @{student.githubUsername} ↗
              </a>
            )}
            {student.linkedinUrl && (
              <a
                href={
                  student.linkedinUrl.startsWith('http')
                    ? student.linkedinUrl
                    : `https://${student.linkedinUrl}`
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center min-h-[44px] text-[#5b97ff] hover:text-white transition-colors"
              >
                LinkedIn ↗
              </a>
            )}
            {student.portfolioUrl && (
              <a
                href={
                  student.portfolioUrl.startsWith('http')
                    ? student.portfolioUrl
                    : `https://${student.portfolioUrl}`
                }
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center min-h-[44px] text-[#5b97ff] hover:text-white transition-colors"
              >
                Portfolio ↗
              </a>
            )}
          </div>

          {currentApplication && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {appStatus === 'shortlisted' || appStatus === 'accepted' ? (
                <Button
                  tone="dark"
                  variant="primary"
                  size="lg"
                  onClick={() => navigate(`/chat/${currentApplication._id}`)}
                >
                  Open chat
                </Button>
              ) : (
                <Button
                  tone="dark"
                  variant="primary"
                  size="lg"
                  disabled={shortlistMutation.isPending}
                  onClick={() =>
                    shortlistMutation.mutate(currentApplication._id)
                  }
                >
                  {shortlistMutation.isPending
                    ? 'Shortlisting...'
                    : 'Shortlist'}
                </Button>
              )}

              {appStatus !== 'rejected' && (
                <Button
                  tone="dark"
                  variant="outline"
                  size="lg"
                  disabled={rejectMutation.isPending}
                  onClick={() => setIsRejectConfirmOpen(true)}
                >
                  Reject
                </Button>
              )}
            </div>
          )}
        </div>

        {matchScore !== null && (
          <div className="flex items-center gap-5 shrink-0">
            <MatchTile
              score={matchScore}
              breakdown={matchBreakdown}
              size={140}
              variant="float"
            />
            <div className="flex flex-col">
              <span className="font-mono text-xs text-[#aaaaaa]">Match</span>
              <span className="font-display text-[48px] sm:text-[64px] font-extrabold tracking-[-0.045em] leading-none text-white tabular-nums">
                {matchScore}%
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Skills & GitHub Stats */}
        <div className="md:col-span-7 flex flex-col gap-6">
          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {student.skills && student.skills.length > 0 ? (
                student.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3.5 py-1.5 rounded-[40px] bg-[#121212] text-white font-mono text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="font-mono text-xs text-[#595959]">
                  No skills listed.
                </span>
              )}
            </div>
          </Card>

          <Card padding="lg" className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4 border-b border-[#e5e5e5] pb-3">
              <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
                GitHub stats
              </h2>
              {student.githubUsername && (
                <a
                  href={`https://github.com/${student.githubUsername}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center min-h-[44px] font-mono text-xs text-[#0041c9] hover:text-[#121212] transition-colors"
                >
                  View GitHub ↗
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-[18px] bg-[#f9f9f9] border border-[#e5e5e5]">
                <span className="font-mono text-xs text-[#595959]">
                  Public repos
                </span>
                <div className="font-display text-3xl font-extrabold text-[#121212] mt-1 tabular-nums">
                  {githubStats.repoCount ?? 0}
                </div>
              </div>

              <div className="p-4 rounded-[18px] bg-[#f9f9f9] border border-[#e5e5e5]">
                <span className="font-mono text-xs text-[#595959]">
                  Contributions
                </span>
                <div className="font-display text-3xl font-extrabold text-[#0055ff] mt-1 tabular-nums">
                  {githubStats.contributions ?? 0}
                </div>
              </div>

              <div className="p-4 rounded-[18px] bg-[#f9f9f9] border border-[#e5e5e5]">
                <span className="font-mono text-xs text-[#595959]">
                  Top languages
                </span>
                <div className="font-mono text-xs text-[#121212] font-medium mt-2 leading-relaxed">
                  {topLanguagesStr}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Match Breakdown */}
        <Card padding="lg" className="md:col-span-5 flex flex-col gap-5">
          <div className="flex justify-between items-baseline border-b border-[#e5e5e5] pb-3">
            <h2 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-[#121212]">
              Match breakdown
            </h2>
            {matchScore !== null && (
              <span className="font-display text-2xl font-extrabold text-[#0055ff] tabular-nums">
                {matchScore}%
              </span>
            )}
          </div>

          {opening ? (
            <MatchBreakdown
              breakdown={matchBreakdown}
              requiredSkills={opening.requiredSkills}
              openingAvailability={opening.availabilityNeeds}
            />
          ) : (
            <p className="font-body text-[14px] text-[#595959]">
              Select a job opening to evaluate this candidate against specific
              requirements.
            </p>
          )}
        </Card>
      </div>

      {/* ConfirmDialog for Reject Candidate */}
      <ConfirmDialog
        isOpen={isRejectConfirmOpen}
        onClose={() => setIsRejectConfirmOpen(false)}
        onConfirm={() => {
          if (currentApplication?._id) {
            rejectMutation.mutate(currentApplication._id);
            setIsRejectConfirmOpen(false);
          }
        }}
        title="Reject candidate application?"
        description={
          <span>
            Are you sure you want to mark the application from{' '}
            <strong className="text-[#121212]">
              {user.name || user.email || 'this candidate'}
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

export default CandidateProfile;
