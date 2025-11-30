import { useCallback, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { 
  ArrowLeft, 
  Download, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Share2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageLoader } from "@/components/page-loader";
import { createCleanImageBlob } from "@/lib/db";
import { usePhotoMutations } from "@/hooks/use-photo-mutations";
import { usePhotoNavigator } from "@/hooks/use-photo-navigator";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";

export default function PhotoDetailPage() {
  const [, params] = useRoute("/photo/:id");
  const [, navigate] = useLocation();
  const { deletePhotoById } = usePhotoMutations();
  const { t } = useI18n();
  
  const photoId = params?.id;
  
  const {
    photo,
    isLoading,
    currentIndex,
    total,
    hasPrevious,
    hasNext,
    goToPrevious,
    goToNext,
    refreshIds,
  } = usePhotoNavigator(photoId);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        goToPrevious();
      } else if (e.key === "ArrowRight") {
        goToNext();
      } else if (e.key === "Escape") {
        navigate("/gallery");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToPrevious, goToNext, navigate]);

  const handleDelete = useCallback(async () => {
    if (!photoId) return;
    
    const result = await deletePhotoById(photoId);
    
    if (result.success) {
      await refreshIds();
      
      if (hasNext && total > 1) {
        goToNext();
      } else if (hasPrevious) {
        goToPrevious();
      } else {
        navigate("/gallery");
      }
    } else {
      console.error("Delete error:", result.error);
    }
    
    setShowDeleteDialog(false);
  }, [photoId, deletePhotoById, hasNext, hasPrevious, total, goToNext, goToPrevious, navigate, refreshIds]);

  const handleExport = useCallback(async () => {
    if (!photo) return;
    
    try {
      const blob = await createCleanImageBlob(photo.imageData);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `zeroday-${new Date(photo.metadata.timestamp).toISOString().slice(0, 10)}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Export error:", error);
    }
  }, [photo]);

  const handleShare = useCallback(async () => {
    if (!photo || !navigator.share) return;
    
    try {
      const blob = await createCleanImageBlob(photo.imageData);
      const file = new File([blob], `zeroday-photo.jpg`, { type: "image/jpeg" });
      
      await navigator.share({
        files: [file],
        title: t.photoDetail.shareTitle,
      });
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        console.error("Share error:", error);
      }
    }
  }, [photo, t.photoDetail.shareTitle]);

  if (isLoading) {
    return <PageLoader variant="fullscreen" />;
  }

  if (!photo) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <h2 className="text-lg font-semibold mb-2">{t.photoDetail.photoNotFound}</h2>
        <p className="text-sm text-muted-foreground mb-4">
          {t.photoDetail.mayHaveBeenDeleted}
        </p>
        <Button onClick={() => navigate("/gallery")} data-testid="button-back-to-gallery">
          {t.common.backToGallery}
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black">
      <img
        src={photo.imageData}
        alt={t.gallery.photo}
        className="w-full h-full"
        data-testid="photo-image"
      />

      {hasPrevious && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 text-white hover:bg-black/60 z-40"
          onClick={goToPrevious}
          data-testid="button-previous"
        >
          <ChevronLeft className="w-6 h-6" />
        </Button>
      )}

      {hasNext && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 text-white hover:bg-black/60 z-40"
          onClick={goToNext}
          data-testid="button-next"
        >
          <ChevronRight className="w-6 h-6" />
        </Button>
      )}

      <header className="absolute bottom-0 left-0 right-0 z-50 bg-transparent safe-bottom">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/gallery")}
            className="text-white hover:bg-white/20"
            data-testid="button-back-gallery"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="text-sm text-white/80">
            {currentIndex + 1} / {total}
          </div>

          <div className="flex items-center gap-1">
            {typeof navigator.share === "function" && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleShare}
                className="text-white hover:bg-white/20"
                data-testid="button-share"
              >
                <Share2 className="w-5 h-5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              className="text-white hover:bg-white/20"
              data-testid="button-export"
            >
              <Download className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowDeleteDialog(true)}
              className="text-red-400 hover:bg-white/20 hover:text-red-400"
              data-testid="button-delete"
            >
              <Trash2 className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <ConfirmDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title={t.photoDetail.deleteConfirmTitle}
        description={t.photoDetail.deleteConfirmDescription}
        confirmText={t.common.delete}
        onConfirm={handleDelete}
        variant="destructive"
        confirmTestId="button-confirm-delete-dialog"
        cancelTestId="button-cancel-delete-dialog"
      />
    </div>
  );
}
