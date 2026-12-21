"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Topbar from "@/app/components/Topbar";
import { supabase } from "@/lib/supabase";
import {
  TbAward,
  TbSearch,
  TbEye,
  TbStar,
  TbLoader2,
  TbArrowLeft,
  TbUserCheck,
  TbPlus,
  TbX,
  TbFileTypePdf,
  TbEdit,
  TbCheck,
  TbTrash,
  TbPhone,
  TbCalendarEvent,
  TbWorld,
  TbBriefcase,
  TbHeart,
  TbPhoto,
  TbEraser,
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

const STORAGE_KEYS = {
  MANUAL_PETUGAS: "retali_penilaian_petugas_manual_v4",
  DELETED_PETUGAS_KEYS: "retali_penilaian_petugas_deleted_v4",
  RAPOR_BY_PETUGAS: "retali_penilaian_rapor_by_petugas_v4",
  DELETED_RAPOR_IDS: "retali_penilaian_deleted_rapor_v4",
  PROFILES_BY_KEY: "retali_penilaian_profiles_v4",
  KEPUASAN_OVERRIDE: "retali_penilaian_kepuasan_override_v4",
  LOYALITAS_OVERRIDE: "retali_penilaian_loyalitas_override_v4",
  CATATAN_OVERRIDE: "retali_penilaian_catatan_override_v4",
  ASPEK_NILAI_OVERRIDE: "retali_penilaian_aspek_nilai_v4",
  INFO_UMUM_OVERRIDE: "retali_penilaian_info_umum_v4",
  NAMA_OVERRIDE: "retali_penilaian_nama_override_v4",
};

const readStorage = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error("Gagal menyimpan ke localStorage:", err);
  }
};

const isEmptyOrNull = (val) => {
  if (val === undefined || val === null) return true;
  const s = String(val).trim();
  return !s || s.toLowerCase() === "null" || s === "-";
};

const cleanText = (val, fallback = "") => {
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
    .replace(/\s+/g, " ")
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
    s.length > 100
  ) {
    return "";
  }
  return s;
};

// Memisahkan nama yang tergabung (contoh: "Muhammad Fio - Muhammad Subhan",
// "Bpk.Tri Atmadji, Ustadz Subhan", "Panca Perdana - Ustadz Mahatir", "&", "dan", "/")
// agar 1 rapor = 1 orang secara konsisten.
const splitIndividualPetugasNames = (val) => {
  const cleaned = sanitizePersonName(val);
  if (!cleaned) return [];

  const tokens = cleaned
    .split(/\s*(?:&|\+|,|\bdan\b|\/|\s+-\s+|\s+–\s+|\s+—\s+)\s*/i)
    .map((part) => sanitizePersonName(part))
    .filter(Boolean);

  if (tokens.length > 1) {
    return tokens;
  }

  // Tangani kasus tanda hubung tanpa spasi di antara dua nama berkapital (mis. "Fulan-Fulanah")
  const hyphenSplit = cleaned
    .split(/(?<=[A-Za-z])-(?=[A-Za-z])/)
    .map((part) => sanitizePersonName(part))
    .filter(Boolean);

  return hyphenSplit.length > 0 ? hyphenSplit : [cleaned];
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

  if (openIdx === -1) return null;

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

const rataRataAngka = (nums) => {
  const valid = nums.filter(
    (n) => typeof n === "number" && Number.isFinite(n) && n > 0
  );
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
};

const hitungNilaiAkhirKali20 = (avgRating) => {
  if (
    avgRating === null ||
    avgRating === undefined ||
    !Number.isFinite(avgRating) ||
    avgRating <= 0
  ) {
    return null;
  }
  return avgRating * 20;
};

const skorLimaKePersen = (skorLima) => {
  const n = toNumber(skorLima);
  if (n <= 0) return null;
  return Math.min(100, Math.round(n * 20));
};

const formatSkorLima = (val) => {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return "-";
  }
  return val.toFixed(1);
};

const formatNilaiSeratus = (val) => {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) {
    return "-";
  }
  return val.toFixed(1);
};

const buildInitialProfile = (nama, peran) => ({
  tanggalDokumen: "",
  fotoUrl: "",
  cabang: "Kantor Pusat / Cabang",
  telepon: "-",
  ttl: "-",
  website: "retali.co.id",
  kategoriJudul: peran === "Muthawwif" ? "Muthawwif" : "Tour Leader",
  kategoriSub: "Petugas Lapangan Umrah",
  karakter: "Komunikatif, sigap, dan melayani jamaah dengan sabar",
  language: "Bahasa Indonesia, Arab",
  strength: "Koordinasi perjalanan kloter dan pendampingan ibadah",
  weakness: "Perlu dokumentasi catatan lapangan lebih rinci",
  ketidaksesuaianAgenda: "",
  kondisiKesehatan: "",
  rekomendasiPerbaikan: "",
  ttdKiriJabatan: "Diperiksa Oleh,",
  ttdKiriNama: "",
  ttdKiriRole: "",
  ttdKiriImage: "",
  ttdTengahJabatan: "Dibuat Oleh,",
  ttdTengahNama: "",
  ttdTengahRole: "",
  ttdTengahImage: "",
  ttdKananJabatan: "Diterima Oleh,",
  ttdKananNama: nama,
  ttdKananRole: peran,
  ttdKananImage: "",
});

const pickDistributedTestimonials = (kloterExperiences, maxCount = 4) => {
  if (!Array.isArray(kloterExperiences) || kloterExperiences.length === 0) {
    return [];
  }

  const buckets = kloterExperiences
    .map((exp) => ({
      kloter: exp.kloter,
      items: Array.isArray(exp.rawTestimoni) ? [...exp.rawTestimoni] : [],
    }))
    .filter((b) => b.items.length > 0);

  if (buckets.length === 0) return [];

  const result = [];
  let addedInRound = true;
  let roundIdx = 0;

  while (result.length < maxCount && addedInRound) {
    addedInRound = false;
    for (let i = 0; i < buckets.length; i++) {
      if (result.length >= maxCount) break;
      const item = buckets[i].items[roundIdx];
      if (item) {
        result.push(item);
        addedInRound = true;
      }
    }
    roundIdx += 1;
  }

  return result;
};

const isCompletelyEmptyRow = (row) => {
  const hasAnyText = [
    row.nama_jamaah,
    row.paket_umroh,
    row.tl_name,
    row.mutthawif_name,
    row.petugas,
    row.catatan_tl,
    row.catatan_muthawif,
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

  return {
    id: `${meta?.name || "tbl"}-${raw?.id ?? idx + 1}`,
    nama_jamaah: namaJamaah,
    paket_umroh: paketBersih || paketAsli,
    tl_name: tlName,
    mutthawif_name: mutthawifName,
    petugas: petugasGabungan,
    tahun,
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
          (row) => !isCompletelyEmptyRow(row) && !isDummyText(row.nama_jamaah)
        )
    : [];

  return { rows, error: "" };
}

function InlineEditableText({
  value,
  onSave,
  multiline = false,
  className = "",
  inputClassName = "",
  placeholder = "Klik untuk mengisi...",
  editTitle = "Klik untuk mengedit",
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onSave(draft);
    }
  };

  if (editing) {
    if (multiline) {
      return (
        <div
          className="no-print space-y-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <textarea
            rows={2}
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            className={`w-full rounded-lg border border-purple-400 bg-white px-2.5 py-1.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-purple-500/30 ${inputClassName}`}
          />
          <div className="flex justify-end gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={commit}
              className="inline-flex items-center gap-1 rounded bg-[#7a3f7d] px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
            >
              <TbCheck className="w-3 h-3" /> Simpan
            </button>
          </div>
        </div>
      );
    }

    return (
      <span
        className="no-print inline-flex items-center gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="text"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setDraft(value ?? "");
              setEditing(false);
            }
          }}
          className={`rounded border border-purple-400 bg-white px-2 py-0.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30 ${inputClassName}`}
        />
      </span>
    );
  }

  const displayText = !isEmptyOrNull(value) ? String(value) : "";

  return (
    <span
      role="button"
      tabIndex={0}
      title={editTitle}
      onClick={(e) => {
        e.stopPropagation();
        setDraft(value ?? "");
        setEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          setDraft(value ?? "");
          setEditing(true);
        }
      }}
      className={`group/edit relative inline-flex items-center gap-1 rounded px-0.5 -mx-0.5 transition-colors hover:bg-purple-500/10 cursor-pointer ${className}`}
    >
      <span className="whitespace-pre-line">
        {displayText || <span className="italic opacity-65">{placeholder}</span>}
      </span>
      <TbEdit className="no-print w-3 h-3 shrink-0 opacity-0 group-hover/edit:opacity-80 text-purple-700 transition-opacity" />
    </span>
  );
}

