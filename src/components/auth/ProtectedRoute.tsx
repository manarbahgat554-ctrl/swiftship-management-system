import { Navigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import type { UserRole } from "../../lib/types";

interface Props {
  children: React.ReactNode;
  roles: UserRole[];
}

export function ProtectedRoute({
  children,
  roles,
}: Props) {

  const { currentUser } = useApp();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}