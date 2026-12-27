import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from './LoadingScreen';
export default function ProtectedRoute() { const { user, booting } = useAuth(); const location = useLocation(); if (booting) return <LoadingScreen/>; return user ? <Outlet/> : <Navigate to="/login" replace state={{ from: location.pathname }}/>; }
