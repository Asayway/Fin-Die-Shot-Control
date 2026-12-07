import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('[ErrorBoundary Guard] Caught component error:', error?.message || error, errorInfo);
  }

  public render() {
    const state = (this as any).state as State;
    const props = (this as any).props as Props;

    if (state.hasError) {
      let lang = 'TH';
      try {
        lang = localStorage.getItem('findie_app_language') || 'TH';
      } catch {
        lang = 'TH';
      }
      const isTH = lang === 'TH';
      const isKO = lang === 'KO';
      const defaultTitle = isTH
        ? 'เกิดข้อผิดพลาดในการแสดงผลคอมโพเนนต์ (Component Error)'
        : isKO
        ? '컴포넌트 렌더링 오류가 발생했습니다'
        : 'Component Rendering Error';
      const desc = isTH
        ? 'ระบบตรวจพบข้อผิดพลาดขณะเรนเดอร์คอมโพเนนต์นี้ คุณสามารถกดปุ่มรีเฟรชเพื่อโหลดข้อมูลและสถานะใหม่อีกครั้ง'
        : isKO
        ? '컴포넌트를 렌더링하는 중 오류가 발생했습니다. 새로 고침 버튼을 눌러 애플리케이션을 다시 로드하세요.'
        : 'An error occurred while rendering this component. Please reload the application to restore data and state.';
      const reloadLabel = isTH
        ? 'รีเฟรชระบบใหม่ (Reload Application)'
        : isKO
        ? '시스템 새로고침 (Reload Application)'
        : 'Reload Application';

      return (
        <div className="bg-slate-900 border border-rose-500/50 rounded-xl p-6 text-center space-y-4 my-6 shadow-2xl">
          <div className="w-12 h-12 bg-rose-950/80 border border-rose-500 rounded-full flex items-center justify-center mx-auto text-rose-400">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-mono uppercase tracking-wide">
              {props.fallbackTitle || defaultTitle}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto font-sans">
              {desc}
            </p>
            {state.error && (
              <div className="mt-3 p-2.5 bg-black/60 border border-slate-800 rounded text-xs font-mono text-rose-300 max-w-lg mx-auto overflow-x-auto text-left">
                {state.error.message}
              </div>
            )}
          </div>
          <button
            onClick={() => {
              (this as any).setState({ hasError: false, error: undefined });
              window.location.reload();
            }}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 mx-auto transition-all shadow-lg cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{reloadLabel}</span>
          </button>
        </div>
      );
    }

    return props.children;
  }
}
