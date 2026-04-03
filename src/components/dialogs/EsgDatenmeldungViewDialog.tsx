import type { EsgDatenmeldung, EsgKategorienKriterien, LieferantenStammdaten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface EsgDatenmeldungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: EsgDatenmeldung | null;
  onEdit: (record: EsgDatenmeldung) => void;
  esgKategorienKriterienList: EsgKategorienKriterien[];
  lieferanten_stammdatenList: LieferantenStammdaten[];
}

export function EsgDatenmeldungViewDialog({ open, onClose, record, onEdit, esgKategorienKriterienList, lieferanten_stammdatenList }: EsgDatenmeldungViewDialogProps) {
  function getEsgKategorienKriterienDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return esgKategorienKriterienList.find(r => r.record_id === id)?.fields.kategorie_name ?? '—';
  }

  function getLieferantenStammdatenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return lieferanten_stammdatenList.find(r => r.record_id === id)?.fields.firmenname ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>ESG-Datenmeldung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Berichtszeitraum von</Label>
            <p className="text-sm">{formatDate(record.fields.berichtszeitraum_von)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Berichtszeitraum bis</Label>
            <p className="text-sm">{formatDate(record.fields.berichtszeitraum_bis)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Meldungstyp</Label>
            <Badge variant="secondary">{record.fields.meldungstyp?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">ESG-Kategorie / Metrik</Label>
            <p className="text-sm">{getEsgKategorienKriterienDisplayName(record.fields.esg_kategorie_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Lieferant (falls Lieferantenangabe)</Label>
            <p className="text-sm">{getLieferantenStammdatenDisplayName(record.fields.lieferant_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gemessener Wert</Label>
            <p className="text-sm">{record.fields.gemessener_wert ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Einheit des Wertes</Label>
            <p className="text-sm">{record.fields.wert_einheit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datenquelle / Methodik</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.datenquelle_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Verifizierungsstatus</Label>
            <Badge variant="secondary">{record.fields.verifizierungsstatus?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname der verantwortlichen Person</Label>
            <p className="text-sm">{record.fields.verantwortlicher_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname der verantwortlichen Person</Label>
            <p className="text-sm">{record.fields.verantwortlicher_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datum der Erfassung</Label>
            <p className="text-sm">{formatDate(record.fields.eingabedatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar / Anmerkungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.meldung_kommentar ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}