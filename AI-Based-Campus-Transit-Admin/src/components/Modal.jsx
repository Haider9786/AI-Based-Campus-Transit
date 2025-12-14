import { X } from "lucide-react";

export function Modal({ open, title, onClose, children, width = "max-w-3xl" }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4">
      <div className={`w-full ${width} bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden transition-transform duration-200 ease-out scale-100`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Form</p>
            <h3 className="text-slate-900 font-semibold">{title}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 bg-slate-50/60">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
