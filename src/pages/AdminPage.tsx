import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { RegulatorienVerwaltung, EsgKategorienKriterien, LieferantenStammdaten, EsgDatenmeldung, DokumenteZertifikate } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { RegulatorienVerwaltungDialog } from '@/components/dialogs/RegulatorienVerwaltungDialog';
import { RegulatorienVerwaltungViewDialog } from '@/components/dialogs/RegulatorienVerwaltungViewDialog';
import { EsgKategorienKriterienDialog } from '@/components/dialogs/EsgKategorienKriterienDialog';
import { EsgKategorienKriterienViewDialog } from '@/components/dialogs/EsgKategorienKriterienViewDialog';
import { LieferantenStammdatenDialog } from '@/components/dialogs/LieferantenStammdatenDialog';
import { LieferantenStammdatenViewDialog } from '@/components/dialogs/LieferantenStammdatenViewDialog';
import { EsgDatenmeldungDialog } from '@/components/dialogs/EsgDatenmeldungDialog';
import { EsgDatenmeldungViewDialog } from '@/components/dialogs/EsgDatenmeldungViewDialog';
import { DokumenteZertifikateDialog } from '@/components/dialogs/DokumenteZertifikateDialog';
import { DokumenteZertifikateViewDialog } from '@/components/dialogs/DokumenteZertifikateViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconPencil, IconTrash, IconPlus, IconFilter, IconX, IconArrowsUpDown, IconArrowUp, IconArrowDown, IconSearch, IconCopy, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function fmtDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

