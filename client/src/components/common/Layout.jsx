import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Navbar from './Navbar';
import Footer from './Footer';

export function Layout({ children }) {
  const { isAuthenticated, role } = useAuth();
  const hasBottomNav = isAuthenticated && role !== 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#f9f9f9] text-[#121212]">
      <Navbar />
      <main className={`flex-grow w-full ${hasBottomNav ? 'pb-20 md:pb-0' : ''}`}>
        {children ? children : <Outlet />}
      </main>
      <Footer />
    </div>
  );
}

export default Layout;
