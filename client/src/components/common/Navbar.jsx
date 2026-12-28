import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { getRoleDashboard } from '../../utils/roles';
import { notificationService } from '../../services/notificationService';
import { Logo } from './Logo';

const BellIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const MenuIcon = ({ open }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    {open ? (
      <>
        <path d="M6 6l12 12" />
        <path d="M18 6L6 18" />
      </>
    ) : (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
      </>
    )}
  </svg>
);

export function Navbar() {
  const { isAuthenticated, user, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const bellContainerRef = useRef(null);
  const hamburgerBtnRef = useRef(null);
  const drawerRef = useRef(null);
  const wasMenuOpenRef = useRef(false);

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationService.getNotifications,
    enabled: isAuthenticated,
  });

  const unreadCount = notificationsData?.unreadCount || 0;
  const notificationsList = (notificationsData?.notifications || []).slice(0, 10);

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationService.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (wasMenuOpenRef.current && !mobileMenuOpen) {
      hamburgerBtnRef.current?.focus();
    }
    wasMenuOpenRef.current = mobileMenuOpen;

    if (mobileMenuOpen && drawerRef.current) {
      const firstFocusable = drawerRef.current.querySelector(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (e) => {
      if (bellContainerRef.current && !bellContainerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = (item) => {
    if (!item.isRead) {
      markReadMutation.mutate(item._id);
    }
    setDropdownOpen(false);

    if (item.type === 'recruiter_approved' || item.type === 'recruiter_rejected') {
      navigate('/recruiter/dashboard');
      return;
    }

    if (role === 'student') {
      if (
        (item.type === 'application_shortlisted' || item.type === 'application_accepted') &&
        item.applicationId
      ) {
        navigate(`/chat/${item.applicationId}`);
      } else {
        navigate('/student/applications');
      }
      return;
    }

    if (role === 'recruiter') {
      if (item.openingId) {
        navigate(`/recruiter/openings/${item.openingId}/candidates`);
      } else {
        navigate('/recruiter/dashboard');
      }
      return;
    }

    if (role === 'admin') {
      navigate('/admin/dashboard');
    }
  };

  const formatNotificationTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const navLinks =
    role === 'student'
      ? [
          { to: '/student/dashboard', label: 'Explore' },
          { to: '/student/applications', label: 'Applications' },
          { to: '/chat', label: 'Messages' },
          { to: '/student/profile', label: 'Profile' },
        ]
      : role === 'recruiter'
      ? [
          { to: '/recruiter/dashboard', label: 'Dashboard' },
          { to: '/recruiter/openings/new', label: 'Post job' },
          { to: '/chat', label: 'Messages' },
        ]
      : role === 'admin'
      ? [{ to: '/admin/dashboard', label: 'Dashboard' }]
      : [];

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center min-h-[44px] text-[15px] whitespace-nowrap transition-colors ${
      isActive
        ? 'text-white font-semibold border-b-2 border-white'
        : 'text-[#d4d4d8] hover:text-white border-b-2 border-transparent'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center min-h-[44px] px-4 rounded-full text-[15px] font-medium transition-colors ${
      isActive
        ? 'bg-[#0055ff] text-white font-semibold'
        : 'text-[#d4d4d8] hover:text-white hover:bg-[#1e1e22]'
    }`;

  const pillNavLinkClass = ({ isActive }) =>
    `inline-flex items-center justify-center min-h-[44px] px-2.5 text-[12px] sm:text-[14px] font-medium whitespace-nowrap rounded-full transition-colors ${
      isActive
        ? 'bg-white text-[#121212] font-semibold'
        : 'text-[#d4d4d8] hover:text-white'
    }`;

  const initial = (user?.name || user?.email || role || 'U')[0].toUpperCase();

  return (
    <>
      <header className="w-full top-0 bg-[#0e0e10] text-white sticky z-50">
        <div className="flex justify-between items-center w-full px-4 sm:px-8 min-h-[68px] max-w-[1440px] mx-auto gap-4">
          {/* Left: Brand + Desktop Links */}
          <div className="flex items-center gap-6 lg:gap-8 min-w-0">
            <Link
              to={isAuthenticated ? getRoleDashboard(role) : '/'}
              className="inline-flex items-center min-h-[44px] text-white hover:text-[#5b97ff] transition-colors shrink-0"
              aria-label="Talent Match home"
            >
              <Logo size={26} wordmarkClassName="text-[21px]" />
            </Link>

            {isAuthenticated && (
              <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
                {navLinks.map((item) => (
                  <NavLink key={item.to} to={item.to} className={navLinkClass}>
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <>
                {/* Notification Bell */}
                <div className="relative" ref={bellContainerRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-expanded={dropdownOpen}
                    aria-haspopup="true"
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className="relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full text-white hover:bg-[#1e1e22] transition-colors cursor-pointer"
                  >
                    <BellIcon />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 bg-[#0055ff] text-white text-[10px] font-label-mono font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center border-2 border-[#0e0e10]">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {dropdownOpen && (
                    <div
                      role="menu"
                      aria-label="Notifications"
                      className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-white text-[#121212] border-[1.5px] border-[#dcdcdc] rounded-[24px] shadow-2xl z-50 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e5e5e5]">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display-xl text-[15px] font-bold text-[#121212]">
                            Notifications
                          </h3>
                          {unreadCount > 0 && (
                            <span className="font-label-mono text-[11px] bg-[#121212] text-white px-2 py-0.5 rounded-full">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => markAllReadMutation.mutate()}
                          disabled={unreadCount === 0 || markAllReadMutation.isPending}
                          className="inline-flex items-center min-h-[44px] px-2 font-label-mono text-xs text-[#0041c9] hover:text-[#121212] disabled:opacity-40 disabled:pointer-events-none underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-[#e5e5e5]">
                        {notificationsList.length === 0 ? (
                          <div className="p-6 text-center text-[#595959] font-body-md text-sm">
                            No notifications yet.
                          </div>
                        ) : (
                          notificationsList.map((item) => (
                            <button
                              key={item._id}
                              type="button"
                              role="menuitem"
                              onClick={() => handleNotificationClick(item)}
                              className={`w-full text-left px-5 py-3.5 hover:bg-[#f3f3f3] transition-colors cursor-pointer flex items-start gap-3 ${
                                !item.isRead ? 'bg-[#f9f9f9]' : 'bg-white'
                              }`}
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                  !item.isRead ? 'bg-[#0055ff]' : 'bg-transparent'
                                }`}
                                aria-hidden="true"
                              />
                              <div className="flex-grow min-w-0">
                                <p
                                  className={`font-body-md text-[14px] leading-snug line-clamp-2 ${
                                    !item.isRead ? 'text-[#121212] font-semibold' : 'text-[#595959]'
                                  }`}
                                >
                                  {item.message}
                                </p>
                                <span className="font-label-mono text-[11px] text-[#595959] mt-1 block">
                                  {formatNotificationTime(item.createdAt)}
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Avatar badge + Name (Desktop lg+) */}
                <div className="hidden lg:flex items-center gap-2.5 pl-1">
                  <span
                    className="w-8 h-8 rounded-full bg-white text-[#121212] flex items-center justify-center font-label-mono text-xs font-bold shrink-0"
                    aria-hidden="true"
                  >
                    {initial}
                  </span>
                  <span className="hidden xl:inline text-[14px] text-[#d4d4d8] max-w-[140px] truncate">
                    {user?.name || user?.email}
                  </span>
                </div>

                {/* Sign Out (Desktop md+) */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden md:inline-flex tm-pill-btn border-[1.5px] border-white/60 text-white hover:border-white hover:bg-white hover:text-[#121212] px-4 text-[14px]"
                >
                  Sign out
                </button>

                {/* Mobile Hamburger Drawer Toggle (< md) */}
                <button
                  ref={hamburgerBtnRef}
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-nav-drawer"
                  aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full border border-white/30 text-white hover:bg-[#1e1e22] transition-colors cursor-pointer shrink-0"
                >
                  <MenuIcon open={mobileMenuOpen} />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 sm:gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center min-h-[44px] px-2 text-[15px] text-white hover:text-[#5b97ff] transition-colors whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="tm-pill-btn bg-[#0055ff] text-white hover:bg-[#0046d6] px-5 text-[15px] whitespace-nowrap"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Slide-Over Drawer (< md) */}
        {isAuthenticated && mobileMenuOpen && (
          <div className="md:hidden">
            <div
              className="fixed inset-0 bg-black/60 z-40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />

            <div
              id="mobile-nav-drawer"
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation Menu"
              className="fixed top-0 right-0 h-full w-[288px] max-w-[85vw] bg-[#0e0e10] text-white shadow-2xl z-50 flex flex-col justify-between overflow-y-auto"
            >
              <div className="flex flex-col">
                <div className="flex items-center justify-between px-5 py-4 border-b border-[#26262b]">
                  <Logo size={24} wordmarkClassName="text-[19px]" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full text-white hover:bg-[#1e1e22] transition-colors cursor-pointer"
                  >
                    <MenuIcon open={true} />
                  </button>
                </div>

                {/* User Summary */}
                <div className="px-5 py-4 border-b border-[#26262b] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white text-[#121212] flex items-center justify-center font-label-mono font-bold text-sm shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0 flex-grow">
                    <p className="font-display-xl font-bold text-[15px] text-white truncate">
                      {user?.name || 'Signed In User'}
                    </p>
                    <p className="font-label-mono text-xs text-[#aaaaaa] truncate capitalize">
                      {role} · {user?.email}
                    </p>
                  </div>
                </div>

                {/* Navigation Links */}
                <nav aria-label="Mobile drawer navigation" className="p-4 flex flex-col gap-1.5">
                  {navLinks.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={mobileNavLinkClass}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>
              </div>

              <div className="p-4 border-t border-[#26262b]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="tm-pill-btn w-full border-[1.5px] border-white text-white hover:bg-white hover:text-[#121212]"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Floating Pill Bottom Navigation (< md, authenticated, hidden while drawer is open) */}
      {isAuthenticated && !mobileMenuOpen && navLinks.length > 1 && (
        <nav
          aria-label="Quick navigation"
          className="md:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 bg-[#0e0e10] text-white rounded-full px-2 py-2 flex items-center justify-around shadow-xl border border-white/10"
        >
          {navLinks.map((item) => (
            <NavLink key={`bottom-${item.to}`} to={item.to} className={pillNavLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}

export default Navbar;
