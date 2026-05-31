import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';

/**
 * Guards routes to specific roles.
 * Props:
 *  - roles {string[]}  e.g. ['admin'] or ['manager', 'admin']
 *
 * If the current user's role is NOT in the allowed list, redirect to /dashboard.
 */
const RoleGuard = ({ roles = [] }) => {
  const user = useSelector(selectCurrentUser);

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default RoleGuard;
