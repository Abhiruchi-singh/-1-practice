import { Navigate, Outlet } from 'react-router-dom';
import { getInfluencerToken } from '../utils/influencerSessionStorage.js';

/**
 * Guard for influencer-only routes.
 * If no influencer token → redirect to /influencer/login.
 */
export const InfluencerProtectedRoute = () => {
  const isAuthenticated = !!getInfluencerToken();
  if (!isAuthenticated) {
    return <Navigate to="/influencer/login" replace />;
  }
  return <Outlet />;
};

/**
 * Guard for public influencer routes (login page).
 * If already authenticated → redirect to /influencer/dashboard.
 */
export const InfluencerPublicRoute = () => {
  const isAuthenticated = !!getInfluencerToken();
  if (isAuthenticated) {
    return <Navigate to="/influencer/dashboard" replace />;
  }
  return <Outlet />;
};

export default InfluencerProtectedRoute;
