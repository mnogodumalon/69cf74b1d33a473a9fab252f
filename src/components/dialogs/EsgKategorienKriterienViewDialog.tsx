import type { EsgKategorienKriterien, RegulatorienVerwaltung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface EsgKategorienKriterienViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: EsgKategorienKriterien | null;
  onEdit: (record: EsgKategorienKriterien) => void;
  regulatorien_verwaltungList: RegulatorienVerwaltung[];
}

export function EsgKategorienKriterienViewDialog({ open, onClose, record, onEdit, regulatorien_verwaltungList }: EsgKategorienKriterienViewDialogProps) {
  function getRegulatorienVerwaltungDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return regulatorien_verwaltungList.find(r => r.record_id === id)?.fields.regulierung_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>ESG-Kategorien & Kriterien anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Name der Metrik / des Kriteriums</Label>
            <p className="text-sm">{record.fields.kategorie_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">ESG-Bereich</Label>
            <Badge variant="secondary">{record.fields.kategorie_esg_bereich?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.kategorie_beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Masseinheit</Label>
            <p className="text-sm">{record.fields.messeinheit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Messfrequenz</Label>
            <Badge variant="secondary">{record.fields.messfrequenz?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zugehoerige Regulierung(en)</Label>
            <p className="text-sm">{getRegulatorienVerwaltungDisplayName(record.fields.zugehoerige_regulierung)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zielwert / Grenzwert</Label>
            <p className="text-sm">{record.fields.zielwert ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Pflichtangabe fuer Berichterstattung</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.ist_pflichtfeld ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.ist_pflichtfeld ? 'Ja' : 'Nein'}
            </span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Typische Datenquelle</Label>
            <Badge variant="secondary">{record.fields.datenquelle_typ?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anmerkungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.kategorie_anmerkungen ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}