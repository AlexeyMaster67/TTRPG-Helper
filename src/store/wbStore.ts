import { create } from 'zustand';
import { WBNote, WBFolder, WBMetaData, WBEntityType, WBMapPin, WBAtlasMap, WBAtlasScope } from '../types/wbmd';
import { createDefaultAtlasData, AtlasData } from '../engine/worldAtlasGenerator';
import { wbStorageService } from '../services/wbStorageService';
import { wbIndexEngine, WBVaultIndex } from '../services/wbIndexEngine';
import { parseFrontmatter, serializeFrontmatter } from '../utils/wbMarkdownParser';
import { useSettingsStore } from './settingsStore';
import { wbEn } from '../i18n/modules/wb.en';
import { wbRu } from '../i18n/modules/wb.ru';

interface WBState {
  vaultPath: string | null;
  vaultName: string;
  notes: Record<string, WBNote>;
  folders: WBFolder[];
  activeNoteId: string | null;
  activeNoteContent: string;
  activeNoteMeta: WBMetaData;
  activeNoteBody: string;
  isDirty: boolean;
  isSaving: boolean;
  searchQuery: string;
  activeTagFilter: string | null;
  editorMode: 'split' | 'edit' | 'preview';
  viewMode: 'workspace' | 'graph' | 'pinboard';
  graphIndex: WBVaultIndex | null;
  mapPins: WBMapPin[];
  activeMapImage: string | null;
  atlasMaps: WBAtlasMap[];
  activeAtlasMapId: string | null;

  // Actions
  initVault: (targetPath?: string) => Promise<void>;
  openVaultDialog: () => Promise<void>;
  selectNote: (noteId: string) => void;
  updateActiveContent: (newContent: string) => void;
  updateActiveMeta: (updatedMeta: Partial<WBMetaData>) => void;
  saveActiveNote: () => Promise<void>;
  createNote: (
    folderRel?: string,
    title?: string,
    type?: WBEntityType,
    initialContent?: string
  ) => Promise<string>;
  deleteNote: (noteId: string) => Promise<void>;
  renameNote: (noteId: string, newTitle: string) => Promise<void>;
  createFolder: (folderRel: string) => Promise<void>;
  setEditorMode: (mode: 'split' | 'edit' | 'preview') => void;
  setViewMode: (mode: 'workspace' | 'graph' | 'pinboard') => void;
  setSearchQuery: (query: string) => void;
  setActiveTagFilter: (tag: string | null) => void;
  addMapPin: (pin: WBMapPin) => void;
  removeMapPin: (pinId: string) => void;
  setActiveMapImage: (url: string | null) => void;
  createAtlasMap: (name: string, scope?: WBAtlasScope, mode?: 'atlas' | 'image', imageUrl?: string | null) => string;
  selectAtlasMap: (mapId: string) => void;
  updateAtlasMap: (mapId: string, updates: Partial<WBAtlasMap>) => void;
  updateAtlasData: (mapId: string, updater: (prev: AtlasData) => AtlasData) => void;
  deleteAtlasMap: (mapId: string) => void;
  restoreRussianStarterNotes: () => Promise<void>;
  restoreEnglishStarterNotes: () => Promise<void>;
}

let saveTimeout: ReturnType<typeof setTimeout> | null = null;

const ATLAS_STORAGE_KEY = 'ttrpg_wb_atlas_maps_v1';
const PINS_STORAGE_KEY = 'ttrpg_wb_map_pins_v1';

function loadPersistedAtlasMaps(): { atlasMaps: WBAtlasMap[]; activeAtlasMapId: string | null } {
  if (typeof window === 'undefined') return { atlasMaps: [], activeAtlasMapId: null };
  try {
    const raw = window.localStorage.getItem(ATLAS_STORAGE_KEY);
    if (!raw) return { atlasMaps: [], activeAtlasMapId: null };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.atlasMaps)) {
      return {
        atlasMaps: parsed.atlasMaps,
        activeAtlasMapId: parsed.activeAtlasMapId ?? parsed.atlasMaps[0]?.id ?? null,
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { atlasMaps: [], activeAtlasMapId: null };
}

function savePersistedAtlasMaps(atlasMaps: WBAtlasMap[], activeAtlasMapId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ATLAS_STORAGE_KEY, JSON.stringify({ atlasMaps, activeAtlasMapId }));
  } catch {
    // ignore quota errors
  }
}

function loadPersistedPins(): WBMapPin[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePersistedPins(pins: WBMapPin[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(pins));
  } catch {
    // ignore
  }
}

