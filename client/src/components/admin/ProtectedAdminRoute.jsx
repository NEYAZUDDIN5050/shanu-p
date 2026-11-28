import { Navigate } from 'react-router-dom';
import { isTokenValid, clearToken } from '../../lib/adminApi';

export default function ProtectedAdminRoute({ children }) {
  if (!isTokenValid()) {
    clearToken();
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}