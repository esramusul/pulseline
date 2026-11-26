"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode, X } from "lucide-react";

interface RescueQrModalProps {
  open: boolean;
  onClose: () => void;
  payload: string;
}

export function RescueQrModal({ open, onClose, payload }: RescueQrModalProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    if (!open || !payload) return;
    QRCode.toDataURL(payload, {
      width: 280,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then(setDataUrl)
      .catch((err) => console.warn("[PulseLine] QR error:", err));
  }, [open, payload]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <QrCode className="h-5 w-5 text-red-600" />
            Offline Rescue QR Beacon
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Works <strong>100% offline</strong>. Rescue responders or nearby devices can scan this QR
          to immediately read your location, GPS, survivor roster, and hazard status.
        </p>

        <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dataUrl} alt="Offline Rescue QR Code" className="h-64 w-64 rounded-lg" />
          ) : (
            <div className="flex h-64 w-64 items-center justify-center text-xs text-slate-400">
              Generating QR...
            </div>
          )}
        </div>

        <pre className="max-h-32 overflow-y-auto rounded-lg bg-slate-100 p-2.5 text-[11px] text-slate-700 whitespace-pre-wrap">
          {payload}
        </pre>
      </div>
    </div>
  );
}
