"use client";
import React from "react";

export default function DokumenRecipientSelector({
  recipientType,
  onRecipientTypeChange,
  tourleaders = [],
  muthawifs = [],
  selectedTLs = [],
  onSelectedTLsChange,
  selectedMuthawifs = [],
  onSelectedMuthawifsChange,
  disabled = false,
}) {
  const toggleTL = (id) => {
    if (disabled) return;
    const isChecked = selectedTLs.includes(id);
    onSelectedTLsChange(
      isChecked ? selectedTLs.filter((x) => x !== id) : [...selectedTLs, id]
    );
  };

  const toggleMuthawif = (id) => {
    if (disabled) return;
    const isChecked = selectedMuthawifs.includes(id);
    onSelectedMuthawifsChange(
      isChecked
        ? selectedMuthawifs.filter((x) => x !== id)
        : [...selectedMuthawifs, id]
    );
  };

  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
        Penerima Dokumen <span className="text-rose-500">*</span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onRecipientTypeChange("all")}
          className={`p-3.5 rounded-2xl border text-left text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
            recipientType === "all"
              ? "border-[#1b3167] bg-[#1b3167]/10 text-[#1b3167] ring-2 ring-[#1b3167]/10"
              : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <div className="font-extrabold text-sm mb-0.5">Semua Petugas</div>
          <div className="font-normal text-[11px] opacity-80">
            Semua Tour Leader &amp; Muthawif
          </div>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onRecipientTypeChange("tour_leader_only")}
          className={`p-3.5 rounded-2xl border text-left text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
            recipientType === "tour_leader_only"
              ? "border-[#1b3167] bg-[#1b3167]/10 text-[#1b3167] ring-2 ring-[#1b3167]/10"
              : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <div className="font-extrabold text-sm mb-0.5">Semua Tour Leader</div>
          <div className="font-normal text-[11px] opacity-80">
            Hanya seluruh Tour Leader
          </div>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onRecipientTypeChange("selected")}
          className={`p-3.5 rounded-2xl border text-left text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
            recipientType === "selected"
              ? "border-[#1b3167] bg-[#1b3167]/10 text-[#1b3167] ring-2 ring-[#1b3167]/10"
              : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100"
          }`}
        >
          <div className="font-extrabold text-sm mb-0.5">Pengguna Tertentu</div>
          <div className="font-normal text-[11px] opacity-80">
            Pilih spesifik TL &amp; Muthawif
          </div>
        </button>
      </div>

      {recipientType === "selected" && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div>
            <span className="text-xs font-bold text-slate-700 block mb-2">
              Pilih Tour Leader:
            </span>
            {tourleaders.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                Tidak ada data Tour Leader.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {tourleaders.map((tl) => {
                  const isChecked = selectedTLs.includes(tl.id);
                  return (
                    <button
                      key={tl.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleTL(tl.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer disabled:opacity-50 ${
                        isChecked
                          ? "bg-[#1b3167] text-white border-[#1b3167]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tl.username || "TL"}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <span className="text-xs font-bold text-slate-700 block mb-2">
              Pilih Muthawif:
            </span>
            {muthawifs.length === 0 ? (
              <p className="text-xs text-slate-400 italic">
                Tidak ada data Muthawif.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {muthawifs.map((muth) => {
                  const isChecked = selectedMuthawifs.includes(muth.id);
                  return (
                    <button
                      key={muth.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleMuthawif(muth.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer disabled:opacity-50 ${
                        isChecked
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {muth.username || "Muthawif"}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
