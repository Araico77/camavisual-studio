import { Suspense, lazy, useMemo } from 'react';
import { MainWorkspace } from './pages/MainWorkspace';
import { assetUrl } from './utils/assetUrl';
import { ALL_PANEL_IDS } from './data/workspaces';
import type { DockPanelId } from './types/layout';

const StageOutputPage = lazy(() =>
  import('./pages/StageOutputPage').then((m) => ({ default: m.StageOutputPage })),
);
const AudienceCamPage = lazy(() =>
  import('./pages/AudienceCamPage').then((m) => ({ default: m.AudienceCamPage })),
);
const DetachedPanelPage = lazy(() =>
  import('./pages/DetachedPanelPage').then((m) => ({ default: m.DetachedPanelPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="ds-shell-bg flex h-screen w-screen flex-col items-center justify-center gap-3 text-[#F4F1EC]"
    >
      <img
        src={assetUrl('icons/icon-master.svg')}
        alt="Wow! Studio"
        className="h-14 w-14 rounded-[4px] border border-[#FF2A1A]/50"
      />
      <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#A9A5A0]">
        CARGANDO · WOW! STUDIO
      </div>
    </div>
  );
}

export function App() {
  const route = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('stage') === '1') {
      return { kind: 'stage' as const };
    }
    const camCode = params.get('cam');
    if (camCode && camCode.trim().length > 0) {
      return { kind: 'cam' as const, code: camCode.trim() };
    }
    const panelParam = params.get('panel') as DockPanelId | null;
    if (panelParam && ALL_PANEL_IDS.includes(panelParam)) {
      return { kind: 'panel' as const, panelId: panelParam };
    }
    return { kind: 'workspace' as const };
  }, []);

  if (route.kind === 'stage') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <StageOutputPage />
      </Suspense>
    );
  }

  if (route.kind === 'cam') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AudienceCamPage sessionCode={route.code} />
      </Suspense>
    );
  }

  if (route.kind === 'panel') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <DetachedPanelPage panelId={route.panelId} />
      </Suspense>
    );
  }

  return <MainWorkspace />;
}

export default App;
