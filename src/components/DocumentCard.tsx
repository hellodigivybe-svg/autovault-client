import { useState } from "react";
import type { DocItem } from "@/lib/api";
import { documentApi, tokenStore } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Download, Eye, FileText, Image as ImageIcon, Trash2 } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { useVault } from "@/context/VaultContext";
import { toast } from "sonner";
import { EditDocumentDialog } from "./EditDocumentDialog";

export function DocumentCard({ doc }: { doc: DocItem }) {
  const { deleteDocument } = useVault();
  const [viewOpen, setViewOpen] = useState(false);
  const isImage = doc.fileType?.startsWith("image/");
  const isPdf = doc.fileType === "application/pdf";

  const token = tokenStore.getAccess();
  // Use the authenticated API route for both viewing and downloading
  // This ensures we have the token and bypasses static file serving issues
  const fileUrl = `${documentApi.downloadUrl(doc.id)}?token=${token}&inline=true`;

  const download = () => {
    const token = tokenStore.getAccess();
    // Use the dedicated download endpoint with the token in query string
    const url = `${documentApi.downloadUrl(doc.id)}?token=${token}`;
    
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || `${doc.type}`;
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <Card className="p-4 shadow-soft hover:shadow-card transition-shadow border-border/60">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
            isImage ? "bg-accent text-accent-foreground" : "bg-primary/10 text-primary"
          }`}
        >
          {isImage ? <ImageIcon className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h4 className="font-semibold text-sm">{doc.type}</h4>
              <p className="text-xs text-muted-foreground truncate">{doc.fileName}</p>
            </div>
            <StatusBadge date={doc.expiryDate} />
          </div>

          {(doc.issueDate || doc.expiryDate) && (
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              {doc.issueDate && <div><span className="text-foreground/60">Issued:</span> {doc.issueDate}</div>}
              {doc.expiryDate && <div><span className="text-foreground/60">Expires:</span> {doc.expiryDate}</div>}
            </div>
          )}

          {doc.notes && <p className="mt-2 text-xs text-muted-foreground italic">{doc.notes}</p>}

          <div className="mt-3 flex flex-wrap gap-2 items-center">
            <Button size="sm" variant="outline" onClick={() => setViewOpen(true)}>
              <Eye className="h-3.5 w-3.5 mr-1.5" /> View
            </Button>
            <Button size="sm" variant="outline" onClick={download}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> Download
            </Button>
            <EditDocumentDialog doc={doc} />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-danger-soft">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete document?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently remove "{doc.fileName}" from the server.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={async () => {
                      try {
                        await deleteDocument(doc.id);
                        toast.success("Document deleted");
                      } catch (err: any) {
                        toast.error(err?.message ?? "Failed to delete");
                      }
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-display">{doc.type} — {doc.fileName}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto rounded-lg bg-muted">
            {isImage && fileUrl && (
              <img src={fileUrl} alt={doc.fileName} className="w-full h-auto" />
            )}
            {isPdf && fileUrl && (
              <iframe src={fileUrl} title={doc.fileName} className="w-full h-[70vh] border-0" />
            )}
            {!isImage && !isPdf && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Preview not available.{" "}
                <Button variant="link" onClick={download}>Download instead</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
