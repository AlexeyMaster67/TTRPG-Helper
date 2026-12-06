import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { clearActiveCombatDisk } from '../../services/combatDiskStorage';
import { t } from '../../i18n';
import { Badge, Button, Card } from '../ui';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught React Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleResetCombat = async () => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('ttrpg_helper_combat_active');
        localStorage.removeItem('dnd_ait_combat_active');
        localStorage.removeItem('dnd_ait_active_session');
      }
    } catch {
      // Ignore storage errors
    }

    await clearActiveCombatDisk();

    useCombatStore.getState().resetCombat();
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-canvas text-primary p-6 select-none font-sans">
          <Card
            variant="elevated"
            className="w-full max-w-lg border-semantic-damage/40 p-6 flex flex-col gap-4 text-center items-center"
          >
            <div className="w-12 h-12 rounded-full bg-semantic-damage/10 border border-semantic-damage/30 flex items-center justify-center text-semantic-damage">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="space-y-1.5">
              <Badge variant="damage" size="sm" className="font-mono">
                ErrorBoundary
              </Badge>
              <h2 className="font-heading text-base font-semibold text-primary">
                {t('errors.boundaryTitle')}
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                {t('errors.boundaryDesc')}
              </p>
            </div>

            {this.state.error && (
              <div className="w-full text-left bg-canvas p-3 rounded-md border border-semantic-damage/30 max-h-36 overflow-y-auto">
                <span className="font-mono text-[11px] text-semantic-damage break-words leading-relaxed block">
                  {this.state.error.toString() || t('errors.unknownError')}
                </span>
                {this.state.errorInfo?.componentStack && (
                  <pre className="mt-2 pt-2 border-t border-hairline font-mono text-[10px] text-dim whitespace-pre-wrap break-all">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            )}

            <div className="flex items-center gap-2.5 w-full justify-center pt-1">
              <Button
                variant="danger"
                size="sm"
                onClick={this.handleResetCombat}
                icon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                {t('errors.resetSession')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={this.handleReload}
                icon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                {t('errors.reloadApp')}
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
