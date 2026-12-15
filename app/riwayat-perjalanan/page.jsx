"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Topbar from "@/app/components/Topbar";
import { supabase } from "@/lib/supabase";
import {
  TbRoute,
  TbSearch,
  TbLink,
  TbCheck,
  TbEye,
  TbX,
  TbUsers,
  TbStar,
  TbMessageDots,
  TbRefresh,
  TbLoader2,
  TbChevronDown,
  TbCalendar,
  TbUserCheck,
  TbSparkles,
  TbClipboardList,
} from "react-icons/tb";

const FORM_LINK_CONTOH = "https://forms.gle/5za5zDziAxoZBv6V8";
const SURVEY_TABLE = "tour_leader_surveys_1447";

const isEmptyOrNull = (val) => {
  if (val === undefined || val === null) return true;
  const s = String(val).trim();
  return !s || s.toLowerCase() === "null" || s === "-";
};

const cleanText = (val, fallback = "-") => {
  if (isEmptyOrNull(val)) return fallback;
  return String(val).trim();
};

const toNumber = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val === "string") {
    const cleanedStr = val.trim();
    if (!cleanedStr || cleanedStr.toLowerCase() === "null" || cleanedStr === "-") {
      return 0;
    }
    const match = cleanedStr.replace(",", ".").match(/(\d+(\.\d+)?)/);
    if (!match) return 0;
    const cleaned = Number(match[1]);
    return Number.isFinite(cleaned) ? cleaned : 0;
  }
  return 0;
};

const isDummyText = (val) =>
  String(val || "")
    .toLowerCase()
    .includes("dummy");

const extractPetugasDariPaket = (paket) => {
  if (!paket || typeof paket !== "string") return "";
  const match = paket.match(/\(([^)]+)\)\s*$/);
  return match ? match[1].trim() : "";
};

const extractTahunDariTeks = (...values) => {
  for (const val of values) {
    if (isEmptyOrNull(val)) continue;
    const str = String(val).trim();

    const yearMatch = str.match(/\b(20\d{2})\b/);
    if (yearMatch) return yearMatch[1];

    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const yr = parsed.getFullYear();
      if (yr >= 2000 && yr <= 2100) return String(yr);
    }
  }
  return "";
};

const pickField = (raw, answers, keys, fallback = "") => {
  for (const key of keys) {
    if (
      raw &&
      Object.prototype.hasOwnProperty.call(raw, key) &&
      !isEmptyOrNull(raw[key])
    ) {
      return raw[key];
    }
  }
  if (answers && typeof answers === "object") {
    for (const key of keys) {
      if (
        Object.prototype.hasOwnProperty.call(answers, key) &&
        !isEmptyOrNull(answers[key])
      ) {
        return answers[key];
      }
    }
  }
  return fallback;
};

