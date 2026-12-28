import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { Logo } from '../components/common/Logo';
import { MatchTile } from '../components/common/MatchTile';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';

const FULL_TILE_BREAKDOWN = {
  skills: { score: 100, applicable: true },
  github: { score: 100, applicable: true },
  availability: { score: 100, applicable: true },
};

export function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialRole =
    location.state?.defaultRole === 'recruiter' ? 'recruiter' : 'student';

  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    companyName: '',
  });

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    companyName: false,
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingApprovalUser, setPendingApprovalUser] = useState(null);

  const validateField = (fieldName, value) => {
    let error = '';
    if (fieldName === 'name') {
      if (!value.trim()) {
        error = 'Full name is required.';
      }
    } else if (fieldName === 'email') {
      const emailTrimmed = value.trim();
      if (!emailTrimmed) {
        error = 'Email address is required.';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
        error = 'Please provide a valid email address.';
      }
    } else if (fieldName === 'password') {
      if (!value) {
        error = 'Password is required.';
      } else if (value.length < 6) {
        error = 'Password must be at least 6 characters long.';
      }
    } else if (fieldName === 'companyName' && role === 'recruiter') {
      if (!value.trim()) {
        error = 'Company name is required for company registration.';
      }
    }
    return error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setServerError(null);

    if (touched[name]) {
      const err = validateField(name, value);
      setFieldErrors((prev) => ({ ...prev, [name]: err }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const err = validateField(name, value);
    setFieldErrors((prev) => ({ ...prev, [name]: err }));
  };

  const handleRoleToggle = (selectedRole) => {
    setRole(selectedRole);
    setServerError(null);
    setFieldErrors({});
    setTouched({
      name: false,
      email: false,
      password: false,
      companyName: false,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);

    const errors = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
    };

    if (role === 'recruiter') {
      errors.companyName = validateField('companyName', formData.companyName);
    }

    setFieldErrors(errors);
    setTouched({
      name: true,
      email: true,
      password: true,
      companyName: role === 'recruiter',
    });

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role,
        ...(role === 'recruiter' && {
          companyName: formData.companyName.trim(),
        }),
      };

      const result = await authService.register(payload);

      if (result.success && result.user) {
        if (
          result.user.status === 'pending' ||
          result.user.role === 'recruiter'
        ) {
          setPendingApprovalUser({
            name: result.user.name,
            email: result.user.email,
            companyName: formData.companyName.trim(),
            status: result.user.status,
          });
        } else {
          login(result.user, result.token);
          navigate('/student/dashboard', { replace: true });
        }
      } else {
        setServerError({
          title: 'Registration failed',
          message:
            result.message || 'Unable to complete registration. Please try again.',
        });
      }
    } catch (err) {
      if (!err.response) {
        setServerError({
          title: 'Connection error',
          message:
            "Can't reach the server. Check your connection and try again in a moment.",
        });
      } else if (err.response.status === 429) {
        setServerError({
          title: 'Too many attempts',
          message: 'Too many attempts. Please wait a few minutes.',
        });
      } else if (err.response.status >= 500) {
        setServerError({
          title: 'Server error',
          message: 'Something went wrong on our side. Please try again.',
        });
      } else {
        const resp = err.response?.data;
        if (resp?.errors && Array.isArray(resp.errors)) {
          const newFieldErrors = {};
          resp.errors.forEach((e) => {
            if (e.path) newFieldErrors[e.path] = e.msg;
          });
          setFieldErrors(newFieldErrors);
          setServerError({
            title: 'Validation failed',
            message: resp.errors.map((e) => e.msg).join('. '),
          });
        } else {
          setServerError({
            title: 'Registration failed',
            message:
              resp?.message || 'Unable to create account. Please try again.',
          });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch">
        {/* Dark Brand Panel matching design-reference/Auth.html */}
        <Card
          tone="dark"
          padding="lg"
          className="hidden md:flex flex-col justify-between gap-10 p-10"
        >
          <h2 className="font-display text-[48px] lg:text-[56px] font-extrabold tracking-[-0.045em] leading-[0.96] text-white">
            Skills over
            <br />
            resumes.
          </h2>

          <div className="py-2">
            <MatchTile
              score={100}
              breakdown={FULL_TILE_BREAKDOWN}
              size={220}
              variant="float"
            />
          </div>

          <p className="font-body text-[15px] text-[#aaaaaa]">
            Your match, built from what you have made.
          </p>
        </Card>

        {/* Register / Pending Approval Card */}
        <Card padding="lg" className="flex flex-col justify-center gap-5 sm:p-8">
          {pendingApprovalUser ? (
            <div className="flex flex-col items-start gap-5">
              <MatchTile
                size={64}
                breakdown={{
                  skills: { score: 0, applicable: true },
                  github: { score: 0, applicable: true },
                  availability: { score: 0, applicable: true },
                }}
              />
              <div>
                <span className="inline-flex items-center px-3 py-1 rounded-[40px] border border-dashed border-[#777777] font-mono text-xs text-[#595959] mb-3">
                  Status: Pending approval
                </span>
                <h1 className="font-display text-[32px] sm:text-[40px] font-extrabold tracking-[-0.04em] leading-tight text-[#121212]">
                  Waiting for approval
                </h1>
              </div>

              <p className="font-body text-[15px] text-[#595959] leading-relaxed">
                Your recruiter account for{' '}
                <strong className="text-[#121212]">
                  {pendingApprovalUser.companyName || pendingApprovalUser.name}
                </strong>{' '}
                has been registered. An admin will review it before you can post
                openings and browse candidates.
              </p>

              <div className="w-full p-4 rounded-[18px] bg-[#f9f9f9] border border-[#e5e5e5] font-mono text-xs text-[#595959] flex flex-col gap-1.5">
                <div>
                  <span className="text-[#121212] font-semibold">Name:</span>{' '}
                  {pendingApprovalUser.name}
                </div>
                <div>
                  <span className="text-[#121212] font-semibold">Email:</span>{' '}
                  {pendingApprovalUser.email}
                </div>
                <div>
                  <span className="text-[#121212] font-semibold">Access:</span>{' '}
                  Recruiter (Pending)
                </div>
              </div>

              <Button to="/login" className="w-full">
                Back to log in
              </Button>
            </div>
          ) : (
            <>
              <Logo size={26} wordmarkClassName="text-[21px]" className="text-[#121212]" />

              <h1 className="font-display text-[36px] sm:text-[48px] font-extrabold tracking-[-0.045em] leading-[0.98] text-[#121212]">
                Create account
              </h1>

              {/* Role Toggle */}
              <div
                role="group"
                aria-label="Role selection"
                className="flex flex-wrap gap-2"
              >
                <Button
                  id="role-student"
                  variant={role === 'student' ? 'primary' : 'outline'}
                  aria-pressed={role === 'student'}
                  onClick={() => handleRoleToggle('student')}
                >
                  I’m a student
                </Button>
                <Button
                  id="role-company"
                  variant={role === 'recruiter' ? 'primary' : 'outline'}
                  aria-pressed={role === 'recruiter'}
                  onClick={() => handleRoleToggle('recruiter')}
                >
                  I’m hiring
                </Button>
              </div>

              {/* Server Error Alert */}
              {serverError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-[14px] border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] text-[14px]"
                >
                  <p className="font-display font-bold text-[14px]">
                    {serverError.title}
                  </p>
                  <p className="font-body text-[13px] mt-0.5">
                    {serverError.message}
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="name"
                    className="font-display font-bold text-[15px] text-[#121212]"
                  >
                    Full name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'reg-name-error' : undefined}
                    value={formData.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Your full name"
                    className={`tm-input w-full ${
                      fieldErrors.name ? 'tm-input-error' : ''
                    }`}
                  />
                  {fieldErrors.name && (
                    <p
                      id="reg-name-error"
                      className="font-mono text-xs text-[#ba1a1a]"
                    >
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                {role === 'recruiter' && (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="companyName"
                      className="font-display font-bold text-[15px] text-[#121212]"
                    >
                      Company name
                    </label>
                    <input
                      id="companyName"
                      name="companyName"
                      type="text"
                      autoComplete="organization"
                      required
                      aria-invalid={Boolean(fieldErrors.companyName)}
                      aria-describedby={
                        fieldErrors.companyName ? 'reg-company-error' : undefined
                      }
                      value={formData.companyName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Your company name"
                      className={`tm-input w-full ${
                        fieldErrors.companyName ? 'tm-input-error' : ''
                      }`}
                    />
                    {fieldErrors.companyName && (
                      <p
                        id="reg-company-error"
                        className="font-mono text-xs text-[#ba1a1a]"
                      >
                        {fieldErrors.companyName}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="font-display font-bold text-[15px] text-[#121212]"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'reg-email-error' : undefined}
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="you@example.com"
                    className={`tm-input w-full ${
                      fieldErrors.email ? 'tm-input-error' : ''
                    }`}
                  />
                  {fieldErrors.email && (
                    <p
                      id="reg-email-error"
                      className="font-mono text-xs text-[#ba1a1a]"
                    >
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="password"
                    className="font-display font-bold text-[15px] text-[#121212]"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'reg-password-error' : undefined
                    }
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="At least 6 characters"
                    className={`tm-input w-full ${
                      fieldErrors.password ? 'tm-input-error' : ''
                    }`}
                  />
                  {fieldErrors.password && (
                    <p
                      id="reg-password-error"
                      className="font-mono text-xs text-[#ba1a1a]"
                    >
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full mt-2"
                >
                  {isSubmitting ? 'Creating account...' : 'Create account'}
                </Button>
              </form>

              <p className="font-body text-[14px] text-[#595959]">
                An admin approves recruiter accounts before you can post openings.
              </p>

              <p className="font-body text-[15px] text-[#595959]">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="inline-flex items-center min-h-[44px] font-bold text-[#121212] hover:text-[#0055ff] underline transition-colors"
                >
                  Log in
                </Link>
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

export default Register;
