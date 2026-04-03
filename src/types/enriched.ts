import type { DokumenteZertifikate, EsgDatenmeldung, EsgKategorienKriterien } from './app';

export type EnrichedEsgKategorienKriterien = EsgKategorienKriterien & {
  zugehoerige_regulierungName: string;
};

export type EnrichedEsgDatenmeldung = EsgDatenmeldung & {
  esg_kategorie_refName: string;
  lieferant_refName: string;
};

export type EnrichedDokumenteZertifikate = DokumenteZertifikate & {
  dok_lieferant_refName: string;
  dok_esg_meldung_refName: string;
};
