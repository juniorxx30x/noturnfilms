import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ProfileProvider } from '@/lib/ProfileContext';
import Layout from '@/components/streaming/Layout';
import useIdleLogout from '@/lib/useIdleLogout';
import { isAuthPath } from '@/lib/authReturnTo';
// Add page imports here
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Home from '@/pages/Home';
import Filmes from '@/pages/Filmes';
import SeriesPage from '@/pages/SeriesPage';
import TV from '@/pages/TV';
import Animes from '@/pages/Animes';
import Doramas from '@/pages/Doramas';
import MovieDetail from '@/pages/MovieDetail';
import SeriesDetail from '@/pages/SeriesDetail';
import ChannelDetail from '@/pages/ChannelDetail';
import Watch from '@/pages/Watch';
import MyList from '@/pages/MyList';
import Profiles from '@/pages/Profiles';
import Support from '@/pages/Support';
import Admin from '@/pages/Admin';
import NotFound from '@/pages/NotFound';
import Forbidden from '@/pages/Forbidden';
import ServerError from '@/pages/ServerError';
import Landing from '@/pages/Landing';
import Busca from '@/pages/Busca';
import Notificacoes from '@/pages/Notificacoes';
import Assistente from '@/pages/Assistente';
import Mfa from '@/pages/Mfa';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  useIdleLogout();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required' && !isAuthPath(window.location.pathname)) {
      // Redirect to login automatically — but never while already on an auth
      // screen, which would loop (the guard lives in navigateToLogin too).
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route path="/403" element={<Forbidden />} />
      <Route path="/500" element={<ServerError />} />

      <Route element={<ProtectedRoute unauthenticatedElement={<Landing />} />}>
        <Route element={<ProfileProvider><Layout /></ProfileProvider>}>
          <Route path="/" element={<Home />} />
          <Route path="/filmes" element={<Filmes />} />
          <Route path="/series" element={<SeriesPage />} />
          <Route path="/tv" element={<TV />} />
          <Route path="/animes" element={<Animes />} />
          <Route path="/doramas" element={<Doramas />} />
          <Route path="/filme/:id" element={<MovieDetail />} />
          <Route path="/serie/:id" element={<SeriesDetail />} />
          <Route path="/canal/:id" element={<ChannelDetail />} />
          <Route path="/assistir/:type/:id" element={<Watch />} />
          <Route path="/minha-lista" element={<MyList />} />
          <Route path="/perfis" element={<Profiles />} />
          <Route path="/suporte" element={<Support />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/busca" element={<Busca />} />
          <Route path="/notificacoes" element={<Notificacoes />} />
          <Route path="/assistente" element={<Assistente />} />
        </Route>
      </Route>

      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App