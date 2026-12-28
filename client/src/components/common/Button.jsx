import { Link } from 'react-router-dom';

/**
 * Shared pill Button matching design-reference/*.html (radius 40px, min-height 44px).
 * Supports rendering as a <button> or a React Router <Link> (when `to` is passed).
 * Blue #0055FF is used for primary actions on dark surfaces or explicit accent CTAs.
 */
export function Button({
  children,
  variant = 'primary', // 'primary' | 'outline' | 'accent' | 'danger' | 'ghost'
  tone = 'light', // 'light' | 'dark'
  size = 'md', // 'md' | 'lg'
  to = null,
  href = null,
  type = 'button',
  className = '',
  disabled = false,
  ...props
}) {
  const isDark = tone === 'dark';

  const sizeClass =
    size === 'lg'
      ? 'min-h-[52px] px-7 text-[16px]'
      : 'min-h-[44px] px-5 text-[14px]';

  const variantClasses = {
    primary: isDark
      ? 'bg-[#0055FF] text-white border-[1.5px] border-[#0055FF] hover:bg-[#0046D6] hover:border-[#0046D6]'
      : 'bg-[#121212] text-white border-[1.5px] border-[#121212] hover:bg-[#0055FF] hover:border-[#0055FF]',
    outline: isDark
      ? 'bg-transparent text-white border-[1.5px] border-white hover:bg-white hover:text-[#121212]'
      : 'bg-white text-[#121212] border-[1.5px] border-[#121212] hover:bg-[#f3f3f3]',
    accent:
      'bg-[#0055FF] text-white border-[1.5px] border-[#0055FF] hover:bg-[#0046D6] hover:border-[#0046D6]',
    danger:
      'bg-[#BA1A1A] text-white border-[1.5px] border-[#BA1A1A] hover:bg-[#93000A] hover:border-[#93000A]',
    ghost: isDark
      ? 'bg-transparent text-white border-[1.5px] border-transparent hover:bg-white/10'
      : 'bg-transparent text-[#121212] border-[1.5px] border-transparent hover:bg-[#eeeeee]',
  };

  const baseClass = `inline-flex items-center justify-center gap-2 rounded-[40px] font-display font-semibold leading-none whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${variantClasses[variant] || variantClasses.primary} ${className}`;

  if (to && !disabled) {
    return (
      <Link to={to} className={baseClass} {...props}>
        {children}
      </Link>
    );
  }

  if (href && !disabled) {
    return (
      <a href={href} className={baseClass} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={baseClass}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
