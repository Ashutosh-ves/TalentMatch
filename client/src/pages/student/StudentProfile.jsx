import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../../services/studentService';
import { openingService } from '../../services/openingService';
import { MatchTile } from '../../components/common/MatchTile';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { Skeleton } from '../../components/common/Skeleton';

const CloseIcon = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
    <path
      d="M2.5 2.5l7 7M9.5 2.5l-7 7"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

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

export function StudentProfile() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['myStudentProfile'],
    queryFn: studentService.getMyProfile,
  });

  // Real top opening breakdown from server (used only if real server data exists)
  const { data: recsData } = useQuery({
    queryKey: ['recommendedOpenings'],
    queryFn: openingService.getRecommendations,
  });

  const student = data?.student;
  const topRecommendation = (recsData?.recommendations || []).find(
    (r) => typeof r.matchScore === 'number' && r.matchBreakdown
  );

  // Form states with fallback to loaded student values
  const [githubUsername, setGithubUsername] = useState(null);
  const [skills, setSkills] = useState(null);
  const [interests, setInterests] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [linkedinUrl, setLinkedinUrl] = useState(null);
  const [portfolioUrl, setPortfolioUrl] = useState(null);

  const currentGithub = githubUsername ?? student?.githubUsername ?? '';
  const currentSkills = skills ?? (Array.isArray(student?.skills) ? student.skills : []);
  const currentInterests =
    interests ?? (Array.isArray(student?.interests) ? student.interests : []);
  const currentAvailability = availability ?? student?.availability ?? 'Full-time';
  const currentLinkedin = linkedinUrl ?? student?.linkedinUrl ?? '';
  const currentPortfolio = portfolioUrl ?? student?.portfolioUrl ?? '';

  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [feedback, setFeedback] = useState(null);

  const syncGithubMutation = useMutation({
    mutationFn: (username) => studentService.syncGithub(username),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['myStudentProfile'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedOpenings'] });
      setFeedback({
        type: 'success',
        message: res.message || 'GitHub data successfully fetched and cached.',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to fetch GitHub data. Check username.',
      });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: (payload) => studentService.updateProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myStudentProfile'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedOpenings'] });
      setFeedback({
        type: 'success',
        message: 'Student profile updated successfully!',
      });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update profile.',
      });
    },
  });

  const handleFetchGithub = () => {
    if (!currentGithub.trim()) {
      setFeedback({
        type: 'error',
        message: 'Please enter a GitHub username first.',
      });
      return;
    }
    setFeedback(null);
    syncGithubMutation.mutate(currentGithub.trim());
  };

  const handleAddSkill = (e) => {
    if (e) e.preventDefault();
    const trimmed = newSkill.trim();
    if (trimmed && !currentSkills.includes(trimmed)) {
      setSkills([...currentSkills, trimmed]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(currentSkills.filter((s) => s !== skillToRemove));
  };

  const handleAddInterest = (e) => {
    if (e) e.preventDefault();
    const trimmed = newInterest.trim();
    if (trimmed && !currentInterests.includes(trimmed)) {
      setInterests([...currentInterests, trimmed]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (interestToRemove) => {
    setInterests(currentInterests.filter((i) => i !== interestToRemove));
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setFeedback(null);

    saveProfileMutation.mutate({
      skills: currentSkills,
      interests: currentInterests,
      availability: currentAvailability,
      githubUsername: currentGithub.trim(),
      linkedinUrl: currentLinkedin.trim(),
      portfolioUrl: currentPortfolio.trim(),
    });
  };

  const availabilityOptions = ['Full-time', 'Part-time', 'Internship', 'Contract'];
  const githubStats = student?.githubStats || {
    contributions: 0,
    topLanguages: [],
    repoCount: 0,
  };
  const topLanguages = Array.isArray(githubStats.topLanguages)
    ? githubStats.topLanguages
    : [];

  if (isLoading) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
        <Skeleton variant="card" count={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-12">
        <EmptyState
          title="Couldn’t load profile"
          description={
            error.response?.data?.message || 'Check your connection and retry.'
          }
          actionLabel="Retry"
          onAction={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8">
      <form onSubmit={handleSaveProfile} className="flex flex-col gap-6">
        {/* Header matching design-reference/Profile.html */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
            Your profile
          </h1>
          <Button type="submit" disabled={saveProfileMutation.isPending}>
            {saveProfileMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </header>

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

        {/* Tile panel rendered ONLY when real server match data exists */}
        {topRecommendation && (
          <Card
            tone="dark"
            padding="lg"
            className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-7"
          >
            <MatchTile
              score={topRecommendation.matchScore}
              breakdown={topRecommendation.matchBreakdown}
              size={120}
              variant="float"
            />
            <div className="flex flex-col gap-1.5 min-w-0 flex-1">
              <span className="font-mono text-xs text-[#aaaaaa]">
                Top match · {topRecommendation.matchScore}%
              </span>
              <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] leading-tight text-white">
                {topRecommendation.title}
              </h2>
              <p className="font-body text-[15px] text-[#aaaaaa]">
                Big block: skills. Small blocks: GitHub languages and availability.
              </p>
              <div className="pt-1">
                <Link
                  to={`/student/openings/${topRecommendation._id}`}
                  className="inline-flex items-center min-h-[44px] font-display font-semibold text-[14px] text-[#5b97ff] hover:text-white transition-colors"
                >
                  View breakdown →
                </Link>
              </div>
            </div>
          </Card>
        )}

        {/* Skills, Interests & Availability Card */}
        <Card padding="lg" className="flex flex-col gap-5">
          {/* Skills */}
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="skill-input"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              Skills
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <input
                id="skill-input"
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill and press Enter"
                className="tm-input flex-1 min-w-0"
              />
              <Button variant="outline" onClick={handleAddSkill}>
                Add skill
              </Button>
            </div>
            {currentSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {currentSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-0.5 pl-4 pr-0.5 rounded-[40px] bg-[#121212] text-white font-mono text-xs min-h-[44px]"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        aria-label={`Remove skill ${skill}`}
                        className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full hover:bg-white/20 transition-colors cursor-pointer"
                      >
                        <CloseIcon />
                      </button>
                    </span>
                ))}
              </div>
            )}
          </div>

          {/* Interests */}
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="interest-input"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              Interests
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <input
                id="interest-input"
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInterest();
                  }
                }}
                placeholder="Add an interest"
                className="tm-input flex-1 min-w-0"
              />
              <Button variant="outline" onClick={handleAddInterest}>
                Add interest
              </Button>
            </div>
            {currentInterests.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {currentInterests.map((interest) => (
                  <span
                    key={interest}
                    className="inline-flex items-center gap-0.5 pl-4 pr-0.5 rounded-[40px] bg-[#eeeeee] text-[#121212] border border-[#dcdcdc] font-mono text-xs min-h-[44px]"
                  >
                    <span>{interest}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(interest)}
                      aria-label={`Remove interest ${interest}`}
                      className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full hover:bg-[#dcdcdc] transition-colors cursor-pointer"
                    >
                      <CloseIcon />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Availability */}
          <div className="flex flex-col gap-2.5">
            <span className="font-display font-bold text-[15px] text-[#121212]">
              Availability
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Availability"
            >
              {availabilityOptions.map((opt) => {
                const isSelected = currentAvailability === opt;
                return (
                  <Button
                    key={opt}
                    variant={isSelected ? 'primary' : 'outline'}
                    aria-pressed={isSelected}
                    onClick={() => setAvailability(opt)}
                  >
                    {opt}
                  </Button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* GitHub & Links Card */}
        <Card padding="lg" className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="github-username"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              GitHub username
            </label>
            <input
              id="github-username"
              type="text"
              value={currentGithub}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="octocat"
              className="tm-input w-full"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="outline"
              onClick={handleFetchGithub}
              disabled={syncGithubMutation.isPending}
            >
              {syncGithubMutation.isPending ? 'Syncing...' : 'Sync GitHub'}
            </Button>

            <span className="font-mono text-xs text-[#595959] flex flex-wrap items-center gap-x-2 gap-y-1">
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
                  fill={student?.githubUsername ? '#0055FF' : 'none'}
                  stroke={student?.githubUsername ? '#0055FF' : '#595959'}
                  strokeWidth="1.5"
                />
              </svg>
              <span>
                ( {githubStats.repoCount || 0} ) repos · ({' '}
                {githubStats.contributions || 0} ) contributions
                {topLanguages.length > 0
                  ? ` · ${topLanguages.join(', ')}`
                  : ' · No languages indexed'}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#e5e5e5]">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="linkedin-url"
                className="font-display font-bold text-[15px] text-[#121212]"
              >
                LinkedIn URL
              </label>
              <input
                id="linkedin-url"
                type="url"
                value={currentLinkedin}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="tm-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="portfolio-url"
                className="font-display font-bold text-[15px] text-[#121212]"
              >
                Portfolio URL
              </label>
              <input
                id="portfolio-url"
                type="url"
                value={currentPortfolio}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://yourportfolio.dev"
                className="tm-input w-full"
              />
            </div>
          </div>

          {/* Read-only Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#e5e5e5]">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-name"
                className="font-display font-bold text-[15px] text-[#595959]"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                disabled
                value={student?.userId?.name || ''}
                className="tm-input w-full bg-[#f3f3f3] text-[#595959] cursor-not-allowed"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-email"
                className="font-display font-bold text-[15px] text-[#595959]"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={student?.userId?.email || ''}
                className="tm-input w-full bg-[#f3f3f3] text-[#595959] cursor-not-allowed"
              />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            disabled={saveProfileMutation.isPending}
          >
            {saveProfileMutation.isPending ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default StudentProfile;
