import { useState, useEffect, useMemo, useCallback } from 'react';
import type { RegulatorienVerwaltung, EsgKategorienKriterien, LieferantenStammdaten, EsgDatenmeldung, DokumenteZertifikate } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [regulatorienVerwaltung, setRegulatorienVerwaltung] = useState<RegulatorienVerwaltung[]>([]);
  const [esgKategorienKriterien, setEsgKategorienKriterien] = useState<EsgKategorienKriterien[]>([]);
  const [lieferantenStammdaten, setLieferantenStammdaten] = useState<LieferantenStammdaten[]>([]);
  const [esgDatenmeldung, setEsgDatenmeldung] = useState<EsgDatenmeldung[]>([]);
  const [dokumenteZertifikate, setDokumenteZertifikate] = useState<DokumenteZertifikate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [regulatorienVerwaltungData, esgKategorienKriterienData, lieferantenStammdatenData, esgDatenmeldungData, dokumenteZertifikateData] = await Promise.all([
        LivingAppsService.getRegulatorienVerwaltung(),
        LivingAppsService.getEsgKategorienKriterien(),
        LivingAppsService.getLieferantenStammdaten(),
        LivingAppsService.getEsgDatenmeldung(),
        LivingAppsService.getDokumenteZertifikate(),
      ]);
      setRegulatorienVerwaltung(regulatorienVerwaltungData);
      setEsgKategorienKriterien(esgKategorienKriterienData);
      setLieferantenStammdaten(lieferantenStammdatenData);
      setEsgDatenmeldung(esgDatenmeldungData);
      setDokumenteZertifikate(dokumenteZertifikateData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [regulatorienVerwaltungData, esgKategorienKriterienData, lieferantenStammdatenData, esgDatenmeldungData, dokumenteZertifikateData] = await Promise.all([
          LivingAppsService.getRegulatorienVerwaltung(),
          LivingAppsService.getEsgKategorienKriterien(),
          LivingAppsService.getLieferantenStammdaten(),
          LivingAppsService.getEsgDatenmeldung(),
          LivingAppsService.getDokumenteZertifikate(),
        ]);
        setRegulatorienVerwaltung(regulatorienVerwaltungData);
        setEsgKategorienKriterien(esgKategorienKriterienData);
        setLieferantenStammdaten(lieferantenStammdatenData);
        setEsgDatenmeldung(esgDatenmeldungData);
        setDokumenteZertifikate(dokumenteZertifikateData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const regulatorienVerwaltungMap = useMemo(() => {
    const m = new Map<string, RegulatorienVerwaltung>();
    regulatorienVerwaltung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [regulatorienVerwaltung]);

  const esgKategorienKriterienMap = useMemo(() => {
    const m = new Map<string, EsgKategorienKriterien>();
    esgKategorienKriterien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [esgKategorienKriterien]);

  const lieferantenStammdatenMap = useMemo(() => {
    const m = new Map<string, LieferantenStammdaten>();
    lieferantenStammdaten.forEach(r => m.set(r.record_id, r));
    return m;
  }, [lieferantenStammdaten]);

  const esgDatenmeldungMap = useMemo(() => {
    const m = new Map<string, EsgDatenmeldung>();
    esgDatenmeldung.forEach(r => m.set(r.record_id, r));
    return m;
  }, [esgDatenmeldung]);

  return { regulatorienVerwaltung, setRegulatorienVerwaltung, esgKategorienKriterien, setEsgKategorienKriterien, lieferantenStammdaten, setLieferantenStammdaten, esgDatenmeldung, setEsgDatenmeldung, dokumenteZertifikate, setDokumenteZertifikate, loading, error, fetchAll, regulatorienVerwaltungMap, esgKategorienKriterienMap, lieferantenStammdatenMap, esgDatenmeldungMap };
}