const initialAtlasState = loadPersistedAtlasMaps();
const initialPinsState = loadPersistedPins();

export const useWBStore = create<WBState>((set, get) => ({
  vaultPath: null,
  vaultName: 'TTRPG Campaign Vault',
  notes: {},
  folders: [],
  activeNoteId: null,
  activeNoteContent: '',
  activeNoteMeta: { title: 'Untitled' },
  activeNoteBody: '',
  isDirty: false,
  isSaving: false,
  searchQuery: '',
  activeTagFilter: null,
  editorMode: 'split',
  viewMode: 'workspace',
  graphIndex: null,
  mapPins: initialPinsState,
  activeMapImage: initialAtlasState.atlasMaps.find((m) => m.id === initialAtlasState.activeAtlasMapId)?.imageUrl ?? null,
  atlasMaps: initialAtlasState.atlasMaps,
  activeAtlasMapId: initialAtlasState.activeAtlasMapId,

  initVault: async (targetPath?: string) => {
    const path = targetPath || get().vaultPath || 'virtual:default';
    const vaultName = path.includes('/') || path.includes('\\')
      ? path.split(/[/\\]/).filter(Boolean).pop() || 'TTRPG Campaign Vault'
      : path.replace('virtual:', '');

    try {
      const { notes, folders } = await wbStorageService.loadVaultFiles(path);
      const notesMap: Record<string, WBNote> = {};
      for (const n of notes) {
        notesMap[n.id] = n;
      }

      const graphIndex = wbIndexEngine.buildVaultIndex(notes);

      // Select first note if none selected or if active note no longer exists
      let activeId = get().activeNoteId;
      if (!activeId || !notesMap[activeId]) {
        activeId = notes.length > 0 ? notes[0].id : null;
      }

      const activeNote = activeId ? notesMap[activeId] : null;

      set({
        vaultPath: path,
        vaultName,
        notes: notesMap,
        folders,
        activeNoteId: activeId,
        activeNoteContent: activeNote?.content || '',
        activeNoteMeta: activeNote?.meta || { title: 'Untitled' },
        activeNoteBody: activeNote?.body || '',
        graphIndex,
        isDirty: false,
      });
    } catch (err) {
      console.error('[WBStore] Failed to initialize vault:', err);
    }
  },

  openVaultDialog: async () => {
    const selected = await wbStorageService.openVaultDialog();
    if (selected) {
      await get().initVault(selected);
    }
  },

  selectNote: (noteId: string) => {
    const state = get();
    if (state.activeNoteId === noteId) return;

    // If current note is dirty, save it immediately
    if (state.isDirty && state.activeNoteId) {
      state.saveActiveNote();
    }

    const note = state.notes[noteId];
    if (note) {
      set({
        activeNoteId: noteId,
        activeNoteContent: note.content,
        activeNoteMeta: note.meta,
        activeNoteBody: note.body,
        isDirty: false,
      });
    }
  },

  updateActiveContent: (newContent: string) => {
    const { activeNoteId } = get();
    if (!activeNoteId) return;

    const { meta, body } = parseFrontmatter(newContent);

    set({
      activeNoteContent: newContent,
      activeNoteMeta: meta,
      activeNoteBody: body,
      isDirty: true,
    });

    // Auto-save debounce (450ms)
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      get().saveActiveNote();
    }, 450);
  },

  updateActiveMeta: (updatedMeta: Partial<WBMetaData>) => {
    const { activeNoteMeta, activeNoteBody } = get();
    const newMeta: WBMetaData = {
      ...activeNoteMeta,
      ...updatedMeta,
    };
    const newContent = serializeFrontmatter(newMeta, activeNoteBody);
    get().updateActiveContent(newContent);
  },

  saveActiveNote: async () => {
    const { activeNoteId, notes, activeNoteContent, activeNoteMeta, activeNoteBody } = get();
    if (!activeNoteId || !notes[activeNoteId]) return;

    set({ isSaving: true });
    try {
      const currentNote = notes[activeNoteId];
      const updatedNote: WBNote = {
        ...currentNote,
        content: activeNoteContent,
        meta: activeNoteMeta,
        body: activeNoteBody,
        title: activeNoteMeta.title || currentNote.title,
        modifiedTime: Date.now(),
      };

      await wbStorageService.saveNote(updatedNote);

      const newNotesMap = {
        ...notes,
        [activeNoteId]: updatedNote,
      };

      const updatedIndex = wbIndexEngine.buildVaultIndex(Object.values(newNotesMap));

      set({
        notes: newNotesMap,
        graphIndex: updatedIndex,
        isDirty: false,
        isSaving: false,
      });
    } catch (err) {
      console.error('[WBStore] Error saving active note:', err);
      set({ isSaving: false });
    }
  },

  createNote: async (
    folderRel = '',
    title?: string,
    type: WBEntityType = 'custom',
    initialContent?: string
  ): Promise<string> => {
    const { vaultPath, notes } = get();
    const targetVault = vaultPath || 'virtual:default';
    const lang = useSettingsStore.getState?.()?.language === 'ru' ? 'ru' : 'en';
    const defaultTitle = lang === 'ru' ? wbRu.wb.newNoteDefault : wbEn.wb.newNoteDefault;
    const resolvedTitle = title?.trim() || defaultTitle;

    const newNote = await wbStorageService.createNote(
      targetVault,
      folderRel,
      resolvedTitle,
      initialContent,
      type
    );

    const newNotesMap = {
      ...notes,
      [newNote.id]: newNote,
    };

    const updatedIndex = wbIndexEngine.buildVaultIndex(Object.values(newNotesMap));

    set({
      notes: newNotesMap,
      activeNoteId: newNote.id,
      activeNoteContent: newNote.content,
      activeNoteMeta: newNote.meta,
      activeNoteBody: newNote.body,
      graphIndex: updatedIndex,
      isDirty: false,
    });

    return newNote.id;
  },

  deleteNote: async (noteId: string) => {
    const { notes, activeNoteId } = get();
    const target = notes[noteId];
    if (!target) return;

    await wbStorageService.deleteNote(target);

    const newNotesMap = { ...notes };
    delete newNotesMap[noteId];

    const remainingNotes = Object.values(newNotesMap);
    const updatedIndex = wbIndexEngine.buildVaultIndex(remainingNotes);

    const nextActiveId = activeNoteId === noteId
      ? (remainingNotes.length > 0 ? remainingNotes[0].id : null)
      : activeNoteId;

    const nextActiveNote = nextActiveId ? newNotesMap[nextActiveId] : null;

    set({
      notes: newNotesMap,
      activeNoteId: nextActiveId,
      activeNoteContent: nextActiveNote?.content || '',
      activeNoteMeta: nextActiveNote?.meta || { title: 'Untitled' },
      activeNoteBody: nextActiveNote?.body || '',
      graphIndex: updatedIndex,
      isDirty: false,
    });
  },

  renameNote: async (noteId: string, newTitle: string) => {
    const { notes } = get();
    const current = notes[noteId];
    if (!current || !newTitle.trim()) return;

    const oldTitle = current.title;
    const cleanTitle = newTitle.trim();

    // 1. Refactor links in all notes
    const { updatedNotes } = wbIndexEngine.refactorLinksOnRename(
      oldTitle,
      cleanTitle,
      Object.values(notes)
    );

    // 2. Update current note title & meta
    const updatedMap: Record<string, WBNote> = {};
    for (const n of updatedNotes) {
      if (n.id === noteId) {
        const newMeta = { ...n.meta, title: cleanTitle };
        n.title = cleanTitle;
        n.meta = newMeta;
        n.content = serializeFrontmatter(newMeta, n.body);
      }
      updatedMap[n.id] = n;
      await wbStorageService.saveNote(n);
    }

    const updatedIndex = wbIndexEngine.buildVaultIndex(Object.values(updatedMap));

    const activeNote = updatedMap[noteId];
    set({
      notes: updatedMap,
      activeNoteContent: activeNote.content,
      activeNoteMeta: activeNote.meta,
      activeNoteBody: activeNote.body,
      graphIndex: updatedIndex,
      isDirty: false,
    });
  },

  createFolder: async (folderRel: string) => {
    const { vaultPath, folders } = get();
    const targetVault = vaultPath || 'virtual:default';
    await wbStorageService.createFolder(targetVault, folderRel);

    const folderName = folderRel.split('/').pop() || folderRel;
    if (!folders.some((f) => f.path === folderRel)) {
      set({
        folders: [...folders, { name: folderName, path: folderRel, children: [] }],
      });
    }
  },

  setEditorMode: (mode) => set({ editorMode: mode }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setActiveTagFilter: (tag) => set({ activeTagFilter: tag }),

  addMapPin: (pin) =>
    set((s) => {
      const nextPins = s.mapPins.some((p) => p.id === pin.id)
        ? s.mapPins.map((p) => (p.id === pin.id ? pin : p))
        : [...s.mapPins, pin];
      savePersistedPins(nextPins);
      return { mapPins: nextPins };
    }),
  removeMapPin: (pinId) =>
    set((s) => {
      const nextPins = s.mapPins.filter((p) => p.id !== pinId);
      savePersistedPins(nextPins);
      return { mapPins: nextPins };
    }),
  setActiveMapImage: (url) =>
    set((s) => {
      if (s.activeAtlasMapId) {
        const nextMaps = s.atlasMaps.map((m) =>
          m.id === s.activeAtlasMapId ? { ...m, mode: 'image' as const, imageUrl: url, updatedAt: Date.now() } : m
        );
        savePersistedAtlasMaps(nextMaps, s.activeAtlasMapId);
        return { activeMapImage: url, atlasMaps: nextMaps };
      }
      if (url) {
        const id = `atlas_${Date.now()}`;
        const newMap: WBAtlasMap = {
          id,
          name: 'World Map',
          scope: 'world',
          mode: 'image',
          imageUrl: url,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        const nextMaps = [...s.atlasMaps, newMap];
        savePersistedAtlasMaps(nextMaps, id);
        return { activeMapImage: url, atlasMaps: nextMaps, activeAtlasMapId: id };
      }
      return { activeMapImage: url };
    }),
  createAtlasMap: (name, scope = 'world', mode = 'atlas', imageUrl = null) => {
    const id = `atlas_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();
    const newMap: WBAtlasMap = {
      id,
      name: name.trim() || 'New Atlas',
      scope,
      mode,
      atlasData:
        mode === 'atlas'
          ? createDefaultAtlasData({
              seed: `${name.trim() || 'atlas'}-${now.toString(36).slice(-4)}`,
              preset: scope === 'city' ? 'region' : 'continent',
            })
          : undefined,
      imageUrl: mode === 'image' ? imageUrl : null,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => {
      const nextMaps = [...s.atlasMaps, newMap];
      savePersistedAtlasMaps(nextMaps, id);
      return {
        atlasMaps: nextMaps,
        activeAtlasMapId: id,
        activeMapImage: newMap.imageUrl ?? null,
      };
    });
    return id;
  },
  selectAtlasMap: (mapId) =>
    set((s) => {
      const target = s.atlasMaps.find((m) => m.id === mapId);
      if (!target) return s;
      savePersistedAtlasMaps(s.atlasMaps, mapId);
      return {
        activeAtlasMapId: mapId,
        activeMapImage: target.imageUrl ?? null,
      };
    }),
  updateAtlasMap: (mapId, updates) =>
    set((s) => {
      const nextMaps = s.atlasMaps.map((m) =>
        m.id === mapId ? { ...m, ...updates, updatedAt: Date.now() } : m
      );
      savePersistedAtlasMaps(nextMaps, s.activeAtlasMapId);
      const active = nextMaps.find((m) => m.id === s.activeAtlasMapId);
      return {
        atlasMaps: nextMaps,
        activeMapImage: active?.imageUrl ?? s.activeMapImage,
      };
    }),
  updateAtlasData: (mapId, updater) =>
    set((s) => {
      const nextMaps = s.atlasMaps.map((m) => {
        if (m.id !== mapId) return m;
        const base = m.atlasData ?? createDefaultAtlasData();
        return {
          ...m,
          mode: 'atlas' as const,
          atlasData: updater(base),
          updatedAt: Date.now(),
        };
      });
      savePersistedAtlasMaps(nextMaps, s.activeAtlasMapId);
      return { atlasMaps: nextMaps };
    }),
  deleteAtlasMap: (mapId) =>
    set((s) => {
      const nextMaps = s.atlasMaps.filter((m) => m.id !== mapId);
      const nextActiveId =
        s.activeAtlasMapId === mapId ? nextMaps[0]?.id ?? null : s.activeAtlasMapId;
      const nextPins = s.mapPins.filter((p) => p.mapId !== mapId);
      savePersistedAtlasMaps(nextMaps, nextActiveId);
      savePersistedPins(nextPins);
      const active = nextMaps.find((m) => m.id === nextActiveId);
      return {
        atlasMaps: nextMaps,
        activeAtlasMapId: nextActiveId,
        activeMapImage: active?.imageUrl ?? null,
        mapPins: nextPins,
      };
    }),
  restoreRussianStarterNotes: async () => {
    wbStorageService.restoreRussianStarterNotes();
    await get().initVault('virtual:default');
  },
  restoreEnglishStarterNotes: async () => {
    wbStorageService.restoreEnglishStarterNotes();
    await get().initVault('virtual:default');
  },
}));
