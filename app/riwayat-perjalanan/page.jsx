"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Topbar from "@/app/components/Topbar";
import { supabase } from "@/lib/supabase";
import {
  TbRoute,
  TbSearch,
  TbCheck,
  TbEye,
  TbX,
  TbUsers,
  TbStar,
  TbMessageDots,
  TbLoader2,
  TbChevronDown,
  TbCalendar,
  TbFileExport,
  TbArrowLeft,
  TbUserCheck,
} from "react-icons/tb";

const SURVEY_TABLES = [
  {
    name: "tour_leader_surveys_1446",
    hijriSeason: "1446 H",
    defaultYear: "1446",
  },
  {
    name: "tour_leader_surveys_1447",
    hijriSeason: "1447 H",
    defaultYear: "1447",
  },
  {
    name: "tour_leader_surveys_1448",
    hijriSeason: "1448 H",
    defaultYear: "1448",
  },
];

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

const sanitizePersonName = (val) => {
  if (isEmptyOrNull(val)) return "";
  const s = String(val)
    .replace(/^\(+|\)+$/g, "")
    .trim();
  if (!s) return "";
  if (/^\d+(\.\d+)?(\s*\/\s*\d+)?$/.test(s)) return "";
  const lower = s.toLowerCase();
  if (
    lower.includes("kelebihannya") ||
    lower.includes("kekurangannya") ||
    lower.includes("sangat jelas") ||
    lower.includes("membaur") ||
    lower.includes("menerangkan") ||
    s.length > 90
  ) {
    return "";
  }
  return s;
};

const extractTrailingParenthesesBlock = (str) => {
  const trimmed = str.trim();
  if (!trimmed.endsWith(")")) return null;

  let endIdx = trimmed.length - 1;
  let depth = 0;
  let openIdx = -1;

  for (let i = endIdx; i >= 0; i--) {
    const ch = trimmed[i];
    if (ch === ")") {
      depth += 1;
    } else if (ch === "(") {
      depth -= 1;
      if (depth === 0) {
        openIdx = i;
        break;
      }
    }
  }

  if (openIdx === -1) {
    const lastOpen = trimmed.lastIndexOf("(");
    if (lastOpen !== -1) {
      let extraClosing = 0;
      for (let i = trimmed.length - 1; i > lastOpen; i--) {
        if (trimmed[i] === ")") extraClosing += 1;
        else break;
      }
      const effectiveEnd = trimmed.length - Math.max(1, extraClosing - 1);
      const inner = trimmed.slice(lastOpen + 1, effectiveEnd).trim();
      return {
        openIdx: lastOpen,
        inner,
      };
    }
    return null;
  }

  return {
    openIdx,
    inner: trimmed.slice(openIdx + 1, endIdx).trim(),
  };
};

