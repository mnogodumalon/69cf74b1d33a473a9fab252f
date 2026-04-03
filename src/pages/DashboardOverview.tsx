import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichEsgKategorienKriterien, enrichEsgDatenmeldung, enrichDokumenteZertifikate } from '@/lib/enrich';
import type { EnrichedEsgDatenmeldung } from '@/types/enriched';
import type { LieferantenStammdaten } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconPlus, IconPencil, IconTrash, IconBuildingFactory2,
  IconShield, IconLeaf, IconUsers, IconScale,
  IconClipboardList, IconAlertTriangle, IconCircleCheck,
  IconClock, IconFileCheck
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { LieferantenStammdatenDialog } from '@/components/dialogs/LieferantenStammdatenDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

const APPGROUP_ID = '69cf74b1d33a473a9fab252f';
const REPAIR_ENDPOINT = '/claude/build/repair';

const RISIKO_COLOR: Record<string, string> = {
  niedrig: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  mittel: 'bg-amber-100 text-amber-800 border-amber-200',
  hoch: 'bg-orange-100 text-orange-800 border-orange-200',
  kritisch: 'bg-red-100 text-red-800 border-red-200',
};

const VERIF_COLOR: Record<string, string> = {
  nicht_verifiziert: 'bg-slate-100 text-slate-600 border-slate-200',
  intern_geprueft: 'bg-blue-100 text-blue-800 border-blue-200',
  extern_verifiziert: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  zertifiziert: 'bg-violet-100 text-violet-800 border-violet-200',
};

const ESG_BEREICH_ICON: Record<string, React.ReactNode> = {
  environmental: <IconLeaf size={14} className="shrink-0" />,
  social: <IconUsers size={14} className="shrink-0" />,
  governance: <IconScale size={14} className="shrink-0" />,
  uebergreifend: <IconShield size={14} className="shrink-0" />,
};

type ActiveTab = 'lieferanten' | 'meldungen';

