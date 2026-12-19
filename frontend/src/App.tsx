import { useEffect, useState } from 'react';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function App() {
  const [onAdmin, setOnAdmin] = useState(() => isAdminPath(window.location.pathname));

  useEffect(() => {
    const handlePop = () => setOnAdmin(isAdminPath(window.location.pathname));
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const navigate = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setOnAdmin(isAdminPath(path));
    window.scrollTo(0, 0);
  };

  if (onAdmin) {
    return <AdminPage onBackToStore={() => navigate('/')} />;
  }

  return <HomePage onNavigateAdmin={() => navigate('/admin')} />;
}

export default App;
