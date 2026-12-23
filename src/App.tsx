import React, { useState } from 'react';
import { HostelProvider, useHostel } from './context/HostelContext';
import { PublicSite } from './components/public/PublicSite';
import { AuthViews } from './components/public/AuthViews';
import { UnionLeaderDashboard } from './components/dashboards/UnionLeaderDashboard';
import { WardenDashboard } from './components/dashboards/WardenDashboard';
import { StudentDashboard } from './components/dashboards/StudentDashboard';
import { GeminiAssistantDrawer } from './components/common/GeminiAssistantDrawer';
import { ToastBanner } from './components/common/BrandPrimitives';
import { PublicPage } from './types/hostel';

function Hostel360App() {
  const { currentUser } = useHostel();
  const [publicPage, setPublicPage] = useState<PublicPage>('home');
  const [preselectedHostelId, setPreselectedHostelId] = useState<string | undefined>(undefined);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handlePublicNavigate = (page: PublicPage, hostelId?: string) => {
    setPreselectedHostelId(hostelId);
    setPublicPage(page);
  };

  let content: React.ReactNode;

  if (currentUser) {
    if (currentUser.role === 'union_leader') {
      content = <UnionLeaderDashboard onOpenAssistant={() => setAssistantOpen(true)} onToast={showToast} />;
    } else if (currentUser.role === 'warden') {
      content = <WardenDashboard onOpenAssistant={() => setAssistantOpen(true)} onToast={showToast} />;
    } else {
      content = <StudentDashboard onOpenAssistant={() => setAssistantOpen(true)} onToast={showToast} />;
    }
  } else if (publicPage === 'login' || publicPage === 'register' || publicPage === 'forgot-password') {
    content = (
      <AuthViews
        mode={publicPage}
        preselectedHostelId={preselectedHostelId}
        onNavigate={handlePublicNavigate}
        onToast={showToast}
      />
    );
  } else {
    content = (
      <PublicSite
        page={publicPage}
        onNavigate={handlePublicNavigate}
        onOpenAssistant={() => setAssistantOpen(true)}
        onToast={showToast}
      />
    );
  }

  return (
    <>
      {content}
      <GeminiAssistantDrawer open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

export default function App() {
  return (
    <HostelProvider>
      <Hostel360App />
    </HostelProvider>
  );
}
