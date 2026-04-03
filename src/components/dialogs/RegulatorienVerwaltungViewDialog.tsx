import type { RegulatorienVerwaltung } from '@/types/app';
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

interface RegulatorienVerwaltungViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: RegulatorienVerwaltung | null;
  onEdit: (record: RegulatorienVerwaltung) => void;
}

export function RegulatorienVerwaltungViewDialog({ open, onClose, record, onEdit }: RegulatorienVerwaltungViewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Regulatorien-Verwaltung anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Name der Regulierung</Label>
            <p className="text-sm">{record.fields.regulierung_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kuerzel / Abkuerzung</Label>
            <p className="text-sm">{record.fields.regulierung_kuerzel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung der Anforderungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.regulierung_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">ESG-Bereich</Label>
            <Badge variant="secondary">{record.fields.esg_bereich?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gueltig ab</Label>
            <p className="text-sm">{formatDate(record.fields.gueltig_ab)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gueltig bis (optional)</Label>
            <p className="text-sm">{formatDate(record.fields.gueltig_bis)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Badge variant="secondary">{record.fields.regulierung_status?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Berichtsrahmen / Standards</Label>
            <p className="text-sm">{Array.isArray(record.fields.berichtsrahmen) ? record.fields.berichtsrahmen.map((v: any) => v?.label ?? v).join(', ') : '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Quelle / Offizielle URL</Label>
            <p className="text-sm">{record.fields.quelle_url ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Konkrete Pflichtanforderungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.pflichtanforderungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Interne Anmerkungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.anmerkungen ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}