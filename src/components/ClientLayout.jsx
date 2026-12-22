import { Outlet } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

export default function ClientLayout() {
  return (
    <div className="client-shell">
      <Header />
      <main className="client-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
