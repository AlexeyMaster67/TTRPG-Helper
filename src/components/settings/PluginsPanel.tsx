import React, { useRef, useState } from 'react';
import { Blocks, Download, FileCode2, Package, Palette, ScrollText, Skull, Sparkles, Trash2, Upload } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { createPluginTemplate, TtrpgPluginManifest } from '../../services/pluginService';
import { downloadPluginAsTtrpgh, parseTtrpghOrJsonFile } from '../../services/ttrpghArchiveService';
import { usePluginStore } from '../../store/pluginStore';
import { Badge, Button, Card, EmptyState, Switch } from '../ui';

export const PluginsPanel: React.FC = () => {
  const { t, language } = useTranslation();
  const plugins = usePluginStore((s) => s.plugins);
  const togglePlugin = usePluginStore((s) => s.togglePlugin);
  const installPluginFromJson = usePluginStore((s) => s.installPluginFromJson);
  const removePlugin = usePluginStore((s) => s.removePlugin);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const parsed = await parseTtrpghOrJsonFile(file);
      if (parsed.packageType !== 'plugin' && parsed.packageType !== 'theme') {
        throw new Error(
          language === 'ru'
            ? `Неподдерживаемый тип пакета "${parsed.packageType}" для плагинов. Ожидается "plugin" или "theme".`
            : `Unsupported package type "${parsed.packageType}" for Plugins. Expected "plugin" or "theme".`
        );
      }
      installPluginFromJson(JSON.stringify(parsed.payload));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('settings.pluginsImportError'));
    }
    e.target.value = '';
  };

  const handleExportPluginTtrpgh = async (plugin: TtrpgPluginManifest) => {
    setErrorMsg(null);
    try {
      await downloadPluginAsTtrpgh(plugin);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('settings.pluginsImportError'));
    }
  };

  const handleDownloadTemplate = () => {
    const tpl = createPluginTemplate();
    const blob = new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ttrpg-plugin-template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPlugin = (plugin: TtrpgPluginManifest) => {
    const blob = new Blob([JSON.stringify(plugin, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${plugin.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading font-semibold tracking-tight text-primary m-0">
            {t('settings.pluginsTitle')}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-muted leading-relaxed max-w-2xl m-0">
            {t('settings.pluginsDesc')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={<FileCode2 className="w-3.5 h-3.5" />}
            onClick={handleDownloadTemplate}
          >
            {t('settings.pluginsDownloadTemplate')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Upload className="w-3.5 h-3.5" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t('settings.pluginsImportJson')}
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ttrpgh,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-semantic-damage/40 bg-semantic-damage/10 px-3 py-2 text-xs text-semantic-damage">
          {errorMsg}
        </div>
      )}

      {plugins.length === 0 ? (
        <Card variant="surface" className="p-6">
          <EmptyState
            icon={<Blocks className="w-5 h-5 text-accent" />}
            title={t('settings.pluginsTitle')}
            description={t('settings.pluginsEmpty')}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {plugins.map((plugin) => {
            const monsterCount = plugin.monsters?.length ?? 0;
            const lootCount = (plugin.trinkets?.length ?? 0) + (plugin.magicItems?.length ?? 0);
            const rulesCount = plugin.rulesNotes?.length ?? 0;
            const hasTheme = Boolean(
              plugin.themeOverrides && Object.keys(plugin.themeOverrides).length > 0
            );

            return (
              <Card
                key={plugin.id}
                variant="surface"
                active={plugin.enabled}
                className="p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-primary">{plugin.name}</span>
                      <Badge variant="neutral" size="sm" value={`v${plugin.version}`} />
                      {plugin.isBuiltIn && (
                        <Badge variant="gold" size="sm" value={t('settings.pluginsBuiltinBadge')} />
                      )}
                      {plugin.author && (
                        <span className="text-[11px] text-dim font-mono">· {plugin.author}</span>
                      )}
                    </div>
                    {plugin.description && (
                      <p className="text-xs text-muted m-0 leading-relaxed">{plugin.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      size="sm"
                      checked={plugin.enabled}
                      onChange={() => togglePlugin(plugin.id)}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-secondary">
                    {monsterCount > 0 && (
                      <Badge variant="neutral" size="sm" className="gap-1">
                        <Skull className="w-3 h-3 text-muted" />
                        <span>{t('settings.pluginsMonstersCount', { count: monsterCount })}</span>
                      </Badge>
                    )}
                    {lootCount > 0 && (
                      <Badge variant="neutral" size="sm" className="gap-1">
                        <Sparkles className="w-3 h-3 text-muted" />
                        <span>{t('settings.pluginsLootCount', { count: lootCount })}</span>
                      </Badge>
                    )}
                    {rulesCount > 0 && (
                      <Badge variant="neutral" size="sm" className="gap-1">
                        <ScrollText className="w-3 h-3 text-muted" />
                        <span>{t('settings.pluginsRulesCount', { count: rulesCount })}</span>
                      </Badge>
                    )}
                    {hasTheme && (
                      <Badge variant="neutral" size="sm" className="gap-1">
                        <Palette className="w-3 h-3 text-muted" />
                        <span>{t('settings.pluginsThemeTag')}</span>
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={<Package className="w-3 h-3" />}
                      onClick={() => handleExportPluginTtrpgh(plugin)}
                      title={language === 'ru' ? 'Экспорт .ttrpgh' : 'Export .ttrpgh'}
                    >
                      .ttrpgh
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      icon={<Download className="w-3 h-3" />}
                      onClick={() => handleExportPlugin(plugin)}
                      title={t('settings.pluginsExportJson')}
                    >
                      {t('settings.pluginsExportJson')}
                    </Button>
                    {!plugin.isBuiltIn && (
                      <Button
                        variant="ghost"
                        size="xs"
                        icon={<Trash2 className="w-3 h-3 text-semantic-damage" />}
                        onClick={() => removePlugin(plugin.id)}
                        title={t('settings.pluginsDelete')}
                      />
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
