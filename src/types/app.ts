// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface RegulatorienVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    regulierung_name?: string;
    regulierung_kuerzel?: string;
    regulierung_beschreibung?: string;
    esg_bereich?: LookupValue;
    gueltig_ab?: string; // Format: YYYY-MM-DD oder ISO String
    gueltig_bis?: string; // Format: YYYY-MM-DD oder ISO String
    regulierung_status?: LookupValue;
    berichtsrahmen?: LookupValue[];
    quelle_url?: string;
    pflichtanforderungen?: string;
    anmerkungen?: string;
  };
}

export interface EsgKategorienKriterien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kategorie_name?: string;
    kategorie_esg_bereich?: LookupValue;
    kategorie_beschreibung?: string;
    messeinheit?: string;
    messfrequenz?: LookupValue;
    zugehoerige_regulierung?: string; // applookup -> URL zu 'RegulatorienVerwaltung' Record
    zielwert?: number;
    ist_pflichtfeld?: boolean;
    datenquelle_typ?: LookupValue;
    kategorie_anmerkungen?: string;
  };
}

export interface LieferantenStammdaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    firmenname?: string;
    lieferantennummer?: string;
    branche?: LookupValue;
    ansprechpartner_vorname?: string;
    ansprechpartner_nachname?: string;
    ansprechpartner_email?: string;
    ansprechpartner_telefon?: string;
    strasse?: string;
    hausnummer?: string;
    plz?: string;
    stadt?: string;
    land?: string;
    risikoeinstufung?: LookupValue;
    esg_reifegrad?: LookupValue;
    lieferant_aktiv?: boolean;
    lieferant_anmerkungen?: string;
  };
}

export interface EsgDatenmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    berichtszeitraum_von?: string; // Format: YYYY-MM-DD oder ISO String
    berichtszeitraum_bis?: string; // Format: YYYY-MM-DD oder ISO String
    meldungstyp?: LookupValue;
    esg_kategorie_ref?: string; // applookup -> URL zu 'EsgKategorienKriterien' Record
    lieferant_ref?: string; // applookup -> URL zu 'LieferantenStammdaten' Record
    gemessener_wert?: number;
    wert_einheit?: string;
    datenquelle_beschreibung?: string;
    verifizierungsstatus?: LookupValue;
    verantwortlicher_vorname?: string;
    verantwortlicher_nachname?: string;
    eingabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    meldung_kommentar?: string;
  };
}