// Field metadata per entity for bulk edit and column filters
const REGULATORIENVERWALTUNG_FIELDS = [
  { key: 'regulierung_name', label: 'Name der Regulierung', type: 'string/text' },
  { key: 'regulierung_kuerzel', label: 'Kuerzel / Abkuerzung', type: 'string/text' },
  { key: 'regulierung_beschreibung', label: 'Beschreibung der Anforderungen', type: 'string/textarea' },
  { key: 'esg_bereich', label: 'ESG-Bereich', type: 'lookup/radio', options: [{ key: 'environmental', label: 'Environmental (Umwelt)' }, { key: 'social', label: 'Social (Soziales)' }, { key: 'governance', label: 'Governance (Unternehmensführung)' }, { key: 'uebergreifend', label: 'Uebergreifend (E+S+G)' }] },
  { key: 'gueltig_ab', label: 'Gueltig ab', type: 'date/date' },
  { key: 'gueltig_bis', label: 'Gueltig bis (optional)', type: 'date/date' },
  { key: 'regulierung_status', label: 'Status', type: 'lookup/radio', options: [{ key: 'aktiv', label: 'Aktiv' }, { key: 'in_vorbereitung', label: 'In Vorbereitung' }, { key: 'ausgelaufen', label: 'Ausgelaufen' }] },
  { key: 'berichtsrahmen', label: 'Berichtsrahmen / Standards', type: 'multiplelookup/checkbox', options: [{ key: 'csrd', label: 'CSRD' }, { key: 'eu_taxonomie', label: 'EU-Taxonomie' }, { key: 'sfdr', label: 'SFDR' }, { key: 'lksg', label: 'LkSG' }, { key: 'gri', label: 'GRI' }, { key: 'tcfd', label: 'TCFD' }, { key: 'esrs', label: 'ESRS' }, { key: 'iso_14001', label: 'ISO 14001' }, { key: 'sa8000', label: 'SA8000' }, { key: 'sonstige', label: 'Sonstige' }] },
  { key: 'quelle_url', label: 'Quelle / Offizielle URL', type: 'string/url' },
  { key: 'pflichtanforderungen', label: 'Konkrete Pflichtanforderungen', type: 'string/textarea' },
  { key: 'anmerkungen', label: 'Interne Anmerkungen', type: 'string/textarea' },
];
const ESGKATEGORIENKRITERIEN_FIELDS = [
  { key: 'kategorie_name', label: 'Name der Metrik / des Kriteriums', type: 'string/text' },
  { key: 'kategorie_esg_bereich', label: 'ESG-Bereich', type: 'lookup/radio', options: [{ key: 'environmental', label: 'Environmental (Umwelt)' }, { key: 'social', label: 'Social (Soziales)' }, { key: 'governance', label: 'Governance (Unternehmensführung)' }] },
  { key: 'kategorie_beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'messeinheit', label: 'Masseinheit', type: 'string/text' },
  { key: 'messfrequenz', label: 'Messfrequenz', type: 'lookup/select', options: [{ key: 'taeglich', label: 'Taeglich' }, { key: 'woechentlich', label: 'Woechentlich' }, { key: 'monatlich', label: 'Monatlich' }, { key: 'quartalsweise', label: 'Quartalsweise' }, { key: 'jaehrlich', label: 'Jaehrlich' }, { key: 'einmalig', label: 'Einmalig' }] },
  { key: 'zugehoerige_regulierung', label: 'Zugehoerige Regulierung(en)', type: 'applookup/select', targetEntity: 'regulatorien_verwaltung', targetAppId: 'REGULATORIEN_VERWALTUNG', displayField: 'regulierung_name' },
  { key: 'zielwert', label: 'Zielwert / Grenzwert', type: 'number' },
  { key: 'ist_pflichtfeld', label: 'Pflichtangabe fuer Berichterstattung', type: 'bool' },
  { key: 'datenquelle_typ', label: 'Typische Datenquelle', type: 'lookup/select', options: [{ key: 'intern_messsystem', label: 'Internes Messsystem' }, { key: 'lieferant', label: 'Lieferantenangabe' }, { key: 'zertifikat', label: 'Zertifikat / Pruefbericht' }, { key: 'energierechnung', label: 'Energierechnung' }, { key: 'hr_system', label: 'HR-System' }, { key: 'finanzsystem', label: 'Finanzsystem' }, { key: 'sonstige', label: 'Sonstige' }] },
  { key: 'kategorie_anmerkungen', label: 'Anmerkungen', type: 'string/textarea' },
];
const LIEFERANTENSTAMMDATEN_FIELDS = [
  { key: 'firmenname', label: 'Firmenname', type: 'string/text' },
  { key: 'lieferantennummer', label: 'Lieferantennummer', type: 'string/text' },
  { key: 'branche', label: 'Branche', type: 'lookup/select', options: [{ key: 'fertigung', label: 'Fertigung / Produktion' }, { key: 'rohstoffe', label: 'Rohstoffe / Bergbau' }, { key: 'logistik', label: 'Logistik / Transport' }, { key: 'it_technologie', label: 'IT / Technologie' }, { key: 'energie', label: 'Energie' }, { key: 'landwirtschaft', label: 'Landwirtschaft / Lebensmittel' }, { key: 'textil', label: 'Textil / Bekleidung' }, { key: 'chemie', label: 'Chemie' }, { key: 'bau', label: 'Bau' }, { key: 'dienstleistungen', label: 'Dienstleistungen' }, { key: 'sonstige', label: 'Sonstige' }] },
  { key: 'ansprechpartner_vorname', label: 'Vorname des Ansprechpartners', type: 'string/text' },
  { key: 'ansprechpartner_nachname', label: 'Nachname des Ansprechpartners', type: 'string/text' },
  { key: 'ansprechpartner_email', label: 'E-Mail des Ansprechpartners', type: 'string/email' },
  { key: 'ansprechpartner_telefon', label: 'Telefon des Ansprechpartners', type: 'string/tel' },
  { key: 'strasse', label: 'Strasse', type: 'string/text' },
  { key: 'hausnummer', label: 'Hausnummer', type: 'string/text' },
  { key: 'plz', label: 'Postleitzahl', type: 'string/text' },
  { key: 'stadt', label: 'Stadt', type: 'string/text' },
  { key: 'land', label: 'Land', type: 'string/text' },
  { key: 'risikoeinstufung', label: 'Risikoeinstufung', type: 'lookup/radio', options: [{ key: 'niedrig', label: 'Niedrig' }, { key: 'mittel', label: 'Mittel' }, { key: 'hoch', label: 'Hoch' }, { key: 'kritisch', label: 'Kritisch' }] },
  { key: 'esg_reifegrad', label: 'ESG-Reifegrad des Lieferanten', type: 'lookup/select', options: [{ key: 'nicht_bewertet', label: 'Nicht bewertet' }, { key: 'stufe_1', label: 'Einstieg (Stufe 1)' }, { key: 'stufe_2', label: 'Grundlegend (Stufe 2)' }, { key: 'stufe_3', label: 'Fortgeschritten (Stufe 3)' }, { key: 'stufe_4', label: 'Fuehrend (Stufe 4)' }] },
  { key: 'lieferant_aktiv', label: 'Lieferant aktiv', type: 'bool' },
  { key: 'lieferant_anmerkungen', label: 'Interne Anmerkungen zum Lieferanten', type: 'string/textarea' },
];
const ESGDATENMELDUNG_FIELDS = [
  { key: 'berichtszeitraum_von', label: 'Berichtszeitraum von', type: 'date/date' },
  { key: 'berichtszeitraum_bis', label: 'Berichtszeitraum bis', type: 'date/date' },
  { key: 'meldungstyp', label: 'Meldungstyp', type: 'lookup/radio', options: [{ key: 'intern', label: 'Interne Messung' }, { key: 'lieferant', label: 'Lieferantenangabe' }, { key: 'drittanbieter', label: 'Drittanbieter-Pruefung' }] },
  { key: 'esg_kategorie_ref', label: 'ESG-Kategorie / Metrik', type: 'applookup/select', targetEntity: 'esg_kategorien_&_kriterien', targetAppId: 'ESG_KATEGORIEN_KRITERIEN', displayField: 'kategorie_name' },
  { key: 'lieferant_ref', label: 'Lieferant (falls Lieferantenangabe)', type: 'applookup/select', targetEntity: 'lieferanten_stammdaten', targetAppId: 'LIEFERANTEN_STAMMDATEN', displayField: 'firmenname' },
  { key: 'gemessener_wert', label: 'Gemessener Wert', type: 'number' },
  { key: 'wert_einheit', label: 'Einheit des Wertes', type: 'string/text' },
  { key: 'datenquelle_beschreibung', label: 'Datenquelle / Methodik', type: 'string/textarea' },
  { key: 'verifizierungsstatus', label: 'Verifizierungsstatus', type: 'lookup/select', options: [{ key: 'nicht_verifiziert', label: 'Nicht verifiziert' }, { key: 'intern_geprueft', label: 'Intern geprueft' }, { key: 'extern_verifiziert', label: 'Extern verifiziert' }, { key: 'zertifiziert', label: 'Zertifiziert' }] },
  { key: 'verantwortlicher_vorname', label: 'Vorname der verantwortlichen Person', type: 'string/text' },
  { key: 'verantwortlicher_nachname', label: 'Nachname der verantwortlichen Person', type: 'string/text' },
  { key: 'eingabedatum', label: 'Datum der Erfassung', type: 'date/date' },
  { key: 'meldung_kommentar', label: 'Kommentar / Anmerkungen', type: 'string/textarea' },
];
const DOKUMENTEZERTIFIKATE_FIELDS = [
  { key: 'dokument_titel', label: 'Dokumenttitel', type: 'string/text' },
  { key: 'dokumenttyp', label: 'Dokumenttyp', type: 'lookup/select', options: [{ key: 'iso_zertifikat', label: 'ISO-Zertifikat' }, { key: 'pruefbericht', label: 'Pruefbericht / Audit-Bericht' }, { key: 'lieferantenerklaerung', label: 'Lieferantenerklaerung' }, { key: 'energieausweis', label: 'Energieausweis' }, { key: 'emissionsbericht', label: 'Emissionsbericht' }, { key: 'nachhaltigkeitsbericht', label: 'Nachhaltigkeitsbericht' }, { key: 'verhaltenskodex', label: 'Verhaltenskodex-Bestaetigung' }, { key: 'sonstiger_nachweis', label: 'Sonstiger Nachweis' }] },
  { key: 'dokument_datei', label: 'Dokument hochladen (PDF, Bild, etc.)', type: 'file' },
  { key: 'dok_lieferant_ref', label: 'Zugehöriger Lieferant', type: 'applookup/select', targetEntity: 'lieferanten_stammdaten', targetAppId: 'LIEFERANTEN_STAMMDATEN', displayField: 'firmenname' },
  { key: 'dok_esg_meldung_ref', label: 'Zugehoerige ESG-Meldung', type: 'applookup/select', targetEntity: 'esg_datenmeldung', targetAppId: 'ESG_DATENMELDUNG', displayField: 'wert_einheit' },
  { key: 'ausstellungsdatum', label: 'Ausstellungsdatum', type: 'date/date' },
  { key: 'ablaufdatum', label: 'Ablaufdatum (falls zutreffend)', type: 'date/date' },
  { key: 'aussteller', label: 'Aussteller / Zertifizierungsstelle', type: 'string/text' },
  { key: 'dokument_beschreibung', label: 'Beschreibung / Inhalt des Dokuments', type: 'string/textarea' },
  { key: 'hochgeladen_vorname', label: 'Vorname der hochladenden Person', type: 'string/text' },
  { key: 'hochgeladen_nachname', label: 'Nachname der hochladenden Person', type: 'string/text' },
  { key: 'hochgeladen_am', label: 'Hochgeladen am', type: 'date/date' },
];

const ENTITY_TABS = [
  { key: 'regulatorien_verwaltung', label: 'Regulatorien-Verwaltung', pascal: 'RegulatorienVerwaltung' },
  { key: 'esg_kategorien_&_kriterien', label: 'ESG-Kategorien & Kriterien', pascal: 'EsgKategorienKriterien' },
  { key: 'lieferanten_stammdaten', label: 'Lieferanten-Stammdaten', pascal: 'LieferantenStammdaten' },
  { key: 'esg_datenmeldung', label: 'ESG-Datenmeldung', pascal: 'EsgDatenmeldung' },
  { key: 'dokumente_&_zertifikate', label: 'Dokumente & Zertifikate', pascal: 'DokumenteZertifikate' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('regulatorien_verwaltung');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    'regulatorien_verwaltung': new Set(),
    'esg_kategorien_&_kriterien': new Set(),
    'lieferanten_stammdaten': new Set(),
    'esg_datenmeldung': new Set(),
    'dokumente_&_zertifikate': new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    'regulatorien_verwaltung': {},
    'esg_kategorien_&_kriterien': {},
    'lieferanten_stammdaten': {},
    'esg_datenmeldung': {},
    'dokumente_&_zertifikate': {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'regulatorien_verwaltung': return (data as any).regulatorienVerwaltung as RegulatorienVerwaltung[] ?? [];
      case 'esg_kategorien_&_kriterien': return (data as any).esgKategorienKriterien as EsgKategorienKriterien[] ?? [];
      case 'lieferanten_stammdaten': return (data as any).lieferantenStammdaten as LieferantenStammdaten[] ?? [];
      case 'esg_datenmeldung': return (data as any).esgDatenmeldung as EsgDatenmeldung[] ?? [];
      case 'dokumente_&_zertifikate': return (data as any).dokumenteZertifikate as DokumenteZertifikate[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'esg_kategorien_&_kriterien':
        lists.regulatorien_verwaltungList = (data as any).regulatorienVerwaltung ?? [];
        break;
      case 'esg_datenmeldung':
        lists.esgKategorienKriterienList = (data as any).esgKategorienKriterien ?? [];
        lists.lieferanten_stammdatenList = (data as any).lieferantenStammdaten ?? [];
        break;
      case 'dokumente_&_zertifikate':
        lists.lieferanten_stammdatenList = (data as any).lieferantenStammdaten ?? [];
        lists.esg_datenmeldungList = (data as any).esgDatenmeldung ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'esg_kategorien_&_kriterien' && fieldKey === 'zugehoerige_regulierung') {
      const match = (lists.regulatorien_verwaltungList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.regulierung_name ?? '—';
    }
    if (entity === 'esg_datenmeldung' && fieldKey === 'esg_kategorie_ref') {
      const match = (lists.esgKategorienKriterienList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.kategorie_name ?? '—';
    }
    if (entity === 'esg_datenmeldung' && fieldKey === 'lieferant_ref') {
      const match = (lists.lieferanten_stammdatenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.firmenname ?? '—';
    }
    if (entity === 'dokumente_&_zertifikate' && fieldKey === 'dok_lieferant_ref') {
      const match = (lists.lieferanten_stammdatenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.firmenname ?? '—';
    }
    if (entity === 'dokumente_&_zertifikate' && fieldKey === 'dok_esg_meldung_ref') {
      const match = (lists.esg_datenmeldungList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.wert_einheit ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'regulatorien_verwaltung': return REGULATORIENVERWALTUNG_FIELDS;
      case 'esg_kategorien_&_kriterien': return ESGKATEGORIENKRITERIEN_FIELDS;
      case 'lieferanten_stammdaten': return LIEFERANTENSTAMMDATEN_FIELDS;
      case 'esg_datenmeldung': return ESGDATENMELDUNG_FIELDS;
      case 'dokumente_&_zertifikate': return DOKUMENTEZERTIFIKATE_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'regulatorien_verwaltung': return {
        create: (fields: any) => LivingAppsService.createRegulatorienVerwaltungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateRegulatorienVerwaltungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteRegulatorienVerwaltungEntry(id),
      };
      case 'esg_kategorien_&_kriterien': return {
        create: (fields: any) => LivingAppsService.createEsgKategorienKriterienEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgKategorienKriterienEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgKategorienKriterienEntry(id),
      };
      case 'lieferanten_stammdaten': return {
        create: (fields: any) => LivingAppsService.createLieferantenStammdatenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateLieferantenStammdatenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteLieferantenStammdatenEntry(id),
      };
      case 'esg_datenmeldung': return {
        create: (fields: any) => LivingAppsService.createEsgDatenmeldungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgDatenmeldungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgDatenmeldungEntry(id),
      };
      case 'dokumente_&_zertifikate': return {
        create: (fields: any) => LivingAppsService.createDokumenteZertifikateEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateDokumenteZertifikateEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteDokumenteZertifikateEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <IconFilter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <IconPencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <IconCopy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <IconTrash className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <IconX className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key} className="text-muted-foreground">{fmtDate(val)}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'regulatorien_verwaltung' || dialogState?.entity === 'regulatorien_verwaltung') && (
        <RegulatorienVerwaltungDialog
          open={createEntity === 'regulatorien_verwaltung' || dialogState?.entity === 'regulatorien_verwaltung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'regulatorien_verwaltung' ? handleUpdate : (fields: any) => handleCreate('regulatorien_verwaltung', fields)}
          defaultValues={dialogState?.entity === 'regulatorien_verwaltung' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['RegulatorienVerwaltung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['RegulatorienVerwaltung']}
        />
      )}
      {(createEntity === 'esg_kategorien_&_kriterien' || dialogState?.entity === 'esg_kategorien_&_kriterien') && (
        <EsgKategorienKriterienDialog
          open={createEntity === 'esg_kategorien_&_kriterien' || dialogState?.entity === 'esg_kategorien_&_kriterien'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_kategorien_&_kriterien' ? handleUpdate : (fields: any) => handleCreate('esg_kategorien_&_kriterien', fields)}
          defaultValues={dialogState?.entity === 'esg_kategorien_&_kriterien' ? dialogState.record?.fields : undefined}
          regulatorien_verwaltungList={(data as any).regulatorienVerwaltung ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['EsgKategorienKriterien']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgKategorienKriterien']}
        />
      )}
      {(createEntity === 'lieferanten_stammdaten' || dialogState?.entity === 'lieferanten_stammdaten') && (
        <LieferantenStammdatenDialog
          open={createEntity === 'lieferanten_stammdaten' || dialogState?.entity === 'lieferanten_stammdaten'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'lieferanten_stammdaten' ? handleUpdate : (fields: any) => handleCreate('lieferanten_stammdaten', fields)}
          defaultValues={dialogState?.entity === 'lieferanten_stammdaten' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['LieferantenStammdaten']}
          enablePhotoLocation={AI_PHOTO_LOCATION['LieferantenStammdaten']}
        />
      )}
      {(createEntity === 'esg_datenmeldung' || dialogState?.entity === 'esg_datenmeldung') && (
        <EsgDatenmeldungDialog
          open={createEntity === 'esg_datenmeldung' || dialogState?.entity === 'esg_datenmeldung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_datenmeldung' ? handleUpdate : (fields: any) => handleCreate('esg_datenmeldung', fields)}
          defaultValues={dialogState?.entity === 'esg_datenmeldung' ? dialogState.record?.fields : undefined}
          esgKategorienKriterienList={(data as any).esgKategorienKriterien ?? []}
          lieferanten_stammdatenList={(data as any).lieferantenStammdaten ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['EsgDatenmeldung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgDatenmeldung']}
        />
      )}
      {(createEntity === 'dokumente_&_zertifikate' || dialogState?.entity === 'dokumente_&_zertifikate') && (
        <DokumenteZertifikateDialog
          open={createEntity === 'dokumente_&_zertifikate' || dialogState?.entity === 'dokumente_&_zertifikate'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'dokumente_&_zertifikate' ? handleUpdate : (fields: any) => handleCreate('dokumente_&_zertifikate', fields)}
          defaultValues={dialogState?.entity === 'dokumente_&_zertifikate' ? dialogState.record?.fields : undefined}
          lieferanten_stammdatenList={(data as any).lieferantenStammdaten ?? []}
          esg_datenmeldungList={(data as any).esgDatenmeldung ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['DokumenteZertifikate']}
          enablePhotoLocation={AI_PHOTO_LOCATION['DokumenteZertifikate']}
        />
      )}
      {viewState?.entity === 'regulatorien_verwaltung' && (
        <RegulatorienVerwaltungViewDialog
          open={viewState?.entity === 'regulatorien_verwaltung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'regulatorien_verwaltung', record: r }); }}
        />
      )}
      {viewState?.entity === 'esg_kategorien_&_kriterien' && (
        <EsgKategorienKriterienViewDialog
          open={viewState?.entity === 'esg_kategorien_&_kriterien'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_kategorien_&_kriterien', record: r }); }}
          regulatorien_verwaltungList={(data as any).regulatorienVerwaltung ?? []}
        />
      )}
      {viewState?.entity === 'lieferanten_stammdaten' && (
        <LieferantenStammdatenViewDialog
          open={viewState?.entity === 'lieferanten_stammdaten'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'lieferanten_stammdaten', record: r }); }}
        />
      )}
      {viewState?.entity === 'esg_datenmeldung' && (
        <EsgDatenmeldungViewDialog
          open={viewState?.entity === 'esg_datenmeldung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_datenmeldung', record: r }); }}
          esgKategorienKriterienList={(data as any).esgKategorienKriterien ?? []}
          lieferanten_stammdatenList={(data as any).lieferantenStammdaten ?? []}
        />
      )}
      {viewState?.entity === 'dokumente_&_zertifikate' && (
        <DokumenteZertifikateViewDialog
          open={viewState?.entity === 'dokumente_&_zertifikate'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'dokumente_&_zertifikate', record: r }); }}
          lieferanten_stammdatenList={(data as any).lieferantenStammdaten ?? []}
          esg_datenmeldungList={(data as any).esgDatenmeldung ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}