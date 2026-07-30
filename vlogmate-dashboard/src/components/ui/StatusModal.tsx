import { Dialog, DialogContent } from "@/components/ui/dialog";

export function StatusModal({
  isOpen,
  type,
  onClose,
}: {
  isOpen: boolean;
  type: "success" | "error";
  onClose: () => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm text-center p-8 rounded-3xl">
        <div className={`text-6xl ${type === "success" ? "text-green-500" : "text-red-500"}`}>
          {type === "success" ? "✅" : "❌"}
        </div>
        <h2 className="text-2xl font-bold">{type === "success" ? "SUCCESS!" : "Oh No!"}</h2>
        <p className="text-gray-600">
          {type === "success"
            ? "Verification complete."
            : "Something went wrong. Please try again."}
        </p>
        <button
          onClick={onClose}
          className={`w-full p-3 rounded-xl font-bold text-white ${type === "success" ? "bg-green-500" : "bg-red-500"}`}
        >
          {type === "success" ? "Continue" : "Try again"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
