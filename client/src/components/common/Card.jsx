/**
 * Shared Card surface matching design-reference/*.html (radius 24px, 1.5px border on light, night fill on dark).
 */
export function Card({
  children,
  tone = 'light', // 'light' | 'dark'
  padding = 'md', // 'none' | 'sm' | 'md' | 'lg'
  as = 'div',
  className = '',
  ...props
}) {
  const Component = as;
  const surfaceClass =
    tone === 'dark'
      ? 'bg-[#0E0E10] text-white border-0'
      : 'bg-white text-[#121212] border-[1.5px] border-[#dcdcdc]';

  const paddingClasses = {
    none: 'p-0',
    sm: 'p-4 sm:p-5',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <Component
      className={`rounded-[24px] ${surfaceClass} ${paddingClasses[padding] || paddingClasses.md} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}

export default Card;
