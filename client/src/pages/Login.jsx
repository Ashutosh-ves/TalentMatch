import { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import { getRoleDashboard } from '../utils/roles';
import { Logo } from '../components/common/Logo';
import { MatchTile } from '../components/common/MatchTile';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';

const FULL_TILE_BREAKDOWN = {
  skills: { score: 100, applicable: true },
  github: { score: 100, applicable: true },
  availability: { score: 100, applicable: true },
};

export function Login() {
  const { isAuthenticated, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const isSessionExpired =
    searchParams.get('expired') === 'true' || location.state?.expired;
  const sessionExpiredMessage =
    location.state?.message ||
    (isSessionExpired
      ? 'Your session has expired. Please log in again.'
      : null);

  if (isAuthenticated) {
    return <Navigate to={getRoleDashboard(role)} replace />;
  }

  const validateField = (name, value) => {
    let error = '';
    if (name === 'email') {
      const emailTrimmed = value.trim();
      if (!emailTrimmed) {
        error = 'Email address is required.';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
        error = 'Please provide a valid email address.';
      }
    } else if (name === 'password') {
      if (!value) {
        error = 'Password is required.';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);

    const errors = {
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
    };

    setFieldErrors(errors);
    setTouched({ email: true, password: true });

    if (errors.email || errors.password) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await authService.login({
        email: formData.email.trim(),
        password: formData.password,
      });

      if (result.success && result.token && result.user) {
        login(result.user, result.token);

        if (
          result.user.role === 'recruiter' &&
          result.user.status === 'pending'
        ) {
          const fromPath = location.state?.from?.pathname;
          const target =
            fromPath && fromPath.startsWith('/recruiter')
              ? fromPath
              : '/recruiter/dashboard';
          navigate(target, { replace: true });
        } else {
          const fromPath = location.state?.from?.pathname;
          const defaultDash = getRoleDashboard(result.user.role);
          const target =
            fromPath && fromPath.startsWith(`/${result.user.role}`)
              ? fromPath
              : defaultDash;
          navigate(target, { replace: true });
        }
      } else {
        setServerError({
          title: 'Authentication Error',
          message:
            result.message || 'Unable to log in. Please check your credentials.',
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
      } else if (err.response.status === 401) {
        setServerError({
          title: 'Invalid credentials.',
          message:
            err.response.data?.message || 'Invalid email or password.',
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
            title: 'Unable to log in',
            message:
              resp?.message || 'Please check your credentials and try again.',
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

        {/* Login Form Card */}
        <Card padding="lg" className="flex flex-col justify-center gap-5 sm:p-8">
          <Logo size={26} wordmarkClassName="text-[21px]" className="text-[#121212]" />

          <h1 className="font-display text-[36px] sm:text-[48px] font-extrabold tracking-[-0.045em] leading-[0.98] text-[#121212]">
            Welcome back
          </h1>

          {/* Session Expired Notice */}
          {sessionExpiredMessage && (
            <div
              role="alert"
              className="px-4 py-3 rounded-[14px] border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] text-[14px]"
            >
              {sessionExpiredMessage}
            </div>
          )}

          {/* Redirect Notice */}
          {location.state?.from && (
            <div className="px-4 py-3 rounded-[14px] bg-[#f3f3f3] border border-[#dcdcdc] text-[13px] font-mono text-[#121212]">
              Please log in to access{' '}
              <span className="font-semibold">{location.state.from.pathname}</span>
            </div>
          )}

          {/* Server Error Alert */}
          {serverError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-[14px] border-[1.5px] border-[#ba1a1a] text-[#ba1a1a] text-[14px]"
            >
              <p className="font-display font-bold text-[14px]">
                {serverError.title}
              </p>
              <p className="font-body text-[13px] mt-0.5">{serverError.message}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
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
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your email"
                className={`tm-input w-full ${
                  fieldErrors.email ? 'tm-input-error' : ''
                }`}
              />
              {fieldErrors.email && (
                <p
                  id="login-email-error"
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
                autoComplete="current-password"
                required
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'login-password-error' : undefined
                }
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="Enter your password"
                className={`tm-input w-full ${
                  fieldErrors.password ? 'tm-input-error' : ''
                }`}
              />
              {fieldErrors.password && (
                <p
                  id="login-password-error"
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
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="font-body text-[15px] text-[#595959] pt-1">
            New here?{' '}
            <Link
              to="/register"
              className="inline-flex items-center min-h-[44px] font-bold text-[#121212] hover:text-[#0055ff] underline transition-colors"
            >
              Register
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

export default Login;
