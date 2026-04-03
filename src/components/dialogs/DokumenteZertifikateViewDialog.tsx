import type { DokumenteZertifikate, LieferantenStammdaten, EsgDatenmeldung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface DokumenteZertifikateViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: DokumenteZertifikate | null;
  onEdit: (record: DokumenteZertifikate) => void;
  lieferanten_stammdatenList: LieferantenStammdaten[];
  esg_datenmeldungList: EsgDatenmeldung[];
}

export function DokumenteZertifikateViewDialog({ open, onClose, record, onEdit, lieferanten_stammdatenList, esg_datenmeldungList }: DokumenteZertifikateViewDialogProps) {
  function getLieferantenStammdatenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return lieferanten_stammdatenList.find(r => r.record_id === id)?.fields.firmenname ?? '—';
  }

  function getEsgDatenmeldungDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return esg_datenmeldungList.find(r => r.record_id === id)?.fields.wert_einheit ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Dokumente & Zertifikate anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dokumenttitel</Label>
            <p className="text-sm">{record.fields.dokument_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dokumenttyp</Label>
            <Badge variant="secondary">{record.fields.dokumenttyp?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Dokument hochladen (PDF, Bild, etc.)</Label>
            {record.fields.dokument_datei ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.dokument_datei} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zugehöriger Lieferant</Label>
            <p className="text-sm">{getLieferantenStammdatenDisplayName(record.fields.dok_lieferant_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zugehoerige ESG-Meldung</Label>
            <p className="text-sm">{getEsgDatenmeldungDisplayName(record.fields.dok_esg_meldung_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ausstellungsdatum</Label>
            <p className="text-sm">{formatDate(record.fields.ausstellungsdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ablaufdatum (falls zutreffend)</Label>
            <p className="text-sm">{formatDate(record.fields.ablaufdatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Aussteller / Zertifizierungsstelle</Label>
            <p className="text-sm">{record.fields.aussteller ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung / Inhalt des Dokuments</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.dokument_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname der hochladenden Person</Label>
            <p className="text-sm">{record.fields.hochgeladen_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname der hochladenden Person</Label>
            <p className="text-sm">{record.fields.hochgeladen_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Hochgeladen am</Label>
            <p className="text-sm">{formatDate(record.fields.hochgeladen_am)}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}