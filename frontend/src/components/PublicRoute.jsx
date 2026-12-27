import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from './LoadingScreen';
export default function PublicRoute() { const { user, booting } = useAuth(); if (booting) return <LoadingScreen/>; return user ? <Navigate to="/app" replace/> : <Outlet/>; }
