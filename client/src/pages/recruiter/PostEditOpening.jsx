import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { openingService } from '../../services/openingService';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Logo } from '../../components/common/Logo';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';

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

export function PostEditOpening() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState([]);
  const [availabilityNeeds, setAvailabilityNeeds] = useState('Full-time');
  const [status, setStatus] = useState('active');

  const [newSkill, setNewSkill] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(null);

  const {
    data: existingData,
    isLoading: isLoadingExisting,
    error: existingError,
    refetch: refetchExisting,
  } = useQuery({
    queryKey: ['opening', id],
    queryFn: () => openingService.getOpeningById(id),
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingData?.opening) {
      const o = existingData.opening;
      setTitle(o.title || '');
      setDescription(o.description || '');
      setRequiredSkills(Array.isArray(o.requiredSkills) ? o.requiredSkills : []);
      setAvailabilityNeeds(o.availabilityNeeds || 'Full-time');
      setStatus(o.status || 'active');
    }
  }, [existingData]);

  const saveMutation = useMutation({
    mutationFn: (payload) => {
      if (isEditing) {
        return openingService.updateOpening(id, payload);
      }
      return openingService.createOpening(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myOpenings'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedOpenings'] });
      if (isEditing) {
        queryClient.invalidateQueries({ queryKey: ['opening', id] });
      }
      navigate('/recruiter/dashboard');
    },
    onError: (err) => {
      const resp = err.response?.data;
      if (resp?.errors && Array.isArray(resp.errors)) {
        const errors = {};
        resp.errors.forEach((e) => {
          if (e.path) errors[e.path] = e.msg;
        });
        setFieldErrors(errors);
        setServerError(resp.errors.map((e) => e.msg).join('. '));
      } else {
        setServerError(resp?.message || 'Failed to save job opening.');
      }
    },
  });

  const handleAddSkill = (e) => {
    if (e) e.preventDefault();
    const trimmed = newSkill.trim();
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills([...requiredSkills, trimmed]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skillToRemove));
  };

  const submitWithStatus = (targetStatus) => {
    setServerError(null);

    const errors = {};
    if (!title.trim()) {
      errors.title = 'Opening title is required.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setStatus(targetStatus);
    saveMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      requiredSkills,
      availabilityNeeds,
      status: targetStatus,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitWithStatus(status);
  };

  const availabilityOptions = ['Full-time', 'Part-time', 'Internship', 'Contract'];

  if (isEditing && isLoadingExisting) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8">
        <Skeleton variant="card" count={2} />
      </div>
    );
  }

  if (isEditing && existingError) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-12">
        <EmptyState
          title="Couldn’t load opening"
          description={
            existingError.response?.data?.message ||
            'Check your connection and retry.'
          }
          actionLabel="Retry"
          onAction={() => refetchExisting()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-8 py-8 flex flex-col gap-6">
      <div>
        <Link
          to="/recruiter/dashboard"
          className="inline-flex items-center gap-1.5 min-h-[44px] font-mono text-xs text-[#595959] hover:text-[#0055ff] transition-colors"
        >
          <span aria-hidden="true">←</span>
          <span>Dashboard</span>
        </Link>
      </div>

      <header>
        <h1 className="font-display text-[36px] sm:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212]">
          {isEditing ? 'Edit opening' : 'Post a job'}
        </h1>
      </header>

      {/* Dark Student Preview Card matching design-reference/PostJob.html (no fake score) */}
      <Card
        tone="dark"
        padding="lg"
        className="flex flex-col sm:flex-row items-start sm:items-center gap-6"
      >
        <div className="p-4 rounded-[20px] bg-white/5 border border-white/10 shrink-0">
          <Logo size={56} showWordmark={false} className="text-white" />
        </div>
        <div className="flex flex-col gap-2 min-w-0 flex-1">
          <span className="font-mono text-xs text-[#aaaaaa]">
            Student preview · {availabilityNeeds}
          </span>
          <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold tracking-[-0.03em] leading-tight text-white truncate">
            {title.trim() || 'Untitled opening'}
          </h2>
          {requiredSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {requiredSkills.map((skill) => (
                <span
                  key={`preview-${skill}`}
                  className="px-3 py-1 rounded-[40px] bg-white text-[#121212] font-mono text-xs font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Server Error Alert */}
      {serverError && (
        <div
          role="alert"
          className="px-5 py-3.5 rounded-[24px] bg-white border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] text-[14px] font-medium"
        >
          {serverError}
        </div>
      )}

      {/* Form Card */}
      <Card padding="lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="opening_title"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              Title
            </label>
            <input
              id="opening_title"
              type="text"
              required
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'opening-title-error' : undefined}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: '' }));
                }
              }}
              placeholder="Frontend developer intern"
              className={`tm-input w-full ${
                fieldErrors.title ? 'tm-input-error' : ''
              }`}
            />
            {fieldErrors.title && (
              <p
                id="opening-title-error"
                className="font-mono text-xs text-[#ba1a1a]"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="job_description"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              Description
            </label>
            <textarea
              id="job_description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail the responsibilities, engineering challenges, and impact of this role..."
              className="tm-input w-full py-3 resize-y min-h-[120px]"
            />
          </div>

          {/* Required Skills */}
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="required_skill_input"
              className="font-display font-bold text-[15px] text-[#121212]"
            >
              Required skills
            </label>
            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <input
                id="required_skill_input"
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
            {requiredSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-0.5 pl-4 pr-0.5 rounded-[40px] bg-[#121212] text-white font-mono text-xs min-h-[44px]"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      aria-label={`Remove required skill ${skill}`}
                      className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-full hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      <CloseIcon />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="font-mono text-xs text-[#595959]">
              Used by the server to score candidates (skills 60%, GitHub languages 25%, availability 15%).
            </p>
          </div>

          {/* Availability Needed */}
          <div className="flex flex-col gap-2.5">
            <span className="font-display font-bold text-[15px] text-[#121212]">
              Availability needed
            </span>
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Availability needed"
            >
              {availabilityOptions.map((opt) => {
                const isSelected = availabilityNeeds === opt;
                return (
                  <Button
                    key={opt}
                    variant={isSelected ? 'primary' : 'outline'}
                    aria-pressed={isSelected}
                    onClick={() => setAvailabilityNeeds(opt)}
                  >
                    {opt}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Publication Status */}
          <div className="flex flex-col gap-2.5">
            <span className="font-display font-bold text-[15px] text-[#121212]">
              Publication status
            </span>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2.5 min-h-[44px] font-body text-[15px] text-[#121212] cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="active"
                  checked={status === 'active'}
                  onChange={() => setStatus('active')}
                  className="w-4 h-4 accent-[#0055ff]"
                />
                <span>Active (visible to students)</span>
              </label>

              <label className="inline-flex items-center gap-2.5 min-h-[44px] font-body text-[15px] text-[#595959] cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="draft"
                  checked={status === 'draft'}
                  onChange={() => setStatus('draft')}
                  className="w-4 h-4 accent-[#0055ff]"
                />
                <span>Draft (saved privately)</span>
              </label>
            </div>
          </div>

          {/* Actions matching design-reference/PostJob.html */}
          <div className="pt-4 border-t border-[#e5e5e5] flex flex-wrap items-center gap-3">
            {isEditing ? (
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? 'Saving...' : 'Save changes'}
              </Button>
            ) : (
              <>
                <Button
                  disabled={saveMutation.isPending}
                  onClick={() => submitWithStatus('active')}
                >
                  {saveMutation.isPending && status === 'active'
                    ? 'Publishing...'
                    : 'Publish'}
                </Button>
                <Button
                  variant="outline"
                  disabled={saveMutation.isPending}
                  onClick={() => submitWithStatus('draft')}
                >
                  {saveMutation.isPending && status === 'draft'
                    ? 'Saving...'
                    : 'Save draft'}
                </Button>
              </>
            )}

            <Button
              variant="ghost"
              onClick={() => navigate('/recruiter/dashboard')}
              className="ml-auto"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default PostEditOpening;