export interface DokumenteZertifikate {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    dokument_titel?: string;
    dokumenttyp?: LookupValue;
    dokument_datei?: string;
    dok_lieferant_ref?: string; // applookup -> URL zu 'LieferantenStammdaten' Record
    dok_esg_meldung_ref?: string; // applookup -> URL zu 'EsgDatenmeldung' Record
    ausstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    ablaufdatum?: string; // Format: YYYY-MM-DD oder ISO String
    aussteller?: string;
    dokument_beschreibung?: string;
    hochgeladen_vorname?: string;
    hochgeladen_nachname?: string;
    hochgeladen_am?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  REGULATORIEN_VERWALTUNG: '69cf7484797aa2b8ab3f98a2',
  ESG_KATEGORIEN_KRITERIEN: '69cf74899650da561103b89d',
  LIEFERANTEN_STAMMDATEN: '69cf748a82daeef2b5398fb5',
  ESG_DATENMELDUNG: '69cf748be4e19088fd75c116',
  DOKUMENTE_ZERTIFIKATE: '69cf748ccbbd4e1fde22aa26',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'regulatorien_verwaltung': {
    esg_bereich: [{ key: "environmental", label: "Environmental (Umwelt)" }, { key: "social", label: "Social (Soziales)" }, { key: "governance", label: "Governance (Unternehmensführung)" }, { key: "uebergreifend", label: "Uebergreifend (E+S+G)" }],
    regulierung_status: [{ key: "aktiv", label: "Aktiv" }, { key: "in_vorbereitung", label: "In Vorbereitung" }, { key: "ausgelaufen", label: "Ausgelaufen" }],
    berichtsrahmen: [{ key: "csrd", label: "CSRD" }, { key: "eu_taxonomie", label: "EU-Taxonomie" }, { key: "sfdr", label: "SFDR" }, { key: "lksg", label: "LkSG" }, { key: "gri", label: "GRI" }, { key: "tcfd", label: "TCFD" }, { key: "esrs", label: "ESRS" }, { key: "iso_14001", label: "ISO 14001" }, { key: "sa8000", label: "SA8000" }, { key: "sonstige", label: "Sonstige" }],
  },
  'esg_kategorien_&_kriterien': {
    kategorie_esg_bereich: [{ key: "environmental", label: "Environmental (Umwelt)" }, { key: "social", label: "Social (Soziales)" }, { key: "governance", label: "Governance (Unternehmensführung)" }],
    messfrequenz: [{ key: "taeglich", label: "Taeglich" }, { key: "woechentlich", label: "Woechentlich" }, { key: "monatlich", label: "Monatlich" }, { key: "quartalsweise", label: "Quartalsweise" }, { key: "jaehrlich", label: "Jaehrlich" }, { key: "einmalig", label: "Einmalig" }],
    datenquelle_typ: [{ key: "intern_messsystem", label: "Internes Messsystem" }, { key: "lieferant", label: "Lieferantenangabe" }, { key: "zertifikat", label: "Zertifikat / Pruefbericht" }, { key: "energierechnung", label: "Energierechnung" }, { key: "hr_system", label: "HR-System" }, { key: "finanzsystem", label: "Finanzsystem" }, { key: "sonstige", label: "Sonstige" }],
  },
  'lieferanten_stammdaten': {
    branche: [{ key: "fertigung", label: "Fertigung / Produktion" }, { key: "rohstoffe", label: "Rohstoffe / Bergbau" }, { key: "logistik", label: "Logistik / Transport" }, { key: "it_technologie", label: "IT / Technologie" }, { key: "energie", label: "Energie" }, { key: "landwirtschaft", label: "Landwirtschaft / Lebensmittel" }, { key: "textil", label: "Textil / Bekleidung" }, { key: "chemie", label: "Chemie" }, { key: "bau", label: "Bau" }, { key: "dienstleistungen", label: "Dienstleistungen" }, { key: "sonstige", label: "Sonstige" }],
    risikoeinstufung: [{ key: "niedrig", label: "Niedrig" }, { key: "mittel", label: "Mittel" }, { key: "hoch", label: "Hoch" }, { key: "kritisch", label: "Kritisch" }],
    esg_reifegrad: [{ key: "nicht_bewertet", label: "Nicht bewertet" }, { key: "stufe_1", label: "Einstieg (Stufe 1)" }, { key: "stufe_2", label: "Grundlegend (Stufe 2)" }, { key: "stufe_3", label: "Fortgeschritten (Stufe 3)" }, { key: "stufe_4", label: "Fuehrend (Stufe 4)" }],
  },
  'esg_datenmeldung': {
    meldungstyp: [{ key: "intern", label: "Interne Messung" }, { key: "lieferant", label: "Lieferantenangabe" }, { key: "drittanbieter", label: "Drittanbieter-Pruefung" }],
    verifizierungsstatus: [{ key: "nicht_verifiziert", label: "Nicht verifiziert" }, { key: "intern_geprueft", label: "Intern geprueft" }, { key: "extern_verifiziert", label: "Extern verifiziert" }, { key: "zertifiziert", label: "Zertifiziert" }],
  },
  'dokumente_&_zertifikate': {
    dokumenttyp: [{ key: "iso_zertifikat", label: "ISO-Zertifikat" }, { key: "pruefbericht", label: "Pruefbericht / Audit-Bericht" }, { key: "lieferantenerklaerung", label: "Lieferantenerklaerung" }, { key: "energieausweis", label: "Energieausweis" }, { key: "emissionsbericht", label: "Emissionsbericht" }, { key: "nachhaltigkeitsbericht", label: "Nachhaltigkeitsbericht" }, { key: "verhaltenskodex", label: "Verhaltenskodex-Bestaetigung" }, { key: "sonstiger_nachweis", label: "Sonstiger Nachweis" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'regulatorien_verwaltung': {
    'regulierung_name': 'string/text',
    'regulierung_kuerzel': 'string/text',
    'regulierung_beschreibung': 'string/textarea',
    'esg_bereich': 'lookup/radio',
    'gueltig_ab': 'date/date',
    'gueltig_bis': 'date/date',
    'regulierung_status': 'lookup/radio',
    'berichtsrahmen': 'multiplelookup/checkbox',
    'quelle_url': 'string/url',
    'pflichtanforderungen': 'string/textarea',
    'anmerkungen': 'string/textarea',
  },
  'esg_kategorien_&_kriterien': {
    'kategorie_name': 'string/text',
    'kategorie_esg_bereich': 'lookup/radio',
    'kategorie_beschreibung': 'string/textarea',
    'messeinheit': 'string/text',
    'messfrequenz': 'lookup/select',
    'zugehoerige_regulierung': 'applookup/select',
    'zielwert': 'number',
    'ist_pflichtfeld': 'bool',
    'datenquelle_typ': 'lookup/select',
    'kategorie_anmerkungen': 'string/textarea',
  },
  'lieferanten_stammdaten': {
    'firmenname': 'string/text',
    'lieferantennummer': 'string/text',
    'branche': 'lookup/select',
    'ansprechpartner_vorname': 'string/text',
    'ansprechpartner_nachname': 'string/text',
    'ansprechpartner_email': 'string/email',
    'ansprechpartner_telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'plz': 'string/text',
    'stadt': 'string/text',
    'land': 'string/text',
    'risikoeinstufung': 'lookup/radio',
    'esg_reifegrad': 'lookup/select',
    'lieferant_aktiv': 'bool',
    'lieferant_anmerkungen': 'string/textarea',
  },
  'esg_datenmeldung': {
    'berichtszeitraum_von': 'date/date',
    'berichtszeitraum_bis': 'date/date',
    'meldungstyp': 'lookup/radio',
    'esg_kategorie_ref': 'applookup/select',
    'lieferant_ref': 'applookup/select',
    'gemessener_wert': 'number',
    'wert_einheit': 'string/text',
    'datenquelle_beschreibung': 'string/textarea',
    'verifizierungsstatus': 'lookup/select',
    'verantwortlicher_vorname': 'string/text',
    'verantwortlicher_nachname': 'string/text',
    'eingabedatum': 'date/date',
    'meldung_kommentar': 'string/textarea',
  },
  'dokumente_&_zertifikate': {
    'dokument_titel': 'string/text',
    'dokumenttyp': 'lookup/select',
    'dokument_datei': 'file',
    'dok_lieferant_ref': 'applookup/select',
    'dok_esg_meldung_ref': 'applookup/select',
    'ausstellungsdatum': 'date/date',
    'ablaufdatum': 'date/date',
    'aussteller': 'string/text',
    'dokument_beschreibung': 'string/textarea',
    'hochgeladen_vorname': 'string/text',
    'hochgeladen_nachname': 'string/text',
    'hochgeladen_am': 'date/date',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateRegulatorienVerwaltung = StripLookup<RegulatorienVerwaltung['fields']>;
export type CreateEsgKategorienKriterien = StripLookup<EsgKategorienKriterien['fields']>;
export type CreateLieferantenStammdaten = StripLookup<LieferantenStammdaten['fields']>;
export type CreateEsgDatenmeldung = StripLookup<EsgDatenmeldung['fields']>;
export type CreateDokumenteZertifikate = StripLookup<DokumenteZertifikate['fields']>;