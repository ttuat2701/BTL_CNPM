import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ClientLayout from './components/ClientLayout';
import ScrollToTop from './components/ScrollToTop';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<ClientLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
