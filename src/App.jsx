import React, { lazy, Suspense } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import MemberLogin from './components/MemberLogin';
import AdminLogin from './components/AdminLogin';
import InductionLetter from './components/InductionLetter';
import MemberDashboard from './components/MemberDashboard';
import AdminDashboard from './components/AdminDashboard';
import './private.css';

const Experience = lazy(() => import.meta.env.VITE_LEGACY_PORTAL === 'true'
  ? import('./components/PortalHero')
  : import('./tower/GothamTowerExperience'));

export default function App() {
  const { currentScreen, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b0b] flex flex-col items-center justify-center space-y-4">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-black border border-white/20 p-1 flex items-center justify-center shadow-2xl animate-pulse">
          <img
            src="/images/gc-logo.png"
            alt="Gotham Collage"
            className="w-full h-full object-contain"
            onError={(e) => { e.currentTarget.src = '/images/gc log.jpeg'; }}
          />
        </div>
        <div className="text-xs font-mono tracking-[0.25em] uppercase text-[#8a8a88]">
          GOTHAM COLLAGE
        </div>
      </div>
    );
  }

  if (currentScreen === 'welcome') {
    return <Suspense fallback={<div role="status" className="p-6">Gotham Collage</div>}><Experience /></Suspense>;
  }

  return (
    <div className="gc-private min-h-screen bg-[#0b0b0b] text-[#e8e8e6] flex flex-col relative selection:bg-white selection:text-black">
      {/* Background Grid Pattern */}
      <div className="fixed inset-0 bg-grid-pattern opacity-40 pointer-events-none -z-10" />

      {/* Main Navigation Bar for Portal Screens */}
      <Navbar />

      {/* Main View Router */}
      <main className="flex-1 flex flex-col">
        {currentScreen === 'member_login' && <MemberLogin />}
        {currentScreen === 'admin_login' && <AdminLogin />}
        {currentScreen === 'induction' && <InductionLetter />}
        {currentScreen === 'member_profile' && <MemberDashboard />}
        {currentScreen === 'admin_dashboard' && <AdminDashboard />}
      </main>
    </div>
  );
}
