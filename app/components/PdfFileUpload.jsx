"use client";
import React, { useRef, useState } from "react";
import {
  FiUploadCloud,
  FiTrash2,
  FiRefreshCw,
  FiFileText,
  FiExternalLink,
} from "react-icons/fi";

export default function PdfFileUpload({
  pdfUrl,
  pdfName,
  onPdfChange,
  onPdfRemove,
  disabled = false,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (file) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      alert("Hanya file dokumen PDF (.pdf) yang diperbolehkan.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (onPdfChange) {
      onPdfChange(file, previewUrl, file.name);
    }
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
      />

      {pdfUrl ? (
        <div className="rounded-2xl border border-gray-200 bg-slate-50/70 p-4 transition-all duration-200 hover:border-gray-300 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center shrink-0">
                <FiFileText className="w-5 h-5 text-rose-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {pdfName || "Dokumen PDF Terlampir"}
                </p>
                <p className="text-xs text-emerald-600 font-medium">
                  File PDF siap disimpan
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#263754] bg-white border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5 shadow-2xs transition-all"
              >
                <FiExternalLink className="w-3 h-3" />
                Pratinjau
              </a>

              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              >
                <FiRefreshCw className="w-3 h-3 text-gray-500" />
                Ganti PDF
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (fileInputRef.current) fileInputRef.current.value = "";
                  if (onPdfRemove) onPdfRemove();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 hover:bg-rose-100 flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              >
                <FiTrash2 className="w-3 h-3" />
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !disabled && fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`w-full border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
            isDragging
              ? "border-[#263754] bg-blue-50/50 scale-[0.99]"
              : "border-gray-300 bg-gray-50/50 hover:bg-gray-100/60 hover:border-gray-400"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          <div className="w-11 h-11 rounded-xl bg-white border border-gray-200 shadow-2xs flex items-center justify-center mb-3">
            <FiUploadCloud className="w-5 h-5 text-[#263754]" />
          </div>
          <p className="text-sm font-semibold text-gray-700">
            Klik atau seret file PDF ke sini
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Format yang didukung: PDF (.pdf)
          </p>
        </div>
      )}
    </div>
  );
}
