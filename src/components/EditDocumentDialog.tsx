import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Edit } from "lucide-react";
import { useVault } from "@/context/VaultContext";
import type { DocumentType } from "@/types";
import type { DocItem } from "@/lib/api";
import { toast } from "sonner";

const DOC_TYPES: DocumentType[] = ["RC Book", "Insurance", "PUC", "FC"];

export function EditDocumentDialog({ doc }: { doc: DocItem }) {
  const { updateDocument } = useVault();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<DocumentType>(doc.type as DocumentType);
  const [file, setFile] = useState<File | null>(null);
  const [issueDate, setIssueDate] = useState(doc.issueDate || "");
  const [expiryDate, setExpiryDate] = useState(doc.expiryDate || "");
  const [notes, setNotes] = useState(doc.notes || "");
  const [submitting, setSubmitting] = useState(false);

  // Reset fields when opened based on doc props
  useEffect(() => {
    if (open) {
      setType(doc.type as DocumentType);
      setFile(null);
      setIssueDate(doc.issueDate || "");
      setExpiryDate(doc.expiryDate || "");
      setNotes(doc.notes || "");
    }
  }, [open, doc]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (file && file.size > 10 * 1024 * 1024) return toast.error("File must be under 10MB");
    setSubmitting(true);
    try {
      await updateDocument(doc.id, { 
        type, 
        ...(file ? { file } : {}), 
        issueDate, 
        expiryDate, 
        notes 
      });
      toast.success("Document updated");
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to update");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="text-primary hover:text-primary hover:bg-primary/10">
          <Edit className="h-3.5 w-3.5 mr-1.5" /> Edit / Renew
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Edit Document</DialogTitle>
          <DialogDescription>Update details or upload a renewed file.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Document type</Label>
            <Select value={type} onValueChange={(v) => setType(v as DocumentType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="file">Renewed File (Optional)</Label>
            <Input id="file" type="file" accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <p className="text-xs text-muted-foreground">Leave blank to keep the existing file ({doc.fileName})</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="iss">Issue date</Label>
              <Input id="iss" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp">Expiry date</Label>
              <Input id="exp" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes…" rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" className="bg-gradient-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
