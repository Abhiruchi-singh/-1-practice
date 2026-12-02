import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getAuthItem } from '../../utils/authSessionStorage.js';

/**
 * ProtectedRoute component
 * Redirects to /login if there's no accessToken in session storage (tab-scoped)
 */
const ProtectedRoute = () => {
  const isAuthenticated = !!getAuthItem('accessToken');

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

/**
 * PublicRoute component
 * Redirects to dashboard if user is already logged in
 */
export const PublicRoute = () => {
  const isAuthenticated = !!getAuthItem('accessToken');

  if (isAuthenticated) {
    return <Navigate to="/dashboard/dashboard-view-2" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
