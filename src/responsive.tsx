import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  buildResponsiveSchema,
  resolveViewportMode,
  type ResponsiveLayoutSchema,
  type ViewportMode,
} from '../shared/types';

export type LayoutPreference = 'auto' | ViewportMode;

interface ResponsiveContextValue {
  layout: ResponsiveLayoutSchema;
  detectedMode: ViewportMode;
  override: LayoutPreference;
  setOverride: (next: LayoutPreference) => void;
}

const ResponsiveContext = createContext<ResponsiveContextValue | null>(null);

function getWindowWidth(): number {
  return typeof window !== 'undefined' ? window.innerWidth : 1280;
}

export function ResponsiveProvider({ children }: { children: ReactNode }) {
  const [width, setWidth] = useState<number>(getWindowWidth);
  const [override, setOverride] = useState<LayoutPreference>('auto');

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const value = useMemo<ResponsiveContextValue>(() => {
    const detectedMode = resolveViewportMode(width);
    const layout = buildResponsiveSchema(width, override);
    return { layout, detectedMode, override, setOverride };
  }, [width, override]);

  return (
    <ResponsiveContext.Provider value={value}>
      {children}
    </ResponsiveContext.Provider>
  );
}

export function useResponsive(): ResponsiveContextValue {
  const ctx = useContext(ResponsiveContext);
  if (!ctx) {
    throw new Error('useResponsive must be used within a ResponsiveProvider');
  }
  return ctx;
}
