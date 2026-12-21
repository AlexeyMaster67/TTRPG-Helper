import React, { useState, useEffect } from 'react';
import { usePartyStore } from '../../store/partyStore';
import { useTranslation } from '../../i18n';
import { PartyMember } from '../../types/party';
import {
  Users,
  Shield,
  Heart,
  Zap,
  Eye,
  Swords,
  Plus,
  Edit2,
  Trash2,
  X,
  Coins,
  CheckCircle,
  Check,
  Flame,
  Moon,
  BookOpen,
  Sparkles,
  FileDown,
  Download,
} from 'lucide-react';
import { lssImportService } from '../../services/lssImportService';
import { importCharacterFromTtrpgh, downloadTtrpghFile } from '../../services/ttrpghFormat';
import { parseTtrpghOrJsonFile } from '../../services/ttrpghArchiveService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  HealthBar,
  Input,
  Modal,
} from '../ui';

export const DND_CLASSES_RU = [
  'Варвар',
  'Бард',
  'Жрец',
  'Друид',
  'Воин',
  'Монах',
  'Паладин',
  'Следопыт',
  'Плут',
  'Чародей',
  'Колдун',
  'Волшебник',
  'Изобретатель',
];

export const DND_CLASSES_EN = [
  'Barbarian',
  'Bard',
  'Cleric',
  'Druid',
  'Fighter',
  'Monk',
  'Paladin',
  'Ranger',
  'Rogue',
  'Sorcerer',
  'Warlock',
  'Wizard',
  'Artificer',
];

export const DND_SPECIES_RU = [
  'Человек',
  'Эльф',
  'Дворф',
  'Полурослик',
  'Гном',
  'Драконорождённый',
  'Тифлинг',
  'Орк',
  'Голиаф',
  'Аасимар',
];

export const DND_SPECIES_EN = [
  'Human',
  'Elf',
  'Dwarf',
  'Halfling',
  'Gnome',
  'Dragonborn',
  'Tiefling',
  'Orc',
  'Goliath',
  'Aasimar',
];

export const NOTE_TEMPLATES_RU = [
  'Тёмное зрение 60 фт.',
  'Сопротивление яду',
  'Стиль защиты (+1 КД)',
  'Вдохновение барда (d8)',
  'Скрытная атака (2d6)',
  'Божественная кара',
  'Всплеск действий (1/отдых)',
  'Ярость (3/день)',
  'Магическое чутьё',
];

export const NOTE_TEMPLATES_EN = [
  'Darkvision 60 ft.',
  'Poison Resistance',
  'Defense Style (+1 AC)',
  'Bardic Inspiration (d8)',
  'Sneak Attack (2d6)',
  'Divine Smite',
  'Action Surge (1/rest)',
  'Rage (3/day)',
  'Detect Magic',
];