const normalizeRow = (raw, idx) => {
  let answers = {};
  if (raw?.answers && typeof raw.answers === "object") {
    answers = raw.answers;
  } else if (typeof raw?.answers === "string") {
    try {
      answers = JSON.parse(raw.answers);
    } catch {
      answers = {};
    }
  }

  const namaJamaah = String(
    pickField(raw, answers, ["nama_jamaah", "Nama Jamaah", "nama"])
  ).trim();

  const paketUmrah = String(
    pickField(raw, answers, [
      "paket_umrah",
      "paket_umroh",
      "Paket Umrah",
      "nama_kloter",
      "kloter",
    ])
  ).trim();

  const usia = String(pickField(raw, answers, ["usia", "Usia"])).trim();
  const jenisKelamin = String(
    pickField(raw, answers, ["jenis_kelamin", "Jenis Kelamin"])
  ).trim();

  const petugas = String(
    pickField(raw, answers, [
      "petugas",
      "Petugas",
      "nama_petugas",
      "tour_leader",
      "tl",
      "muthawif",
      "muthawwif",
    ]) ||
      extractPetugasDariPaket(paketUmrah) ||
      ""
  ).trim();

  const seasonLabel = String(
    pickField(raw, answers, ["season_label"], "1447 H")
  ).trim();

  const responseTimestamp = pickField(raw, answers, [
    "response_timestamp",
    "created_at",
    "tanggal_isi",
    "Timestamp",
  ]);

  const tahun = extractTahunDariTeks(paketUmrah, responseTimestamp);

  const skorKeseluruhan = pickField(raw, answers, ["q1_kepuasan"], 0);
  const skorManasik = pickField(raw, answers, ["q2_manasik"], 0);
  const skorTl = pickField(raw, answers, ["q3_tour_leader"], 0);
  const catatanTl = pickField(raw, answers, ["q3_2_kelebihan_kekurangan_tl"]);
  const skorMuthawif = pickField(raw, answers, ["q4_muthawwif"], 0);
  const catatanMuthawif = pickField(raw, answers, [
    "q4_2_kelebihan_kekurangan_muthawwif",
  ]);
  const skorHotelMadinah = pickField(raw, answers, ["q5_hotel_madinah"], 0);
  const skorHotelMekkah = pickField(raw, answers, ["q6_hotel_mekkah"], 0);
  const skorMakanMadinah = pickField(raw, answers, ["q7_makanan_madinah"], 0);
  const skorMakanMekkah = pickField(raw, answers, ["q8_makanan_mekkah"], 0);
  const skorTransportasi = pickField(raw, answers, ["q9_transportasi"], 0);
  const skorKeberangkatan = pickField(
    raw,
    answers,
    ["q10_keberangkatan_kepulangan"],
    0
  );

  const ekspektasi = pickField(raw, answers, ["q11_ekspektasi"]);
  const rekomendasi = pickField(raw, answers, ["q12_rekomendasi"]);
  const keinginanKembali = pickField(raw, answers, ["q13_keinginan_kembali"]);
  const halDisukaiLayanan = pickField(raw, answers, ["q14_hal_disukai_layanan"]);
  const kritikSaran = pickField(raw, answers, ["q15_kritik_saran"]);
  const bimbinganIbadah = pickField(raw, answers, ["q16_bimbingan_ibadah"]);
  const pengalamanSpiritual = pickField(raw, answers, [
    "q17_pengalaman_spiritual",
  ]);
  const pelajaranBaru = pickField(raw, answers, ["q18_pelajaran_baru"]);
  const halDisukaiPerjalanan = pickField(raw, answers, [
    "q19_hal_disukai_perjalanan",
  ]);
  const halPerluDiperbaiki = pickField(raw, answers, [
    "q20_hal_perlu_diperbaiki",
  ]);
  const saranTambahan = pickField(raw, answers, [
    "q21_saran_tambahan",
    "saran_travel",
    "saran_tambahan",
  ]);

  const notes = pickField(raw, answers, ["notes"]);
  const surveyTitle = pickField(raw, answers, ["survey_title"]);
  const respondentEmail = pickField(raw, answers, ["respondent_email"]);
  const respondentPhone = pickField(raw, answers, ["respondent_phone"]);

  const saranUtama = !isEmptyOrNull(saranTambahan)
    ? String(saranTambahan).trim()
    : !isEmptyOrNull(kritikSaran)
    ? String(kritikSaran).trim()
    : "";

  return {
    id: raw?.id ?? `${idx + 1}`,
    nama_jamaah: namaJamaah,
    paket_umroh: paketUmrah,
    usia,
    jenis_kelamin: jenisKelamin,
    petugas,
    tahun,
    season_label: seasonLabel,
    response_timestamp: responseTimestamp,
    created_at: raw?.created_at || "",
    survey_title: surveyTitle,
    respondent_email: respondentEmail,
    respondent_phone: respondentPhone,
    notes,
    skor_keseluruhan: skorKeseluruhan,
    skor_manasik: skorManasik,
    skor_tl: skorTl,
    catatan_tl: catatanTl,
    skor_muthawif: skorMuthawif,
    catatan_muthawif: catatanMuthawif,
    skor_hotel_madinah: skorHotelMadinah,
    skor_hotel_mekkah: skorHotelMekkah,
    skor_makan_madinah: skorMakanMadinah,
    skor_makan_mekkah: skorMakanMekkah,
    skor_transportasi: skorTransportasi,
    skor_keberangkatan: skorKeberangkatan,
    ekspektasi,
    rekomendasi,
    keinginan_kembali: keinginanKembali,
    hal_disukai_layanan: halDisukaiLayanan,
    kritik_saran: kritikSaran,
    bimbingan_ibadah: bimbinganIbadah,
    pengalaman_spiritual: pengalamanSpiritual,
    pelajaran_baru: pelajaranBaru,
    hal_disukai_perjalanan: halDisukaiPerjalanan,
    hal_perlu_diperbaiki: halPerluDiperbaiki,
    saran_tambahan: saranTambahan,
    saran_travel: saranUtama,
  };
};

