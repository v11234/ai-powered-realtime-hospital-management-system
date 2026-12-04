import { useState } from "react";
import { UploadDropzone } from "@/lib/uploadthing";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CustomInput } from "@/components/global/CustomInput";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { createLabResult, deleteFile } from "@/lib/api";

const XRayUploadModal = ({ patientId }: { patientId: string }) => {
  const [imageUrl, setImageUrl] = useState("");
  const [open, setOpen] = useState(false);
  const { getToken } = useAuth();
  const form = useForm({ defaultValues: { bodyPart: "", notes: "" } });

  const mutation = useMutation({
    mutationFn: createLabResult,
    onSuccess: () => {
      setOpen(false);
      toast.success("X-Ray recorded successfully");
      form.reset();
      setImageUrl("");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to record X-Ray");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteFile,
    onSuccess: (data, variables) => {
      setImageUrl("");
      toast.success("File deleted successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete file");
    },
  });

  const handleSave = (formData: any) => {
    if (!imageUrl) return toast.error("Please upload an image first");
    mutation.mutate({
      patientId,
      testType: "X-Ray",
      bodyPart: formData.bodyPart,
      imageUrl,
      aiAnalysis: "Processing...",
    });
  };
  const removeFile = () => {
    deleteMutation.mutate({
      file: imageUrl,
    });
  };
  return (
    <Dialog open={open} onOpenChange={(isOpen) => setOpen(isOpen)}>
      <DialogTrigger asChild>
        <Button variant="outline">Upload X-Ray</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg card">
        <DialogHeader>
          <DialogTitle>Upload New X-Ray</DialogTitle>
        </DialogHeader>
        {!imageUrl ? (
          <UploadDropzone
            endpoint="imageUploader"
            onClientUploadComplete={(res) => {
              setImageUrl(res[0].ufsUrl);
              toast.success("Image Uploaded successful");
            }}
            headers={async (): Promise<Record<string, string>> => {
              const token = await getToken();
              return token ? { Authorization: `Bearer ${token}` } : {};
            }}
            onUploadError={(error: Error) => {
              toast.error(`ERROR! ${error.message}`);
              console.error("Upload Error:", error);
            }}
            className="border-dashed border-slate-300 dark:border-slate-500 ut-label:text-blue-600"
          />
        ) : (
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
              <img
                src={imageUrl}
                alt="Preview"
                className="h-full w-full object-contain"
              />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                type="button"
                onClick={() => removeFile()}
                disabled={deleteMutation.isPending}
              >
                Remove
              </Button>
            </div>

            <form
              onSubmit={form.handleSubmit(handleSave)}
              className="space-y-3"
            >
              <CustomInput
                control={form.control}
                name="bodyPart"
                label="Body Part"
                placeholder="e.g. Left Knee"
                disabled={mutation.isPending}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={mutation.isPending}
              >
                Save to Patient Record
              </Button>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default XRayUploadModal;
