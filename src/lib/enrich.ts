import type { EnrichedDokumenteZertifikate, EnrichedEsgDatenmeldung, EnrichedEsgKategorienKriterien } from '@/types/enriched';
import type { DokumenteZertifikate, EsgDatenmeldung, EsgKategorienKriterien, LieferantenStammdaten, RegulatorienVerwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface EsgKategorienKriterienMaps {
  regulatorienVerwaltungMap: Map<string, RegulatorienVerwaltung>;
}

export function enrichEsgKategorienKriterien(
  esgKategorienKriterien: EsgKategorienKriterien[],
  maps: EsgKategorienKriterienMaps
): EnrichedEsgKategorienKriterien[] {
  return esgKategorienKriterien.map(r => ({
    ...r,
    zugehoerige_regulierungName: resolveDisplay(r.fields.zugehoerige_regulierung, maps.regulatorienVerwaltungMap, 'regulierung_name'),
  }));
}

interface EsgDatenmeldungMaps {
  esgKategorienKriterienMap: Map<string, EsgKategorienKriterien>;
  lieferantenStammdatenMap: Map<string, LieferantenStammdaten>;
}

export function enrichEsgDatenmeldung(
  esgDatenmeldung: EsgDatenmeldung[],
  maps: EsgDatenmeldungMaps
): EnrichedEsgDatenmeldung[] {
  return esgDatenmeldung.map(r => ({
    ...r,
    esg_kategorie_refName: resolveDisplay(r.fields.esg_kategorie_ref, maps.esgKategorienKriterienMap, 'kategorie_name'),
    lieferant_refName: resolveDisplay(r.fields.lieferant_ref, maps.lieferantenStammdatenMap, 'firmenname'),
  }));
}

interface DokumenteZertifikateMaps {
  lieferantenStammdatenMap: Map<string, LieferantenStammdaten>;
  esgDatenmeldungMap: Map<string, EsgDatenmeldung>;
}

export function enrichDokumenteZertifikate(
  dokumenteZertifikate: DokumenteZertifikate[],
  maps: DokumenteZertifikateMaps
): EnrichedDokumenteZertifikate[] {
  return dokumenteZertifikate.map(r => ({
    ...r,
    dok_lieferant_refName: resolveDisplay(r.fields.dok_lieferant_ref, maps.lieferantenStammdatenMap, 'firmenname'),
    dok_esg_meldung_refName: resolveDisplay(r.fields.dok_esg_meldung_ref, maps.esgDatenmeldungMap, 'wert_einheit'),
  }));
}