const hasMeaningfulData = (item) => {
  const hasIdentityOrText = [
    item.nama_jamaah,
    item.paket_umroh,
    item.usia,
    item.jenis_kelamin,
    item.saran_travel,
    item.kritik_saran,
    item.hal_disukai_layanan,
    item.hal_disukai_perjalanan,
    item.pengalaman_spiritual,
  ].some((val) => !isEmptyOrNull(val));

  const hasScore = [
    item.skor_keseluruhan,
    item.skor_manasik,
    item.skor_tl,
    item.skor_muthawif,
    item.skor_hotel_madinah,
    item.skor_hotel_mekkah,
    item.skor_makan_madinah,
    item.skor_makan_mekkah,
    item.skor_transportasi,
    item.skor_keberangkatan,
  ].some((val) => toNumber(val) > 0);

  return hasIdentityOrText || hasScore;
};

const getRataRataItem = (item) => {
  const fields = [
    item.skor_keseluruhan,
    item.skor_manasik,
    item.skor_tl,
    item.skor_muthawif,
    item.skor_hotel_madinah,
    item.skor_hotel_mekkah,
    item.skor_makan_madinah,
    item.skor_makan_mekkah,
    item.skor_transportasi,
    item.skor_keberangkatan,
  ]
    .map(toNumber)
    .filter((n) => n > 0);

  if (fields.length === 0) return 0;
  return fields.reduce((a, b) => a + b, 0) / fields.length;
};

