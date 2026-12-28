import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Logo } from './Logo';

export function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="w-full bg-[#f9f9f9] border-t border-[#e5e5e5] mt-auto">
      <div className="flex flex-col md:flex-row justify-between items-center w-full px-4 sm:px-8 py-6 max-w-[1440px] mx-auto gap-4">
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] text-[#121212] hover:text-[#0055ff] transition-colors"
        >
          <Logo size={22} wordmarkClassName="text-[18px]" />
        </Link>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap justify-center gap-6 font-label-mono text-xs text-[#595959]"
        >
          <Link
            to="/"
            className="inline-flex items-center min-h-[44px] hover:text-[#0055ff] transition-colors"
          >
            Home
          </Link>
          {!isAuthenticated && (
            <>
              <Link
                to="/login"
                className="inline-flex items-center min-h-[44px] hover:text-[#0055ff] transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center min-h-[44px] hover:text-[#0055ff] transition-colors"
              >
                Register
              </Link>
            </>
          )}
        </nav>

        <div className="font-label-mono text-xs text-[#595959]">
          © {new Date().getFullYear()} talentmatch
        </div>
      </div>
    </footer>
  );
}

export default Footer;
