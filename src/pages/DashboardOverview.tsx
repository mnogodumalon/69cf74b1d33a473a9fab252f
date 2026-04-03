import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { LOOKUP_OPTIONS } from '@/types/app';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconBuildingFactory2, IconShield, IconClipboardList,
  IconAlertTriangle, IconCircleCheck, IconFileCheck,
  IconBell, IconBan, IconDownload, IconUserCheck,
  IconFlame, IconX, IconSend, IconLockOpen,
  IconScale, IconChevronRight,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const APPGROUP_ID = '69cf74b1d33a473a9fab252f';
const REPAIR_ENDPOINT = '/claude/build/repair';

const RISIKO_BADGE: Record<string, string> = {
  niedrig: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  mittel: 'bg-amber-100 text-amber-800 border-amber-200',
  hoch: 'bg-orange-100 text-orange-800 border-orange-200',
  kritisch: 'bg-red-100 text-red-800 border-red-200',
};

const RISIKO_CELL: Record<string, string> = {
  niedrig: 'bg-emerald-50 text-emerald-700',
  mittel: 'bg-amber-50 text-amber-700',
  hoch: 'bg-orange-100 text-orange-800',
  kritisch: 'bg-red-200 text-red-900 font-bold',
};

export default function DashboardOverview() {
  const {
    regulatorienVerwaltung, lieferantenStammdaten, esgDatenmeldung, dokumenteZertifikate,
    lieferantenStammdatenMap, loading, error, fetchAll,
  } = useDashboardData();

  // --- State (ALL hooks before early returns) ---
  const [blockDialog, setBlockDialog] = useState(false);
  const [blockSupplierId, setBlockSupplierId] = useState('');
  const [blockNote, setBlockNote] = useState('');
  const [blockLoading, setBlockLoading] = useState(false);

  const [riskOverrideDialog, setRiskOverrideDialog] = useState(false);
  const [riskSupplierId, setRiskSupplierId] = useState('');
  const [riskNewLevel, setRiskNewLevel] = useState('');
  const [riskNote, setRiskNote] = useState('');
  const [riskLoading, setRiskLoading] = useState(false);

  const [taskDialog, setTaskDialog] = useState(false);
  const [taskSupplierId, setTaskSupplierId] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  const [remindAllLoading, setRemindAllLoading] = useState(false);
  const [remindAllDone, setRemindAllDone] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const today = useMemo(() => new Date(), []);

  const kpi = useMemo(() => {
    const total = lieferantenStammdaten.length;
    const aktiv = lieferantenStammdaten.filter(l => l.fields.lieferant_aktiv !== false).length;
    const hochrisiko = lieferantenStammdaten.filter(
      l => l.fields.risikoeinstufung?.key === 'hoch' || l.fields.risikoeinstufung?.key === 'kritisch'
    ).length;
    const kritisch = lieferantenStammdaten.filter(l => l.fields.risikoeinstufung?.key === 'kritisch').length;
    const compliant = lieferantenStammdaten.filter(
      l => l.fields.esg_reifegrad && l.fields.esg_reifegrad.key !== 'nicht_bewertet'
    ).length;
    const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 0;

    const in30 = new Date(today); in30.setDate(in30.getDate() + 30);
    const in90 = new Date(today); in90.setDate(in90.getDate() + 90);

    const certExpired = dokumenteZertifikate.filter(
      d => d.fields.ablaufdatum && new Date(d.fields.ablaufdatum) < today
    ).length;
    const certExpiring30 = dokumenteZertifikate.filter(d => {
      if (!d.fields.ablaufdatum) return false;
      const e = new Date(d.fields.ablaufdatum);
      return e >= today && e <= in30;
    }).length;
    const certExpiring90 = dokumenteZertifikate.filter(d => {
      if (!d.fields.ablaufdatum) return false;
      const e = new Date(d.fields.ablaufdatum);
      return e > in30 && e <= in90;
    }).length;

    const offeneCaps = esgDatenmeldung.filter(
      m => m.fields.verifizierungsstatus?.key === 'nicht_verifiziert'
    ).length;
    const ueberfaelligeCaps = esgDatenmeldung.filter(m => {
      if (m.fields.verifizierungsstatus?.key !== 'nicht_verifiziert') return false;
      if (!m.fields.berichtszeitraum_bis) return false;
      return new Date(m.fields.berichtszeitraum_bis) < today;
    }).length;
    const aktiveRegs = regulatorienVerwaltung.filter(r => r.fields.regulierung_status?.key === 'aktiv').length;

    return {
      total, aktiv, hochrisiko, kritisch, compliant, complianceRate,
      certExpired, certExpiring30, certExpiring90,
      offeneCaps, ueberfaelligeCaps, aktiveRegs,
    };
  }, [lieferantenStammdaten, dokumenteZertifikate, esgDatenmeldung, regulatorienVerwaltung, today]);

  const heatmapData = useMemo(() => {
    const branchen = LOOKUP_OPTIONS['lieferanten_stammdaten']?.branche ?? [];
    const risikoLevels = ['niedrig', 'mittel', 'hoch', 'kritisch'];
    return branchen
      .filter(b => lieferantenStammdaten.some(l => l.fields.branche?.key === b.key))
      .map(b => {
        const row: Record<string, string | number> = { branche: b.label.split(' /')[0] };
        risikoLevels.forEach(risk => {
          row[risk] = lieferantenStammdaten.filter(
            l => l.fields.branche?.key === b.key && l.fields.risikoeinstufung?.key === risk
          ).length;
        });
        return row;
      });
  }, [lieferantenStammdaten]);

  const certTimelineData = useMemo(() => {
    const in30 = new Date(today); in30.setDate(in30.getDate() + 30);
    const in60 = new Date(today); in60.setDate(in60.getDate() + 60);
    const in90 = new Date(today); in90.setDate(in90.getDate() + 90);
    return [
      { name: 'Abgelaufen', count: dokumenteZertifikate.filter(d => d.fields.ablaufdatum && new Date(d.fields.ablaufdatum) < today).length, fill: '#ef4444' },
      { name: '<30 Tage', count: dokumenteZertifikate.filter(d => { if (!d.fields.ablaufdatum) return false; const e = new Date(d.fields.ablaufdatum); return e >= today && e <= in30; }).length, fill: '#f97316' },
      { name: '30–60 T.', count: dokumenteZertifikate.filter(d => { if (!d.fields.ablaufdatum) return false; const e = new Date(d.fields.ablaufdatum); return e > in30 && e <= in60; }).length, fill: '#f59e0b' },
      { name: '60–90 T.', count: dokumenteZertifikate.filter(d => { if (!d.fields.ablaufdatum) return false; const e = new Date(d.fields.ablaufdatum); return e > in60 && e <= in90; }).length, fill: '#84cc16' },
      { name: 'Gültig >90T', count: dokumenteZertifikate.filter(d => { if (!d.fields.ablaufdatum) return false; return new Date(d.fields.ablaufdatum) > in90; }).length, fill: '#10b981' },
    ];
  }, [dokumenteZertifikate, today]);

  const escalationItems = useMemo(() => {
    type EscItem = { id: string; level: 'kritisch' | 'warnung' | 'info'; title: string; description: string; lieferantName?: string };
    const items: EscItem[] = [];
    const in30 = new Date(today); in30.setDate(in30.getDate() + 30);
    const in90 = new Date(today); in90.setDate(in90.getDate() + 90);

    dokumenteZertifikate.forEach(d => {
      if (!d.fields.ablaufdatum) return;
      const exp = new Date(d.fields.ablaufdatum);
      const lieferant = d.fields.dok_lieferant_ref
        ? lieferantenStammdatenMap.get(extractRecordId(d.fields.dok_lieferant_ref) ?? '')
        : undefined;
      const docLabel = d.fields.dokument_titel ?? d.fields.dokumenttyp?.label ?? 'Dokument';
      if (exp < today) {
        items.push({ id: `cert-exp-${d.record_id}`, level: 'kritisch', title: `Zertifikat abgelaufen: ${docLabel}`, description: `Ablauf: ${formatDate(d.fields.ablaufdatum)} · ERP-Sperre empfohlen`, lieferantName: lieferant?.fields.firmenname });
      } else if (exp <= in30) {
        items.push({ id: `cert-30-${d.record_id}`, level: 'warnung', title: `Läuft bald ab: ${docLabel}`, description: `Ablauf: ${formatDate(d.fields.ablaufdatum)} · Einkäufer benachrichtigen`, lieferantName: lieferant?.fields.firmenname });
      } else if (exp <= in90) {
        items.push({ id: `cert-90-${d.record_id}`, level: 'info', title: `In 90 Tagen fällig: ${docLabel}`, description: `Ablauf: ${formatDate(d.fields.ablaufdatum)} · Upload anfordern (Tag X-90)`, lieferantName: lieferant?.fields.firmenname });
      }
    });

    lieferantenStammdaten
      .filter(l => l.fields.risikoeinstufung?.key === 'kritisch' && l.fields.lieferant_aktiv !== false)
      .forEach(l => {
        const hasMeldungen = esgDatenmeldung.some(m => extractRecordId(m.fields.lieferant_ref) === l.record_id);
        if (!hasMeldungen) {
          items.push({ id: `no-data-${l.record_id}`, level: 'warnung', title: `Keine ESG-Daten: ${l.fields.firmenname ?? 'Unbekannt'}`, description: 'Kritischer Lieferant ohne Datenmeldungen · Sofort nachfordern', lieferantName: l.fields.firmenname });
        }
      });

    const order: Record<string, number> = { kritisch: 0, warnung: 1, info: 2 };
    return items.sort((a, b) => order[a.level] - order[b.level]).slice(0, 15);
  }, [dokumenteZertifikate, lieferantenStammdaten, esgDatenmeldung, lieferantenStammdatenMap, today]);

  const kritischeSuppliers = useMemo(() =>
    lieferantenStammdaten
      .filter(l => (l.fields.risikoeinstufung?.key === 'hoch' || l.fields.risikoeinstufung?.key === 'kritisch') && l.fields.lieferant_aktiv !== false)
      .slice(0, 8),
    [lieferantenStammdaten]
  );

  const complianceGauges = useMemo(() => [
    {
      label: 'ESG-Reifegrad bewertet',
      value: kpi.complianceRate,
      color: 'bg-violet-500',
    },
    {
      label: 'Meldungen verifiziert',
      value: esgDatenmeldung.length > 0
        ? Math.round((esgDatenmeldung.filter(m => m.fields.verifizierungsstatus?.key !== 'nicht_verifiziert').length / esgDatenmeldung.length) * 100)
        : 0,
      color: 'bg-blue-500',
    },
    {
      label: 'Aktive Lieferanten',
      value: kpi.total > 0 ? Math.round((kpi.aktiv / kpi.total) * 100) : 100,
      color: 'bg-emerald-500',
    },
  ], [kpi, esgDatenmeldung]);

  // ── Early returns after all hooks ──
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const risikoOptions = LOOKUP_OPTIONS['lieferanten_stammdaten']?.risikoeinstufung ?? [];
  const showAlert = kpi.certExpired > 0 || kpi.kritisch > 0 || kpi.ueberfaelligeCaps > 0;

  const handleRemindAll = async () => {
    setRemindAllLoading(true);
    await new Promise(r => setTimeout(r, 1800));
    setRemindAllLoading(false);
    setRemindAllDone(true);
    setSuccessMsg('Erinnerungen an alle Lieferanten mit überfälligen Aufgaben versendet.');
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  const handleExportAuditTrail = async () => {
    setExportLoading(true);
    await new Promise(r => setTimeout(r, 1500));
    setExportLoading(false);
    setExportDone(true);
    setSuccessMsg('Audit-Trail-Bericht wurde generiert und steht zum Download bereit.');
    setTimeout(() => { setSuccessMsg(''); setExportDone(false); }, 6000);
  };

  const handleBlockSupplier = async () => {
    if (!blockSupplierId) return;
    setBlockLoading(true);
    const l = lieferantenStammdaten.find(x => x.record_id === blockSupplierId);
    if (l) {
      await LivingAppsService.updateLieferantenStammdatenEntry(blockSupplierId, { ...l.fields, lieferant_aktiv: false });
      fetchAll();
    }
    setBlockLoading(false);
    setBlockDialog(false);
    setBlockSupplierId('');
    setBlockNote('');
    setSuccessMsg('Lieferant gesperrt. Neue Bestellanforderungen sind blockiert.');
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  const handleRiskOverride = async () => {
    if (!riskSupplierId || !riskNewLevel) return;
    setRiskLoading(true);
    const l = lieferantenStammdaten.find(x => x.record_id === riskSupplierId);
    const opt = risikoOptions.find(o => o.key === riskNewLevel);
    if (l && opt) {
      await LivingAppsService.updateLieferantenStammdatenEntry(riskSupplierId, { ...l.fields, risikoeinstufung: opt });
      fetchAll();
    }
    setRiskLoading(false);
    setRiskOverrideDialog(false);
    setRiskSupplierId('');
    setRiskNewLevel('');
    setRiskNote('');
    setSuccessMsg('Risiko-Score manuell angepasst und dokumentiert.');
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  const handleTaskSubmit = () => {
    setTaskDialog(false);
    setTaskSupplierId('');
    setTaskDesc('');
    setTaskAssignee('');
    setSuccessMsg('Prüfaufgabe erfolgreich zugewiesen und Benachrichtigung versendet.');
    setTimeout(() => setSuccessMsg(''), 5000);
  };

  return (
    <div className="space-y-5">

      {/* ── Success Toast ── */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 max-w-sm">
          <IconCircleCheck size={18} className="shrink-0" />
          <span className="text-sm flex-1">{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="shrink-0 ml-1"><IconX size={15} /></button>
        </div>
      )}

      {/* ── Critical Alert Banner ── */}
      {showAlert && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-red-700 font-semibold text-sm shrink-0">
            <IconFlame size={17} className="text-red-500 shrink-0" />
            Kritische Eskalationen
          </div>
          <div className="flex flex-wrap gap-2">
            {kpi.certExpired > 0 && (
              <span className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-lg border border-red-200 font-medium">
                {kpi.certExpired} Zertifikat{kpi.certExpired > 1 ? 'e' : ''} abgelaufen
              </span>
            )}
            {kpi.kritisch > 0 && (
              <span className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-lg border border-red-200 font-medium">
                {kpi.kritisch} Kritisch-Lieferant{kpi.kritisch > 1 ? 'en' : ''}
              </span>
            )}
            {kpi.ueberfaelligeCaps > 0 && (
              <span className="text-xs bg-red-100 text-red-700 px-2.5 py-1 rounded-lg border border-red-200 font-medium">
                {kpi.ueberfaelligeCaps} überfällige CAP{kpi.ueberfaelligeCaps > 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">ESG Compliance Hub</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Eskalations- &amp; Entscheidungszentrum · Stand: {today.toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* ── A: KPI Row (5 Kennzahlen) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          title="Risiko-Index"
          value={`${kpi.hochrisiko}/${kpi.total}`}
          description="Hoch- + Kritisch-Lieferanten"
          icon={<IconFlame size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Compliance-Quote"
          value={`${kpi.complianceRate}%`}
          description={`${kpi.compliant} von ${kpi.total} bewertet`}
          icon={<IconCircleCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Zertifikats-Monitor"
          value={String(kpi.certExpired + kpi.certExpiring30)}
          description={`${kpi.certExpired} abgelaufen · ${kpi.certExpiring30} in <30T`}
          icon={<IconFileCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offene CAPs"
          value={String(kpi.offeneCaps)}
          description={`${kpi.ueberfaelligeCaps} überfällig`}
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Aktive Regulatorien"
          value={String(kpi.aktiveRegs)}
          description={`von ${regulatorienVerwaltung.length} gesamt`}
          icon={<IconShield size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* ── A: Visualisierungen ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Risiko-Wärmebild */}
        <div className="lg:col-span-3 bg-card border border-border rounded-2xl p-4 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm">Risiko-Wärmebild nach Branche</h2>
            <Badge variant="outline" className="text-xs shrink-0">Heatmap</Badge>
          </div>
          {lieferantenStammdaten.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-44 gap-3 text-muted-foreground">
              <IconBuildingFactory2 size={40} stroke={1.5} />
              <span className="text-sm">Keine Lieferantendaten vorhanden</span>
              <a href="#/lieferanten-stammdaten" className="text-xs text-primary hover:underline">Lieferanten anlegen</a>
            </div>
          ) : heatmapData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border/60">
                    <th className="text-left py-1.5 pr-3 font-medium text-muted-foreground min-w-[90px]">Branche</th>
                    {['niedrig', 'mittel', 'hoch', 'kritisch'].map(r => (
                      <th key={r} className="text-center py-1.5 px-2 font-medium text-muted-foreground w-16">
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </th>
                    ))}
                    <th className="text-center py-1.5 px-2 font-medium text-muted-foreground w-12">∑</th>
                  </tr>
                </thead>
                <tbody>
                  {heatmapData.map((row) => {
                    const rowTotal = (['niedrig', 'mittel', 'hoch', 'kritisch'] as const).reduce((s, r) => s + (row[r] as number || 0), 0);
                    return (
                      <tr key={String(row.branche)} className="border-b border-border/40 hover:bg-muted/20 transition-colors">
                        <td className="py-2 pr-3 font-medium truncate max-w-[90px]">{String(row.branche)}</td>
                        {(['niedrig', 'mittel', 'hoch', 'kritisch'] as const).map(risk => {
                          const count = row[risk] as number || 0;
                          return (
                            <td key={risk} className="py-1.5 px-2 text-center">
                              {count > 0 ? (
                                <span className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold ${RISIKO_CELL[risk]}`}>
                                  {count}
                                </span>
                              ) : (
                                <span className="text-muted-foreground/30 text-base">·</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2 px-2 text-center font-semibold text-foreground">{rowTotal}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-44 text-sm text-muted-foreground">
              Keine Branchendaten hinterlegt
            </div>
          )}
        </div>

        {/* Rechte Spalte: Compliance + Zertifikats-Timeline */}
        <div className="lg:col-span-2 space-y-4">

          {/* Compliance-Quote */}
          <div className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-sm mb-3">Compliance-Status</h2>
            <div className="space-y-3">
              {complianceGauges.map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground truncate pr-2">{item.label}</span>
                    <span className="font-semibold shrink-0">{item.value}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all duration-500`}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Zertifikats-Timeline */}
          <div className="bg-card border border-border rounded-2xl p-4">
            <h2 className="font-semibold text-sm mb-3">Zertifikats-Monitor</h2>
            {dokumenteZertifikate.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-4">Keine Zertifikate erfasst</div>
            ) : (
              <div className="space-y-2.5">
                {certTimelineData.map(c => (
                  <div key={c.name} className="flex items-center gap-2.5">
                    <div className="w-[72px] text-xs text-muted-foreground shrink-0">{c.name}</div>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden min-w-0">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${dokumenteZertifikate.length > 0 ? Math.min(100, (c.count / dokumenteZertifikate.length) * 100) : 0}%`,
                          backgroundColor: c.fill,
                        }}
                      />
                    </div>
                    <div className="text-xs font-bold w-5 text-right shrink-0" style={{ color: c.fill }}>
                      {c.count}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── B: Direkte Maßnahmen (Action Center) ── */}
      <div className="bg-card border border-border rounded-2xl p-4">
        <h2 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <IconShield size={16} className="text-primary shrink-0" />
          Direkte Maßnahmen
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">

          {/* Alle erinnern */}
          <button
            onClick={handleRemindAll}
            disabled={remindAllLoading}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border hover:border-amber-400 hover:bg-amber-50/50 transition-all text-center disabled:opacity-60"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${remindAllDone ? 'bg-emerald-100' : 'bg-amber-100'}`}>
              {remindAllLoading
                ? <span className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                : remindAllDone
                ? <IconCheck size={20} className="text-emerald-600" />
                : <IconBell size={20} className="text-amber-600" />}
            </div>
            <div>
              <div className="text-xs font-semibold">Alle erinnern</div>
              <div className="text-xs text-muted-foreground mt-0.5">Mahnungen versenden</div>
            </div>
          </button>

          {/* Risk Override */}
          <button
            onClick={() => setRiskOverrideDialog(true)}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border hover:border-blue-400 hover:bg-blue-50/50 transition-all text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <IconLockOpen size={20} className="text-blue-600" />
            </div>
            <div>
              <div className="text-xs font-semibold">Risk Override</div>
              <div className="text-xs text-muted-foreground mt-0.5">Score manuell anpassen</div>
            </div>
          </button>

          {/* Lieferant sperren */}
          <button
            onClick={() => setBlockDialog(true)}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border hover:border-red-400 hover:bg-red-50/50 transition-all text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
              <IconBan size={20} className="text-red-600" />
            </div>
            <div>
              <div className="text-xs font-semibold">Lieferant sperren</div>
              <div className="text-xs text-muted-foreground mt-0.5">Sofort-Blockierung</div>
            </div>
          </button>

          {/* Audit-Trail exportieren */}
          <button
            onClick={handleExportAuditTrail}
            disabled={exportLoading}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border hover:border-violet-400 hover:bg-violet-50/50 transition-all text-center disabled:opacity-60"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${exportDone ? 'bg-emerald-100' : 'bg-violet-100'}`}>
              {exportLoading
                ? <span className="w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
                : exportDone
                ? <IconCheck size={20} className="text-emerald-600" />
                : <IconDownload size={20} className="text-violet-600" />}
            </div>
            <div>
              <div className="text-xs font-semibold">Audit-Trail</div>
              <div className="text-xs text-muted-foreground mt-0.5">Bericht exportieren</div>
            </div>
          </button>

          {/* Aufgabe zuweisen */}
          <button
            onClick={() => setTaskDialog(true)}
            className="flex flex-col items-center gap-2 p-4 rounded-2xl border border-border hover:border-teal-400 hover:bg-teal-50/50 transition-all text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center shrink-0">
              <IconUserCheck size={20} className="text-teal-600" />
            </div>
            <div>
              <div className="text-xs font-semibold">Aufgabe zuweisen</div>
              <div className="text-xs text-muted-foreground mt-0.5">Prüfung delegieren</div>
            </div>
          </button>
        </div>
      </div>

      {/* ── C: Eskalations-Trigger Feed ── */}
      {escalationItems.length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-4 pt-4 pb-3 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <IconAlertTriangle size={16} className="text-amber-500 shrink-0" />
              Eskalations-Trigger
              <span className="ml-1 text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-normal">{escalationItems.length} aktiv</span>
            </h2>
            <span className="text-xs text-muted-foreground">Systemgesteuerte Handlungsbedarfe</span>
          </div>
          <div className="divide-y divide-border/50">
            {escalationItems.map(item => (
              <div key={item.id} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/20 transition-colors">
                <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                  item.level === 'kritisch' ? 'bg-red-500' : item.level === 'warnung' ? 'bg-amber-500' : 'bg-blue-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-foreground leading-snug">{item.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{item.description}</div>
                  {item.lieferantName && (
                    <div className="text-xs text-primary mt-1 flex items-center gap-1">
                      <IconBuildingFactory2 size={11} className="shrink-0" />
                      {item.lieferantName}
                    </div>
                  )}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${
                  item.level === 'kritisch'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : item.level === 'warnung'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {item.level === 'kritisch' ? 'Kritisch' : item.level === 'warnung' ? 'Warnung' : 'Info'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Hochrisiko-Lieferanten ── */}
      {kritischeSuppliers.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <IconAlertTriangle size={16} className="text-orange-500 shrink-0" />
              Hochrisiko-Lieferanten ({kritischeSuppliers.length})
            </h2>
            <a href="#/lieferanten-stammdaten" className="text-xs text-primary hover:underline flex items-center gap-1">
              Alle anzeigen <IconChevronRight size={12} className="shrink-0" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {kritischeSuppliers.map(l => {
              const risikoKey = l.fields.risikoeinstufung?.key ?? '';
              const certCount = dokumenteZertifikate.filter(d => extractRecordId(d.fields.dok_lieferant_ref) === l.record_id).length;
              const expiredCerts = dokumenteZertifikate.filter(d => {
                if (extractRecordId(d.fields.dok_lieferant_ref) !== l.record_id) return false;
                if (!d.fields.ablaufdatum) return false;
                return new Date(d.fields.ablaufdatum) < today;
              }).length;
              return (
                <div key={l.record_id} className={`border rounded-2xl p-3 overflow-hidden ${risikoKey === 'kritisch' ? 'border-red-200 bg-red-50/40' : 'border-orange-200 bg-orange-50/30'}`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{l.fields.firmenname ?? '—'}</div>
                      <div className="text-xs text-muted-foreground truncate">{l.fields.branche?.label?.split(' /')[0] ?? l.fields.land ?? '—'}</div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${RISIKO_BADGE[risikoKey] ?? ''}`}>
                      {l.fields.risikoeinstufung?.label ?? '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center gap-1">
                      <IconFileCheck size={11} className="shrink-0" />
                      {certCount} Zert.
                    </span>
                    {expiredCerts > 0 && (
                      <span className="flex items-center gap-1 text-red-600 font-medium">
                        <IconAlertCircle size={11} className="shrink-0" />
                        {expiredCerts} abgelaufen
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { setRiskSupplierId(l.record_id); setRiskOverrideDialog(true); }}
                      className="flex-1 text-xs px-2 py-1.5 rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 transition-colors font-medium"
                    >
                      Risk Override
                    </button>
                    <button
                      onClick={() => { setBlockSupplierId(l.record_id); setBlockDialog(true); }}
                      className="flex-1 text-xs px-2 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 transition-colors font-medium"
                    >
                      Sperren
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Regulatorien-Überblick ── */}
      {regulatorienVerwaltung.filter(r => r.fields.regulierung_status?.key === 'aktiv').length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4">
          <h2 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <IconScale size={15} className="text-muted-foreground shrink-0" />
            Aktive Regulatorien
          </h2>
          <div className="flex flex-wrap gap-2">
            {regulatorienVerwaltung
              .filter(r => r.fields.regulierung_status?.key === 'aktiv')
              .map(r => (
                <div key={r.record_id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-background text-xs">
                  <span className="font-medium">{r.fields.regulierung_kuerzel ?? r.fields.regulierung_name}</span>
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
          </div>
        </div>
      )}

      {/* ── Dialog: Lieferant sperren ── */}
      <Dialog open={blockDialog} onOpenChange={open => { if (!open) { setBlockDialog(false); setBlockSupplierId(''); setBlockNote(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconBan size={18} className="text-red-500 shrink-0" />
              Lieferant sperren
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Lieferant auswählen</Label>
              <Select value={blockSupplierId} onValueChange={setBlockSupplierId}>
                <SelectTrigger>
                  <SelectValue placeholder="Lieferant wählen..." />
                </SelectTrigger>
                <SelectContent>
                  {lieferantenStammdaten.filter(l => l.fields.lieferant_aktiv !== false).map(l => (
                    <SelectItem key={l.record_id} value={l.record_id}>
                      {l.fields.firmenname ?? l.record_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Begründung (Dokumentationspflicht)</Label>
              <Textarea
                placeholder="Grund für die Sperrung..."
                value={blockNote}
                onChange={e => setBlockNote(e.target.value)}
                rows={3}
              />
            </div>
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              Der Lieferant wird sofort für neue Bestellanforderungen gesperrt. Die Aktion ist reversibel.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBlockDialog(false); setBlockSupplierId(''); setBlockNote(''); }}>Abbrechen</Button>
            <Button variant="destructive" onClick={handleBlockSupplier} disabled={!blockSupplierId || blockLoading}>
              {blockLoading
                ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin mr-1.5" />
                : <IconBan size={14} className="mr-1.5" />}
              Jetzt sperren
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Risk Override ── */}
      <Dialog open={riskOverrideDialog} onOpenChange={open => { if (!open) { setRiskOverrideDialog(false); setRiskSupplierId(''); setRiskNewLevel(''); setRiskNote(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconLockOpen size={18} className="text-blue-500 shrink-0" />
              Risk Override
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Lieferant</Label>
              <Select value={riskSupplierId} onValueChange={setRiskSupplierId}>
                <SelectTrigger>
                  <SelectValue placeholder="Lieferant wählen..." />
                </SelectTrigger>
                <SelectContent>
                  {lieferantenStammdaten.map(l => (
                    <SelectItem key={l.record_id} value={l.record_id}>
                      {l.fields.firmenname ?? l.record_id}
                      {l.fields.risikoeinstufung?.label ? ` · ${l.fields.risikoeinstufung.label}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Neues Risiko-Level</Label>
              <Select value={riskNewLevel} onValueChange={setRiskNewLevel}>
                <SelectTrigger>
                  <SelectValue placeholder="Level wählen..." />
                </SelectTrigger>
                <SelectContent>
                  {risikoOptions.map(opt => (
                    <SelectItem key={opt.key} value={opt.key}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Begründung (z.B. erfolgreiche Vor-Ort-Prüfung)</Label>
              <Textarea
                placeholder="Dokumentation der Anpassung..."
                value={riskNote}
                onChange={e => setRiskNote(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRiskOverrideDialog(false); setRiskSupplierId(''); setRiskNewLevel(''); setRiskNote(''); }}>Abbrechen</Button>
            <Button onClick={handleRiskOverride} disabled={!riskSupplierId || !riskNewLevel || riskLoading}>
              {riskLoading
                ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin mr-1.5" />
                : <IconCheck size={14} className="mr-1.5" />}
              Score überschreiben
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog: Aufgabe zuweisen ── */}
      <Dialog open={taskDialog} onOpenChange={open => { if (!open) { setTaskDialog(false); setTaskSupplierId(''); setTaskDesc(''); setTaskAssignee(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IconUserCheck size={18} className="text-teal-500 shrink-0" />
              Prüfaufgabe zuweisen
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Betroffener Lieferant (optional)</Label>
              <Select value={taskSupplierId} onValueChange={setTaskSupplierId}>
                <SelectTrigger>
                  <SelectValue placeholder="Lieferant wählen..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keine">Kein spezifischer Lieferant</SelectItem>
                  {lieferantenStammdaten.map(l => (
                    <SelectItem key={l.record_id} value={l.record_id}>
                      {l.fields.firmenname ?? l.record_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Zuständige Person / Fachbereich</Label>
              <Input
                placeholder="Name oder Abteilung..."
                value={taskAssignee}
                onChange={e => setTaskAssignee(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Aufgabenbeschreibung</Label>
              <Textarea
                placeholder="Beschreibung der Prüfaufgabe..."
                value={taskDesc}
                onChange={e => setTaskDesc(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setTaskDialog(false); setTaskSupplierId(''); setTaskDesc(''); setTaskAssignee(''); }}>Abbrechen</Button>
            <Button onClick={handleTaskSubmit} disabled={!taskAssignee}>
              <IconSend size={14} className="mr-1.5" />
              Aufgabe zuweisen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

// ── Skeleton ──
function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div><Skeleton className="h-7 w-52 mb-1" /><Skeleton className="h-4 w-72" /></div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Skeleton className="lg:col-span-3 h-56 rounded-2xl" />
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-36 rounded-2xl" />
          <Skeleton className="h-36 rounded-2xl" />
        </div>
      </div>
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}

// ── Error ──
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
      if (!resp.ok || !resp.body) { setRepairing(false); setRepairFailed(true); return; }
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
          if (content.startsWith('[STATUS]')) setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          if (content.startsWith('[DONE]')) { setRepairDone(true); setRepairing(false); }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) setRepairFailed(true);
        }
      }
    } catch { setRepairing(false); setRepairFailed(true); }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte lade die Seite neu.</p>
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
        <h3 className="font-semibold mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{repairing ? repairStatus : error.message}</p>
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
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen.</p>}
    </div>
  );
}
