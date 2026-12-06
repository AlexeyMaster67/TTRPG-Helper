import React, { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  QrCode,
  Camera,
  Upload,
  Copy,
  Check,
  Download,
  AlertCircle,
  Shield,
  Heart,
  VideoOff,
  UserCheck,
  FileText,
} from 'lucide-react';
import { usePartyStore } from '../../store/partyStore';
import { useTranslation } from '../../i18n';
import { audioService } from '../../services/audioService';
import {
  compressForQr,
  decompressFromQr,
  importCharacterFromTtrpgh,
} from '../../services/ttrpghFormat';
import { PartyMember } from '../../types/party';
import { Button, Card, Modal, Select, Tabs, Textarea } from '../ui';

type QrModalTab = 'show' | 'camera' | 'upload' | 'paste';

export function QrCharacterModal() {
  const { t } = useTranslation();

  const {
    members,
    isQrModalOpen,
    qrTargetMemberId,
    closeQrModal,
    addMember,
    showToast,
  } = usePartyStore();

  const [activeTab, setActiveTab] = useState<QrModalTab>('show');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [pastedCode, setPastedCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (isQrModalOpen) {
      if (qrTargetMemberId && members.some((m) => m.id === qrTargetMemberId)) {
        setSelectedMemberId(qrTargetMemberId);
        setActiveTab('show');
      } else if (members.length > 0) {
        setSelectedMemberId(members[0].id);
        setActiveTab('show');
      } else {
        setActiveTab('camera');
      }
      setQrError(null);
      setCameraError(null);
    } else {
      stopCamera();
    }
  }, [isQrModalOpen, qrTargetMemberId, members, stopCamera]);

  const currentMember = members.find((m) => m.id === selectedMemberId) || members[0] || null;

  useEffect(() => {
    if (!isQrModalOpen || activeTab !== 'show' || !currentMember || !qrCanvasRef.current) {
      return;
    }

    try {
      setQrError(null);
      const payload = compressForQr(currentMember);

      QRCode.toCanvas(
        qrCanvasRef.current,
        payload,
        {
          width: 280,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#ffffff',
          },
          errorCorrectionLevel: 'M',
        },
        (error) => {
          if (error) {
            console.error('QR rendering error:', error);
            setQrError(t('party.qrGenError', { msg: error.message }));
          }
        }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('party.qrGenFailed');
      console.error('Failed to compress character for QR:', err);
      setQrError(msg);
    }
  }, [isQrModalOpen, activeTab, currentMember, t]);

  const handleCopyCode = async () => {
    if (!currentMember) return;
    try {
      const payload = compressForQr(currentMember);
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      showToast(t('party.qrCopiedToast', { name: currentMember.name }));
    } catch (e) {
      console.error('Clipboard write error:', e);
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrCanvasRef.current || !currentMember) return;
    const url = qrCanvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    const cleanName = (currentMember.name || 'character').replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_');
    link.download = `${cleanName}_QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportDecodedString = useCallback(
    (codeStr: string) => {
      const trimmed = codeStr.trim();
      if (!trimmed) {
        setCameraError(t('party.qrEmptyStringError'));
        return;
      }

      try {
        let imported: PartyMember;
        if (trimmed.startsWith('TTRPGH:1:')) {
          const ttrpgh = decompressFromQr(trimmed);
          imported = importCharacterFromTtrpgh(ttrpgh);
        } else {
          imported = importCharacterFromTtrpgh(trimmed);
        }

        addMember(imported);
        audioService.playCriticalHit();
        showToast(t('party.qrImportSuccessToast', { name: imported.name }));
        stopCamera();
        closeQrModal();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : t('party.qrRecognizeError');
        console.error('Failed to decompress QR:', err);
        setCameraError(msg);
      }
    },
    [addMember, showToast, closeQrModal, stopCamera, t]
  );

  const scanVideoFrame = () => {
    if (!videoRef.current || !scanCanvasRef.current || !streamRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = scanCanvasRef.current;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code && code.data) {
          if (code.data.startsWith('TTRPGH:1:') || code.data.includes('"format":"ttrpgh"')) {
            handleImportDecodedString(code.data);
            return;
          }
        }
      }
    }

    animationFrameRef.current = requestAnimationFrame(scanVideoFrame);
  };

  const startCamera = async () => {
    stopCamera();
    setCameraError(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(t('party.qrCameraUnavailable'));
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });

      streamRef.current = stream;
      setCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        scanVideoFrame();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('party.qrPermissionDenied');
      console.error('Camera access error:', err);
      setCameraError(t('party.qrCameraError', { msg }));
      setCameraActive(false);
    }
  };

  const handleScanImageFile = (file: File) => {
    setCameraError(null);
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);

        if (code && code.data) {
          handleImportDecodedString(code.data);
        } else {
          setCameraError(t('party.qrNotFoundInImage'));
        }
      };
      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  };

  const handleDropScan = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleScanImageFile(e.dataTransfer.files[0]);
    }
  };

  if (!isQrModalOpen) return null;

  const handleTabChange = (nextTab: QrModalTab) => {
    if (nextTab !== 'camera') {
      stopCamera();
    }
    setCameraError(null);
    setActiveTab(nextTab);
  };

  const qrTabs = [
    {
      id: 'show' as const,
      label: t('party.qrTabShow'),
      icon: <QrCode className="w-3.5 h-3.5" />,
      disabled: members.length === 0,
    },
    {
      id: 'camera' as const,
      label: t('party.qrTabCamera'),
      icon: <Camera className="w-3.5 h-3.5" />,
    },
    {
      id: 'upload' as const,
      label: t('party.qrTabUpload'),
      icon: <Upload className="w-3.5 h-3.5" />,
    },
    {
      id: 'paste' as const,
      label: t('party.qrTabPaste'),
      icon: <FileText className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <Modal
      isOpen={isQrModalOpen}
      onClose={() => {
        stopCamera();
        closeQrModal();
      }}
      size="lg"
      icon={<QrCode className="w-4 h-4 text-semantic-heal" />}
      title={t('party.qrTitle')}
      subtitle={t('party.qrSubtitle')}
      bodyClassName="p-0 flex flex-col overflow-hidden"
      className="select-none"
    >
      <div
        className="flex flex-col flex-1 min-h-0 overflow-hidden"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropScan}
      >
        <div className="px-5 pt-2 bg-surface border-b border-hairline shrink-0">
          <Tabs
            variant="underline"
            size="sm"
            items={qrTabs}
            activeId={activeTab}
            onChange={handleTabChange}
          />
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === 'show' && currentMember && (
            <div className="space-y-4">
              {members.length > 1 && (
                <Card
                  variant="subtle"
                  className="flex items-center justify-between gap-3 p-2.5 border-hairline"
                >
                  <span className="text-xs font-medium text-secondary shrink-0">
                    {t('party.qrSelectChar')}
                  </span>
                  <Select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    className="max-w-xs"
                    options={members.map((m) => ({
                      value: m.id,
                      label: `${m.name} (${m.characterClass || t('party.heroFallback')}, ${
                        m.level || 1
                      } ${t('party.qrLvlPrefix')})`,
                    }))}
                  />
                </Card>
              )}

              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-border-strong mx-auto w-fit">
                <canvas ref={qrCanvasRef} className="block rounded-lg" />
                <div className="mt-2 text-center text-[11px] font-mono font-bold text-black tabular-nums">
                  {currentMember.name} • {t('party.qrLvlPrefix')} {currentMember.level || 1}{' '}
                  {currentMember.characterClass}
                </div>
              </div>

              {qrError && (
                <div className="p-3 rounded-lg bg-semantic-damage-bg border border-semantic-damage-border text-xs text-semantic-damage flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{qrError}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <Card variant="subtle" className="p-2.5 border-hairline flex flex-col items-center justify-center">
                  <span className="text-[10px] text-muted uppercase tracking-wider">
                    {t('party.ac')}
                  </span>
                  <div className="flex items-center gap-1 font-mono tabular-nums font-bold text-primary text-sm mt-0.5">
                    <Shield className="w-3.5 h-3.5 text-semantic-heal" />
                    <span>{currentMember.ac}</span>
                  </div>
                </Card>

                <Card variant="subtle" className="p-2.5 border-hairline flex flex-col items-center justify-center">
                  <span className="text-[10px] text-muted uppercase tracking-wider">
                    {t('party.hp')}
                  </span>
                  <div className="flex items-center gap-1 font-mono tabular-nums font-bold text-primary text-sm mt-0.5">
                    <Heart className="w-3.5 h-3.5 text-semantic-damage" />
                    <span>
                      {currentMember.currentHp !== undefined
                        ? currentMember.currentHp
                        : currentMember.maxHp}{' '}
                      / {currentMember.maxHp}
                    </span>
                  </div>
                </Card>

                <Card variant="subtle" className="p-2.5 border-hairline flex flex-col items-center justify-center">
                  <span className="text-[10px] text-muted uppercase tracking-wider">
                    {t('party.qrSpeedLabel')}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-primary text-sm mt-0.5">
                    {currentMember.speed || t('party.defaultSpeed')}
                  </span>
                </Card>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyCode}
                  icon={
                    copied ? (
                      <Check className="w-3.5 h-3.5 text-semantic-heal" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-muted" />
                    )
                  }
                >
                  {copied ? t('party.qrCopiedBtn') : t('party.qrCopyCodeBtn')}
                </Button>

                <Button
                  variant="success"
                  size="sm"
                  onClick={handleDownloadQrPng}
                  icon={<Download className="w-3.5 h-3.5" />}
                >
                  {t('party.qrDownloadPngBtn')}
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="space-y-4">
              <Card variant="subtle" className="p-4 border-hairline space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-semantic-heal" />
                    <span className="text-xs font-semibold text-primary">
                      {t('party.qrCameraTitle')}
                    </span>
                  </div>

                  {!cameraActive ? (
                    <Button
                      variant="success"
                      size="sm"
                      onClick={startCamera}
                      icon={<Camera className="w-3.5 h-3.5" />}
                    >
                      {t('party.qrStartCamera')}
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={stopCamera}
                      icon={<VideoOff className="w-3.5 h-3.5" />}
                    >
                      {t('party.qrStopCamera')}
                    </Button>
                  )}
                </div>

                <p className="text-[11px] text-muted">{t('party.qrCameraDesc')}</p>

                {cameraActive && (
                  <div className="relative rounded-lg overflow-hidden border border-semantic-heal-border bg-canvas aspect-video flex items-center justify-center">
                    <video ref={videoRef} className="w-full h-full object-cover" />
                    <div className="absolute inset-8 border-2 border-semantic-heal rounded-xl pointer-events-none flex items-center justify-center">
                      <div className="text-[10px] font-mono text-semantic-heal bg-canvas/80 px-2 py-0.5 rounded">
                        {t('party.qrPointCamera')}
                      </div>
                    </div>
                  </div>
                )}
                <canvas ref={scanCanvasRef} className="hidden" />
              </Card>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="space-y-4">
              <Card
                variant="interactive"
                onClick={() => fileInputRef.current?.click()}
                className="p-8 border-dashed border-border-strong hover:border-border-accent text-center space-y-2 cursor-pointer"
              >
                <Upload className="w-7 h-7 text-accent mx-auto" />
                <div className="text-xs font-semibold text-primary">
                  {t('party.qrUploadTitle')}
                </div>
                <p className="text-[11px] text-muted">{t('party.qrUploadDesc')}</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleScanImageFile(e.target.files[0]);
                      e.target.value = '';
                    }
                  }}
                  className="hidden"
                />
              </Card>
            </div>
          )}

          {activeTab === 'paste' && (
            <Card variant="subtle" className="p-4 border-hairline space-y-3">
              <label className="text-[11px] font-semibold text-secondary flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-muted" />
                <span>{t('party.qrPasteLabel')}</span>
              </label>
              <Textarea
                monospace
                rows={4}
                value={pastedCode}
                onChange={(e) => setPastedCode(e.target.value)}
                placeholder="TTRPGH:1:..."
              />
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleImportDecodedString(pastedCode)}
                  disabled={!pastedCode.trim()}
                  icon={<UserCheck className="w-3.5 h-3.5" />}
                >
                  {t('party.qrImportBtn')}
                </Button>
              </div>
            </Card>
          )}

          {activeTab !== 'show' && cameraError && (
            <div className="p-3 rounded-lg bg-semantic-damage-bg border border-semantic-damage-border text-xs text-semantic-damage flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