export function PartyManagerModal() {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const dndClasses = isEn ? DND_CLASSES_EN : DND_CLASSES_RU;
  const dndSpecies = isEn ? DND_SPECIES_EN : DND_SPECIES_RU;
  const noteTemplates = isEn ? NOTE_TEMPLATES_EN : NOTE_TEMPLATES_RU;

  const {
    members,
    treasury,
    isModalOpen,
    closeModal,
    addMember,
    updateMember,
    removeMember,
    deployPartyToCombat,
    setTreasury,
    openCharacterSheet,
    openShortRestModal,
    openCharacterBuilder,
    longRest,
  } = usePartyStore();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [formName, setFormName] = useState('');
  const [formClass, setFormClass] = useState('');
  const [formAc, setFormAc] = useState(15);
  const [formHp, setFormHp] = useState(30);
  const [formInit, setFormInit] = useState(2);
  const [formPerc, setFormPerc] = useState(13);
  const [formNotes, setFormNotes] = useState('');

  const [isEditingTreasury, setIsEditingTreasury] = useState(false);
  const [editGp, setEditGp] = useState(treasury.gp);
  const [editSp, setEditSp] = useState(treasury.sp);
  const [editCp, setEditCp] = useState(treasury.cp);

  useEffect(() => {
    setEditGp(treasury.gp);
    setEditSp(treasury.sp);
    setEditCp(treasury.cp);
  }, [treasury]);

  const handleSaveTreasury = (e: React.FormEvent) => {
    e.preventDefault();
    setTreasury(editGp, editSp, editCp);
    setIsEditingTreasury(false);
  };

  const handleAddNoteTemplate = (template: string) => {
    setFormNotes((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return template;
      if (trimmed.includes(template)) return trimmed;
      return `${trimmed}, ${template}`;
    });
  };

  const handleSelectClass = (className: string) => {
    setFormClass((prev) => {
      const match = prev.match(/\d+/);
      const level = match ? match[0] : '1';
      return `${className} ${level}`;
    });
  };

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const processFiles = async (files: FileList | File[]) => {
    let lssCount = 0;
    let ttrpghCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        if (file.name.toLowerCase().endsWith('.ttrpgh')) {
          const pkg = await parseTtrpghOrJsonFile(file);
          if (pkg.packageType === 'character') {
            const imported = importCharacterFromTtrpgh(JSON.stringify(pkg.payload));
            addMember(imported);
            ttrpghCount++;
          }
          continue;
        }

        const text = await file.text();
        const isTtrpghJson =
          text.includes('"format": "ttrpgh"') ||
          text.includes('"format":"ttrpgh"');

        if (isTtrpghJson) {
          const pkg = await parseTtrpghOrJsonFile(file);
          if (pkg.packageType === 'character') {
            const imported = importCharacterFromTtrpgh(JSON.stringify(pkg.payload));
            addMember(imported);
            ttrpghCount++;
          }
        } else {
          const fallbackName = file.name.replace(/\.json$/i, '');
          const parsed = lssImportService.parseLssJson(text, fallbackName);
          addMember(lssImportService.toPartyMember(parsed));
          lssCount++;
        }
      } catch (err) {
        console.error('Error importing character file:', err);
      }
    }

    if (ttrpghCount > 0 || lssCount > 0) {
      const msgs: string[] = [];
      if (ttrpghCount > 0) {
        msgs.push(t('party.importedTtrpghCount', { count: ttrpghCount }));
      }
      if (lssCount > 0) {
        msgs.push(t('party.importedLssCount', { count: lssCount }));
      }
      setImportNotice(msgs.join(' • '));
      setTimeout(() => setImportNotice(null), 4000);
    }
  };

  const handleExportAllTtrpgh = () => {
    if (members.length === 0) return;
    for (const m of members) {
      downloadTtrpghFile(m, m.avatarUrl);
    }
    setImportNotice(t('party.exportedTtrpghCount', { count: members.length }));
    setTimeout(() => setImportNotice(null), 3500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  if (!isModalOpen) return null;

  const startEdit = (m: PartyMember) => {
    setEditingId(m.id);
    setIsAddingNew(false);
    setFormName(m.name);
    setFormClass(m.characterClass || '');
    setFormAc(m.ac);
    setFormHp(m.maxHp);
    setFormInit(m.initBonus);
    setFormPerc(m.passivePerception || 10);
    setFormNotes(m.notes || '');
  };

  const startAdd = () => {
    setEditingId(null);
    setIsAddingNew(true);
    setFormName('');
    setFormClass('');
    setFormAc(14);
    setFormHp(28);
    setFormInit(1);
    setFormPerc(12);
    setFormNotes('');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (isAddingNew) {
      addMember({
        name: formName.trim(),
        characterClass: formClass.trim(),
        ac: formAc,
        maxHp: formHp,
        initBonus: formInit,
        passivePerception: formPerc,
        speed: t('party.defaultSpeed'),
        color: '#10B981',
        notes: formNotes.trim(),
      });
    } else if (editingId) {
      updateMember(editingId, {
        name: formName.trim(),
        characterClass: formClass.trim(),
        ac: formAc,
        maxHp: formHp,
        initBonus: formInit,
        passivePerception: formPerc,
        notes: formNotes.trim(),
      });
    }

    setIsAddingNew(false);
    setEditingId(null);
  };

  const heroWord =
    members.length === 1
      ? t('party.heroCountOne')
      : members.length >= 2 && members.length <= 4
      ? t('party.heroCountFew')
      : t('party.heroCountMany');

  return (
    <Modal
      isOpen={isModalOpen}
      onClose={closeModal}
      size="xl"
      icon={<Users className="h-5 w-5 text-accent" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('party.rosterPageTitle')}</span>
          <Badge variant="heal" size="sm" className="font-mono tabular-nums">
            {members.length} {heroWord}
          </Badge>
        </div>
      }
      subtitle={t('party.rosterSubtitle')}
      className="select-none"
    >
      <div
        className="space-y-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <Card
          variant="subtle"
          className="flex items-center justify-between p-3.5 border-hairline flex-wrap gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-accent-subtle text-accent shrink-0 border border-border-accent">
              <Coins className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase font-semibold text-muted tracking-wider">
                  {t('party.treasury')}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => setIsEditingTreasury(!isEditingTreasury)}
                  title={t('party.editTreasury')}
                  aria-label={t('party.editTreasury')}
                >
                  <Edit2 className="h-3 w-3" />
                </Button>
              </div>

              {isEditingTreasury ? (
                <form
                  onSubmit={handleSaveTreasury}
                  className="flex flex-wrap items-center gap-1.5 mt-1 text-xs font-mono"
                >
                  <div className="flex items-center gap-1">
                    <Input
                      numeric
                      type="number"
                      min={0}
                      value={editGp}
                      onChange={(e) => setEditGp(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-20 h-7 text-xs text-accent font-bold"
                      title={t('party.goldPieces')}
                    />
                    <span className="text-accent text-[10px] font-sans font-semibold">
                      {t('party.gpShort')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Input
                      numeric
                      type="number"
                      min={0}
                      value={editSp}
                      onChange={(e) => setEditSp(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-16 h-7 text-xs text-secondary font-bold"
                      title={t('party.silverPieces')}
                    />
                    <span className="text-secondary text-[10px] font-sans font-semibold">
                      {t('party.spShort')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Input
                      numeric
                      type="number"
                      min={0}
                      value={editCp}
                      onChange={(e) => setEditCp(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-16 h-7 text-xs text-semantic-warning font-bold"
                      title={t('party.copperPieces')}
                    />
                    <span className="text-semantic-warning text-[10px] font-sans font-semibold">
                      {t('party.cpShort')}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="xs"
                    title={t('party.saveTreasuryTooltip')}
                    icon={<Check className="w-3 h-3" />}
                  >
                    {t('party.okBtn')}
                  </Button>
                </form>
              ) : (
                <div className="text-sm font-bold font-mono tabular-nums text-accent flex items-center gap-2 flex-wrap">
                  <span title={t('party.goldPieces')}>
                    {treasury.gp} {t('party.gpShort')}
                  </span>
                  <span className="text-dim font-normal">•</span>
                  <span title={t('party.silverPieces')} className="text-secondary">
                    {treasury.sp} {t('party.spShort')}
                  </span>
                  <span className="text-dim font-normal">•</span>
                  <span title={t('party.copperPieces')} className="text-semantic-warning">
                    {treasury.cp} {t('party.cpShort')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openShortRestModal()}
              title={t('party.shortRestBtnTooltip')}
              icon={<Flame className="h-3.5 w-3.5 text-semantic-warning" />}
            >
              {t('party.shortRestShortBtn')}
            </Button>

            <Button
              variant="info"
              size="sm"
              onClick={longRest}
              title={t('party.longRestBtnTooltip')}
              icon={<Moon className="h-3.5 w-3.5" />}
            >
              {t('party.longRestShortBtn')}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title={t('party.importBtnTooltip')}
              icon={<FileDown className="h-3.5 w-3.5 text-accent" />}
            >
              {t('party.importTtrpgh')}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ttrpgh,.json"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />

            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportAllTtrpgh}
              title={t('party.exportBtnTooltip')}
              icon={<Download className="h-3.5 w-3.5 text-accent" />}
            >
              {t('party.exportTtrpgh')}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={openCharacterBuilder}
              title={t('party.builderBtnTooltip')}
              icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
              className="border-border-accent"
            >
              {t('party.builder2024')}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={startAdd}
              icon={<Plus className="h-3.5 w-3.5 text-accent" />}
            >
              {t('party.addCharacter')}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => deployPartyToCombat(true)}
              icon={<Swords className="h-3.5 w-3.5" />}
            >
              {t('party.deployToCombat')}
            </Button>
          </div>
        </Card>

        {importNotice && (
          <div className="bg-semantic-heal-bg border border-semantic-heal-border rounded-lg p-2.5 px-3 flex items-center gap-2 text-xs text-semantic-heal">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>{importNotice}</span>
          </div>
        )}

        <datalist id="dnd-classes-datalist">
          {dndClasses.map((cls) => (
            <option key={cls} value={`${cls} 1`} />
          ))}
        </datalist>
        <datalist id="dnd-species-datalist">
          {dndSpecies.map((sp) => (
            <option key={sp} value={sp} />
          ))}
        </datalist>

        {(isAddingNew || editingId) && (
          <Card variant="elevated" className="p-4 border-border-accent">
            <form onSubmit={handleSaveForm} className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-hairline pb-2">
                <h4 className="text-xs font-semibold text-accent">
                  {isAddingNew ? t('party.formNewHeroTitle') : t('party.formEditHeroTitle')}
                </h4>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => {
                    setIsAddingNew(false);
                    setEditingId(null);
                  }}
                  title={t('common.close')}
                  aria-label={t('common.close')}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formNameLabel')}
                  </label>
                  <Input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder={t('party.formNamePlaceholder')}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formClassLabel')}
                  </label>
                  <Input
                    list="dnd-classes-datalist"
                    value={formClass}
                    onChange={(e) => setFormClass(e.target.value)}
                    placeholder={t('party.formClassPlaceholder')}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formAcLabel')}
                  </label>
                  <Input
                    numeric
                    type="number"
                    required
                    value={formAc}
                    onChange={(e) => setFormAc(parseInt(e.target.value, 10) || 10)}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formHpLabel')}
                  </label>
                  <Input
                    numeric
                    type="number"
                    required
                    value={formHp}
                    onChange={(e) => setFormHp(parseInt(e.target.value, 10) || 10)}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formInitLabel')}
                  </label>
                  <Input
                    numeric
                    type="number"
                    value={formInit}
                    onChange={(e) => setFormInit(parseInt(e.target.value, 10) || 0)}
                  />
                </div>

                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('party.formPercLabel')}
                  </label>
                  <Input
                    numeric
                    type="number"
                    value={formPerc}
                    onChange={(e) => setFormPerc(parseInt(e.target.value, 10) || 10)}
                  />
                </div>
              </div>

              <div>
                <span className="text-[10px] text-dim block mb-1">
                  {t('party.quickClassHint')}
                </span>
                <div className="flex flex-wrap gap-1 max-w-full">
                  {dndClasses.map((cls) => (
                    <Button
                      key={cls}
                      variant="ghost"
                      size="xs"
                      onClick={() => handleSelectClass(cls)}
                      className="h-6 min-h-0 px-2 text-[10px] border border-hairline bg-surface"
                    >
                      {cls}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-muted flex items-center justify-between flex-wrap gap-1">
                  <span>{t('party.dmNotesLabel')}</span>
                  <span className="text-[10px] text-dim">{t('party.traitTemplates')}</span>
                </label>
                <Input
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder={t('party.notesPlaceholder')}
                />
                <div className="flex flex-wrap gap-1 pt-1 max-w-full">
                  {noteTemplates.map((tpl) => (
                    <Button
                      key={tpl}
                      variant="ghost"
                      size="xs"
                      onClick={() => handleAddNoteTemplate(tpl)}
                      className="h-6 min-h-0 px-2 text-[10px] border border-hairline bg-surface hover:border-semantic-heal-border hover:text-semantic-heal"
                    >
                      + {tpl}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsAddingNew(false);
                    setEditingId(null);
                  }}
                >
                  {t('party.cancelBtn')}
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {isAddingNew ? t('party.addBtn') : t('party.saveBtn')}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {members.length === 0 ? (
          <EmptyState
            icon={<Users className="h-10 w-10 text-dim" />}
            title={t('party.emptyParty')}
            description={t('party.emptyRosterPrompt')}
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={startAdd}
                icon={<Plus className="h-3.5 w-3.5" />}
              >
                {t('party.addCharacter')}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {members.map((m) => (
              <Card
                key={m.id}
                variant="elevated"
                className="p-4 border-hairline hover:border-border-accent transition-colors flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-primary shrink-0 border border-border-strong overflow-hidden bg-cover bg-center"
                      style={{
                        backgroundColor: m.color || '#10B981',
                        backgroundImage: m.avatarUrl ? `url(${m.avatarUrl})` : undefined,
                      }}
                    >
                      {!m.avatarUrl && m.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-primary truncate leading-snug" title={m.name}>
                        {m.name}
                      </h3>
                      <p
                        className="text-xs text-semantic-heal font-medium truncate leading-tight mt-0.5"
                        title={m.characterClass || t('party.heroFallback')}
                      >
                        {m.characterClass || t('party.heroFallback')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => openCharacterSheet(m.id)}
                      title={t('party.sheetBtnTooltip')}
                      icon={<BookOpen className="h-3.5 w-3.5 text-accent" />}
                    >
                      <span className="hidden sm:inline">{t('party.sheetBtn')}</span>
                    </Button>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => downloadTtrpghFile(m, m.avatarUrl)}
                      title={t('party.exportMemberTooltip')}
                      aria-label={t('party.exportMemberTooltip')}
                    >
                      <FileDown className="h-3.5 w-3.5 text-accent" />
                    </Button>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => startEdit(m)}
                      title={t('party.quickEditTooltip')}
                      aria-label={t('party.quickEditTooltip')}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => {
                        if (window.confirm(t('party.removeConfirmName', { name: m.name }))) {
                          removeMember(m.id);
                        }
                      }}
                      title={t('party.delete')}
                      aria-label={t('party.delete')}
                      className="text-muted hover:text-semantic-damage"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <HealthBar
                  current={m.currentHp !== undefined ? m.currentHp : m.maxHp}
                  max={m.maxHp}
                  temp={m.tempHp || 0}
                  size="sm"
                  showNumbers
                />

                <div className="grid grid-cols-4 gap-1.5 text-center text-xs font-mono tabular-nums">
                  <Card variant="subtle" className="py-1.5 px-1 border-hairline flex flex-col min-w-0">
                    <span className="text-[9px] text-muted font-sans flex items-center justify-center gap-0.5 leading-tight">
                      <Shield className="h-2.5 w-2.5 text-semantic-save shrink-0" /> {t('party.acAbbr')}
                    </span>
                    <span className="font-bold text-primary leading-tight mt-0.5 truncate">{m.ac}</span>
                  </Card>

                  <Card variant="subtle" className="py-1.5 px-1 border-hairline flex flex-col min-w-0">
                    <span className="text-[9px] text-muted font-sans flex items-center justify-center gap-0.5 leading-tight">
                      <Heart className="h-2.5 w-2.5 text-semantic-heal shrink-0" /> {t('party.hpAbbr')}
                    </span>
                    <span className="font-bold text-semantic-heal leading-tight mt-0.5 truncate">{m.maxHp}</span>
                  </Card>

                  <Card variant="subtle" className="py-1.5 px-1 border-hairline flex flex-col min-w-0">
                    <span className="text-[9px] text-muted font-sans flex items-center justify-center gap-0.5 leading-tight">
                      <Zap className="h-2.5 w-2.5 text-accent shrink-0" /> {t('party.initAbbr')}
                    </span>
                    <span className="font-bold text-accent leading-tight mt-0.5 truncate">
                      {m.initBonus >= 0 ? `+${m.initBonus}` : m.initBonus}
                    </span>
                  </Card>

                  <Card variant="subtle" className="py-1.5 px-1 border-hairline flex flex-col min-w-0">
                    <span className="text-[9px] text-muted font-sans flex items-center justify-center gap-0.5 leading-tight">
                      <Eye className="h-2.5 w-2.5 text-semantic-magic shrink-0" /> {t('party.percAbbr')}
                    </span>
                    <span className="font-bold text-semantic-magic leading-tight mt-0.5 truncate">
                      {m.passivePerception || 10}
                    </span>
                  </Card>
                </div>

                {m.notes && (
                  <p
                    className="text-[11px] text-muted italic break-words line-clamp-2 leading-relaxed"
                    title={m.notes}
                  >
                    {m.notes}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
