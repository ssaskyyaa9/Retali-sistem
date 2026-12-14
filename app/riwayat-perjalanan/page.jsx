"use client";

import React, { useEffect, useMemo, useState } from "react";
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
} from "react-icons/tb";

const FORM_LINK_CONTOH = "https://forms.gle/5za5zDziAxoZBv6V8";
const SUPABASE_TABLE = "tour_leader_surveys_1447";

const toNumber = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val === "string") {
    const match = val.replace(",", ".").match(/(\d+(\.\d+)?)/);
    if (!match) return 0;
    const cleaned = Number(match[1]);
    return Number.isFinite(cleaned) ? cleaned : 0;
  }
  return 0;
};

const extractPetugasDariPaket = (paket) => {
  if (!paket || typeof paket !== "string") return "";
  const match = paket.match(/\(([^)]+)\)\s*$/);
  return match ? match[1].trim() : "";
};

const pickField = (raw, answers, keys, fallback = "") => {
  for (const key of keys) {
    if (
      raw &&
      Object.prototype.hasOwnProperty.call(raw, key) &&
      raw[key] !== undefined &&
      raw[key] !== null &&
      String(raw[key]).trim() !== ""
    ) {
      return raw[key];
    }
  }
  if (answers && typeof answers === "object") {
    for (const key of keys) {
      if (
        Object.prototype.hasOwnProperty.call(answers, key) &&
        answers[key] !== undefined &&
        answers[key] !== null &&
        String(answers[key]).trim() !== ""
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

  const namaJamaah = pickField(raw, answers, [
    "nama_jamaah",
    "Nama Jamaah",
  ]);
  const paketUmrah = pickField(raw, answers, [
    "paket_umroh",
    "Paket Umrah",
    "Paket Umrah ",
  ]);
  const usia = pickField(raw, answers, ["usia", "Usia"]);
  const jenisKelamin = pickField(raw, answers, [
    "jenis_kelamin",
    "Jenis Kelamin",
  ]);
  const petugas =
    pickField(raw, answers, [
      "petugas",
      "Petugas",
      "tour_leader",
      "muthawif",
      "muthawwif",
    ]) || extractPetugasDariPaket(paketUmrah);
  const seasonLabel = pickField(raw, answers, ["season_label"], "1447 H");
  const responseTimestamp = pickField(raw, answers, [
    "created_at",
    "response_timestamp",
    "tanggal_isi",
    "Timestamp",
  ]);

  const skorKeseluruhan = pickField(
    raw,
    answers,
    [
      "q1_kepuasan",
      "skor_keseluruhan",
      "1. Bagaimana kepuasan Anda terhadap pelayanan Umrah secara keseluruhan?",
    ],
    0
  );
  const skorManasik = pickField(
    raw,
    answers,
    [
      "q2_manasik",
      "skor_manasik",
      "2. Pelaksanaan manasik sebelum keberangkatan",
    ],
    0
  );
  const skorTl = pickField(
    raw,
    answers,
    [
      "q3_tour_leader",
      "skor_tl",
      "3. Bagaimana penilaian Anda terhadap Pelayanan dan profesionalisme Tour Leader kami?",
    ],
    0
  );
  const catatanTl = pickField(raw, answers, [
    "q3_2_kelebihan_kekurangan_tl",
    "catatan_tl",
    "3.2 Apa Kelebihan dan Kekurangan Tour Leader Kami ?",
  ]);
  const skorMuthawif = pickField(
    raw,
    answers,
    [
      "q4_muthawwif",
      "q4_muthawif",
      "skor_muthawif",
      "4. Bagaimana penilaian Anda terhadap Pelayanan dan profesionalisme Muthawwif?",
    ],
    0
  );
  const catatanMuthawif = pickField(raw, answers, [
    "q4_2_kelebihan_kekurangan_muthawwif",
    "q4_2_kelebihan_kekurangan_muthawif",
    "catatan_muthawif",
    "4.2 Apa Kelebihan dan Kekurangan Muthawwif Kami ?",
  ]);
  const skorHotelMadinah = pickField(
    raw,
    answers,
    [
      "q5_hotel_madinah",
      "skor_hotel_madinah",
      "5. Bagaimana penilaian Anda terhadap kebersihan dan fasilitas hotel Madinah ?",
    ],
    0
  );
  const skorHotelMekkah = pickField(
    raw,
    answers,
    [
      "q6_hotel_mekkah",
      "skor_hotel_mekkah",
      "6. Bagaimana penilaian Anda terhadap kebersihan dan fasilitas hotel Mekkah?",
    ],
    0
  );
  const skorMakanMadinah = pickField(
    raw,
    answers,
    [
      "q7_makan_madinah",
      "q7_makanan_madinah",
      "skor_makan_madinah",
      "7. Bagaimana penilaian Anda terhadap Makanan yang di sajikan di Hotel Madinah ?",
    ],
    0
  );
  const skorMakanMekkah = pickField(
    raw,
    answers,
    [
      "q8_makan_mekkah",
      "q8_makanan_mekkah",
      "skor_makan_mekkah",
      "8. Bagaimana penilaian Anda terhadap Makanan yang di sajikan di Hotel Mekkah ?",
    ],
    0
  );
  const skorTransportasi = pickField(
    raw,
    answers,
    [
      "q9_transportasi",
      "q9_transportasi_mobilisasi",
      "skor_transportasi",
      "9. Transportasi & mobilisasi (Pesawat, bus, jadwal tepat waktu)",
    ],
    0
  );
  const skorKeberangkatan = pickField(
    raw,
    answers,
    [
      "q10_keberangkatan",
      "q10_keberangkatan_kepulangan",
      "skor_keberangkatan",
      "10. Proses keberangkatan & kepulangan",
    ],
    0
  );

  const sesuaiEkspektasi = pickField(raw, answers, [
    "q11_sesuai_ekspektasi",
    "sesuai_ekspektasi",
    "11. Apakah perjalanan umrah ini sesuai dengan ekspektasi Anda?",
  ]);
  const rekomendasi = pickField(raw, answers, [
    "q12_rekomendasi",
    "rekomendasi",
    "12,  Apakah Anda bersedia merekomendasikan travel ini kepada orang lain?",
  ]);
  const ikutKembali = pickField(raw, answers, [
    "q13_ikut_kembali",
    "ikut_kembali",
    "13. Apakah Anda bersedia ikut kembali bersama travel ini jika berumrah/haji lagi?",
  ]);
  const ibadahTerbimbing = pickField(raw, answers, [
    "ibadah_terbimbing",
    "q14_ibadah_terbimbing",
    "1. Apakah Anda merasa ibadah umrah terbimbing dengan baik?",
  ]);
  const pengalamanSpiritual = pickField(raw, answers, [
    "pengalaman_spiritual",
    "q15_pengalaman_spiritual",
    "2. Adakah pengalaman spiritual yang paling berkesan selama perjalanan ini?",
  ]);
  const ilmuBaru = pickField(raw, answers, [
    "ilmu_baru",
    "q16_ilmu_baru",
    "3. Apa pelajaran atau ilmu baru yang Anda dapat selama perjalanan umrah ini?",
  ]);
  const halDisukai = pickField(raw, answers, [
    "hal_disukai",
    "q17_hal_disukai",
    "1. Apa hal yang paling Anda sukai dari perjalanan ini?",
  ]);
  const perluDiperbaiki = pickField(raw, answers, [
    "perlu_diperbaiki",
    "q18_perlu_diperbaiki",
    "2. Apa hal yang menurut Anda perlu diperbaiki atau ditingkatkan?",
  ]);
  const saranTravel = pickField(raw, answers, [
    "saran_travel",
    "q19_saran_travel",
    "saran_tambahan",
    "3. Saran tambahan untuk Travel?",
  ]);

  return {
    id: raw?.id ?? `${idx + 1}`,
    nama_jamaah: namaJamaah,
    paket_umroh: paketUmrah,
    usia,
    jenis_kelamin: jenisKelamin,
    petugas,
    season_label: seasonLabel,
    response_timestamp: responseTimestamp,
    tanggal_isi: responseTimestamp,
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
    sesuai_ekspektasi: sesuaiEkspektasi,
    rekomendasi,
    ikut_kembali: ikutKembali,
    ibadah_terbimbing: ibadahTerbimbing,
    pengalaman_spiritual: pengalamanSpiritual,
    ilmu_baru: ilmuBaru,
    hal_disukai: halDisukai,
    perlu_diperbaiki: perluDiperbaiki,
    saran_travel: saranTravel,
  };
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

export default function RiwayatPerjalananPage() {
  const [dataList, setDataList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [selectedPaket, setSelectedPaket] = useState("ALL");
  const [selectedPetugas, setSelectedPetugas] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    async function fetchRiwayat() {
      setLoading(true);
      setFetchError("");
      try {
        let { data, error } = await supabase
          .from(SUPABASE_TABLE)
          .select("*")
          .order("created_at", { ascending: false })
          .limit(1000);

        if (error) {
          const fallback = await supabase
            .from(SUPABASE_TABLE)
            .select("*")
            .limit(1000);
          data = fallback.data;
          error = fallback.error;
        }

        if (error) {
          console.error("Error mengambil data dari Supabase:", error);
          setFetchError(error.message || "Gagal mengambil data dari Supabase.");
          setDataList([]);
        } else if (Array.isArray(data)) {
          setDataList(data.map((row, idx) => normalizeRow(row, idx)));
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

    fetchRiwayat();
  }, []);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const bodyEl = document.body;

    const prevHtmlOverflowX = htmlEl.style.overflowX;
    const prevBodyOverflowX = bodyEl.style.overflowX;
    const prevHtmlScrollbarWidth = htmlEl.style.scrollbarWidth;
    const prevBodyScrollbarWidth = bodyEl.style.scrollbarWidth;

    htmlEl.style.overflowX = "hidden";
    bodyEl.style.overflowX = "hidden";
    htmlEl.style.scrollbarWidth = "none";
    bodyEl.style.scrollbarWidth = "none";

    const styleTag = document.createElement("style");
    styleTag.setAttribute("data-hide-page-scrollbar", "true");
    styleTag.textContent = `
      html::-webkit-scrollbar,
      body::-webkit-scrollbar,
      *::-webkit-scrollbar {
        display: none;
        width: 0;
        height: 0;
      }
      html, body, * {
        -ms-overflow-style: none;
        scrollbar-width: none;
      }
    `;
    document.head.appendChild(styleTag);

    return () => {
      htmlEl.style.overflowX = prevHtmlOverflowX;
      bodyEl.style.overflowX = prevBodyOverflowX;
      htmlEl.style.scrollbarWidth = prevHtmlScrollbarWidth;
      bodyEl.style.scrollbarWidth = prevBodyScrollbarWidth;
      styleTag.remove();
    };
  }, []);

  const paketOptions = useMemo(() => {
    const unique = Array.from(
      new Set(dataList.map((d) => d.paket_umroh).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [dataList]);

  const petugasOptions = useMemo(() => {
    const sumber =
      selectedPaket === "ALL"
        ? dataList
        : dataList.filter((d) => d.paket_umroh === selectedPaket);
    const unique = Array.from(
      new Set(sumber.map((d) => d.petugas).filter(Boolean))
    );
    return ["ALL", ...unique];
  }, [dataList, selectedPaket]);

  useEffect(() => {
    if (selectedPetugas !== "ALL" && !petugasOptions.includes(selectedPetugas)) {
      setSelectedPetugas("ALL");
    }
  }, [petugasOptions, selectedPetugas]);

  const filteredData = useMemo(() => {
    return dataList.filter((item) => {
      const matchPaket =
        selectedPaket === "ALL" || item.paket_umroh === selectedPaket;
      const matchPetugas =
        selectedPetugas === "ALL" || item.petugas === selectedPetugas;
      const q = searchQuery.trim().toLowerCase();
      const ringkasanTeks = [
        item.nama_jamaah,
        item.paket_umroh,
        item.usia,
        item.jenis_kelamin,
        item.petugas,
        item.season_label,
        item.hal_disukai,
        item.perlu_diperbaiki,
        item.saran_travel,
        item.pengalaman_spiritual,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchSearch = !q || ringkasanTeks.includes(q);
      return matchPaket && matchPetugas && matchSearch;
    });
  }, [dataList, selectedPaket, selectedPetugas, searchQuery]);

  const stats = useMemo(() => {
    const totalResponden = filteredData.length;
    const totalSaran = filteredData.filter((d) => {
      const s = (d.saran_travel || "").trim().toLowerCase();
      return Boolean(s && s !== "-" && s !== "tidak ada");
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
    setSelectedPaket("ALL");
    setSelectedPetugas("ALL");
    setSearchQuery("");
  };

  return (
    <div className="w-full bg-[#f1f5f9] min-h-screen overflow-hidden flex flex-col text-[#263754]">
      <Topbar
        title="Riwayat Perjalanan"
        breadcrumbs={["Dashboard", "Riwayat Perjalanan"]}
      />

      <div className="flex-1 p-5 md:p-6 w-full max-w-7xl mx-auto">
        <div className="bg-gradient-to-r from-[#1e293b] via-[#263754] to-[#1e293b] text-white p-5 sm:p-6 rounded-2xl shadow-md border-b-4 border-amber-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center text-amber-300 shrink-0">
              <TbRoute className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                Riwayat Perjalanan
              </h1>
              <p className="text-xs text-slate-200/85 truncate mt-0.5">
                Rekap Kuesioner Umrah Retali Season 1447 H (H-1 Kepulangan)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyFormLink}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1e293b] font-bold text-xs sm:text-sm shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200/90 border-l-4 border-l-[#263754] flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#263754] text-white flex items-center justify-center shrink-0">
              <TbUsers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                Jumlah Jemaah Mengisi
              </p>
              <p className="text-xl font-bold text-[#263754]">
                {stats.totalResponden}
              </p>
            </div>
          </div>

          <div className="bg-amber-50/75 rounded-xl p-4 shadow-xs border border-amber-300/80 border-l-4 border-l-amber-400 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-400 text-[#1e293b] flex items-center justify-center shrink-0">
              <TbStar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-amber-900/75 font-medium">
                Rata-rata Nilai Perjalanan
              </p>
              <p className="text-xl font-bold text-[#263754]">
                {stats.avgSkor} / 5.0
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-xs border border-slate-200/90 border-l-4 border-l-[#263754] flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#263754] text-amber-300 flex items-center justify-center shrink-0">
              <TbMessageDots className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">
                Saran Tambahan Masuk
              </p>
              <p className="text-xl font-bold text-[#263754]">
                {stats.totalSaran}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 mb-7">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 flex-1 min-w-0">
            <div className="relative flex-1 max-w-sm">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#263754]/55">
                <TbSearch className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Cari nama jamaah, kloter, atau saran..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 border border-slate-300/90 rounded-lg pl-10 pr-3.5 py-3 text-xs text-[#263754] bg-white focus:outline-none focus:border-[#263754] transition-colors shadow-2xs"
              />
            </div>

            <select
              value={selectedPaket}
              onChange={(e) => setSelectedPaket(e.target.value)}
              aria-label="Filter per kloter"
              className="h-11 border border-slate-300/90 rounded-lg px-3.5 py-3 text-xs font-semibold text-[#263754] bg-white focus:outline-none focus:border-[#263754] transition-colors cursor-pointer shadow-2xs"
            >
              {paketOptions.map((pkt) => (
                <option key={pkt} value={pkt}>
                  {pkt === "ALL" ? "Semua Kloter" : pkt}
                </option>
              ))}
            </select>

            <select
              value={selectedPetugas}
              onChange={(e) => setSelectedPetugas(e.target.value)}
              aria-label="Filter per petugas"
              className="h-11 border border-slate-300/90 rounded-lg px-3.5 py-3 text-xs font-semibold text-[#263754] bg-white focus:outline-none focus:border-[#263754] transition-colors cursor-pointer shadow-2xs"
            >
              {petugasOptions.map((ptg) => (
                <option key={ptg} value={ptg}>
                  {ptg === "ALL" ? "Semua Petugas" : ptg}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="h-11 bg-[#263754] hover:bg-[#1e293b] text-amber-300 px-5 py-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap self-start lg:self-auto cursor-pointer shadow-2xs"
          >
            <TbRefresh className="w-4 h-4" /> Reset
          </button>
        </div>

        {fetchError && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {fetchError}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
          <div className="w-full overflow-hidden">
            <table className="w-full table-fixed text-left border-collapse">
              <thead>
                <tr className="bg-[#263754] text-white text-[11px] uppercase tracking-wider font-bold">
                  <th className="px-3.5 py-3.5 w-11">No</th>
                  <th className="px-3.5 py-3.5 w-[16%]">Nama Jamaah</th>
                  <th className="px-3.5 py-3.5 w-[17%]">Kloter</th>
                  <th className="px-3.5 py-3.5 w-[9%]">Usia</th>
                  <th className="px-3.5 py-3.5 w-[10%]">Jenis Kelamin</th>
                  <th className="px-3.5 py-3.5 w-20 text-amber-300">
                    Rata-rata
                  </th>
                  <th className="px-3.5 py-3.5 w-[15%]">Petugas</th>
                  <th className="px-3.5 py-3.5">Saran Tambahan</th>
                  <th className="px-3.5 py-3.5 w-14 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-xs sm:text-sm text-[#263754]">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center">
                      <div className="inline-flex items-center gap-2 text-[#263754]/70 text-xs">
                        <TbLoader2 className="w-5 h-5 animate-spin text-[#263754]" />
                        <span>Memuat data dari Supabase...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-5 py-10 text-center text-[#263754]/60 text-xs sm:text-sm"
                    >
                      Tidak ada data di tabel {SUPABASE_TABLE} yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((row, index) => {
                    const avg = getRataRataItem(row).toFixed(1);
                    return (
                      <tr
                        key={row.id || index}
                        className="odd:bg-white even:bg-slate-50/60 hover:bg-amber-50/70 transition-colors"
                      >
                        <td className="px-3.5 py-3.5 text-[#263754]/60 font-medium">
                          {index + 1}
                        </td>
                        <td className="px-3.5 py-3.5 font-bold text-[#263754] truncate">
                          {row.nama_jamaah || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-[#263754]/90 truncate">
                          {row.paket_umroh || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-[#263754]/80 text-xs truncate">
                          {row.usia || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-[#263754]/80 text-xs truncate">
                          {row.jenis_kelamin || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 truncate">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400/25 text-[#1e293b] border border-amber-400">
                            ★ {avg}
                          </span>
                        </td>
                        <td className="px-3.5 py-3.5 text-[#263754]/85 text-xs truncate">
                          {row.petugas || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-[#263754]/85 truncate">
                          {row.saran_travel || "-"}
                        </td>
                        <td className="px-3.5 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedDetail(row)}
                            aria-label={`Lihat aksi detail ${row.nama_jamaah}`}
                            title="Lihat Detail"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#263754] hover:bg-amber-400 text-white hover:text-[#1e293b] transition-colors cursor-pointer"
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
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 max-h-[88vh] flex flex-col text-[#263754]">
            <div className="bg-gradient-to-r from-[#1e293b] to-[#263754] px-6 py-4 text-white border-b-4 border-amber-400 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {selectedDetail.nama_jamaah || "-"}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {selectedDetail.paket_umroh || "-"}
                  {selectedDetail.season_label
                    ? ` • Season ${selectedDetail.season_label}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="text-slate-300 hover:text-amber-300 p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
                <div className="sm:col-span-3 bg-white border border-slate-200/80 rounded-lg p-2.5">
                  <p className="text-[11px] text-[#263754]/65 font-medium">
                    Usia
                  </p>
                  <p className="font-bold text-[#263754] mt-1">
                    {selectedDetail.usia || "-"}
                  </p>
                </div>
                <div className="sm:col-span-3 bg-white border border-slate-200/80 rounded-lg p-2.5">
                  <p className="text-[11px] text-[#263754]/65 font-medium">
                    Jenis Kelamin
                  </p>
                  <p className="font-bold text-[#263754] mt-1">
                    {selectedDetail.jenis_kelamin || "-"}
                  </p>
                </div>
                <div className="sm:col-span-6 bg-white border border-slate-200/80 rounded-lg p-2.5">
                  <p className="text-[11px] text-[#263754]/65 font-medium">
                    Petugas
                  </p>
                  <p className="font-bold text-[#263754] mt-1 leading-snug">
                    {selectedDetail.petugas || "-"}
                  </p>
                </div>
              </div>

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
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="bg-[#263754] text-white border border-[#1e293b] rounded-xl p-3 shadow-2xs"
                  >
                    <p className="text-[11px] text-slate-200 truncate">
                      {label}
                    </p>
                    <p className="font-bold text-amber-300 mt-1">
                      ★ {val ?? 0}/5
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  ["11. Sesuai ekspektasi", selectedDetail.sesuai_ekspektasi],
                  ["12. Rekomendasi travel", selectedDetail.rekomendasi],
                  ["13. Ikut kembali", selectedDetail.ikut_kembali],
                  ["Ibadah terbimbing", selectedDetail.ibadah_terbimbing],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="bg-amber-50/90 border border-amber-300/90 rounded-xl p-3"
                  >
                    <p className="text-[11px] text-[#263754]/75 font-medium">
                      {label}
                    </p>
                    <p className="font-bold text-[#263754] mt-1">{val || "-"}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    3.2 Kelebihan & Kekurangan Tour Leader
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.catatan_tl || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    4.2 Kelebihan & Kekurangan Muthawwif
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.catatan_muthawif || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    Pengalaman Spiritual Berkesan
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.pengalaman_spiritual || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    Pelajaran / Ilmu Baru
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.ilmu_baru || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    Hal yang Paling Disukai
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.hal_disukai || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    Hal yang Perlu Diperbaiki / Ditingkatkan
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.perlu_diperbaiki || "-"}
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <p className="text-[#263754]/70 font-bold">
                    Saran Tambahan untuk Travel
                  </p>
                  <p className="text-[#263754] mt-1">
                    {selectedDetail.saran_travel || "-"}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1e293b] text-xs font-bold transition-colors cursor-pointer"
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