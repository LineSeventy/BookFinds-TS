import { useAuth } from "./Auth-Context";
import { Navigate, Outlet, useLocation } from "react-router";
import Loading from "../Components/Loading";

export function ProtectedRoute() {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading)
    return <Loading fullScreen={false} message="Checking your session..." />;

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
