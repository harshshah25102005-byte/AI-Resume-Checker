import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './Layout';
import { Spinner } from './ui';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import ResumeDetail from './pages/ResumeDetail';
import Compare from './pages/Compare';
import Versions from './pages/Versions';
import History from './pages/History';
import Insights from './pages/Insights';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Layout><Outlet /></Layout> : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Auth mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/" /> : <Auth mode="register" />} />
      <Route element={<Protected />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/resumes/:id" element={<ResumeDetail />} />
        <Route path="/resumes/:id/compare" element={<Compare />} />
        <Route path="/versions" element={<Versions />} />
        <Route path="/history" element={<History />} />
        <Route path="/insights" element={<Insights />} />
      </Route>
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
