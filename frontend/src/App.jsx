import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import AppShell from './layouts/AppShell';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import NotesPage from './pages/NotesPage';
import NoteEditorPage from './pages/NoteEditorPage';
import JournalPage from './pages/JournalPage';
import PlansPage from './pages/PlansPage';
import CalendarPage from './pages/CalendarPage';
import SettingsPage from './pages/SettingsPage';
export default function App(){return <Routes><Route element={<PublicRoute/>}><Route path="/login" element={<LoginPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/><Route path="/reset-password" element={<ResetPasswordPage/>}/></Route><Route element={<ProtectedRoute/>}><Route path="/app" element={<AppShell/>}><Route index element={<DashboardPage/>}/><Route path="notes" element={<NotesPage/>}/><Route path="notes/new" element={<NoteEditorPage/>}/><Route path="notes/:id/edit" element={<NoteEditorPage/>}/><Route path="journal" element={<JournalPage/>}/><Route path="plans" element={<PlansPage/>}/><Route path="calendar" element={<CalendarPage/>}/><Route path="settings" element={<SettingsPage/>}/></Route></Route><Route path="/" element={<Navigate to="/app" replace/>}/><Route path="*" element={<Navigate to="/app" replace/>}/></Routes>}
