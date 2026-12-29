
"use client";

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

type ScanResult = {
  success: boolean;
  message: string;
  ticket?: {
    ticketNumber: number;
    eventTitle: string;
    checkedInAt: string;
  };
};

export default function AdminCheckInPage() {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);

  const [scannerRunning, setScannerRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraError, setCameraError] = useState("");

  async function handleScan(decodedText: string) {
    if (processingRef.current) return;

    processingRef.current = true;

    try {
      const response = await fetch("/api/admin/check-in", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token: decodedText }),
      });

      const data = await response.json();

      setResult({
        success: data.success,
        message: data.message,
        ticket: data.ticket,
      });
    } catch {
      setResult({
        success: false,
        message: "Could not connect to the server. Please try again.",
      });
    } finally {
      // Small delay prevents the same QR from triggering repeatedly.
      window.setTimeout(() => {
        processingRef.current = false;
      }, 2000);
    }
  }

  async function startScanner() {
    if (starting || scannerRunning) return;

    setStarting(true);
    setCameraError("");
    setResult(null);

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          void handleScan(decodedText);
        },
        () => {}
      );

      setScannerRunning(true);
    } catch (error) {
      console.error("Camera error:", error);
      setCameraError(
        "Could not access the camera. Please allow camera permission and try again."
      );
      scannerRef.current = null;
    } finally {
      setStarting(false);
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current;

    if (scanner?.isScanning) {
      try {
        await scanner.stop();
        await scanner.clear();
      } catch (error) {
        console.error("Scanner stop error:", error);
      }
    }

    scannerRef.current = null;
    setScannerRunning(false);
  }

  useEffect(() => {
    return () => {
      const scanner = scannerRef.current;

      if (scanner?.isScanning) {
        void scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-purple-400">
            BookMyTickets Admin
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Ticket Check-in
          </h1>

          <p className="mt-2 text-slate-400">
            Scan attendee QR codes to verify their tickets.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl">
          <div
            id="qr-reader"
            className="overflow-hidden rounded-xl bg-black"
          />

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {!scannerRunning ? (
              <button
                onClick={startScanner}
                disabled={starting}
                className="rounded-xl bg-purple-600 px-6 py-3 font-semibold transition hover:bg-purple-500 disabled:opacity-50"
              >
                {starting ? "Starting camera..." : "Start Scanner"}
              </button>
            ) : (
              <button
                onClick={stopScanner}
                className="rounded-xl bg-red-600 px-6 py-3 font-semibold transition hover:bg-red-500"
              >
                Stop Scanner
              </button>
            )}
          </div>

          {cameraError && (
            <p className="mt-4 rounded-xl bg-red-950 p-4 text-center text-red-300">
              {cameraError}
            </p>
          )}

          {result && (
            <div
              className={`mt-6 rounded-xl border p-5 ${
                result.success
                  ? "border-green-500/40 bg-green-950/40"
                  : "border-red-500/40 bg-red-950/40"
              }`}
            >
              <h2
                className={`text-xl font-bold ${
                  result.success ? "text-green-400" : "text-red-400"
                }`}
              >
                {result.success ? "✓ VALID TICKET" : "✕ CHECK-IN FAILED"}
              </h2>

              <p className="mt-2 text-slate-200">
                {result.message}
              </p>

              {result.ticket && (
                <div className="mt-4 space-y-2 text-sm text-slate-300">
                  <p>
                    <strong>Ticket:</strong>{" "}
                    #{result.ticket.ticketNumber}
                  </p>

                  <p>
                    <strong>Event:</strong>{" "}
                    {result.ticket.eventTitle}
                  </p>

                  <p>
                    <strong>Checked in:</strong>{" "}
                    {new Date(
                      result.ticket.checkedInAt
                    ).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="mt-5 text-center text-xs text-slate-500">
            Camera access requires HTTPS or localhost.
          </p>
        </div>
      </div>
    </main>
  );
}
