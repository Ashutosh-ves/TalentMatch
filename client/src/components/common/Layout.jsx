import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Navbar from './Navbar';
import Footer from './Footer';

export function Layout({ children }) {
  const { isAuthenticated, role } = useAuth();
  const hasBottomNav = isAuthenticated && role !== 'admin';

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#f9f9f9] text-[#121212] ${
        hasBottomNav ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0' : ''
      }`}
    >
      <Navbar />
      <main className="flex-grow w-full">
        {children ? children : <Outlet />}
      </main>
      <Footer />
    </div>
  );
}

export default Layout;
