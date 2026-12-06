import React, { useEffect, useState, useRef } from 'react';
import {
  Download,
  ArrowRight,
  Calendar,
  HardDrive,
  Clock,
  EyeOff,
  Loader2,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  UpdateInfo,
  downloadUpdateBinary,
  applyUpdateAndRestart,
  DownloadProgress,
} from '../../services/updateService';
import { useTranslation } from '../../i18n';
import { Badge, Button, Card, Modal, ProgressBar, SectionHeader } from '../ui';

export interface UpdateNotificationModalProps {
  isOpen: boolean;
  updateInfo: UpdateInfo | null;
  onClose: () => void;
  onDownload: () => void;
  onSkipVersion: () => void;
  zIndexClassName?: string;
}

export const UpdateNotificationModal: React.FC<UpdateNotificationModalProps> = ({
  isOpen,
  updateInfo,
  onClose,
  onDownload,
  onSkipVersion,
  zIndexClassName,
}) => {
  const { t, language } = useTranslation();

  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadedBytes, setDownloadedBytes] = useState<Uint8Array | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDownloadState('idle');
      setProgress(null);
      setErrorMessage(null);
      setDownloadedBytes(null);
    } else if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, [isOpen, updateInfo?.latestVersion]);

  if (!isOpen || !updateInfo) return null;

  const handleClose = () => {
    if (downloadState === 'downloading' && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    onClose();
  };

  const handleStartDownload = async () => {
    if (!updateInfo.downloadUrl || !updateInfo.downloadUrl.toLowerCase().endsWith('.exe')) {
      onDownload();
      return;
    }

    setDownloadState('downloading');
    setErrorMessage(null);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const bytes = await downloadUpdateBinary(
        updateInfo.downloadUrl,
        (p) => setProgress(p),
        controller.signal
      );
      setDownloadedBytes(bytes);
      setDownloadState('completed');
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setDownloadState('idle');
        setProgress(null);
        return;
      }
      setDownloadState('error');
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
  };

  const handleApplyRestart = async () => {
    if (downloadedBytes) {
      await applyUpdateAndRestart(downloadedBytes);
    } else {
      onDownload();
    }
  };

  const formattedDate = updateInfo.publishedAt
    ? new Date(updateInfo.publishedAt).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  const footerContent =
    downloadState === 'downloading' ? (
      <div className="w-full space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-semantic-heal font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>{t('updates.downloadingVersion', { version: updateInfo.latestVersion })}</span>
          </span>
          <span className="font-mono text-[11px] text-muted">
            {progress
              ? `${progress.transferredFormatted} (${progress.percentage}%)`
              : t('updates.preparingDownload')}
            {progress?.speedFormatted ? ` • ${progress.speedFormatted}` : ''}
          </span>
        </div>
        <ProgressBar
          current={progress ? Math.max(4, progress.percentage) : 8}
          max={100}
          variant="accent"
          size="md"
          showLabel={false}
        />
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              if (abortControllerRef.current) {
                abortControllerRef.current.abort();
              }
              setDownloadState('idle');
            }}
          >
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    ) : downloadState === 'completed' ? (
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-semantic-heal">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t('updates.downloadCompleted')}</span>
        </div>
        <Button
          variant="success"
          size="sm"
          onClick={handleApplyRestart}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {t('updates.restartAndUpdate')}
        </Button>
      </div>
    ) : (
      <div className="w-full space-y-3">
        {downloadState === 'error' && (
          <Card
            variant="surface"
            className="p-3 border-semantic-damage/40 bg-semantic-damage/10 text-xs text-semantic-damage flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold m-0">{t('updates.directDownloadFailed')}</p>
              {errorMessage && <p className="text-[11px] text-secondary m-0 mt-0.5">{errorMessage}</p>}
            </div>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onSkipVersion}
            icon={<EyeOff className="w-3.5 h-3.5" />}
          >
            {t('updates.btnSkip')}
          </Button>

          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleClose}
              icon={<Clock className="w-3.5 h-3.5" />}
            >
              {t('updates.btnLater')}
            </Button>

            {downloadState === 'error' && (
              <Button
                variant="outline"
                size="sm"
                onClick={onDownload}
                icon={<ExternalLink className="w-3.5 h-3.5" />}
              >
                {t('updates.openInBrowser')}
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleStartDownload}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              {downloadState === 'error' ? t('updates.retryDownload') : t('updates.btnDownload')}
            </Button>
          </div>
        </div>
      </div>
    );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="md"
      title={t('updates.availableTitle')}
      icon={<Download className="w-4 h-4" />}
      footer={footerContent}
      zIndexClassName={zIndexClassName}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="neutral" size="md" className="font-mono">
              {`v${updateInfo.currentVersion}`}
            </Badge>
            <ArrowRight className="w-3.5 h-3.5 text-semantic-heal shrink-0" />
            <Badge variant="heal" size="md" className="font-mono">
              {`v${updateInfo.latestVersion}`}
            </Badge>
            {updateInfo.releaseName && updateInfo.releaseName !== `v${updateInfo.latestVersion}` && (
              <span className="text-xs text-muted truncate max-w-xs">
                ({updateInfo.releaseName})
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-muted">
            {formattedDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formattedDate}</span>
              </span>
            )}
            {updateInfo.assetSizeMb && (
              <span className="inline-flex items-center gap-1.5 font-mono">
                <HardDrive className="w-3.5 h-3.5" />
                <span>{updateInfo.assetSizeMb}</span>
              </span>
            )}
          </div>
        </div>

        <div>
          <SectionHeader title={t('updates.releaseNotes')} className="mb-2" />
          <Card
            variant="subtle"
            className="p-3.5 text-xs text-secondary leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto select-text"
          >
            {updateInfo.releaseNotes ? (
              updateInfo.releaseNotes
            ) : (
              <span className="text-muted italic">{t('updates.noReleaseNotes')}</span>
            )}
          </Card>
        </div>
      </div>
    </Modal>
  );
};