function SearchableFilterBox({
  value,
  onChange,
  options,
  allLabel,
  placeholder,
  ariaLabel,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setKeyword("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayText = open ? keyword : value === "ALL" ? "" : value;

  const filteredOptions = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = options.filter((opt) => opt !== "ALL");
    if (!q) return list;
    return list.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, keyword]);

  const handleSelect = (val) => {
    onChange(val);
    setKeyword("");
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          value={displayText}
          placeholder={value === "ALL" && !open ? allLabel : placeholder}
          onFocus={() => {
            setOpen(true);
            setKeyword("");
          }}
          onChange={(e) => {
            setKeyword(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setKeyword("");
            }
          }}
          className="w-full h-11 bg-white border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-3.5 pr-14 text-xs font-medium text-[#1e293b] placeholder:text-[#1e293b] placeholder:font-semibold focus:outline-none transition-all shadow-2xs truncate"
        />

        <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 gap-1">
          {value !== "ALL" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSelect("ALL");
              }}
              title="Reset pilihan"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <TbX className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen((prev) => !prev);
              setKeyword("");
            }}
            tabIndex={-1}
            className="p-1 rounded-md text-slate-500 hover:text-[#1b3167] transition-colors cursor-pointer"
          >
            <TbChevronDown
              className={`w-4 h-4 transition-transform duration-150 ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center gap-2 text-[11px] text-slate-500">
            <TbSearch className="w-3.5 h-3.5 shrink-0 text-[#1b3167]" />
            <span>
              Ketik untuk mencari atau pilih dari daftar ({filteredOptions.length})
            </span>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1 text-xs">
            <li>
              <button
                type="button"
                onClick={() => handleSelect("ALL")}
                className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between transition-colors cursor-pointer ${
                  value === "ALL"
                    ? "bg-[#1b3167]/10 text-[#1b3167] font-bold"
                    : "text-slate-700 hover:bg-slate-50 font-medium"
                }`}
              >
                <span>{allLabel}</span>
                {value === "ALL" && <TbCheck className="w-4 h-4 text-[#1b3167]" />}
              </button>
            </li>

            {filteredOptions.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-slate-400 text-xs">
                Tidak ada opsi yang cocok dengan "{keyword}"
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected =
                  value !== "ALL" && value.toLowerCase() === opt.toLowerCase();
                return (
                  <li key={opt}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#1b3167]/10 text-[#1b3167] font-bold"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="truncate">{opt}</span>
                      {isSelected && (
                        <TbCheck className="w-4 h-4 shrink-0 text-[#1b3167]" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function DetailTextCard({ label, value }) {
  const display = cleanText(value);
  const isBlank = display === "-";

  return (
    <div className="bg-slate-50/90 border border-slate-200/85 rounded-xl p-3.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
          isBlank ? "text-slate-400 italic" : "text-[#0f172a] font-medium"
        }`}
      >
        {display}
      </p>
    </div>
  );
}

export default function RiwayatPerjalananPage() {
  const [dataList, setDataList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [selectedTahun, setSelectedTahun] = useState("ALL");
  const [selectedPaket, setSelectedPaket] = useState("ALL");
  const [selectedPetugas, setSelectedPetugas] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [activeDetailTab, setActiveDetailTab] = useState("skor");
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;

    const prevHtmlOverflowX = htmlEl.style.overflowX;
    const prevBodyOverflowX = bodyEl.style.overflowX;

    htmlEl.style.overflowX = "hidden";
    bodyEl.style.overflowX = "hidden";

    const styleTag = document.createElement("style");
    styleTag.setAttribute("data-hide-all-scrollbars", "true");
    styleTag.textContent = `
      html::-webkit-scrollbar,
      body::-webkit-scrollbar,
      *::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }
      html, body, * {
        -ms-overflow-style: none !important;
        scrollbar-width: none !important;
      }
    `;
    document.head.appendChild(styleTag);

    return () => {
      htmlEl.style.overflowX = prevHtmlOverflowX;
      bodyEl.style.overflowX = prevBodyOverflowX;
      styleTag.remove();
    };
  }, []);

  useEffect(() => {
    async function fetchSurveyData() {
      setLoading(true);
      setFetchError("");

      try {
        let { data, error } = await supabase
          .from(SURVEY_TABLE)
          .select("*")
          .order("created_at", { ascending: false })
          .limit(2000);

        if (error) {
          const fallback = await supabase
            .from(SURVEY_TABLE)
            .select("*")
            .limit(2000);
          data = fallback.data;
          error = fallback.error;
        }

        if (error) {
          console.error("Error mengambil data survei:", error);
          setFetchError(
            error.message || "Gagal mengambil data survei dari Supabase."
          );
          setDataList([]);
        } else if (Array.isArray(data)) {
          const cleanedRows = data
            .map((row, idx) => normalizeRow(row, idx))
            .filter(
              (row) =>
                hasMeaningfulData(row) &&
                !isDummyText(row.nama_jamaah) &&
                !isDummyText(row.saran_travel)
            );
          setDataList(cleanedRows);
        } else {
          setDataList([]);
        }
      } catch (err) {
        console.error("Gagal memuat riwayat perjalanan:", err);
        setFetchError("Terjadi kesalahan saat memuat data dari Supabase.");
        setDataList([]);
      } finally {
        setLoading(false);
      }
    }

    fetchSurveyData();
  }, []);

  const tahunOptions = useMemo(() => {
    const unique = Array.from(
      new Set(dataList.map((d) => d.tahun).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a));
    return ["ALL", ...unique];
  }, [dataList]);

  const dataByTahun = useMemo(() => {
    if (selectedTahun === "ALL") return dataList;
    return dataList.filter((d) => d.tahun === selectedTahun);
  }, [dataList, selectedTahun]);

  const paketOptions = useMemo(() => {
    const unique = Array.from(
      new Set(dataByTahun.map((d) => d.paket_umroh).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [dataByTahun]);

  const petugasOptions = useMemo(() => {
    const sumber =
      selectedPaket === "ALL"
        ? dataByTahun
        : dataByTahun.filter(
            (d) =>
              d.paket_umroh.toLowerCase() === selectedPaket.toLowerCase()
          );

    const unique = Array.from(
      new Set(sumber.map((d) => d.petugas).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [dataByTahun, selectedPaket]);

  useEffect(() => {
    if (selectedPaket !== "ALL" && !paketOptions.includes(selectedPaket)) {
      setSelectedPaket("ALL");
    }
  }, [paketOptions, selectedPaket]);

  useEffect(() => {
    if (selectedPetugas !== "ALL" && !petugasOptions.includes(selectedPetugas)) {
      setSelectedPetugas("ALL");
    }
  }, [petugasOptions, selectedPetugas]);

  const filteredData = useMemo(() => {
    return dataByTahun.filter((item) => {
      if (isDummyText(item.nama_jamaah) || isDummyText(item.saran_travel)) {
        return false;
      }

      const matchPaket =
        selectedPaket === "ALL" ||
        item.paket_umroh.toLowerCase() === selectedPaket.toLowerCase();

      const matchPetugas =
        selectedPetugas === "ALL" ||
        (item.petugas || "")
          .toLowerCase()
          .includes(selectedPetugas.toLowerCase());

      const q = searchQuery.trim().toLowerCase();
      const ringkasanTeks = [
        item.nama_jamaah,
        item.paket_umroh,
        item.usia,
        item.jenis_kelamin,
        item.petugas,
        item.tahun,
        item.season_label,
        item.hal_disukai_layanan,
        item.hal_disukai_perjalanan,
        item.hal_perlu_diperbaiki,
        item.saran_travel,
        item.pengalaman_spiritual,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchSearch = !q || ringkasanTeks.includes(q);
      return matchPaket && matchPetugas && matchSearch;
    });
  }, [dataByTahun, selectedPaket, selectedPetugas, searchQuery]);

  const stats = useMemo(() => {
    const totalResponden = filteredData.length;
    const totalSaran = filteredData.filter((d) => {
      const s = String(d.saran_travel || "").trim().toLowerCase();
      return Boolean(
        s &&
          s !== "-" &&
          s !== "null" &&
          s !== "tidak ada" &&
          s !== "tidak" &&
          !s.includes("dummy")
      );
    }).length;

    const avgSkor =
      totalResponden > 0
        ? (
            filteredData.reduce((acc, cur) => acc + getRataRataItem(cur), 0) /
            totalResponden
          ).toFixed(1)
        : "0.0";

    return { totalResponden, avgSkor, totalSaran };
  }, [filteredData]);

  const handleCopyFormLink = async () => {
    try {
      await navigator.clipboard.writeText(FORM_LINK_CONTOH);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error("Gagal menyalin link:", err);
    }
  };

  const handleReset = () => {
    setSelectedTahun("ALL");
    setSelectedPaket("ALL");
    setSelectedPetugas("ALL");
    setSearchQuery("");
  };

  const openDetailModal = (row) => {
    setSelectedDetail(row);
    setActiveDetailTab("skor");
  };

  return (
    <div className="w-full bg-[#f4f7fb] min-h-screen flex flex-col text-[#1e293b]">
      <Topbar
        title="Riwayat Perjalanan"
        breadcrumbs={["Dashboard", "Riwayat Perjalanan"]}
      />

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-7 py-5 md:py-6 space-y-5">
        <div className="bg-gradient-to-br from-[#0f172a] via-[#1b3167] to-[#29488c] text-white p-5 sm:p-6 rounded-2xl shadow-md border border-blue-950/40 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-300/10 blur-2xl pointer-events-none" />
          <div className="absolute right-24 -bottom-16 w-48 h-48 rounded-full bg-sky-400/10 blur-2xl pointer-events-none" />

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
                <TbRoute className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                  Riwayat Perjalanan
                </h1>
                <p className="text-xs text-blue-100/85 truncate mt-0.5">
                  Rekap Kuesioner Umrah Retali Season 1447 H (H-1 Kepulangan)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyFormLink}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0f172a] font-bold text-xs sm:text-sm shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              {copiedLink ? (
                <>
                  <TbCheck className="w-4 h-4 shrink-0" />
                  <span>Link Form Disalin!</span>
                </>
              ) : (
                <>
                  <TbLink className="w-4 h-4 shrink-0" />
                  <span>Salin Link Form H-1</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1b3167] to-[#2c4b94] text-white flex items-center justify-center shrink-0">
              <TbUsers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                Jumlah Jemaah Mengisi
              </p>
              <p className="text-xl font-bold text-[#0f172a] mt-0.5">
                {stats.totalResponden}
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50/80 via-white to-amber-50/40 rounded-2xl p-4 shadow-2xs border border-amber-200/80 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-100/90 border border-amber-300/70 text-amber-600 flex items-center justify-center shrink-0">
              <TbStar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-600 font-medium">
                Rata-rata Nilai Perjalanan
              </p>
              <p className="text-xl font-bold text-[#0f172a] mt-0.5">
                {stats.avgSkor}{" "}
                <span className="text-xs font-semibold text-amber-700/80">
                  / 5.0
                </span>
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1b3167] to-[#2c4b94] text-amber-300 flex items-center justify-center shrink-0">
              <TbMessageDots className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                Saran Tambahan Masuk
              </p>
              <p className="text-xl font-bold text-[#0f172a] mt-0.5">
                {stats.totalSaran}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 flex-1">
              <div className="relative lg:col-span-3">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <TbSearch className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Cari nama, kloter, atau saran..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-11 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-10 pr-3.5 text-xs text-[#1e293b] placeholder:text-slate-400 bg-white focus:outline-none transition-all shadow-2xs"
                />
              </div>

              <div className="relative lg:col-span-2">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <TbCalendar className="w-4 h-4" />
                </span>
                <select
                  aria-label="Filter per tahun"
                  value={selectedTahun}
                  onChange={(e) => setSelectedTahun(e.target.value)}
                  className="w-full h-11 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-9 pr-8 text-xs font-semibold text-[#1e293b] bg-white focus:outline-none transition-all shadow-2xs cursor-pointer appearance-none"
                >
                  {tahunOptions.map((thn) => (
                    <option key={thn} value={thn}>
                      {thn === "ALL" ? "Semua Tahun" : `Tahun ${thn}`}
                    </option>
                  ))}
                </select>
                <TbChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>

              <SearchableFilterBox
                ariaLabel="Filter per kloter"
                value={selectedPaket}
                onChange={setSelectedPaket}
                options={paketOptions}
                allLabel="Semua Kloter"
                placeholder="Ketik / pilih kloter..."
                className="lg:col-span-4"
              />

              <SearchableFilterBox
                ariaLabel="Filter per petugas"
                value={selectedPetugas}
                onChange={setSelectedPetugas}
                options={petugasOptions}
                allLabel="Semua Petugas"
                placeholder="Ketik / pilih petugas..."
                className="lg:col-span-3"
              />
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="h-11 bg-gradient-to-r from-[#1b3167] to-[#26417e] hover:from-[#122249] hover:to-[#1b3167] text-amber-200 px-5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer shadow-2xs shrink-0"
            >
              <TbRefresh className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {fetchError && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {fetchError}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-2xs border border-slate-200/80 overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white text-[11px] uppercase tracking-wider font-bold">
                  <th className="px-3.5 py-3.5 w-12">No</th>
                  <th className="px-3.5 py-3.5 w-[16%]">Nama Jamaah</th>
                  <th className="px-3.5 py-3.5 w-[18%]">Kloter</th>
                  <th className="px-3.5 py-3.5 w-[10%]">Usia</th>
                  <th className="px-3.5 py-3.5 w-[10%]">Jenis Kelamin</th>
                  <th className="px-3.5 py-3.5 w-24 text-amber-300">
                    Rata-rata
                  </th>
                  <th className="px-3.5 py-3.5 w-[15%]">Petugas</th>
                  <th className="px-3.5 py-3.5">Saran Tambahan</th>
                  <th className="px-3.5 py-3.5 w-14 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/75 text-xs sm:text-sm text-[#1e293b]">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center">
                      <div className="inline-flex items-center gap-2 text-slate-500 text-xs">
                        <TbLoader2 className="w-5 h-5 animate-spin text-[#1b3167]" />
                        <span>Memuat data dari Supabase...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-5 py-10 text-center text-slate-500 text-xs sm:text-sm"
                    >
                      Tidak ada data di tabel {SURVEY_TABLE} yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((row, index) => {
                    const avg = getRataRataItem(row).toFixed(1);
                    return (
                      <tr
                        key={row.id || index}
                        className="odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/40 transition-colors"
                      >
                        <td className="px-3.5 py-3.5 text-slate-500 font-medium">
                          {index + 1}
                        </td>
                        <td className="px-3.5 py-3.5 font-bold text-[#0f172a] truncate">
                          {cleanText(row.nama_jamaah)}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-700 truncate">
                          {cleanText(row.paket_umroh)}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-700 text-xs truncate">
                          {cleanText(row.usia)}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-700 text-xs truncate">
                          {cleanText(row.jenis_kelamin)}
                        </td>
                        <td className="px-3.5 py-3.5 truncate">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100/85 text-amber-900 border border-amber-300/80">
                            ★ {avg}
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-700 text-xs truncate">
                          {cleanText(row.petugas)}
                        </td>
                        <td className="px-3.5 py-3.5 text-slate-700 truncate">
                          {cleanText(row.saran_travel)}
                        </td>
                        <td className="px-3.5 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => openDetailModal(row)}
                            aria-label={`Lihat aksi detail ${row.nama_jamaah}`}
                            title="Lihat Detail"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#1b3167] hover:bg-amber-300 text-white hover:text-[#0f172a] transition-colors cursor-pointer"
                          >
                            <TbEye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col text-[#1e293b]">
            <div className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] px-6 py-4 text-white flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold truncate">
                    {cleanText(selectedDetail.nama_jamaah)}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-300 text-[#0f172a]">
                    ★ {getRataRataItem(selectedDetail).toFixed(1)} / 5.0
                  </span>
                </div>
                <p className="text-xs text-blue-100/85 mt-1 truncate">
                  {cleanText(selectedDetail.paket_umroh)} • Season{" "}
                  {cleanText(selectedDetail.season_label, "1447 H")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="text-slate-300 hover:text-amber-300 p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Usia
                </p>
                <p className="font-bold text-[#0f172a] mt-0.5 truncate">
                  {cleanText(selectedDetail.usia)}
                </p>
              </div>
              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Jenis Kelamin
                </p>
                <p className="font-bold text-[#0f172a] mt-0.5 truncate">
                  {cleanText(selectedDetail.jenis_kelamin)}
                </p>
              </div>
              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Petugas
                </p>
                <p className="font-bold text-[#0f172a] mt-0.5 truncate">
                  {cleanText(selectedDetail.petugas)}
                </p>
              </div>
              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                  Waktu Isi
                </p>
                <p className="font-bold text-[#0f172a] mt-0.5 truncate">
                  {selectedDetail.response_timestamp
                    ? new Date(selectedDetail.response_timestamp).toLocaleDateString(
                        "id-ID",
                        { day: "2-digit", month: "short", year: "numeric" }
                      )
                    : "-"}
                </p>
              </div>
            </div>

            <div className="px-6 pt-3 bg-white border-b border-slate-200 flex flex-wrap gap-2">
              {[
                { id: "skor", label: "Skor (1–10)", icon: TbStar },
                { id: "petugas", label: "Petugas & Respon", icon: TbUserCheck },
                { id: "kesan", label: "Kesan & Ilmu", icon: TbSparkles },
                { id: "saran", label: "Saran & Perbaikan", icon: TbClipboardList },
              ].map((tab) => {
                const IconComp = tab.icon;
                const active = activeDetailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveDetailTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                      active
                        ? "border-[#1b3167] text-[#1b3167] bg-blue-50/50"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
              {activeDetailTab === "skor" && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    ["1. Keseluruhan", selectedDetail.skor_keseluruhan],
                    ["2. Manasik", selectedDetail.skor_manasik],
                    ["3. Tour Leader", selectedDetail.skor_tl],
                    ["4. Muthawwif", selectedDetail.skor_muthawif],
                    ["5. Hotel Madinah", selectedDetail.skor_hotel_madinah],
                    ["6. Hotel Mekkah", selectedDetail.skor_hotel_mekkah],
                    ["7. Makan Madinah", selectedDetail.skor_makan_madinah],
                    ["8. Makan Mekkah", selectedDetail.skor_makan_mekkah],
                    ["9. Transportasi", selectedDetail.skor_transportasi],
                    ["10. Keberangkatan", selectedDetail.skor_keberangkatan],
                  ].map(([label, val]) => {
                    const num = toNumber(val);
                    return (
                      <div
                        key={label}
                        className="bg-gradient-to-br from-[#1b3167] to-[#26417e] text-white rounded-xl p-3 shadow-2xs"
                      >
                        <p className="text-[11px] text-blue-100/85 truncate">
                          {label}
                        </p>
                        <p className="font-bold text-amber-300 mt-1 text-sm">
                          {num > 0 ? `★ ${num.toFixed(1)}/5` : "-"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeDetailTab === "petugas" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      ["11. Sesuai Ekspektasi", selectedDetail.ekspektasi],
                      ["12. Rekomendasi", selectedDetail.rekomendasi],
                      ["13. Ikut Kembali", selectedDetail.keinginan_kembali],
                      ["16. Bimbingan Ibadah", selectedDetail.bimbingan_ibadah],
                    ].map(([label, val]) => (
                      <div
                        key={label}
                        className="bg-amber-50/75 border border-amber-200/80 rounded-xl p-3"
                      >
                        <p className="text-[11px] text-slate-600 font-semibold">
                          {label}
                        </p>
                        <p className="font-bold text-[#0f172a] mt-1">
                          {cleanText(val)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <DetailTextCard
                    label="3.2 Kelebihan & Kekurangan Tour Leader"
                    value={selectedDetail.catatan_tl}
                  />
                  <DetailTextCard
                    label="4.2 Kelebihan & Kekurangan Muthawwif"
                    value={selectedDetail.catatan_muthawif}
                  />
                </div>
              )}

              {activeDetailTab === "kesan" && (
                <div className="space-y-3">
                  <DetailTextCard
                    label="17. Pengalaman Spiritual Berkesan"
                    value={selectedDetail.pengalaman_spiritual}
                  />
                  <DetailTextCard
                    label="18. Pelajaran / Ilmu Baru"
                    value={selectedDetail.pelajaran_baru}
                  />
                  <DetailTextCard
                    label="14. Hal yang Paling Disukai dari Layanan"
                    value={selectedDetail.hal_disukai_layanan}
                  />
                  <DetailTextCard
                    label="19. Hal yang Paling Disukai dari Perjalanan"
                    value={selectedDetail.hal_disukai_perjalanan}
                  />
                </div>
              )}

              {activeDetailTab === "saran" && (
                <div className="space-y-3">
                  <DetailTextCard
                    label="21. Saran Tambahan"
                    value={selectedDetail.saran_tambahan}
                  />
                  <DetailTextCard
                    label="15. Kritik & Saran"
                    value={selectedDetail.kritik_saran}
                  />
                  <DetailTextCard
                    label="20. Hal yang Perlu Diperbaiki"
                    value={selectedDetail.hal_perlu_diperbaiki}
                  />
                  {!isEmptyOrNull(selectedDetail.notes) && (
                    <DetailTextCard
                      label="Catatan Tambahan (Notes)"
                      value={selectedDetail.notes}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-400 truncate max-w-[60%]">
                ID: {cleanText(selectedDetail.id)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 rounded-xl bg-[#1b3167] hover:bg-[#122249] text-amber-200 text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}