function SignaturePadBox({
  label,
  nama,
  role,
  signatureDataUrl,
  onChangeSignature,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (signatureDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = signatureDataUrl;
    }
  }, [signatureDataUrl]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { x, y } = getCoords(e);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
  };

  const drawMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChangeSignature(canvas.toDataURL("image/png"));
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onChangeSignature("");
  };

  return (
    <div className="text-center text-xs text-slate-700 flex flex-col justify-between">
      <div className="font-medium mb-1 text-slate-800">{label}</div>

      <div className="relative mx-auto w-full max-w-[210px]">
        <canvas
          ref={canvasRef}
          width={240}
          height={76}
          onMouseDown={startDraw}
          onMouseMove={drawMove}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={drawMove}
          onTouchEnd={endDraw}
          className="w-full h-[68px] rounded-lg bg-transparent touch-none cursor-crosshair"
        />
        {!signatureDataUrl && (
          <span className="no-print pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] text-slate-400">
            Tanda tangan di sini
          </span>
        )}
        {signatureDataUrl && (
          <button
            type="button"
            onClick={clearPad}
            title="Hapus tanda tangan"
            className="no-print absolute top-1 right-1 p-1 rounded bg-white/90 hover:bg-rose-50 text-rose-600 border border-slate-200 cursor-pointer"
          >
            <TbEraser className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="border-t border-dashed border-slate-500 pt-1.5 mx-2 mt-1 space-y-0.5">
        <div className="font-extrabold text-slate-900">{nama || "-"}</div>
        <div className="text-[11px] text-slate-600">{role || "-"}</div>
      </div>
    </div>
  );
}

export default function PenilaianPetugasPage() {
  const [rawRows, setRawRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  const [manualPetugas, setManualPetugas] = useState([]);
  const [deletedPetugasKeys, setDeletedPetugasKeys] = useState([]);
  const [raporManualByPetugas, setRaporManualByPetugas] = useState({});
  const [deletedRaporIds, setDeletedRaporIds] = useState([]);
  const [profilesByKey, setProfilesByKey] = useState({});
  const [kepuasanOverrideByEntry, setKepuasanOverrideByEntry] = useState({});
  const [loyalitasOverrideByEntry, setLoyalitasOverrideByEntry] = useState({});
  const [catatanOverrideByEntry, setCatatanOverrideByEntry] = useState({});
  const [aspekNilaiOverrideByEntry, setAspekNilaiOverrideByEntry] = useState({});
  const [infoUmumOverrideByEntry, setInfoUmumOverrideByEntry] = useState({});
  const [namaOverrideByKey, setNamaOverrideByKey] = useState({});

  const [showAddPetugasModal, setShowAddPetugasModal] = useState(false);
  const [newPetugasNama, setNewPetugasNama] = useState("");
  const [newPetugasPeran, setNewPetugasPeran] = useState("Tour Leader");

  const [showAddRaporModal, setShowAddRaporModal] = useState(false);
  const [kloterSearchDropdown, setKloterSearchDropdown] = useState("");
  const [showKloterDropdownList, setShowKloterDropdownList] = useState(false);
  const [raporKloterInput, setRaporKloterInput] = useState("");
  const [raporTahunInput, setRaporTahunInput] = useState("");
  const [raporMaskapaiInput, setRaporMaskapaiInput] = useState("");
  const [raporJamaahInput, setRaporJamaahInput] = useState("");
  const [raporPengisiInput, setRaporPengisiInput] = useState("");
  const [raporRatingInput, setRaporRatingInput] = useState("");
  const [raporDisukaiInput, setRaporDisukaiInput] = useState("");
  const [raporKritikInput, setRaporKritikInput] = useState("");

  const [selectedPeran, setSelectedPeran] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedPetugasKey, setSelectedPetugasKey] = useState(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    setManualPetugas(readStorage(STORAGE_KEYS.MANUAL_PETUGAS, []));
    setDeletedPetugasKeys(readStorage(STORAGE_KEYS.DELETED_PETUGAS_KEYS, []));
    setRaporManualByPetugas(readStorage(STORAGE_KEYS.RAPOR_BY_PETUGAS, {}));
    setDeletedRaporIds(readStorage(STORAGE_KEYS.DELETED_RAPOR_IDS, []));
    setProfilesByKey(readStorage(STORAGE_KEYS.PROFILES_BY_KEY, {}));
    setKepuasanOverrideByEntry(readStorage(STORAGE_KEYS.KEPUASAN_OVERRIDE, {}));
    setLoyalitasOverrideByEntry(readStorage(STORAGE_KEYS.LOYALITAS_OVERRIDE, {}));
    setCatatanOverrideByEntry(readStorage(STORAGE_KEYS.CATATAN_OVERRIDE, {}));
    setAspekNilaiOverrideByEntry(
      readStorage(STORAGE_KEYS.ASPEK_NILAI_OVERRIDE, {})
    );
    setInfoUmumOverrideByEntry(readStorage(STORAGE_KEYS.INFO_UMUM_OVERRIDE, {}));
    setNamaOverrideByKey(readStorage(STORAGE_KEYS.NAMA_OVERRIDE, {}));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.MANUAL_PETUGAS, manualPetugas);
  }, [hydrated, manualPetugas]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.DELETED_PETUGAS_KEYS, deletedPetugasKeys);
  }, [hydrated, deletedPetugasKeys]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.RAPOR_BY_PETUGAS, raporManualByPetugas);
  }, [hydrated, raporManualByPetugas]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.DELETED_RAPOR_IDS, deletedRaporIds);
  }, [hydrated, deletedRaporIds]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.PROFILES_BY_KEY, profilesByKey);
  }, [hydrated, profilesByKey]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.KEPUASAN_OVERRIDE, kepuasanOverrideByEntry);
  }, [hydrated, kepuasanOverrideByEntry]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.LOYALITAS_OVERRIDE, loyalitasOverrideByEntry);
  }, [hydrated, loyalitasOverrideByEntry]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.CATATAN_OVERRIDE, catatanOverrideByEntry);
  }, [hydrated, catatanOverrideByEntry]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.ASPEK_NILAI_OVERRIDE, aspekNilaiOverrideByEntry);
  }, [hydrated, aspekNilaiOverrideByEntry]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.INFO_UMUM_OVERRIDE, infoUmumOverrideByEntry);
  }, [hydrated, infoUmumOverrideByEntry]);

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.NAMA_OVERRIDE, namaOverrideByKey);
  }, [hydrated, namaOverrideByKey]);

  useEffect(() => {
    async function fetchSurveyData() {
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
        console.error("Gagal memuat data penilaian petugas:", err);
        setFetchError("Terjadi kesalahan saat memuat data dari Supabase.");
        setRawRows([]);
      } finally {
        setLoading(false);
      }
    }

    fetchSurveyData();
  }, []);

  const allAvailableKloters = useMemo(() => {
    const set = new Set();
    rawRows.forEach((r) => {
      if (!isEmptyOrNull(r.paket_umroh)) {
        set.add(String(r.paket_umroh).trim());
      }
    });
    Object.values(raporManualByPetugas).forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((item) => {
          if (!isEmptyOrNull(item.kloter)) {
            set.add(String(item.kloter).trim());
          }
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id"));
  }, [rawRows, raporManualByPetugas]);

  const filteredKloterOptions = useMemo(() => {
    const q = (kloterSearchDropdown || raporKloterInput || "")
      .trim()
      .toLowerCase();
    if (!q) return allAvailableKloters;
    return allAvailableKloters.filter((k) => k.toLowerCase().includes(q));
  }, [allAvailableKloters, kloterSearchDropdown, raporKloterInput]);

  const getProfileForPetugas = (key, nama, peran) => {
    const base = buildInitialProfile(nama, peran);
    const saved = profilesByKey[key] || {};
    return { ...base, ...saved };
  };

  const updatePetugasProfileField = (key, nama, peran, field, val) => {
    setProfilesByKey((prev) => {
      const current = {
        ...buildInitialProfile(nama, peran),
        ...(prev[key] || {}),
      };
      return {
        ...prev,
        [key]: {
          ...current,
          [field]: val,
        },
      };
    });
  };

  const handleDeletePetugas = (key, nama) => {
    const ok = window.confirm(`Hapus rapor petugas "${nama}"?`);
    if (!ok) return;

    setManualPetugas((prev) =>
      prev.filter(
        (mp) =>
          `${sanitizePersonName(mp.nama).toLowerCase()}|${(
            mp.peran || "Tour Leader"
          ).toLowerCase()}` !== key
      )
    );

    setDeletedPetugasKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));

    if (selectedPetugasKey === key) {
      setSelectedPetugasKey(null);
    }
  };

  const handleDeleteRapor = (petugasKey, raporId, kloterLabel) => {
    const ok = window.confirm(`Hapus rapor "${kloterLabel}"?`);
    if (!ok) return;

    if (String(raporId).startsWith("manual-")) {
      const idxStr = String(raporId).replace("manual-", "");
      const idxNum = Number(idxStr);
      setRaporManualByPetugas((prev) => {
        const list = prev[petugasKey] || [];
        return {
          ...prev,
          [petugasKey]: list.filter((_, i) => i !== idxNum),
        };
      });
    } else {
      const fullDeletedId = `${petugasKey}::${raporId}`;
      setDeletedRaporIds((prev) =>
        prev.includes(fullDeletedId) ? prev : [...prev, fullDeletedId]
      );
    }
  };

  // 1 Petugas = 1 Rapor Individu (nama multi-orang dipisah agar masing-masing punya rapor sendiri)
  const petugasRekapList = useMemo(() => {
    const grouped = new Map();

    const ensurePetugas = (namaPetugas, peran) => {
      const bersihNama = sanitizePersonName(namaPetugas);
      if (!bersihNama) return null;
      const peranLabel = peran === "Muthawwif" ? "Muthawwif" : "Tour Leader";
      const key = `${bersihNama.toLowerCase()}|${peranLabel.toLowerCase()}`;

      if (deletedPetugasKeys.includes(key)) return null;

      const namaTampil = cleanText(namaOverrideByKey[key], bersihNama);

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          nama: namaTampil,
          peran: peranLabel,
          allScores: [],
          kloterMap: new Map(),
        });
      } else {
        grouped.get(key).nama = namaTampil;
      }
      return grouped.get(key);
    };

    const registerSurveyEntry = ({
      namaPetugas,
      peran,
      tahun,
      kloter,
      skorPetugas,
      skorKeseluruhan,
      skorManasik,
      skorHotelMadinah,
      skorHotelMekkah,
      skorMakanMadinah,
      skorMakanMekkah,
      skorTransportasi,
      skorKeberangkatan,
      catatan,
      namaJamaah,
    }) => {
      const item = ensurePetugas(namaPetugas, peran);
      if (!item) return;

      const kloterLabel = cleanText(kloter, "Kloter Tanpa Nama");

      if (
        typeof skorPetugas === "number" &&
        Number.isFinite(skorPetugas) &&
        skorPetugas > 0
      ) {
        item.allScores.push(skorPetugas);
      }

      if (!item.kloterMap.has(kloterLabel)) {
        item.kloterMap.set(kloterLabel, {
          kloter: kloterLabel,
          tahun: tahun || "",
          petugasScores: [],
          q1Scores: [],
          q2Scores: [],
          q5Scores: [],
          q6Scores: [],
          q7Scores: [],
          q8Scores: [],
          q9Scores: [],
          q10Scores: [],
          respondenCount: 0,
          catatanPetugas: [],
          rawTestimoni: [],
        });
      }

      const kEntry = item.kloterMap.get(kloterLabel);
      kEntry.respondenCount += 1;
      if (
        typeof skorPetugas === "number" &&
        Number.isFinite(skorPetugas) &&
        skorPetugas > 0
      ) {
        kEntry.petugasScores.push(skorPetugas);
      }
      if (skorKeseluruhan > 0) kEntry.q1Scores.push(skorKeseluruhan);
      if (skorManasik > 0) kEntry.q2Scores.push(skorManasik);
      if (skorHotelMadinah > 0) kEntry.q5Scores.push(skorHotelMadinah);
      if (skorHotelMekkah > 0) kEntry.q6Scores.push(skorHotelMekkah);
      if (skorMakanMadinah > 0) kEntry.q7Scores.push(skorMakanMadinah);
      if (skorMakanMekkah > 0) kEntry.q8Scores.push(skorMakanMekkah);
      if (skorTransportasi > 0) kEntry.q9Scores.push(skorTransportasi);
      if (skorKeberangkatan > 0) kEntry.q10Scores.push(skorKeberangkatan);

      const noteClean = cleanText(catatan, "");
      if (
        noteClean &&
        !["-", "tidak ada", "tidak"].includes(noteClean.toLowerCase())
      ) {
        kEntry.catatanPetugas.push(noteClean);
        kEntry.rawTestimoni.push({
          jamaah: cleanText(namaJamaah, "Jamaah"),
          kloter: kloterLabel,
          isi: noteClean,
        });
      }
    };

    rawRows.forEach((row) => {
      const individualTlList = splitIndividualPetugasNames(row.tl_name);
      const individualMutList = splitIndividualPetugasNames(row.mutthawif_name);

      if (individualTlList.length > 0 || individualMutList.length > 0) {
        individualTlList.forEach((nama) => {
          registerSurveyEntry({
            namaPetugas: nama,
            peran: "Tour Leader",
            tahun: row.tahun,
            kloter: row.paket_umroh,
            skorPetugas: row.skor_tl,
            skorKeseluruhan: row.skor_keseluruhan,
            skorManasik: row.skor_manasik,
            skorHotelMadinah: row.skor_hotel_madinah,
            skorHotelMekkah: row.skor_hotel_mekkah,
            skorMakanMadinah: row.skor_makan_madinah,
            skorMakanMekkah: row.skor_makan_mekkah,
            skorTransportasi: row.skor_transportasi,
            skorKeberangkatan: row.skor_keberangkatan,
            catatan: row.catatan_tl,
            namaJamaah: row.nama_jamaah,
          });
        });

        individualMutList.forEach((nama) => {
          registerSurveyEntry({
            namaPetugas: nama,
            peran: "Muthawwif",
            tahun: row.tahun,
            kloter: row.paket_umroh,
            skorPetugas: row.skor_muthawif,
            skorKeseluruhan: row.skor_keseluruhan,
            skorManasik: row.skor_manasik,
            skorHotelMadinah: row.skor_hotel_madinah,
            skorHotelMekkah: row.skor_hotel_mekkah,
            skorMakanMadinah: row.skor_makan_madinah,
            skorMakanMekkah: row.skor_makan_mekkah,
            skorTransportasi: row.skor_transportasi,
            skorKeberangkatan: row.skor_keberangkatan,
            catatan: row.catatan_muthawif,
            namaJamaah: row.nama_jamaah,
          });
        });
      } else {
        const fallbackList = splitIndividualPetugasNames(row.petugas);
        fallbackList.forEach((nama) => {
          const skorFallback =
            row.skor_tl ||
            row.skor_muthawif ||
            rataRataAngka([row.skor_keseluruhan, row.skor_manasik]);
          const catatanFallback = row.catatan_tl || row.catatan_muthawif || "";

          registerSurveyEntry({
            namaPetugas: nama,
            peran: "Tour Leader",
            tahun: row.tahun,
            kloter: row.paket_umroh,
            skorPetugas: skorFallback,
            skorKeseluruhan: row.skor_keseluruhan,
            skorManasik: row.skor_manasik,
            skorHotelMadinah: row.skor_hotel_madinah,
            skorHotelMekkah: row.skor_hotel_mekkah,
            skorMakanMadinah: row.skor_makan_madinah,
            skorMakanMekkah: row.skor_makan_mekkah,
            skorTransportasi: row.skor_transportasi,
            skorKeberangkatan: row.skor_keberangkatan,
            catatan: catatanFallback,
            namaJamaah: row.nama_jamaah,
          });
        });
      }
    });

    manualPetugas.forEach((mp) => {
      const splitManual = splitIndividualPetugasNames(mp.nama);
      splitManual.forEach((singleName) => {
        ensurePetugas(singleName, mp.peran);
      });
    });

    return Array.from(grouped.values())
      .map((g) => {
        const manualRapors = raporManualByPetugas[g.key] || [];
        const extraRatings = manualRapors
          .map((r) => toNumber(r.rataRating))
          .filter((n) => n > 0);

        const combinedScores = [...g.allScores, ...extraRatings];
        const rataRating = rataRataAngka(combinedScores);
        const nilaiAkhir = hitungNilaiAkhirKali20(rataRating);

        const baseExperiences = Array.from(g.kloterMap.values())
          .map((k, kIdx) => {
            const expId = `${k.kloter}-${kIdx}`;
            if (deletedRaporIds.includes(`${g.key}::${expId}`)) return null;

            const avgPetugas = rataRataAngka(k.petugasScores);
            const fallbackPoolAvg = rataRataAngka([
              ...k.q1Scores,
              ...k.q2Scores,
              ...k.q5Scores,
              ...k.q6Scores,
              ...k.q7Scores,
              ...k.q8Scores,
              ...k.q9Scores,
              ...k.q10Scores,
            ]);
            const effectiveAvgLima = avgPetugas ?? fallbackPoolAvg ?? null;
            const computedPersen = skorLimaKePersen(effectiveAvgLima);

            const overrideKey = `${g.key}::${k.kloter}`;
            const hasKepuasanOverride =
              kepuasanOverrideByEntry[overrideKey] !== undefined &&
              kepuasanOverrideByEntry[overrideKey] !== "";
            const nilaiKepuasanPersen = hasKepuasanOverride
              ? toNumber(kepuasanOverrideByEntry[overrideKey])
              : computedPersen;

            const n1 =
              skorLimaKePersen(rataRataAngka(k.q1Scores)) ?? nilaiKepuasanPersen;
            const n2 =
              skorLimaKePersen(rataRataAngka(k.q2Scores)) ?? nilaiKepuasanPersen;
            const n3 =
              (g.peran === "Tour Leader"
                ? nilaiKepuasanPersen
                : skorLimaKePersen(avgPetugas)) ?? nilaiKepuasanPersen;
            const n4 =
              (g.peran === "Muthawwif"
                ? nilaiKepuasanPersen
                : skorLimaKePersen(avgPetugas)) ?? nilaiKepuasanPersen;
            const n5 =
              skorLimaKePersen(rataRataAngka(k.q5Scores)) ?? nilaiKepuasanPersen;
            const n6 =
              skorLimaKePersen(rataRataAngka(k.q7Scores)) ?? nilaiKepuasanPersen;
            const n7 =
              skorLimaKePersen(rataRataAngka(k.q6Scores)) ?? nilaiKepuasanPersen;
            const n8 =
              skorLimaKePersen(rataRataAngka(k.q8Scores)) ?? nilaiKepuasanPersen;
            const n9 =
              skorLimaKePersen(rataRataAngka(k.q9Scores)) ?? nilaiKepuasanPersen;
            const n10 =
              skorLimaKePersen(rataRataAngka(k.q10Scores)) ??
              nilaiKepuasanPersen;

            const aspekRows = [
              {
                no: 1,
                aspek: "Kepuasan Penilaian Keseluruhan",
                persen: n1,
                catatan: "",
                shaded: true,
              },
              {
                no: 2,
                aspek: "Pelayanan Persiapan sebelum keberangkatan",
                persen: n2,
                catatan: "",
                shaded: false,
              },
              {
                no: 3,
                aspek: "Pelayanan dan Kinerja Tour Leader",
                persen: n3,
                catatan:
                  g.peran === "Tour Leader" && k.catatanPetugas.length > 0
                    ? k.catatanPetugas.slice(0, 2).join(" • ")
                    : "",
                shaded: false,
              },
              {
                no: 4,
                aspek: "Pelayanan dan Kinerja Muthawwif",
                persen: n4,
                catatan:
                  g.peran === "Muthawwif" && k.catatanPetugas.length > 0
                    ? k.catatanPetugas.slice(0, 2).join(" • ")
                    : "",
                shaded: false,
              },
              {
                no: 5,
                aspek: "Kebersihan dan Fasilitas Hotel Madinah",
                persen: n5,
                catatan: "",
                shaded: false,
              },
              {
                no: 6,
                aspek: "Makanan di Hotel Madinah",
                persen: n6,
                catatan: "",
                shaded: false,
              },
              {
                no: 7,
                aspek: "Kebersihan dan Fasilitas Hotel Mekkah",
                persen: n7,
                catatan: "",
                shaded: false,
              },
              {
                no: 8,
                aspek: "Makanan di Hotel Mekkah",
                persen: n8,
                catatan: "",
                shaded: false,
              },
              {
                no: 9,
                aspek: "Transportasi",
                persen: n9,
                catatan: "",
                shaded: true,
              },
              {
                no: 10,
                aspek: "Pelayanan Proses Keberangkatan dan Kepulangan",
                persen: n10,
                catatan: "",
                shaded: false,
              },
            ];

            return {
              id: expId,
              isManual: false,
              overrideKey,
              kloter: k.kloter,
              tahun: k.tahun || "",
              maskapai: "",
              tlNameDefault: g.peran === "Tour Leader" ? g.nama : "-",
              mutthawifNameDefault: g.peran === "Muthawwif" ? g.nama : "-",
              jumlahJamaah: k.respondenCount > 0 ? k.respondenCount : null,
              jumlahPengisi: k.respondenCount > 0 ? k.respondenCount : null,
              nilaiKepuasanPersen,
              rataRatingKloter: effectiveAvgLima,
              nilaiAkhirKloter: hitungNilaiAkhirKali20(effectiveAvgLima),
              aspekRows,
              rawTestimoni: k.rawTestimoni,
              loyalitas: {
                terbimbing: nilaiKepuasanPersen,
                rekomendasi: nilaiKepuasanPersen,
                repeatOrder: nilaiKepuasanPersen,
                disukai:
                  k.catatanPetugas.length > 0 ? k.catatanPetugas[0] : "",
                kritikSaran: "",
              },
            };
          })
          .filter(Boolean);

        const extraExperiences = manualRapors.map((mr, mIdx) => {
          const ratingNum = toNumber(mr.rataRating);
          const hasRating = ratingNum > 0;
          const clampedRating = hasRating
            ? Math.min(5, Math.max(1, ratingNum))
            : null;
          const persenVal = clampedRating ? skorLimaKePersen(clampedRating) : null;

          const overrideKey = `${g.key}::manual-${mIdx}-${mr.kloter}`;
          const hasKepuasanOverride =
            kepuasanOverrideByEntry[overrideKey] !== undefined &&
            kepuasanOverrideByEntry[overrideKey] !== "";
          const nilaiKepuasanPersen = hasKepuasanOverride
            ? toNumber(kepuasanOverrideByEntry[overrideKey])
            : persenVal;

          return {
            id: `manual-${mIdx}`,
            isManual: true,
            overrideKey,
            kloter: cleanText(mr.kloter, "Rapor Baru"),
            tahun: cleanText(mr.tahun, ""),
            maskapai: cleanText(mr.maskapai, ""),
            tlNameDefault: g.peran === "Tour Leader" ? g.nama : "-",
            mutthawifNameDefault: g.peran === "Muthawwif" ? g.nama : "-",
            jumlahJamaah: toNumber(mr.jumlahJamaah) || null,
            jumlahPengisi: toNumber(mr.jumlahPengisi) || null,
            nilaiKepuasanPersen,
            rataRatingKloter: clampedRating,
            nilaiAkhirKloter: hitungNilaiAkhirKali20(clampedRating),
            aspekRows: [
              {
                no: 1,
                aspek: "Kepuasan Penilaian Keseluruhan",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: true,
              },
              {
                no: 2,
                aspek: "Pelayanan Persiapan sebelum keberangkatan",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 3,
                aspek: "Pelayanan dan Kinerja Tour Leader",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 4,
                aspek: "Pelayanan dan Kinerja Muthawwif",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 5,
                aspek: "Kebersihan dan Fasilitas Hotel Madinah",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 6,
                aspek: "Makanan di Hotel Madinah",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 7,
                aspek: "Kebersihan dan Fasilitas Hotel Mekkah",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 8,
                aspek: "Makanan di Hotel Mekkah",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
              {
                no: 9,
                aspek: "Transportasi",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: true,
              },
              {
                no: 10,
                aspek: "Pelayanan Proses Keberangkatan dan Kepulangan",
                persen: nilaiKepuasanPersen,
                catatan: "",
                shaded: false,
              },
            ],
            rawTestimoni: mr.disukai
              ? [
                  {
                    jamaah: "Jamaah",
                    kloter: cleanText(mr.kloter, "Rapor Baru"),
                    isi: mr.disukai,
                  },
                ]
              : [],
            loyalitas: {
              terbimbing: nilaiKepuasanPersen,
              rekomendasi: nilaiKepuasanPersen,
              repeatOrder: nilaiKepuasanPersen,
              disukai: cleanText(mr.disukai, ""),
              kritikSaran: cleanText(mr.kritikSaran, ""),
            },
          };
        });

        const kloterExperiences = [...extraExperiences, ...baseExperiences];
        const testimoniList = pickDistributedTestimonials(kloterExperiences, 4);

        return {
          key: g.key,
          nama: g.nama,
          peran: g.peran,
          jumlahKloter: kloterExperiences.length,
          jumlahResponden: combinedScores.length,
          rataRating,
          nilaiAkhir,
          kloterExperiences,
          testimoniList,
        };
      })
      .sort((a, b) => {
        const skorA = a.nilaiAkhir ?? -1;
        const skorB = b.nilaiAkhir ?? -1;
        if (skorB !== skorA) return skorB - skorA;
        return a.nama.localeCompare(b.nama, "id");
      });
  }, [
    rawRows,
    manualPetugas,
    deletedPetugasKeys,
    raporManualByPetugas,
    deletedRaporIds,
    kepuasanOverrideByEntry,
    namaOverrideByKey,
  ]);

  const filteredPetugas = useMemo(() => {
    return petugasRekapList.filter((item) => {
      const matchPeran =
        selectedPeran === "ALL" ||
        item.peran.toLowerCase() === selectedPeran.toLowerCase();

      const q = searchQuery.trim().toLowerCase();
      const haystack = [item.nama, item.peran]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchSearch = !q || haystack.includes(q);
      return matchPeran && matchSearch;
    });
  }, [petugasRekapList, selectedPeran, searchQuery]);

  const selectedPetugas = useMemo(() => {
    if (!selectedPetugasKey) return null;
    return (
      petugasRekapList.find((item) => item.key === selectedPetugasKey) || null
    );
  }, [petugasRekapList, selectedPetugasKey]);

  const stats = useMemo(() => {
    const totalPetugas = filteredPetugas.length;
    const validNilai = filteredPetugas
      .map((p) => p.nilaiAkhir)
      .filter((n) => typeof n === "number" && n > 0);
    const avgNilaiAkhir =
      validNilai.length > 0
        ? (validNilai.reduce((a, b) => a + b, 0) / validNilai.length).toFixed(1)
        : "-";

    const validRating = filteredPetugas
      .map((p) => p.rataRating)
      .filter((n) => typeof n === "number" && n > 0);
    const avgRatingLima =
      validRating.length > 0
        ? (validRating.reduce((a, b) => a + b, 0) / validRating.length).toFixed(1)
        : "-";

    return {
      totalPetugas,
      avgNilaiAkhir,
      avgRatingLima,
    };
  }, [filteredPetugas]);

  const handleTambahPetugas = (e) => {
    e.preventDefault();
    const namesToAdd = splitIndividualPetugasNames(newPetugasNama);
    if (namesToAdd.length === 0) return;

    setDeletedPetugasKeys((prev) =>
      prev.filter(
        (k) =>
          !namesToAdd.some(
            (nm) => `${nm.toLowerCase()}|${newPetugasPeran.toLowerCase()}` === k
          )
      )
    );

    setManualPetugas((prev) => [
      ...prev,
      ...namesToAdd.map((nm) => ({ nama: nm, peran: newPetugasPeran })),
    ]);

    setNewPetugasNama("");
    setNewPetugasPeran("Tour Leader");
    setShowAddPetugasModal(false);
  };

  const handleTambahRapor = (e) => {
    e.preventDefault();
    if (!selectedPetugas) return;
    const kloterClean = cleanText(raporKloterInput, "");
    if (!kloterClean) return;

    const ratingVal = toNumber(raporRatingInput);

    setRaporManualByPetugas((prev) => {
      const existing = prev[selectedPetugas.key] || [];
      return {
        ...prev,
        [selectedPetugas.key]: [
          {
            kloter: kloterClean,
            tahun: cleanText(raporTahunInput, ""),
            maskapai: cleanText(raporMaskapaiInput, ""),
            jumlahJamaah: toNumber(raporJamaahInput) || "",
            jumlahPengisi: toNumber(raporPengisiInput) || "",
            rataRating: ratingVal > 0 ? ratingVal : "",
            disukai: raporDisukaiInput,
            kritikSaran: raporKritikInput,
          },
          ...existing,
        ],
      };
    });

    setKloterSearchDropdown("");
    setShowKloterDropdownList(false);
    setRaporKloterInput("");
    setRaporTahunInput("");
    setRaporMaskapaiInput("");
    setRaporJamaahInput("");
    setRaporPengisiInput("");
    setRaporRatingInput("");
    setRaporDisukaiInput("");
    setRaporKritikInput("");
    setShowAddRaporModal(false);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedPetugas) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updatePetugasProfileField(
          selectedPetugas.key,
          selectedPetugas.nama,
          selectedPetugas.peran,
          "fotoUrl",
          reader.result
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const activeProfile = selectedPetugas
    ? getProfileForPetugas(
        selectedPetugas.key,
        selectedPetugas.nama,
        selectedPetugas.peran
      )
    : null;

  const breadcrumbs = selectedPetugas
    ? ["Dashboard", "Penilaian Petugas", "Rapor Petugas"]
    : ["Dashboard", "Penilaian Petugas"];

  return (
    <div className="print-root w-full bg-[#f4f7fb] min-h-screen flex flex-col text-[#1e293b] overflow-x-hidden">
      {/* CSS Print: Pertahankan tata letak grid 12 kolom (kiri profil, kanan kloter) seperti tampilan web */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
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
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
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
          .journey-grid {
            display: grid !important;
            grid-template-columns: repeat(12, minmax(0, 1fr)) !important;
            gap: 20px !important;
            align-items: start !important;
          }
          .journey-left-col {
            grid-column: span 5 / span 5 !important;
            margin-top: -28px !important;
          }
          .journey-right-col {
            grid-column: span 7 / span 7 !important;
            padding-top: 12px !important;
          }
          .print-page-break {
            page-break-before: always;
            break-before: page;
            margin-top: 12px !important;
          }
          .print-avoid-break {
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div className="no-print">
        <Topbar title="Penilaian Petugas" breadcrumbs={breadcrumbs} />
      </div>

      <div className="print-content flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-7 py-5 md:py-6 space-y-5">
        {!selectedPetugas ? (
          <>
            {/* Header Halaman Utama */}
            <div className="bg-gradient-to-br from-[#0f172a] via-[#1b3167] to-[#29488c] text-white p-5 rounded-2xl shadow-md border border-blue-950/40">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0">
                    <TbAward className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                      Penilaian Petugas
                    </h1>
                    <p className="text-xs text-blue-100/85 truncate mt-0.5">
                      1 Rapor = 1 Petugas • Nilai Akhir: Rata-rata × 20
                    </p>
                  </div>
                </div>

                <div className="no-print flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddPetugasModal(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0f172a] font-bold text-xs shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                  >
                    <TbPlus className="w-4 h-4 shrink-0" />
                    <span>Tambah Petugas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0f172a] border border-white/80 font-bold text-xs shadow-2xs transition-all whitespace-nowrap cursor-pointer"
                  >
                    <TbFileTypePdf className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Kartu Statistik */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#1b3167] text-white flex items-center justify-center shrink-0">
                  <TbUserCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">
                    Total Petugas Terdaftar
                  </p>
                  <p className="text-lg font-bold text-[#0f172a] mt-0.5">
                    {stats.totalPetugas}{" "}
                    <span className="text-xs font-semibold text-slate-500">
                      petugas
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-2xs border border-amber-200/80 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300/70 text-amber-700 flex items-center justify-center shrink-0">
                  <TbAward className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-600 font-medium">
                    Rata-rata Nilai Akhir (× 20)
                  </p>
                  <p className="text-lg font-bold text-[#0f172a] mt-0.5">
                    {stats.avgNilaiAkhir}{" "}
                    {stats.avgNilaiAkhir !== "-" && (
                      <span className="text-xs font-semibold text-amber-700/80">
                        / 100
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 shadow-2xs border border-slate-200/80 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#1b3167] text-amber-300 flex items-center justify-center shrink-0">
                  <TbStar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">
                    Rata-rata Rating Asli
                  </p>
                  <p className="text-lg font-bold text-[#0f172a] mt-0.5">
                    {stats.avgRatingLima}{" "}
                    {stats.avgRatingLima !== "-" && (
                      <span className="text-xs font-semibold text-slate-500">
                        / 5.0
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Search + Filter Peran */}
            <div className="no-print flex flex-col md:flex-row md:items-center md:justify-between gap-3 w-full">
              <div className="relative w-full md:w-72 lg:w-80 shrink-0">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <TbSearch className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Cari nama petugas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 border border-slate-300/90 hover:border-slate-400 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl pl-10 pr-3.5 text-xs font-medium text-[#1e293b] bg-white focus:outline-none transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: "ALL", label: "Semua Petugas" },
                  { id: "Tour Leader", label: "Tour Leader" },
                  { id: "Muthawwif", label: "Muthawwif" },
                ].map((tab) => {
                  const active = selectedPeran === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedPeran(tab.id)}
                      className={`h-10 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                        active
                          ? "bg-[#1b3167] text-amber-300 border-[#1b3167] shadow-2xs"
                          : "bg-white text-slate-700 border-slate-300/90 hover:border-[#1b3167]/50 hover:bg-slate-50"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {fetchError && (
              <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {fetchError}
              </div>
            )}

            {/* Tabel Utama */}
            <div className="bg-white rounded-2xl shadow-2xs border border-slate-200/80 overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white text-[11px] uppercase tracking-wider font-bold">
                      <th className="px-3.5 py-3 w-12">No</th>
                      <th className="px-3.5 py-3 w-[28%]">Nama Petugas</th>
                      <th className="px-3.5 py-3 w-[16%]">Peran</th>
                      <th className="px-3.5 py-3 w-[12%] text-center">
                        Jumlah Kloter
                      </th>
                      <th className="px-3.5 py-3 w-[13%] text-center">
                        Rating (1–5)
                      </th>
                      <th className="px-3.5 py-3 w-[13%] text-center">
                        Nilai Akhir (× 20)
                      </th>
                      <th className="no-print px-3.5 py-3 w-36 text-center">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/75 text-xs sm:text-sm text-[#1e293b]">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-12 text-center">
                          <div className="inline-flex items-center gap-2 text-slate-500 text-xs">
                            <TbLoader2 className="w-5 h-5 animate-spin text-[#1b3167]" />
                            <span>Memuat data penilaian petugas...</span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredPetugas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-5 py-10 text-center text-slate-500 text-xs sm:text-sm"
                        >
                          Belum ada data petugas. Klik{" "}
                          <span className="font-bold">Tambah Petugas</span> untuk
                          menambahkan.
                        </td>
                      </tr>
                    ) : (
                      filteredPetugas.map((item, index) => (
                        <tr
                          key={item.key}
                          onClick={() => {
                            setSelectedPetugasKey(item.key);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="transition-colors cursor-pointer odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/45"
                        >
                          <td className="px-3.5 py-3 text-slate-500 font-medium">
                            {index + 1}
                          </td>
                          <td
                            className="px-3.5 py-3 font-bold text-[#0f172a]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <InlineEditableText
                              value={item.nama}
                              editTitle="Klik untuk mengganti nama petugas"
                              onSave={(val) => {
                                const bersih = sanitizePersonName(val);
                                if (!bersih) return;
                                setNamaOverrideByKey((prev) => ({
                                  ...prev,
                                  [item.key]: bersih,
                                }));
                              }}
                              className="font-bold text-[#0f172a]"
                            />
                          </td>
                          <td className="px-3.5 py-3">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                                item.peran === "Tour Leader"
                                  ? "bg-blue-100/80 text-[#1b3167]"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {item.peran}
                            </span>
                          </td>
                          <td className="px-3.5 py-3 text-center font-semibold text-slate-700">
                            {item.jumlahKloter}
                          </td>
                          <td className="px-3.5 py-3 text-center font-bold text-[#1b3167]">
                            {item.rataRating
                              ? `${formatSkorLima(item.rataRating)} / 5.0`
                              : "-"}
                          </td>
                          <td className="px-3.5 py-3 text-center">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300/70">
                              {formatNilaiSeratus(item.nilaiAkhir)}
                            </span>
                          </td>
                          <td
                            className="no-print px-3.5 py-3 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPetugasKey(item.key);
                                  window.scrollTo({
                                    top: 0,
                                    behavior: "smooth",
                                  });
                                }}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#1b3167] hover:bg-amber-300 text-white hover:text-[#0f172a] transition-all whitespace-nowrap cursor-pointer"
                              >
                                <TbEye className="w-3.5 h-3.5 shrink-0" />
                                <span>Rapor</span>
                              </button>

                              <button
                                type="button"
                                title="Hapus rapor petugas"
                                onClick={() =>
                                  handleDeletePetugas(item.key, item.nama)
                                }
                                className="inline-flex items-center justify-center p-1.5 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition-all cursor-pointer"
                              >
                                <TbTrash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* Rapor Per Nama Petugas */
          <div className="space-y-6">
            {/* Toolbar Rapor */}
            <div className="no-print bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-purple-100/80 text-[#7a3f7d] font-bold">
                  {selectedPetugas.peran}
                </span>
                <InlineEditableText
                  value={selectedPetugas.nama}
                  editTitle="Klik untuk mengganti nama petugas"
                  onSave={(val) => {
                    const bersih = sanitizePersonName(val);
                    if (!bersih) return;
                    setNamaOverrideByKey((prev) => ({
                      ...prev,
                      [selectedPetugas.key]: bersih,
                    }));
                  }}
                  className="font-bold text-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAddRaporModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-[#0f172a] font-bold text-xs transition-all cursor-pointer"
                >
                  <TbPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Tambah Rapor</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs transition-all cursor-pointer"
                >
                  <TbFileTypePdf className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleDeletePetugas(
                      selectedPetugas.key,
                      selectedPetugas.nama
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-bold text-xs transition-all cursor-pointer"
                >
                  <TbTrash className="w-3.5 h-3.5 shrink-0" />
                  <span>Hapus Petugas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPetugasKey(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1b3167] hover:bg-[#26417e] text-white font-bold text-xs transition-all cursor-pointer"
                >
                  <TbArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Kembali</span>
                </button>
              </div>
            </div>

            {/* LEMBAR 1: RETALI TOUR LEADER JOURNEY HISTORY */}
            <div className="print-avoid-break bg-white max-w-[900px] mx-auto w-full shadow-md border border-slate-200 overflow-hidden">
              <div className="bg-[#7a3f7d] text-white px-5 pt-2.5 pb-4 flex items-start justify-between relative">
                <div className="text-[11px] font-bold tracking-wide text-white/95">
                  <InlineEditableText
                    value={activeProfile.tanggalDokumen}
                    placeholder="Tanggal"
                    onSave={(val) =>
                      updatePetugasProfileField(
                        selectedPetugas.key,
                        selectedPetugas.nama,
                        selectedPetugas.peran,
                        "tanggalDokumen",
                        val
                      )
                    }
                    className="text-white"
                  />
                </div>

                <div className="text-center pt-1">
                  <h2 className="text-lg sm:text-2xl font-extrabold tracking-wider uppercase leading-tight ml-47">
                    RETALI TOUR LEADER
                  </h2>
                  <p className="text-sm sm:text-lg font-bold tracking-[0.14em] uppercase text-white/95 mt-0.5 ml-20">
                    JOURNEY HISTORY
                  </p>
                </div>

                <div className="flex flex-col items-center shrink-0">
                  <div className="w-11 h-12 rounded-b-2xl bg-white text-[#7a3f7d] flex items-center justify-center font-extrabold text-xs shadow-xs px-1">
                    <span className="leading-none text-center">
                      <span className="block text-[10px]">▲</span>
                      <span className="block text-[9px] font-extrabold tracking-tight">
                        Retali
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="journey-grid px-5 sm:px-7 pb-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Kolom Kiri */}
                <div className="journey-left-col md:col-span-5 md:-mt-10 z-10 border-[1.5px] border-slate-900 bg-white p-4 space-y-3.5">
                  <div className="flex flex-col items-center">
                    <div
                      onClick={() => photoInputRef.current?.click()}
                      title="Klik untuk upload foto profil"
                      className="w-36 h-44 border border-slate-900 bg-slate-100 overflow-hidden flex items-center justify-center relative group cursor-pointer"
                    >
                      {activeProfile.fotoUrl ? (
                        <img
                          src={activeProfile.fotoUrl}
                          alt={selectedPetugas.nama}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center px-2 text-slate-500 space-y-1">
                          <TbPhoto className="w-7 h-7 mx-auto text-[#7a3f7d]" />
                          <span className="block text-[10px] font-semibold">
                            {selectedPetugas.nama}
                          </span>
                          <span className="no-print block text-[9px] text-slate-400">
                            Klik upload foto
                          </span>
                        </div>
                      )}
                    </div>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    <h3 className="mt-3 text-center text-sm font-extrabold uppercase tracking-tight text-slate-900">
                      <InlineEditableText
                        value={selectedPetugas.nama}
                        onSave={(val) => {
                          const bersih = sanitizePersonName(val);
                          if (!bersih) return;
                          setNamaOverrideByKey((prev) => ({
                            ...prev,
                            [selectedPetugas.key]: bersih,
                          }));
                        }}
                      />
                    </h3>
                    <div className="text-center text-[11px] font-medium text-slate-700 mt-0.5">
                      <InlineEditableText
                        value={activeProfile.cabang}
                        placeholder="Cabang / Asal"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "cabang",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-slate-800 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-[#e6dfd9] border border-[#c7bdb4] flex items-center justify-center shrink-0">
                        <TbPhone className="w-3 h-3 text-slate-800" />
                      </span>
                      <InlineEditableText
                        value={activeProfile.telepon}
                        placeholder="No. Telepon"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "telepon",
                            val
                          )
                        }
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-[#e6dfd9] border border-[#c7bdb4] flex items-center justify-center shrink-0">
                        <TbCalendarEvent className="w-3 h-3 text-slate-800" />
                      </span>
                      <InlineEditableText
                        value={activeProfile.ttl}
                        placeholder="Tempat, Tanggal Lahir"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "ttl",
                            val
                          )
                        }
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 bg-[#e6dfd9] border border-[#c7bdb4] flex items-center justify-center shrink-0">
                        <TbWorld className="w-3 h-3 text-slate-800" />
                      </span>
                      <InlineEditableText
                        value={activeProfile.website}
                        placeholder="Website"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "website",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="bg-[#dbd3cc] px-2 py-1 text-xs font-extrabold text-slate-900">
                      Kategori
                    </div>
                    <div className="text-xs font-bold text-slate-900 pt-0.5">
                      <InlineEditableText
                        value={activeProfile.kategoriJudul}
                        placeholder="Kategori"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "kategoriJudul",
                            val
                          )
                        }
                      />
                    </div>
                    <div className="text-[11px] text-slate-600">
                      <InlineEditableText
                        value={activeProfile.kategoriSub}
                        placeholder="Keterangan tahun / status"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "kategoriSub",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="bg-[#dbd3cc] px-2 py-1 text-xs font-extrabold text-slate-900">
                      Karakter
                    </div>
                    <div className="text-[11px] leading-snug text-slate-800 pt-0.5">
                      <InlineEditableText
                        multiline
                        value={activeProfile.karakter}
                        placeholder="Isi karakter petugas"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "karakter",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="bg-[#dbd3cc] px-2 py-1 text-xs font-extrabold text-slate-900">
                      Language
                    </div>
                    <div className="text-[11px] leading-snug text-slate-800 pt-0.5">
                      <InlineEditableText
                        multiline
                        value={activeProfile.language}
                        placeholder="Isi bahasa yang dikuasai"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "language",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="bg-[#dbd3cc] px-2 py-1 text-xs font-extrabold text-slate-900">
                      Strength
                    </div>
                    <div className="text-[11px] leading-snug text-slate-800 pt-0.5">
                      <InlineEditableText
                        multiline
                        value={activeProfile.strength}
                        placeholder="Isi kekuatan / kelebihan"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "strength",
                            val
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="bg-[#dbd3cc] px-2 py-1 text-xs font-extrabold text-slate-900">
                      Weakness
                    </div>
                    <div className="text-[11px] leading-snug text-slate-800 pt-0.5">
                      <InlineEditableText
                        multiline
                        value={activeProfile.weakness}
                        placeholder="Isi area pengembangan"
                        onSave={(val) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "weakness",
                            val
                          )
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Experience */}
                <div className="journey-right-col md:col-span-7 pt-4 md:pt-5 space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2.5">
                      <TbBriefcase className="w-5 h-5 text-slate-800" />
                      <h4 className="text-base sm:text-lg font-extrabold text-slate-900">
                        Tour Leader Experience
                      </h4>
                    </div>
                  </div>

                  {selectedPetugas.kloterExperiences.length === 0 ? (
                    <div className="text-xs text-slate-500 italic py-4">
                      Belum ada rapor kloter. Klik{" "}
                      <span className="font-bold">Tambah Rapor</span> untuk
                      menambahkan riwayat perjalanan.
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {selectedPetugas.kloterExperiences.map((exp) => {
                        const infoSaved =
                          infoUmumOverrideByEntry[exp.overrideKey] || {};
                        const tlDisplay = cleanText(
                          infoSaved.namaTl,
                          exp.tlNameDefault || "-"
                        );
                        const mutDisplay = cleanText(
                          infoSaved.namaMutthawif,
                          exp.mutthawifNameDefault || "-"
                        );
                        const maskapaiDisplay = cleanText(
                          infoSaved.maskapai,
                          exp.maskapai || ""
                        );

                        return (
                          <div
                            key={exp.id}
                            className="grid grid-cols-12 gap-3 items-start"
                          >
                            <div className="col-span-4 sm:col-span-3 text-xs font-bold text-slate-900 leading-snug">
                              {exp.tahun || "-"}
                            </div>

                            <div className="col-span-8 sm:col-span-9 border-l-2 border-[#b58c65] pl-3.5 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                                  {exp.kloter}
                                </p>
                                <button
                                  type="button"
                                  title="Hapus rapor ini"
                                  onClick={() =>
                                    handleDeleteRapor(
                                      selectedPetugas.key,
                                      exp.id,
                                      exp.kloter
                                    )
                                  }
                                  className="no-print p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                                >
                                  <TbTrash className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {maskapaiDisplay && (
                                <p className="text-[11px] font-semibold text-slate-700">
                                  {maskapaiDisplay}
                                </p>
                              )}

                              <div className="pt-1 space-y-0.5 text-xs text-slate-800">
                                <div className="flex items-center gap-2">
                                  <span className="w-28 text-slate-700">
                                    Jumlah Jamaah
                                  </span>
                                  <span>: {exp.jumlahJamaah ?? "-"}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="w-28 text-slate-700">
                                    Nilai Kepuasan
                                  </span>
                                  <span className="font-bold text-slate-900">
                                    :{" "}
                                    <InlineEditableText
                                      value={
                                        exp.nilaiKepuasanPersen !== null &&
                                        exp.nilaiKepuasanPersen !== undefined
                                          ? String(exp.nilaiKepuasanPersen)
                                          : ""
                                      }
                                      placeholder="-"
                                      onSave={(val) =>
                                        setKepuasanOverrideByEntry((prev) => ({
                                          ...prev,
                                          [exp.overrideKey]: toNumber(val),
                                        }))
                                      }
                                      inputClassName="w-16 font-bold"
                                    />
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="w-28 text-slate-700">
                                    {selectedPetugas.peran === "Tour Leader"
                                      ? "Muthawwif"
                                      : "Tour Leader"}
                                  </span>
                                  <span>
                                    :{" "}
                                    {selectedPetugas.peran === "Tour Leader"
                                      ? mutDisplay
                                      : tlDisplay}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Bagian Testimoni (Maksimal 4, terdistribusi antar kloter) */}
              <div className="px-5 sm:px-7 pb-7 pt-2 space-y-4">
                <div className="flex items-center justify-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center">
                    <TbHeart className="w-3 h-3 fill-white" />
                  </span>
                  <h4 className="text-base sm:text-lg font-extrabold text-slate-900">
                    Testimoni
                  </h4>
                </div>

                {selectedPetugas.testimoniList.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 italic">
                    Belum ada testimoni tersimpan.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs text-slate-800">
                    {selectedPetugas.testimoniList.slice(0, 4).map((t, idx) => (
                      <div key={idx} className="space-y-0.5">
                        <p className="font-extrabold text-slate-900">
                          {t.jamaah} - {t.kloter}
                        </p>
                        <p className="text-[11px] leading-relaxed text-slate-700">
                          {t.isi}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* LAPORAN PERJALANAN UMRAH PER RAPOR */}
            {selectedPetugas.kloterExperiences.map((lap, lapIdx) => {
              const infoSaved = infoUmumOverrideByEntry[lap.overrideKey] || {};
              const tlDisplay = cleanText(
                infoSaved.namaTl,
                lap.tlNameDefault || "-"
              );
              const mutDisplay = cleanText(
                infoSaved.namaMutthawif,
                lap.mutthawifNameDefault || "-"
              );
              const paketDisplay = cleanText(infoSaved.kloter, lap.kloter);
              const jamaahDisplay =
                infoSaved.jumlahJamaah ?? lap.jumlahJamaah ?? "-";
              const pengisiDisplay =
                infoSaved.jumlahPengisi ?? lap.jumlahPengisi ?? "-";
              const maskapaiDisplay = cleanText(
                infoSaved.maskapai,
                lap.maskapai || "-"
              );

              const loyOverride = loyalitasOverrideByEntry[lap.overrideKey] || {};
              const terbimbingVal =
                loyOverride.terbimbing ?? lap.loyalitas?.terbimbing ?? "";
              const rekomendasiVal =
                loyOverride.rekomendasi ?? lap.loyalitas?.rekomendasi ?? "";
              const repeatOrderVal =
                loyOverride.repeatOrder ?? lap.loyalitas?.repeatOrder ?? "";
              const disukaiText =
                loyOverride.disukai ?? lap.loyalitas?.disukai ?? "";
              const kritikText =
                loyOverride.kritikSaran ?? lap.loyalitas?.kritikSaran ?? "";

              return (
                <div
                  key={lap.id}
                  className="print-page-break print-avoid-break bg-white max-w-[900px] mx-auto w-full shadow-md border border-slate-200 p-6 sm:p-8 space-y-6"
                >
                  {/* Kop Laporan */}
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#7a3f7d]/10 border border-[#7a3f7d]/30 flex flex-col items-center justify-center text-[#7a3f7d] font-extrabold text-[10px] shrink-0">
                      <span>▲</span>
                      <span>Retali</span>
                    </div>

                    <h2 className="text-base sm:text-xl font-extrabold tracking-wide text-[#1b3167] uppercase text-center">
                      LAPORAN PERJALANAN UMRAH
                    </h2>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-block text-xs font-extrabold text-[#7a3f7d] leading-none text-right">
                        Zer<span className="text-red-600 text-sm">0</span>
                        <span className="block text-[10px] text-[#7a3f7d]">
                          Complaint
                        </span>
                      </span>

                      <button
                        type="button"
                        title="Hapus rapor ini"
                        onClick={() =>
                          handleDeleteRapor(
                            selectedPetugas.key,
                            lap.id,
                            lap.kloter
                          )
                        }
                        className="no-print p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 cursor-pointer"
                      >
                        <TbTrash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* I. INFORMASI UMUM KEBERANGKATAN */}
                  <div className="space-y-2">
                    <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                      I. INFORMASI UMUM KEBERANGKATAN
                    </div>

                    <div className="grid grid-cols-12 gap-y-2 text-xs text-slate-900 pt-1">
                      <div className="col-span-5 sm:col-span-4 font-bold">
                        Nama Tour Leader
                      </div>
                      <div className="col-span-7 sm:col-span-8 border-b border-dotted border-slate-400 pb-1">
                        :{" "}
                        <InlineEditableText
                          value={tlDisplay}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                namaTl: val,
                              },
                            }))
                          }
                        />
                      </div>

                      <div className="col-span-5 sm:col-span-4 font-bold">
                        Nama Muthawwif
                      </div>
                      <div className="col-span-7 sm:col-span-8 border-b border-dotted border-slate-400 pb-1">
                        :{" "}
                        <InlineEditableText
                          value={mutDisplay}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                namaMutthawif: val,
                              },
                            }))
                          }
                        />
                      </div>

                      <div className="col-span-5 sm:col-span-4 font-bold">
                        Kode Grup / Nama Paket
                      </div>
                      <div className="col-span-7 sm:col-span-8 border-b border-dotted border-slate-400 pb-1 font-semibold">
                        :{" "}
                        <InlineEditableText
                          value={paketDisplay}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                kloter: val,
                              },
                            }))
                          }
                        />
                      </div>

                      <div className="col-span-5 sm:col-span-4 font-bold">
                        Jumlah Jamaah/Pengisi
                      </div>
                      <div className="col-span-7 sm:col-span-8 border-b border-dotted border-slate-400 pb-1">
                        :{" "}
                        <InlineEditableText
                          value={String(jamaahDisplay)}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                jumlahJamaah: toNumber(val) || "-",
                              },
                            }))
                          }
                          inputClassName="w-14"
                        />{" "}
                        JAMAAH /{" "}
                        <InlineEditableText
                          value={String(pengisiDisplay)}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                jumlahPengisi: toNumber(val) || "-",
                              },
                            }))
                          }
                          inputClassName="w-14"
                        />{" "}
                        PENGISI
                      </div>

                      <div className="col-span-5 sm:col-span-4 font-bold">
                        Maskapai
                      </div>
                      <div className="col-span-7 sm:col-span-8 border-b border-dotted border-slate-400 pb-1">
                        :{" "}
                        <InlineEditableText
                          value={maskapaiDisplay}
                          onSave={(val) =>
                            setInfoUmumOverrideByEntry((prev) => ({
                              ...prev,
                              [lap.overrideKey]: {
                                ...(prev[lap.overrideKey] || {}),
                                maskapai: val,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* II. PENILAIAN LAYANAN */}
                  <div className="space-y-2">
                    <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                      II. PENILAIAN LAYANAN (KUESTIONER JAMAAH)
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-800 text-xs">
                        <thead>
                          <tr className="bg-[#233d6e] text-white text-[11px] uppercase">
                            <th className="border border-slate-800 px-2.5 py-2 w-12 text-center">
                              NO
                            </th>
                            <th className="border border-slate-800 px-3 py-2 text-center">
                              ASPEK PENILAIAN
                            </th>
                            <th className="border border-slate-800 px-2.5 py-2 w-24 text-center">
                              NILAI (%)
                            </th>
                            <th className="border border-slate-800 px-3 py-2 w-[38%] text-center">
                              CATATAN
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {lap.aspekRows.map((row) => {
                            const rowEntryKey = `${lap.overrideKey}::row-${row.no}`;
                            const hasNilaiOverride =
                              aspekNilaiOverrideByEntry[rowEntryKey] !==
                                undefined &&
                              aspekNilaiOverrideByEntry[rowEntryKey] !== "";
                            const nilaiPersen = hasNilaiOverride
                              ? toNumber(aspekNilaiOverrideByEntry[rowEntryKey])
                              : row.persen;

                            const catatanVal =
                              catatanOverrideByEntry[rowEntryKey] !== undefined
                                ? catatanOverrideByEntry[rowEntryKey]
                                : row.catatan || "";

                            return (
                              <tr key={row.no}>
                                <td className="border border-slate-800 px-2.5 py-2 text-center font-bold">
                                  {row.no}
                                </td>
                                <td className="border border-slate-800 px-3 py-2 font-medium text-slate-900">
                                  {row.aspek}
                                </td>
                                <td
                                  className={`border border-slate-800 px-2.5 py-2 text-center font-extrabold ${
                                    typeof nilaiPersen === "number" &&
                                    nilaiPersen > 0 &&
                                    nilaiPersen < 80
                                      ? "text-red-600"
                                      : "text-slate-900"
                                  }`}
                                >
                                  <InlineEditableText
                                    value={
                                      nilaiPersen !== null &&
                                      nilaiPersen !== undefined
                                        ? String(nilaiPersen)
                                        : ""
                                    }
                                    placeholder="-"
                                    onSave={(val) =>
                                      setAspekNilaiOverrideByEntry((prev) => ({
                                        ...prev,
                                        [rowEntryKey]: toNumber(val),
                                      }))
                                    }
                                    inputClassName="w-14 text-center font-bold"
                                  />
                                </td>
                                <td
                                  className={`border border-slate-800 px-3 py-2 text-[11px] ${
                                    row.shaded && !catatanVal
                                      ? "bg-[#9ca3af] text-slate-900"
                                      : "text-slate-700"
                                  }`}
                                >
                                  <InlineEditableText
                                    multiline
                                    value={catatanVal}
                                    placeholder={
                                      row.shaded ? "" : "Klik isi catatan..."
                                    }
                                    className="w-full min-h-[18px]"
                                    onSave={(val) =>
                                      setCatatanOverrideByEntry((prev) => ({
                                        ...prev,
                                        [rowEntryKey]: val,
                                      }))
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* III. KEPUASAN DAN LOYALITAS PELANGGAN (PERSENTASE %) */}
                  <div className="space-y-2">
                    <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                      III. KEPUASAN DAN LOYALITAS PELANGGAN
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-800 text-xs">
                        <thead>
                          <tr className="bg-[#233d6e] text-white text-[11px] uppercase">
                            <th className="border border-slate-800 px-2.5 py-2 w-12 text-center">
                              NO
                            </th>
                            <th className="border border-slate-800 px-3 py-2 text-center">
                              ASPEK PENILAIAN
                            </th>
                            <th className="border border-slate-800 px-2.5 py-2 w-32 text-center">
                              PRESENTASE (%)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-bold">
                              1
                            </td>
                            <td className="border border-slate-800 px-3 py-2 text-center font-medium text-slate-900">
                              Jamaah merasa terbimbing
                            </td>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-extrabold text-slate-900">
                              <InlineEditableText
                                value={String(terbimbingVal)}
                                placeholder="-"
                                onSave={(val) =>
                                  setLoyalitasOverrideByEntry((prev) => ({
                                    ...prev,
                                    [lap.overrideKey]: {
                                      ...(prev[lap.overrideKey] || {}),
                                      terbimbing: toNumber(val),
                                    },
                                  }))
                                }
                                inputClassName="w-14 text-center font-bold"
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-bold">
                              2
                            </td>
                            <td className="border border-slate-800 px-3 py-2 text-center font-medium text-slate-900">
                              Jamaah bersedia merekomendasikan
                            </td>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-extrabold text-slate-900">
                              <InlineEditableText
                                value={String(rekomendasiVal)}
                                placeholder="-"
                                onSave={(val) =>
                                  setLoyalitasOverrideByEntry((prev) => ({
                                    ...prev,
                                    [lap.overrideKey]: {
                                      ...(prev[lap.overrideKey] || {}),
                                      rekomendasi: toNumber(val),
                                    },
                                  }))
                                }
                                inputClassName="w-14 text-center font-bold"
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-bold">
                              3
                            </td>
                            <td className="border border-slate-800 px-3 py-2 text-center font-medium text-slate-900">
                              Jamaah bersedia repeat order
                            </td>
                            <td className="border border-slate-800 px-2.5 py-2 text-center font-extrabold text-slate-900">
                              <InlineEditableText
                                value={String(repeatOrderVal)}
                                placeholder="-"
                                onSave={(val) =>
                                  setLoyalitasOverrideByEntry((prev) => ({
                                    ...prev,
                                    [lap.overrideKey]: {
                                      ...(prev[lap.overrideKey] || {}),
                                      repeatOrder: toNumber(val),
                                    },
                                  }))
                                }
                                inputClassName="w-14 text-center font-bold"
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* IV. KEPUASAN DAN LOYALITAS PELANGGAN (KETERANGAN) */}
                  <div className="space-y-2">
                    <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                      IV. KEPUASAN DAN LOYALITAS PELANGGAN
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse border border-slate-800 text-xs">
                        <thead>
                          <tr className="bg-[#233d6e] text-white text-[11px] uppercase">
                            <th className="border border-slate-800 px-2.5 py-2 w-12 text-center">
                              NO
                            </th>
                            <th className="border border-slate-800 px-3 py-2 w-[30%] text-center">
                              ASPEK PENILAIAN
                            </th>
                            <th className="border border-slate-800 px-3 py-2 text-center">
                              KETERANGAN
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-slate-800 px-2.5 py-2.5 text-center font-bold">
                              1
                            </td>
                            <td className="border border-slate-800 px-3 py-2.5 text-center font-medium text-slate-900">
                              Yang Jamaah sukai dari Pelayanan
                            </td>
                            <td className="border border-slate-800 px-3.5 py-2.5 text-slate-800 leading-relaxed">
                              <InlineEditableText
                                multiline
                                value={disukaiText}
                                placeholder="Klik untuk mengisi keterangan..."
                                onSave={(val) =>
                                  setLoyalitasOverrideByEntry((prev) => ({
                                    ...prev,
                                    [lap.overrideKey]: {
                                      ...(prev[lap.overrideKey] || {}),
                                      disukai: val,
                                    },
                                  }))
                                }
                              />
                            </td>
                          </tr>
                          <tr>
                            <td className="border border-slate-800 px-2.5 py-2.5 text-center font-bold">
                              2
                            </td>
                            <td className="border border-slate-800 px-3 py-2.5 text-center font-medium text-slate-900">
                              Kritik dan Saran dari Jamaah
                            </td>
                            <td className="border border-slate-800 px-3.5 py-2.5 text-slate-800 leading-relaxed">
                              <InlineEditableText
                                multiline
                                value={kritikText}
                                placeholder="Klik untuk mengisi kritik dan saran..."
                                onSave={(val) =>
                                  setLoyalitasOverrideByEntry((prev) => ({
                                    ...prev,
                                    [lap.overrideKey]: {
                                      ...(prev[lap.overrideKey] || {}),
                                      kritikSaran: val,
                                    },
                                  }))
                                }
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* V, VI, VII + TANDA TANGAN ONLINE */}
                  <div className="space-y-4 pt-1">
                    <div className="space-y-1.5">
                      <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                        V. RINGKASAN PELAKSANAAN KEGIATAN (ITINERARY VS AKTUAL)
                      </div>
                      <div className="grid grid-cols-12 gap-3 items-start pt-1">
                        <div className="col-span-4 text-[11px] font-bold text-slate-900">
                          Ketidaksesuaian Agenda
                          <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                            Tuliskan jika ada agenda /ibadah yang bergeser atau
                            batal beserta alasannya.
                          </span>
                        </div>
                        <div className="col-span-8 bg-[#eef7fc] rounded-lg p-3 text-xs text-slate-800 leading-relaxed">
                          <InlineEditableText
                            multiline
                            value={activeProfile.ketidaksesuaianAgenda}
                            placeholder="Klik untuk mengisi ketidaksesuaian agenda..."
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ketidaksesuaianAgenda",
                                val
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                        VI. LAPORAN KONDISI KESEHATAN JAMAAH &amp; KEBUTUHAN KHUSUS
                      </div>
                      <div className="grid grid-cols-12 gap-3 items-start pt-1">
                        <div className="col-span-4 text-[11px] font-bold text-slate-900">
                          Jamaah Sakit / Kejadian Khusus
                          <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                            Isi nama jamaah, gejala, atau kronologi jika ada yang
                            dirawat/ hilang/meninggal.
                          </span>
                        </div>
                        <div className="col-span-8 bg-[#eef7fc] rounded-lg p-3 text-xs text-slate-800 leading-relaxed">
                          <InlineEditableText
                            multiline
                            value={activeProfile.kondisiKesehatan}
                            placeholder="Klik untuk mengisi kondisi kesehatan jamaah..."
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "kondisiKesehatan",
                                val
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="bg-[#e3f1fa] border-l-4 border-[#7a3f7d] px-3 py-1.5 text-xs font-extrabold text-[#1b3167] uppercase tracking-wide">
                        VII. KESIMPULAN, SARAN &amp; PERBAIKAN
                      </div>
                      <div className="grid grid-cols-12 gap-3 items-start pt-1">
                        <div className="col-span-4 text-[11px] font-bold text-slate-900">
                          Rekomendasi Perbaikan
                          <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                            Saran untuk perbaikan handling, hotel, catering, atau
                            sistem pada keberangkatan berikutnya.
                          </span>
                          <span className="block text-[10px] font-semibold text-red-700 mt-0.5">
                            (DI ISI PETUGAS PERJALANAN)
                          </span>
                        </div>
                        <div className="col-span-8 bg-[#eef7fc] rounded-lg p-3 text-xs text-slate-800 leading-relaxed">
                          <InlineEditableText
                            multiline
                            value={activeProfile.rekomendasiPerbaikan}
                            placeholder="Klik untuk mengisi rekomendasi perbaikan..."
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "rekomendasiPerbaikan",
                                val
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {/* Bagian Tanda Tangan Online */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 pb-2">
                      <SignaturePadBox
                        label={
                          <InlineEditableText
                            value={activeProfile.ttdKiriJabatan}
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKiriJabatan",
                                val
                              )
                            }
                          />
                        }
                        nama={
                          <InlineEditableText
                            value={activeProfile.ttdKiriNama}
                            placeholder="Nama Pemeriksa"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKiriNama",
                                val
                              )
                            }
                          />
                        }
                        role={
                          <InlineEditableText
                            value={activeProfile.ttdKiriRole}
                            placeholder="Jabatan"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKiriRole",
                                val
                              )
                            }
                          />
                        }
                        signatureDataUrl={activeProfile.ttdKiriImage}
                        onChangeSignature={(imgUrl) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "ttdKiriImage",
                            imgUrl
                          )
                        }
                      />

                      <SignaturePadBox
                        label={
                          <InlineEditableText
                            value={activeProfile.ttdTengahJabatan}
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdTengahJabatan",
                                val
                              )
                            }
                          />
                        }
                        nama={
                          <InlineEditableText
                            value={activeProfile.ttdTengahNama}
                            placeholder="Nama Pembuat"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdTengahNama",
                                val
                              )
                            }
                          />
                        }
                        role={
                          <InlineEditableText
                            value={activeProfile.ttdTengahRole}
                            placeholder="Jabatan"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdTengahRole",
                                val
                              )
                            }
                          />
                        }
                        signatureDataUrl={activeProfile.ttdTengahImage}
                        onChangeSignature={(imgUrl) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "ttdTengahImage",
                            imgUrl
                          )
                        }
                      />

                      <SignaturePadBox
                        label={
                          <InlineEditableText
                            value={activeProfile.ttdKananJabatan}
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKananJabatan",
                                val
                              )
                            }
                          />
                        }
                        nama={
                          <InlineEditableText
                            value={activeProfile.ttdKananNama}
                            placeholder="Nama Penerima"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKananNama",
                                val
                              )
                            }
                          />
                        }
                        role={
                          <InlineEditableText
                            value={activeProfile.ttdKananRole}
                            placeholder="Jabatan"
                            onSave={(val) =>
                              updatePetugasProfileField(
                                selectedPetugas.key,
                                selectedPetugas.nama,
                                selectedPetugas.peran,
                                "ttdKananRole",
                                val
                              )
                            }
                          />
                        }
                        signatureDataUrl={activeProfile.ttdKananImage}
                        onChangeSignature={(imgUrl) =>
                          updatePetugasProfileField(
                            selectedPetugas.key,
                            selectedPetugas.nama,
                            selectedPetugas.peran,
                            "ttdKananImage",
                            imgUrl
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-slate-500 pt-2">
                    Hal {lapIdx + 1} dari{" "}
                    {selectedPetugas.kloterExperiences.length}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah Petugas */}
      {showAddPetugasModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#0f172a] to-[#1b3167] text-white flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold">
                Tambah Petugas Penilaian
              </h2>
              <button
                type="button"
                onClick={() => setShowAddPetugasModal(false)}
                className="p-1 rounded-lg hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
              >
                <TbX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTambahPetugas} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nama Petugas (1 orang per rapor)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Masukkan nama petugas"
                  value={newPetugasNama}
                  onChange={(e) => setNewPetugasNama(e.target.value)}
                  className="w-full h-10 border border-slate-300 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl px-3.5 text-xs sm:text-sm text-[#1e293b] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Peran Petugas
                </label>
                <select
                  value={newPetugasPeran}
                  onChange={(e) => setNewPetugasPeran(e.target.value)}
                  className="w-full h-10 border border-slate-300 focus:border-[#1b3167] focus:ring-2 focus:ring-[#1b3167]/15 rounded-xl px-3.5 text-xs sm:text-sm text-[#1e293b] bg-white focus:outline-none cursor-pointer"
                >
                  <option value="Tour Leader">Tour Leader</option>
                  <option value="Muthawwif">Muthawwif</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPetugasModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1b3167] hover:bg-[#26417e] text-amber-300 text-xs font-bold cursor-pointer"
                >
                  Simpan Nama
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Rapor */}
      {showAddRaporModal && selectedPetugas && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#7a3f7d] to-[#5a2c5d] text-white flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-bold">
                  Tambah Rapor — {selectedPetugas.nama}
                </h2>
                <p className="text-[11px] text-purple-100/85">
                  Pilih kloter dari daftar atau ketik manual • Nilai Akhir =
                  Rata-rata × 20
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRaporModal(false)}
                className="p-1 rounded-lg hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
              >
                <TbX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTambahRapor} className="p-5 space-y-3.5">
              <div className="relative">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih atau Ketik Kode Grup / Nama Paket Kloter
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Ketik untuk mencari kloter atau isi nama kloter baru..."
                    value={raporKloterInput}
                    onFocus={() => setShowKloterDropdownList(true)}
                    onChange={(e) => {
                      setRaporKloterInput(e.target.value);
                      setKloterSearchDropdown(e.target.value);
                      setShowKloterDropdownList(true);
                    }}
                    className="w-full h-10 border border-slate-300 focus:border-[#7a3f7d] focus:ring-2 focus:ring-[#7a3f7d]/15 rounded-xl pr-20 pl-3 text-xs sm:text-sm text-[#1e293b] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowKloterDropdownList((prev) => !prev)
                    }
                    className="absolute inset-y-0 right-2 my-1 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    {showKloterDropdownList ? "Tutup" : "Daftar"}
                  </button>
                </div>

                {showKloterDropdownList && (
                  <div className="mt-1 max-h-44 overflow-y-auto rounded-xl border border-slate-300 bg-white shadow-lg divide-y divide-slate-100 z-20">
                    {filteredKloterOptions.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-slate-500">
                        Tidak ada kloter cocok — akan dipakai sebagai nama
                        kloter baru:{" "}
                        <span className="font-bold text-slate-800">
                          {raporKloterInput}
                        </span>
                      </div>
                    ) : (
                      filteredKloterOptions.map((kloterName) => (
                        <button
                          key={kloterName}
                          type="button"
                          onClick={() => {
                            setRaporKloterInput(kloterName);
                            setKloterSearchDropdown("");
                            setShowKloterDropdownList(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs hover:bg-purple-50 text-slate-800 font-medium cursor-pointer"
                        >
                          {kloterName}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tahun
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 2026 / 1448"
                    value={raporTahunInput}
                    onChange={(e) => setRaporTahunInput(e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Rating Rata-rata (1–5)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    placeholder="Contoh: 4.5"
                    value={raporRatingInput}
                    onChange={(e) => setRaporRatingInput(e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Maskapai
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Saudia Airlines"
                    value={raporMaskapaiInput}
                    onChange={(e) => setRaporMaskapaiInput(e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Jumlah Jamaah
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={raporJamaahInput}
                    onChange={(e) => setRaporJamaahInput(e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Jumlah Jamaah Pengisi Survei
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={raporPengisiInput}
                    onChange={(e) => setRaporPengisiInput(e.target.value)}
                    className="w-full h-10 border border-slate-300 rounded-xl px-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hal yang Paling Disukai Jamaah
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Penjelasan manasik jelas dan pendampingan ramah"
                  value={raporDisukaiInput}
                  onChange={(e) => setRaporDisukaiInput(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kritik &amp; Saran Jamaah
                </label>
                <textarea
                  rows={2}
                  placeholder="Isi kritik atau saran jika ada"
                  value={raporKritikInput}
                  onChange={(e) => setRaporKritikInput(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-xs focus:outline-none focus:border-[#7a3f7d]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddRaporModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#7a3f7d] hover:bg-[#643267] text-white text-xs font-bold cursor-pointer"
                >
                  Simpan Rapor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}