export default function DashboardOverview() {
  const {
    regulatorienVerwaltung, esgKategorienKriterien, lieferantenStammdaten, esgDatenmeldung, dokumenteZertifikate,
    regulatorienVerwaltungMap, esgKategorienKriterienMap, lieferantenStammdatenMap, esgDatenmeldungMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedEsgKategorienKriterien = enrichEsgKategorienKriterien(esgKategorienKriterien, { regulatorienVerwaltungMap });
  const enrichedEsgDatenmeldung = enrichEsgDatenmeldung(esgDatenmeldung, { esgKategorienKriterienMap, lieferantenStammdatenMap });
  const enrichedDokumenteZertifikate = enrichDokumenteZertifikate(dokumenteZertifikate, { lieferantenStammdatenMap, esgDatenmeldungMap });

  const [activeTab, setActiveTab] = useState<ActiveTab>('lieferanten');
  const [risikoFilter, setRisikoFilter] = useState<string>('alle');
  const [lieferantDialog, setLieferantDialog] = useState(false);
  const [editLieferant, setEditLieferant] = useState<LieferantenStammdaten | null>(null);
  const [deleteLieferant, setDeleteLieferant] = useState<LieferantenStammdaten | null>(null);

  const [deleteMeldung, setDeleteMeldung] = useState<EnrichedEsgDatenmeldung | null>(null);
  const [verifFilter, setVerifFilter] = useState<string>('alle');

  // ALL hooks MUST be before early returns
  const filteredLieferanten = useMemo(() => {
    if (risikoFilter === 'alle') return lieferantenStammdaten;
    return lieferantenStammdaten.filter(l => l.fields.risikoeinstufung?.key === risikoFilter);
  }, [lieferantenStammdaten, risikoFilter]);

  const filteredMeldungen = useMemo(() => {
    if (verifFilter === 'alle') return enrichedEsgDatenmeldung;
    return enrichedEsgDatenmeldung.filter(m => m.fields.verifizierungsstatus?.key === verifFilter);
  }, [enrichedEsgDatenmeldung, verifFilter]);

  const kpiData = useMemo(() => {
    const aktiveL = lieferantenStammdaten.filter(l => l.fields.lieferant_aktiv !== false).length;
    const kritischL = lieferantenStammdaten.filter(l => l.fields.risikoeinstufung?.key === 'kritisch' || l.fields.risikoeinstufung?.key === 'hoch').length;
    const offeneMeldungen = esgDatenmeldung.filter(m => m.fields.verifizierungsstatus?.key === 'nicht_verifiziert').length;
    const ablaufendeDoks = dokumenteZertifikate.filter(d => {
      if (!d.fields.ablaufdatum) return false;
      const ablauf = new Date(d.fields.ablaufdatum);
      const inDreißig = new Date();
      inDreißig.setDate(inDreißig.getDate() + 30);
      return ablauf <= inDreißig && ablauf >= new Date();
    }).length;
    return { aktiveL, kritischL, offeneMeldungen, ablaufendeDoks };
  }, [lieferantenStammdaten, esgDatenmeldung, dokumenteZertifikate]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const handleDeleteLieferant = async () => {
    if (!deleteLieferant) return;
    await LivingAppsService.deleteLieferantenStammdatenEntry(deleteLieferant.record_id);
    setDeleteLieferant(null);
    fetchAll();
  };

  const handleDeleteMeldung = async () => {
    if (!deleteMeldung) return;
    await LivingAppsService.deleteEsgDatenmeldungEntry(deleteMeldung.record_id);
    setDeleteMeldung(null);
    fetchAll();
  };

  const risikoOptions = LOOKUP_OPTIONS['lieferanten_stammdaten']?.risikoeinstufung ?? [];

  const verifOptions = LOOKUP_OPTIONS['esg_datenmeldung']?.verifizierungsstatus ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">ESG Compliance Hub</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Übersicht über Lieferanten, Meldungen & Regulatorien</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Aktive Lieferanten"
          value={String(kpiData.aktiveL)}
          description={`von ${lieferantenStammdaten.length} gesamt`}
          icon={<IconBuildingFactory2 size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Hochrisiko-Lieferanten"
          value={String(kpiData.kritischL)}
          description="Hoch / Kritisch"
          icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offene Meldungen"
          value={String(kpiData.offeneMeldungen)}
          description="Noch nicht verifiziert"
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ablaufende Dokumente"
          value={String(kpiData.ablaufendeDoks)}
          description="In den nächsten 30 Tagen"
          icon={<IconFileCheck size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Overview: Regulation Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {['environmental', 'social', 'governance'].map(bereich => {
          const count = esgKategorienKriterien.filter(k => k.fields.kategorie_esg_bereich?.key === bereich).length;
          const opt = LOOKUP_OPTIONS['esg_kategorien_&_kriterien']?.kategorie_esg_bereich?.find(o => o.key === bereich);
          const label = opt?.label ?? bereich;
          const shortLabel = bereich === 'environmental' ? 'E' : bereich === 'social' ? 'S' : 'G';
          const colorClass = bereich === 'environmental'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
            : bereich === 'social'
            ? 'bg-blue-50 border-blue-200 text-blue-700'
            : 'bg-violet-50 border-violet-200 text-violet-700';
          return (
            <div key={bereich} className={`flex items-center gap-3 p-4 rounded-2xl border ${colorClass}`}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm bg-white/60 shrink-0">
                {shortLabel}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm truncate">{label.split(' (')[0]}</div>
                <div className="text-xs opacity-70">{count} Kriterien</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Workspace: Tabs */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        {/* Tab Header */}
        <div className="flex items-center gap-1 px-4 pt-4 border-b border-border pb-0">
          <button
            onClick={() => setActiveTab('lieferanten')}
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors border-b-2 ${
              activeTab === 'lieferanten'
                ? 'border-primary text-primary bg-primary/5'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Lieferanten ({lieferantenStammdaten.length})
          </button>
          <button
            onClick={() => setActiveTab('meldungen')}
            className={`px-4 py-2 text-sm font-medium rounded-t-xl transition-colors border-b-2 ${
              activeTab === 'meldungen'
                ? 'border-primary text-primary bg-primary/5'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            ESG-Meldungen ({esgDatenmeldung.length})
          </button>
        </div>

        <div className="p-4">
          {/* LIEFERANTEN TAB */}
          {activeTab === 'lieferanten' && (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setRisikoFilter('alle')}
                    className={`px-3 py-1.5 text-xs rounded-xl border font-medium transition-colors ${
                      risikoFilter === 'alle' ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
                    }`}
                  >
                    Alle
                  </button>
                  {risikoOptions.map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => setRisikoFilter(opt.key)}
                      className={`px-3 py-1.5 text-xs rounded-xl border font-medium transition-colors ${
                        risikoFilter === opt.key
                          ? 'bg-foreground text-background border-foreground'
                          : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <Button size="sm" onClick={() => { setEditLieferant(null); setLieferantDialog(true); }}>
                  <IconPlus size={14} className="mr-1 shrink-0" />
                  <span className="hidden sm:inline">Lieferant anlegen</span>
                  <span className="sm:hidden">Neu</span>
                </Button>
              </div>

              {/* Lieferanten Grid */}
              {filteredLieferanten.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <IconBuildingFactory2 size={48} className="text-muted-foreground" stroke={1.5} />
                  <p className="text-sm text-muted-foreground">Keine Lieferanten gefunden</p>
                  <Button size="sm" variant="outline" onClick={() => { setEditLieferant(null); setLieferantDialog(true); }}>
                    <IconPlus size={14} className="mr-1" />Lieferant anlegen
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredLieferanten.map(l => {
                    const risikoKey = l.fields.risikoeinstufung?.key ?? '';
                    const risikoLabel = l.fields.risikoeinstufung?.label ?? '—';
                    const reifegradLabel = l.fields.esg_reifegrad?.label ?? '—';
                    const brancheLabel = l.fields.branche?.label ?? '—';
                    const meldungenCount = esgDatenmeldung.filter(m => {
                      const id = extractRecordId(m.fields.lieferant_ref);
                      return id === l.record_id;
                    }).length;
                    const dokCount = dokumenteZertifikate.filter(d => {
                      const id = extractRecordId(d.fields.dok_lieferant_ref);
                      return id === l.record_id;
                    }).length;

                    return (
                      <div key={l.record_id} className="border border-border rounded-2xl p-4 bg-background hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="min-w-0">
                            <div className="font-semibold text-sm truncate">{l.fields.firmenname ?? '—'}</div>
                            <div className="text-xs text-muted-foreground truncate">{l.fields.lieferantennummer ? `#${l.fields.lieferantennummer}` : brancheLabel}</div>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              onClick={() => { setEditLieferant(l); setLieferantDialog(true); }}
                              className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                            >
                              <IconPencil size={14} />
                            </button>
                            <button
                              onClick={() => setDeleteLieferant(l)}
                              className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            >
                              <IconTrash size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {risikoKey && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${RISIKO_COLOR[risikoKey] ?? 'bg-muted text-muted-foreground border-border'}`}>
                              {risikoLabel}
                            </span>
                          )}
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs border border-border text-muted-foreground">
                            {reifegradLabel}
                          </span>
                          {l.fields.lieferant_aktiv === false && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs border border-red-200 bg-red-50 text-red-600">
                              Inaktiv
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <IconClipboardList size={12} className="shrink-0" />
                            {meldungenCount} Meldungen
                          </span>
                          <span className="flex items-center gap-1">
                            <IconFileCheck size={12} className="shrink-0" />
                            {dokCount} Dokumente
                          </span>
                        </div>

                        {(l.fields.ansprechpartner_vorname || l.fields.ansprechpartner_nachname) && (
                          <div className="mt-2 pt-2 border-t border-border text-xs text-muted-foreground truncate">
                            {[l.fields.ansprechpartner_vorname, l.fields.ansprechpartner_nachname].filter(Boolean).join(' ')}
                            {l.fields.ansprechpartner_email && ` · ${l.fields.ansprechpartner_email}`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ESG MELDUNGEN TAB */}
          {activeTab === 'meldungen' && (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setVerifFilter('alle')}
                    className={`px-3 py-1.5 text-xs rounded-xl border font-medium transition-colors ${
                      verifFilter === 'alle' ? 'bg-foreground text-background border-foreground' : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
                    }`}
                  >
                    Alle
                  </button>
                  {verifOptions.map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => setVerifFilter(opt.key)}
                      className={`px-3 py-1.5 text-xs rounded-xl border font-medium transition-colors ${
                        verifFilter === opt.key
                          ? 'bg-foreground text-background border-foreground'
                          : 'border-border text-muted-foreground hover:border-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <a href="#/esg-datenmeldung">
                  <Button size="sm" asChild={false}>
                    <span className="flex items-center gap-1">
                      <IconPlus size={14} className="shrink-0" />
                      <span className="hidden sm:inline">Meldung erfassen</span>
                      <span className="sm:hidden">Neu</span>
                    </span>
                  </Button>
                </a>
              </div>

              {/* Meldungen List */}
              {filteredMeldungen.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <IconClipboardList size={48} className="text-muted-foreground" stroke={1.5} />
                  <p className="text-sm text-muted-foreground">Keine ESG-Meldungen gefunden</p>
                  <a href="#/esg-datenmeldung">
                    <Button size="sm" variant="outline">
                      <IconPlus size={14} className="mr-1" />Meldung erfassen
                    </Button>
                  </a>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground text-xs">Zeitraum</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground text-xs">Kategorie</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground text-xs">Lieferant</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground text-xs">Wert</th>
                        <th className="text-left py-2 px-3 font-medium text-muted-foreground text-xs">Status</th>
                        <th className="py-2 px-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMeldungen.map(m => {
                        const verifKey = m.fields.verifizierungsstatus?.key ?? '';
                        const verifLabel = m.fields.verifizierungsstatus?.label ?? '—';
                        const meldungstypLabel = m.fields.meldungstyp?.label ?? '—';
                        const katId = extractRecordId(m.fields.esg_kategorie_ref);
                        const kategorie = katId ? esgKategorienKriterienMap.get(katId) : undefined;
                        const esgBereichKey = kategorie?.fields?.kategorie_esg_bereich?.key ?? '';

                        return (
                          <tr key={m.record_id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                            <td className="py-2.5 px-3 text-xs text-muted-foreground whitespace-nowrap">
                              {m.fields.berichtszeitraum_von ? formatDate(m.fields.berichtszeitraum_von) : '—'}
                              {m.fields.berichtszeitraum_bis && ` – ${formatDate(m.fields.berichtszeitraum_bis)}`}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {esgBereichKey && ESG_BEREICH_ICON[esgBereichKey]}
                                <span className="truncate text-xs max-w-[120px]">{m.esg_kategorie_refName || meldungstypLabel}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-xs truncate max-w-[120px]">{m.lieferant_refName || '—'}</td>
                            <td className="py-2.5 px-3 text-xs font-medium whitespace-nowrap">
                              {m.fields.gemessener_wert != null ? `${m.fields.gemessener_wert} ${m.fields.wert_einheit ?? ''}`.trim() : '—'}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${VERIF_COLOR[verifKey] ?? 'bg-muted text-muted-foreground border-border'}`}>
                                {verifKey === 'zertifiziert' || verifKey === 'extern_verifiziert'
                                  ? <IconCircleCheck size={11} className="shrink-0" />
                                  : verifKey === 'nicht_verifiziert'
                                  ? <IconClock size={11} className="shrink-0" />
                                  : <IconShield size={11} className="shrink-0" />}
                                {verifLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex gap-1.5 justify-end">
                                <button
                                  onClick={() => setDeleteMeldung(m)}
                                  className="p-1.5 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                                >
                                  <IconTrash size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Regulatorien-Überblick */}
      {regulatorienVerwaltung.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4">
          <h2 className="font-semibold text-sm mb-3 text-foreground">Aktive Regulatorien</h2>
          <div className="flex flex-wrap gap-2">
            {regulatorienVerwaltung
              .filter(r => r.fields.regulierung_status?.key === 'aktiv')
              .map(r => (
                <div key={r.record_id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-background text-xs">
                  <span className="font-medium text-foreground">{r.fields.regulierung_kuerzel ?? r.fields.regulierung_name}</span>
                  {r.fields.esg_bereich && (
                    <span className="text-muted-foreground">{r.fields.esg_bereich.label?.split(' (')[0]}</span>
                  )}
                  {r.fields.berichtsrahmen && r.fields.berichtsrahmen.length > 0 && (
                    <div className="flex gap-1">
                      {r.fields.berichtsrahmen.slice(0, 2).map(b => (
                        <Badge key={b.key} variant="secondary" className="text-xs px-1.5 py-0">{b.label}</Badge>
                      ))}
                      {r.fields.berichtsrahmen.length > 2 && (
                        <span className="text-muted-foreground">+{r.fields.berichtsrahmen.length - 2}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            {regulatorienVerwaltung.filter(r => r.fields.regulierung_status?.key === 'aktiv').length === 0 && (
              <p className="text-xs text-muted-foreground">Keine aktiven Regulatorien</p>
            )}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <LieferantenStammdatenDialog
        open={lieferantDialog}
        onClose={() => { setLieferantDialog(false); setEditLieferant(null); }}
        onSubmit={async (fields) => {
          if (editLieferant) {
            await LivingAppsService.updateLieferantenStammdatenEntry(editLieferant.record_id, fields);
          } else {
            await LivingAppsService.createLieferantenStammdatenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editLieferant?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['LieferantenStammdaten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['LieferantenStammdaten']}
      />

      <ConfirmDialog
        open={!!deleteLieferant}
        title="Lieferant löschen"
        description={`Soll "${deleteLieferant?.fields.firmenname ?? 'Dieser Lieferant'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteLieferant}
        onClose={() => setDeleteLieferant(null)}
      />

      <ConfirmDialog
        open={!!deleteMeldung}
        title="ESG-Meldung löschen"
        description="Soll diese ESG-Meldung wirklich gelöscht werden?"
        onConfirm={handleDeleteMeldung}
        onClose={() => setDeleteMeldung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