const parsePetugasDariPaket = (paket) => {
  if (!paket || typeof paket !== "string") {
    return { petugas: "", paketBersih: "" };
  }

  const trimmed = paket.trim();

  const parenBlock = extractTrailingParenthesesBlock(trimmed);
  if (parenBlock) {
    const candidate = sanitizePersonName(parenBlock.inner);
    if (candidate && !/^\d{4}$/.test(candidate)) {
      const cleanedPaket = trimmed.slice(0, parenBlock.openIdx).trim();
      return {
        petugas: candidate,
        paketBersih: cleanedPaket || trimmed,
      };
    }
  }

  const attachedAfterYearMatch = trimmed.match(
    /(\b(?:19|20)\d{2})((?:Ust\.?|Ustadz|Ustadzah|Pak|Bu|Ibu|Sdr\.?|Sdri\.?|H\.?|Hj\.?|Dr\.?|KH\.?)[A-Za-zÀ-ÿ\s.&,'/-]+)$/i
  );
  if (attachedAfterYearMatch) {
    const yearPart = attachedAfterYearMatch[1];
    const candidate = sanitizePersonName(attachedAfterYearMatch[2]);
    if (candidate) {
      const yearEndIdx = attachedAfterYearMatch.index + yearPart.length;
      const cleanedPaket = trimmed.slice(0, yearEndIdx).trim();
      return {
        petugas: candidate,
        paketBersih: cleanedPaket || trimmed,
      };
    }
  }

  const spacedTitleMatch = trimmed.match(
    /\s+((?:Ust\.?|Ustadz|Ustadzah|Pak|Bu|Ibu|Sdr\.?|Sdri\.?|H\.?|Hj\.?|Dr\.?|KH\.?)\s+[A-Za-zÀ-ÿ\s.&,'/-]+)$/i
  );
  if (spacedTitleMatch) {
    const candidate = sanitizePersonName(spacedTitleMatch[1]);
    if (candidate) {
      const cleanedPaket = trimmed.slice(0, spacedTitleMatch.index).trim();
      return {
        petugas: candidate,
        paketBersih: cleanedPaket || trimmed,
      };
    }
  }

  return { petugas: "", paketBersih: trimmed };
};

const findByLooseKey = (obj, patterns) => {
  if (!obj || typeof obj !== "object") return "";
  const entries = Object.entries(obj);
  for (const pat of patterns) {
    for (const [k, v] of entries) {
      if (pat.test(k) && !isEmptyOrNull(v)) {
        return v;
      }
    }
  }
  return "";
};

const pickField = (raw, answers, keys, loosePatterns = [], fallback = "") => {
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
  if (loosePatterns.length > 0) {
    const fromRaw = findByLooseKey(raw, loosePatterns);
    if (!isEmptyOrNull(fromRaw)) return fromRaw;
    const fromAns = findByLooseKey(answers, loosePatterns);
    if (!isEmptyOrNull(fromAns)) return fromAns;
  }
  return fallback;
};

const extractTahunHijriah = (meta, explicitYear, paketUmrah) => {
  for (const val of [explicitYear, paketUmrah]) {
    if (isEmptyOrNull(val)) continue;
    const str = String(val).trim();
    const hMatch = str.match(/\b(14\d{2})\b/);
    if (hMatch) return hMatch[1];
  }
  return meta?.defaultYear || "";
};

const formatTanggalAman = (val) => {
  if (isEmptyOrNull(val)) return "-";
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const bulan = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];
    const mIdx = Number(isoMatch[2]) - 1;
    const blnLabel = bulan[mIdx] || isoMatch[2];
    return `${isoMatch[3]} ${blnLabel} ${isoMatch[1]}`;
  }
  return str;
};

const rataRataAngka = (nums) => {
  const valid = nums.filter(
    (n) => typeof n === "number" && Number.isFinite(n) && n > 0
  );
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
};

const formatSkor = (val) => {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return "-";
  }
  return val.toFixed(1);
};

const isCompletelyEmptyRow = (row) => {
  const hasAnyText = [
    row.nama_jamaah,
    row.paket_umroh,
    row.usia,
    row.jenis_kelamin,
    row.tl_name,
    row.mutthawif_name,
    row.petugas,
    row.ekspektasi,
    row.rekomendasi,
    row.keinginan_kembali,
    row.hal_disukai_layanan,
    row.kritik_saran,
    row.bimbingan_ibadah,
    row.pengalaman_spiritual,
    row.pelajaran_baru,
    row.hal_disukai_perjalanan,
    row.hal_perlu_diperbaiki,
    row.saran_tambahan,
    row.catatan_tl,
    row.catatan_muthawif,
    row.notes,
  ].some((val) => !isEmptyOrNull(val));

  const hasAnyScore = [
    row.skor_keseluruhan,
    row.skor_manasik,
    row.skor_tl,
    row.skor_muthawif,
    row.skor_hotel_madinah,
    row.skor_hotel_mekkah,
    row.skor_makan_madinah,
    row.skor_makan_mekkah,
    row.skor_transportasi,
    row.skor_keberangkatan,
  ].some((n) => typeof n === "number" && Number.isFinite(n) && n > 0);

  return !hasAnyText && !hasAnyScore;
};

const normalizeRow = (raw, idx, meta) => {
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
    pickField(
      raw,
      answers,
      ["nama_jamaah", "Nama Jamaah", "nama", "full_name", "jamaah"],
      [/^nama.?jamaah$/i, /^nama$/i]
    )
  ).trim();

  const paketAsli = String(
    pickField(
      raw,
      answers,
      [
        "paket_umrah",
        "paket_umroh",
        "Paket Umrah",
        "nama_kloter",
        "kloter",
        "paket",
        "nama_paket",
      ],
      [/^paket/i, /kloter/i, /umr[ao]h/i]
    )
  ).trim();

  const usia = String(
    pickField(raw, answers, ["usia", "Usia", "umur"], [/^usia$/i, /^umur$/i])
  ).trim();

  const jenisKelamin = String(
    pickField(
      raw,
      answers,
      ["jenis_kelamin", "Jenis Kelamin", "gender"],
      [/kelamin/i, /gender/i]
    )
  ).trim();

  const tlName = sanitizePersonName(
    pickField(
      raw,
      answers,
      ["tour_leader", "nama_tl", "tl_name", "Tour Leader", "Nama TL"],
      [/^nama.?tl$/i, /^tour.?leader$/i, /^tl.?name$/i]
    )
  );

  const mutthawifName = sanitizePersonName(
    pickField(
      raw,
      answers,
      [
        "muthawwif",
        "muthawif",
        "nama_muthawwif",
        "nama_muthawif",
        "mutthawif_name",
        "Nama Muthawwif",
      ],
      [/^nama.?muth/i, /^muth+[a-z]*if$/i]
    )
  );

  const petugasDariField = sanitizePersonName(
    pickField(
      raw,
      answers,
      ["petugas", "Petugas", "nama_petugas"],
      [/^nama.?petugas$/i, /^petugas$/i]
    )
  );

  const parsedPaket = parsePetugasDariPaket(paketAsli);
  const petugasDariPaket = parsedPaket.petugas;

  const petugasGabungan =
    [tlName, mutthawifName].filter(Boolean).join(" & ") ||
    petugasDariField ||
    petugasDariPaket ||
    "";

  const paketBersih =
    !tlName && !mutthawifName && !petugasDariField && petugasDariPaket
      ? parsedPaket.paketBersih
      : paketAsli;

  const seasonLabel = String(
    pickField(raw, answers, ["season_label"], [], meta?.hijriSeason || "")
  ).trim();

  const responseTimestamp = pickField(
    raw,
    answers,
    ["response_timestamp", "created_at", "tanggal_isi", "Timestamp", "timestamp"],
    [/timestamp/i, /tanggal/i, /created_at/i]
  );

  const explicitYear = pickField(
    raw,
    answers,
    ["tahun", "Tahun", "year"],
    [/^tahun$/i, /^year$/i]
  );

  const tahun = extractTahunHijriah(meta, explicitYear, paketAsli);

  const skorKeseluruhan = toNumber(pickField(raw, answers, ["q1_kepuasan"], 0));
  const skorManasik = toNumber(pickField(raw, answers, ["q2_manasik"], 0));
  const skorTl = toNumber(pickField(raw, answers, ["q3_tour_leader"], 0));
  const catatanTl = pickField(raw, answers, ["q3_2_kelebihan_kekurangan_tl"]);
  const skorMuthawif = toNumber(pickField(raw, answers, ["q4_muthawwif"], 0));
  const catatanMuthawif = pickField(raw, answers, [
    "q4_2_kelebihan_kekurangan_muthawwif",
  ]);
  const skorHotelMadinah = toNumber(
    pickField(raw, answers, ["q5_hotel_madinah"], 0)
  );
  const skorHotelMekkah = toNumber(
    pickField(raw, answers, ["q6_hotel_mekkah"], 0)
  );
  const skorMakanMadinah = toNumber(
    pickField(raw, answers, ["q7_makanan_madinah"], 0)
  );
  const skorMakanMekkah = toNumber(
    pickField(raw, answers, ["q8_makanan_mekkah"], 0)
  );
  const skorTransportasi = toNumber(
    pickField(raw, answers, ["q9_transportasi"], 0)
  );
  const skorKeberangkatan = toNumber(
    pickField(raw, answers, ["q10_keberangkatan_kepulangan"], 0)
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

  const saranUtama = !isEmptyOrNull(saranTambahan)
    ? String(saranTambahan).trim()
    : !isEmptyOrNull(kritikSaran)
    ? String(kritikSaran).trim()
    : "";

  const skorMakanan = rataRataAngka([skorMakanMadinah, skorMakanMekkah]);
  const skorHotel = rataRataAngka([skorHotelMadinah, skorHotelMekkah]);
  const rataRataSemua = rataRataAngka([
    skorKeseluruhan,
    skorManasik,
    skorTl,
    skorMuthawif,
    skorHotelMadinah,
    skorHotelMekkah,
    skorMakanMadinah,
    skorMakanMekkah,
    skorTransportasi,
    skorKeberangkatan,
  ]);

  return {
    id: `${meta?.name || "tbl"}-${raw?.id ?? idx + 1}`,
    source_table: meta?.name || "",
    nama_jamaah: namaJamaah,
    paket_umroh: paketBersih || paketAsli,
    usia,
    jenis_kelamin: jenisKelamin,
    tl_name: tlName,
    mutthawif_name: mutthawifName,
    petugas: petugasGabungan,
    tahun,
    season_label: seasonLabel,
    response_timestamp: responseTimestamp,
    created_at: raw?.created_at || "",
    skor_keseluruhan: skorKeseluruhan,
    skor_manasik: skorManasik,
    skor_tl: skorTl > 0 ? skorTl : null,
    catatan_tl: catatanTl,
    skor_muthawif: skorMuthawif > 0 ? skorMuthawif : null,
    catatan_muthawif: catatanMuthawif,
    skor_hotel_madinah: skorHotelMadinah,
    skor_hotel_mekkah: skorHotelMekkah,
    skor_makan_madinah: skorMakanMadinah,
    skor_makan_mekkah: skorMakanMekkah,
    skor_transportasi: skorTransportasi,
    skor_keberangkatan: skorKeberangkatan,
    skor_makanan: skorMakanan,
    skor_hotel: skorHotel,
    rata_rata: rataRataSemua,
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
    notes,
  };
};

async function fetchSingleSurveyTable(meta) {
  const { data, error } = await supabase.from(meta.name).select("*").limit(5000);

  if (error) {
    return {
      rows: [],
      error: `${meta.name}: ${error.message}`,
    };
  }

  const rows = Array.isArray(data)
    ? data
        .map((row, idx) => normalizeRow(row, idx, meta))
        .filter(
          (row) =>
            !isCompletelyEmptyRow(row) &&
            !isDummyText(row.nama_jamaah) &&
            !isDummyText(row.saran_travel)
        )
    : [];

  return { rows, error: "" };
}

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
          className="w-full h-11 bg-white border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-3.5 pr-14 text-xs font-medium text-[#1e293b] placeholder:text-slate-400 placeholder:font-normal focus:outline-none transition-all truncate"
        />

        <div className="absolute inset-y-0 right-0 flex items-center pr-2.5 gap-1">
          {value !== "ALL" && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSelect("ALL");
              }}
              title="Hapus pilihan"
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
                Tidak ada opsi yang cocok dengan &quot;{keyword}&quot;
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
    <div className="print-card bg-white border border-slate-200/90 rounded-xl p-3.5 shadow-2xs">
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
  const [rawRows, setRawRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [selectedTahun, setSelectedTahun] = useState("ALL");
  const [selectedPaket, setSelectedPaket] = useState("ALL");
  const [selectedPetugas, setSelectedPetugas] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchJamaah, setSearchJamaah] = useState("");

  const [viewMode, setViewMode] = useState("kloter");
  const [activeKloter, setActiveKloter] = useState(null);
  const [selectedJamaah, setSelectedJamaah] = useState(null);

  useEffect(() => {
    async function fetchAllSurveyTables() {
      setLoading(true);
      setFetchError("");

      try {
        const results = await Promise.all(
          SURVEY_TABLES.map((meta) => fetchSingleSurveyTable(meta))
        );

        const combinedRows = results.flatMap((res) => res.rows);
        const errors = results.map((res) => res.error).filter(Boolean);

        setRawRows(combinedRows);

        if (combinedRows.length === 0 && errors.length > 0) {
          setFetchError(errors.join(" | "));
        } else if (errors.length > 0) {
          setFetchError(`Sebagian tabel gagal dimuat: ${errors.join(" | ")}`);
        }
      } catch (err) {
        console.error("Gagal memuat data dari tabel survei:", err);
        setFetchError("Terjadi kesalahan saat memuat data dari Supabase.");
        setRawRows([]);
      } finally {
        setLoading(false);
      }
    }

    fetchAllSurveyTables();
  }, []);

  const kloterRekapList = useMemo(() => {
    const grouped = new Map();

    rawRows.forEach((row) => {
      const kloterLabel = cleanText(row.paket_umroh, "Kloter Tanpa Nama");
      const rowYearNum = Number(row.tahun) || 0;
      const key = `${row.tahun || ""}|${kloterLabel.toLowerCase()}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          kloter: kloterLabel,
          tahun: row.tahun,
          tahunNum: rowYearNum,
          season_label: row.season_label || "",
          tlSet: new Set(),
          mutthawifSet: new Set(),
          petugasSet: new Set(),
          makananScores: [],
          tlScores: [],
          mutthawifScores: [],
          hotelScores: [],
          overallScores: [],
          saranList: [],
          responden: [],
        });
      }

      const item = grouped.get(key);
      if (rowYearNum > item.tahunNum) {
        item.tahunNum = rowYearNum;
        if (row.tahun) item.tahun = row.tahun;
      }

      if (!isEmptyOrNull(row.tl_name)) item.tlSet.add(row.tl_name);
      if (!isEmptyOrNull(row.mutthawif_name)) {
        item.mutthawifSet.add(row.mutthawif_name);
      }
      if (!isEmptyOrNull(row.petugas)) item.petugasSet.add(row.petugas);

      if (row.skor_makanan) item.makananScores.push(row.skor_makanan);
      if (row.skor_tl) item.tlScores.push(row.skor_tl);
      if (row.skor_muthawif) item.mutthawifScores.push(row.skor_muthawif);
      if (row.skor_hotel) item.hotelScores.push(row.skor_hotel);
      if (row.rata_rata) item.overallScores.push(row.rata_rata);

      if (
        !isEmptyOrNull(row.saran_travel) &&
        !["tidak ada", "tidak"].includes(
          String(row.saran_travel).trim().toLowerCase()
        )
      ) {
        item.saranList.push(row.saran_travel);
      }

      item.responden.push(row);
    });

    return Array.from(grouped.values())
      .sort((a, b) => {
        if (b.tahunNum !== a.tahunNum) return b.tahunNum - a.tahunNum;
        return a.kloter.localeCompare(b.kloter, "id");
      })
      .map((g) => {
        const tlText = Array.from(g.tlSet).join(", ");
        const mutthawifText = Array.from(g.mutthawifSet).join(", ");
        const namaPetugas =
          [tlText, mutthawifText].filter(Boolean).join(" & ") ||
          Array.from(g.petugasSet).join(", ") ||
          "-";

        return {
          key: g.key,
          kloter: g.kloter,
          tahun: g.tahun,
          tahunNum: g.tahunNum,
          season_label: g.season_label,
          tl_mutthawif: namaPetugas,
          jumlah_responden: g.responden.length,
          nilai_makanan: rataRataAngka(g.makananScores),
          nilai_tl: rataRataAngka(g.tlScores),
          nilai_mutthawif: rataRataAngka(g.mutthawifScores),
          nilai_hotel: rataRataAngka(g.hotelScores),
          rata_rata: rataRataAngka(g.overallScores),
          saranList: g.saranList,
          responden: g.responden,
        };
      });
  }, [rawRows]);

  const tahunOptions = useMemo(() => {
    const unique = Array.from(
      new Set(kloterRekapList.map((d) => d.tahun).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a));
    return ["ALL", ...unique];
  }, [kloterRekapList]);

  const dataByTahun = useMemo(() => {
    if (selectedTahun === "ALL") return kloterRekapList;
    return kloterRekapList.filter((d) => String(d.tahun) === String(selectedTahun));
  }, [kloterRekapList, selectedTahun]);

  const paketOptions = useMemo(() => {
    const unique = Array.from(
      new Set(dataByTahun.map((d) => d.kloter).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [dataByTahun]);

  const petugasOptions = useMemo(() => {
    const sumber =
      selectedPaket === "ALL"
        ? dataByTahun
        : dataByTahun.filter(
            (d) => d.kloter.toLowerCase() === selectedPaket.toLowerCase()
          );

    const unique = Array.from(
      new Set(sumber.map((d) => d.tl_mutthawif).filter((p) => p && p !== "-"))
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

  const filteredKloter = useMemo(() => {
    return dataByTahun.filter((item) => {
      const matchPaket =
        selectedPaket === "ALL" ||
        item.kloter.toLowerCase() === selectedPaket.toLowerCase();

      const matchPetugas =
        selectedPetugas === "ALL" ||
        item.tl_mutthawif.toLowerCase().includes(selectedPetugas.toLowerCase());

      const q = searchQuery.trim().toLowerCase();
      const haystack = [
        item.kloter,
        item.tl_mutthawif,
        item.tahun,
        item.season_label,
        ...item.saranList,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchSearch = !q || haystack.includes(q);
      return matchPaket && matchPetugas && matchSearch;
    });
  }, [dataByTahun, selectedPaket, selectedPetugas, searchQuery]);

  const filteredResponden = useMemo(() => {
    const list = activeKloter?.responden || [];
    const q = searchJamaah.trim().toLowerCase();
    if (!q) return list;
    return list.filter((org) =>
      [org.nama_jamaah, org.usia, org.jenis_kelamin]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [activeKloter, searchJamaah]);

  const stats = useMemo(() => {
    const totalKloter = filteredKloter.length;
    const totalResponden = filteredKloter.reduce(
      (acc, cur) => acc + cur.jumlah_responden,
      0
    );
    const allAvgs = filteredKloter
      .map((d) => d.rata_rata)
      .filter((v) => typeof v === "number" && v > 0);
    const avgSkor =
      allAvgs.length > 0
        ? (allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length).toFixed(1)
        : "0.0";
    const totalSaran = filteredKloter.reduce(
      (acc, cur) => acc + cur.saranList.length,
      0
    );

    return { totalKloter, totalResponden, avgSkor, totalSaran };
  }, [filteredKloter]);

  const handleExportPdf = () => {
    window.print();
  };

  const handleBukaDaftarJamaah = (e, row) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setActiveKloter(row);
    setSelectedJamaah(null);
    setSearchJamaah("");
    setViewMode("jamaah");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBukaIsianJamaah = (e, org) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedJamaah(org);
    setViewMode("isian");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleKembaliKeKloter = () => {
    setViewMode("kloter");
    setActiveKloter(null);
    setSelectedJamaah(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleKembaliKeJamaah = () => {
    setViewMode("jamaah");
    setSelectedJamaah(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const breadcrumbs =
    viewMode === "kloter"
      ? ["Dashboard", "Riwayat Perjalanan"]
      : viewMode === "jamaah"
      ? ["Dashboard", "Riwayat Perjalanan", "Detail Jamaah"]
      : ["Dashboard", "Riwayat Perjalanan", "Detail Jamaah", "Isian Jamaah"];

  return (
    <div className="print-root w-full bg-[#f4f7fb] min-h-screen flex flex-col text-[#1e293b] overflow-x-hidden">
      <style jsx global>{`
        @media print {
          @page {
            margin: 12mm;
          }
          * {
            overflow: visible !important;
            max-height: none !important;
          }
          html,
          body,
          #__next,
          main,
          .print-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            transform: none !important;
          }
          .no-print {
            display: none !important;
          }
          .print-content {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .print-content > * + * {
            margin-top: 12px !important;
          }
          .print-stats {
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 10px !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-card {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-table-wrap {
            display: block !important;
            box-shadow: none !important;
            border: 1px solid #cbd5e1 !important;
            border-radius: 8px !important;
          }
          .print-table-wrap > div {
            display: block !important;
          }
          .print-table-wrap table {
            display: table !important;
            width: 100% !important;
            min-width: 0 !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
          }
          .print-table-wrap thead {
            display: table-header-group !important;
          }
          .print-table-wrap tbody {
            display: table-row-group !important;
          }
          .print-table-wrap tr {
            display: table-row !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-table-wrap th,
          .print-table-wrap td {
            display: table-cell !important;
            white-space: normal !important;
            word-break: break-word !important;
            padding: 8px 10px !important;
            font-size: 11px !important;
          }
        }
      `}</style>

      <div className="no-print">
        <Topbar title="Riwayat Perjalanan" breadcrumbs={breadcrumbs} />
      </div>

      <div className="print-content flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-7 py-5 md:py-6 space-y-5">
        {viewMode === "kloter" && (
          <>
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
                      Rekap Kloter, TL &amp; Mutthawif, serta Penilaian Layanan
                    </p>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0f172a] font-bold text-xs sm:text-sm shadow-sm transition-all whitespace-nowrap cursor-pointer"
                  >
                    <TbFileExport className="w-4 h-4 shrink-0" />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="print-stats grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80 flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1b3167] to-[#2c4b94] text-white flex items-center justify-center shrink-0">
                  <TbUsers className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">
                    Total Kloter / Responden
                  </p>
                  <p className="text-xl font-bold text-[#0f172a] mt-0.5">
                    {stats.totalKloter}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      kloter ({stats.totalResponden} pengisi)
                    </span>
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
                    Catatan / Saran Masuk
                  </p>
                  <p className="text-xl font-bold text-[#0f172a] mt-0.5">
                    {stats.totalSaran}
                  </p>
                </div>
              </div>
            </div>

            <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 w-full">
              <div className="relative lg:col-span-3">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <TbSearch className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Cari kloter, TL, atau mutthawif..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-11 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-10 pr-3.5 text-xs font-medium text-[#1e293b] placeholder:text-slate-400 placeholder:font-normal bg-white focus:outline-none transition-all"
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
                  className="w-full h-11 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-9 pr-8 text-xs font-medium text-[#1e293b] bg-white focus:outline-none transition-all cursor-pointer appearance-none"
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
                allLabel="Semua TL & Mutthawif"
                placeholder="Ketik / pilih TL / Mutthawif..."
                className="lg:col-span-3"
              />
            </div>

            {fetchError && (
              <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {fetchError}
              </div>
            )}

            <div className="print-table-wrap bg-white rounded-2xl shadow-2xs border border-slate-200/80 overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[920px]">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white text-[11px] uppercase tracking-wider font-bold">
                      <th className="px-3.5 py-3.5 w-14">No</th>
                      <th className="px-3.5 py-3.5 w-[28%]">Kloter</th>
                      <th className="px-3.5 py-3.5 w-[24%]">
                        Nama TL &amp; Mutthawif
                      </th>
                      <th className="px-3.5 py-3.5 w-[9%] text-center">
                        Makanan
                      </th>
                      <th className="px-3.5 py-3.5 w-[8%] text-center">TL</th>
                      <th className="px-3.5 py-3.5 w-[10%] text-center">
                        Mutthawif
                      </th>
                      <th className="px-3.5 py-3.5 w-[8%] text-center">
                        Hotel
                      </th>
                      <th className="no-print px-3.5 py-3.5 w-36 text-center">
                        Detail Jamaah
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/75 text-xs sm:text-sm text-[#1e293b]">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="px-5 py-12 text-center">
                          <div className="inline-flex items-center gap-2 text-slate-500 text-xs">
                            <TbLoader2 className="w-5 h-5 animate-spin text-[#1b3167]" />
                            <span>Memuat data riwayat perjalanan...</span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredKloter.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-5 py-10 text-center text-slate-500 text-xs sm:text-sm"
                        >
                          Belum ada data kloter yang sesuai filter pada tabel survei.
                        </td>
                      </tr>
                    ) : (
                      filteredKloter.map((row, index) => (
                        <tr
                          key={row.key}
                          onClick={(e) => handleBukaDaftarJamaah(e, row)}
                          className="transition-colors cursor-pointer odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/45"
                        >
                          <td className="px-3.5 py-3.5 text-slate-500 font-medium">
                            {index + 1}
                          </td>
                          <td className="px-3.5 py-3.5 font-bold text-[#0f172a]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{row.kloter}</span>
                              {row.tahun && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#1b3167]/10 text-[#1b3167]">
                                  {row.tahun}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                              {row.jumlah_responden} jamaah mengisi
                            </div>
                          </td>
                          <td className="px-3.5 py-3.5 text-slate-700 text-xs font-medium">
                            {row.tl_mutthawif}
                          </td>
                          <td className="px-3.5 py-3.5 text-center font-bold text-[#1b3167]">
                            {formatSkor(row.nilai_makanan)}
                          </td>
                          <td className="px-3.5 py-3.5 text-center font-bold text-[#1b3167]">
                            {formatSkor(row.nilai_tl)}
                          </td>
                          <td className="px-3.5 py-3.5 text-center font-bold text-[#1b3167]">
                            {formatSkor(row.nilai_mutthawif)}
                          </td>
                          <td className="px-3.5 py-3.5 text-center font-bold text-[#1b3167]">
                            {formatSkor(row.nilai_hotel)}
                          </td>
                          <td
                            className="no-print px-3.5 py-3.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={(e) => handleBukaDaftarJamaah(e, row)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1b3167] hover:bg-amber-300 text-white hover:text-[#0f172a] transition-all whitespace-nowrap cursor-pointer"
                            >
                              <TbEye className="w-3.5 h-3.5 shrink-0" />
                              <span>Detail Jamaah</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {viewMode === "jamaah" && activeKloter && (
          <div className="space-y-5">
            <div className="print-card bg-gradient-to-br from-[#0f172a] via-[#1b3167] to-[#29488c] text-white p-5 sm:p-6 rounded-2xl shadow-md border border-blue-950/40 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-300/10 blur-2xl pointer-events-none" />
              <div className="absolute right-24 -bottom-16 w-48 h-48 rounded-full bg-sky-400/10 blur-2xl pointer-events-none" />

              <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white/10 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0 shadow-inner mt-0.5 sm:mt-0">
                    <TbUserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-300/20 text-amber-200 border border-amber-300/30">
                        Daftar Responden Jamaah
                      </span>
                      {activeKloter.tahun && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 text-white">
                          Tahun {activeKloter.tahun}
                        </span>
                      )}
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 text-blue-100">
                        {activeKloter.responden.length} Jamaah
                      </span>
                    </div>
                    <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white mt-1.5">
                      {activeKloter.kloter}
                    </h1>
                    <p className="text-xs text-blue-100/85 mt-0.5">
                      Petugas: {activeKloter.tl_mutthawif}
                    </p>
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0f172a] font-bold text-xs sm:text-sm shadow-sm transition-all whitespace-nowrap cursor-pointer"
                  >
                    <TbFileExport className="w-4 h-4 shrink-0" />
                    <span>Export PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleKembaliKeKloter}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer"
                  >
                    <TbArrowLeft className="w-4 h-4 shrink-0" />
                    <span>Kembali</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="no-print relative max-w-md">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <TbSearch className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Cari nama jamaah..."
                value={searchJamaah}
                onChange={(e) => setSearchJamaah(e.target.value)}
                className="w-full h-11 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-10 pr-3.5 text-xs font-medium text-[#1e293b] placeholder:text-slate-400 placeholder:font-normal bg-white focus:outline-none transition-all"
              />
            </div>

            <div className="print-table-wrap bg-white rounded-2xl shadow-2xs border border-slate-200/80 overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white text-[11px] uppercase tracking-wider font-bold">
                      <th className="px-3.5 py-3.5 w-14">No</th>
                      <th className="px-3.5 py-3.5 w-[30%]">Nama Jamaah</th>
                      <th className="px-3.5 py-3.5 w-[16%]">Usia</th>
                      <th className="px-3.5 py-3.5 w-[16%]">Jenis Kelamin</th>
                      <th className="px-3.5 py-3.5 w-[16%]">Tanggal Isi</th>
                      <th className="no-print px-3.5 py-3.5 w-36 text-center">
                        Detail Jamaah
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/75 text-xs sm:text-sm text-[#1e293b]">
                    {filteredResponden.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-10 text-center text-slate-500 text-xs sm:text-sm"
                        >
                          Tidak ada data jamaah yang ditemukan.
                        </td>
                      </tr>
                    ) : (
                      filteredResponden.map((org, idx) => (
                        <tr
                          key={`${org.id}-${idx}`}
                          onClick={(e) => handleBukaIsianJamaah(e, org)}
                          className="transition-colors cursor-pointer odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/45"
                        >
                          <td className="px-3.5 py-3.5 text-slate-500 font-medium">
                            {idx + 1}
                          </td>
                          <td className="px-3.5 py-3.5 font-bold text-[#0f172a]">
                            {cleanText(org.nama_jamaah)}
                          </td>
                          <td className="px-3.5 py-3.5 text-slate-700 text-xs">
                            {cleanText(org.usia)}
                          </td>
                          <td className="px-3.5 py-3.5 text-slate-700 text-xs">
                            {cleanText(org.jenis_kelamin)}
                          </td>
                          <td className="px-3.5 py-3.5 text-slate-700 text-xs">
                            {formatTanggalAman(org.response_timestamp)}
                          </td>
                          <td
                            className="no-print px-3.5 py-3.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={(e) => handleBukaIsianJamaah(e, org)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1b3167] hover:bg-amber-300 text-white hover:text-[#0f172a] transition-all whitespace-nowrap cursor-pointer"
                            >
                              <TbEye className="w-3.5 h-3.5 shrink-0" />
                              <span>Lihat Isian</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {viewMode === "isian" && selectedJamaah && (
          <div className="space-y-5">
            <div className="print-card bg-gradient-to-br from-[#0f172a] via-[#1b3167] to-[#29488c] text-white p-5 sm:p-6 rounded-2xl shadow-md border border-blue-950/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-300/20 text-amber-200 border border-amber-300/30">
                  Isian Jamaah
                </span>
                <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white mt-1.5">
                  {cleanText(selectedJamaah.nama_jamaah)}
                </h1>
                <p className="text-xs text-blue-100/85 mt-0.5">
                  {cleanText(selectedJamaah.paket_umroh)} • Rata-rata:{" "}
                  <span className="font-bold text-amber-300">
                    {formatSkor(selectedJamaah.rata_rata)} / 5.0
                  </span>
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0f172a] font-bold text-xs sm:text-sm shadow-sm transition-all whitespace-nowrap cursor-pointer"
                >
                  <TbFileExport className="w-4 h-4 shrink-0" />
                  <span>Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleKembaliKeJamaah}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer"
                >
                  <TbArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Kembali ke Detail Jamaah</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-2xs border border-slate-200/90 p-5 sm:p-6 space-y-6">
              <div className="print-card space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1b3167]">
                  Skor Penilaian
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    ["1. Keseluruhan", selectedJamaah.skor_keseluruhan],
                    ["2. Manasik", selectedJamaah.skor_manasik],
                    ["3. Tour Leader", selectedJamaah.skor_tl],
                    ["4. Muthawwif", selectedJamaah.skor_muthawif],
                    ["5. Hotel Madinah", selectedJamaah.skor_hotel_madinah],
                    ["6. Hotel Mekkah", selectedJamaah.skor_hotel_mekkah],
                    ["7. Makan Madinah", selectedJamaah.skor_makan_madinah],
                    ["8. Makan Mekkah", selectedJamaah.skor_makan_mekkah],
                    ["9. Transportasi", selectedJamaah.skor_transportasi],
                    ["10. Keberangkatan", selectedJamaah.skor_keberangkatan],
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
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1b3167]">
                  Petugas &amp; Respon
                </h2>
                <div className="print-card grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    ["11. Sesuai Ekspektasi", selectedJamaah.ekspektasi],
                    ["12. Rekomendasi", selectedJamaah.rekomendasi],
                    ["13. Ikut Kembali", selectedJamaah.keinginan_kembali],
                    ["16. Bimbingan Ibadah", selectedJamaah.bimbingan_ibadah],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="bg-amber-50/90 border border-amber-200/80 rounded-xl p-3"
                    >
                      <p className="text-[11px] text-slate-600 font-semibold">
                        {label}
                      </p>
                      <p className="font-bold text-[#0f172a] mt-1 text-xs">
                        {cleanText(val)}
                      </p>
                    </div>
                  ))}
                </div>
                <DetailTextCard
                  label="3.2 Kelebihan & Kekurangan Tour Leader"
                  value={selectedJamaah.catatan_tl}
                />
                <DetailTextCard
                  label="4.2 Kelebihan & Kekurangan Muthawwif"
                  value={selectedJamaah.catatan_muthawif}
                />
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1b3167]">
                  Kesan &amp; Ilmu
                </h2>
                <DetailTextCard
                  label="17. Pengalaman Spiritual Berkesan"
                  value={selectedJamaah.pengalaman_spiritual}
                />
                <DetailTextCard
                  label="18. Pelajaran / Ilmu Baru"
                  value={selectedJamaah.pelajaran_baru}
                />
                <DetailTextCard
                  label="14. Hal yang Paling Disukai dari Layanan"
                  value={selectedJamaah.hal_disukai_layanan}
                />
                <DetailTextCard
                  label="19. Hal yang Paling Disukai dari Perjalanan"
                  value={selectedJamaah.hal_disukai_perjalanan}
                />
              </div>

              <div className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1b3167]">
                  Saran &amp; Perbaikan
                </h2>
                <DetailTextCard
                  label="21. Saran Tambahan"
                  value={selectedJamaah.saran_tambahan}
                />
                <DetailTextCard
                  label="15. Kritik & Saran"
                  value={selectedJamaah.kritik_saran}
                />
                <DetailTextCard
                  label="20. Hal yang Perlu Diperbaiki"
                  value={selectedJamaah.hal_perlu_diperbaiki}
                />
                {!isEmptyOrNull(selectedJamaah.notes) && (
                  <DetailTextCard
                    label="Catatan Tambahan (Notes)"
                    value={selectedJamaah.notes}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}