'use client';
import { useEffect, useState } from 'react';
import { rankFor } from '@/engine/deltav/curriculum';
import { tr } from '@/engine/i18n';
import { checkOAuthRedirect, isGoogleAuthConfigured, startGoogleOAuth } from '@/platform/deltavAuth';
import { useDeltaV } from '@/state/deltavStore';
import { useApp } from '@/state/store';
import Guides from './Guides';
import Home from './Home';
import Missions from './Missions';
import WaterPumpProject from './WaterPumpProject';
import Workspace from './Workspace';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

export default function DeltaVApp() {
  const { page, points, user, notice, setPage, setUser, setNotice, openFreeLab } = useDeltaV();
  const { lang } = useApp();
  const t = tr(lang);
  const rank = rankFor(points);
  const [installEv, setInstallEv] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    void checkOAuthRedirect().then((u) => { if (u) setUser(u); });
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEv(e as BeforeInstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, [setUser]);

  const handleInstall = async () => {
    if (installEv) {
      await installEv.prompt();
      setInstallEv(null);
    } else {
      setNotice('To install GridLab as a PWA, use your browser’s "Install App" / "Add to Home Screen" menu.');
    }
  };

  const handleSignIn = () => {
    if (user) {
      setUser(null);
      return;
    }
    const res = startGoogleOAuth();
    if (!res.ok) setNotice(res.message);
  };

  return (
    <div className="dv-shell">
      <header className="dv-nav">
        <div className="dv-nav-left">
          <span className="dv-logo" aria-hidden="true">GL</span>
          <div>
            <b>GridLab</b>
            <small>{t.dvTagline}</small>
          </div>
        </div>

        <nav className="dv-nav-center" aria-label="GridLab navigation">
          <button aria-current={page === 'home' ? 'page' : undefined} onClick={() => setPage('home')}>{t.dvHome}</button>
          <button aria-current={page === 'missions' ? 'page' : undefined} onClick={() => setPage('missions')}>{t.dvMissions}</button>
          <button aria-current={page === 'workspace' ? 'page' : undefined} onClick={() => openFreeLab()}>{t.dvFreeLab}</button>
          <button aria-current={page === 'iot' ? 'page' : undefined} onClick={() => setPage('iot')}>{t.dvIotProjects}</button>
          <button aria-current={page === 'guides' ? 'page' : undefined} onClick={() => setPage('guides')}>{t.dvGuides}</button>
          <button onClick={() => void handleInstall()}>{t.dvInstall}</button>
        </nav>

        <div className="dv-nav-right">
          <span className="dv-rank-badge">{rank.current.name} · {points} pts</span>
          <button className="pri" onClick={handleSignIn} title={isGoogleAuthConfigured() ? 'Google OAuth' : 'Requires Supabase Google OAuth config'}>
            {user ? `Sign out (${user.name})` : 'Sign in with Google'}
          </button>
        </div>
      </header>

      <div className="dv-disclaimer-bar">
        Devices model typical datasheet values for learning only — not for real installation design, protection settings, or commissioning.
      </div>

      {notice && (
        <div className="dv-notice" role="status">
          <span>{notice}</span>
          <button className="lnk" onClick={() => setNotice('')}>Dismiss</button>
        </div>
      )}

      <div className="dv-body">
        {page === 'home' && <Home />}
        {page === 'missions' && <Missions />}
        {page === 'workspace' && <Workspace />}
        {page === 'iot' && <WaterPumpProject />}
        {page === 'guides' && <Guides />}
      </div>
    </div>
  );
}
