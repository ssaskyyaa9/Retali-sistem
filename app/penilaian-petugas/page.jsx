"use client";

import { useMemo, useState } from "react";
import Topbar from "@/app/components/Topbar";
import {
  Search,
  Star,
  Users,
  ClipboardCheck,
  FileDown,
  X,
  MessageSquareQuote,
  FileSpreadsheet,
  ChevronRight,
  Award,
  Plane,
  UserCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const ASPEK_PENILAIAN = [
  "Kepuasan keseluruhan",
  "Pelayanan sebelum keberangkatan",
  "Pelayanan Tour Leader",
  "Pelayanan Muthawwif",
  "Fasilitas hotel Madinah",
  "Konsumsi di Madinah",
  "Fasilitas hotel Makkah",
  "Konsumsi di Makkah",
  "Transportasi",
  "Pelayanan keberangkatan dan kepulangan",
];

// Data awal (contoh sebelum dihubungkan ke Supabase / Google Sheets)
const initialDataPenilaian = [
  {
    id: 1,
    nama: "Muchammad Amar Aziim",
    jabatan: "Tour Leader",
    kloter: "380",
    program: "Umrah Ultimo Minimalis",
    periode: "14–22 September 2026",
    jamaah: 40,
    responden: 24,
    nilai: 92,
    muthawwif: "Ustadz Mahatir Muhammad",
    maskapai: "Saudia Airlines",
    aspek: [
      ["Kepuasan keseluruhan", 93],
      ["Pelayanan sebelum keberangkatan", 91],
      ["Pelayanan Tour Leader", 92],
      ["Pelayanan Muthawwif", 99],
      ["Fasilitas hotel Madinah", 90],
      ["Konsumsi di Madinah", 87],
      ["Fasilitas hotel Makkah", 76],
      ["Konsumsi di Makkah", 72],
      ["Transportasi", 88],
      ["Pelayanan keberangkatan dan kepulangan", 92],
    ],
    testimoni: [
      "Tour Leader komunikatif dan membantu jamaah selama perjalanan.",
      "Informasi kegiatan disampaikan dengan jelas.",
      "Pelayanan sudah baik, semoga fasilitas konsumsi dapat ditingkatkan.",
    ],
  },
  {
    id: 2,
    nama: "Ahmad Fauzan",
    jabatan: "Tour Leader",
    kloter: "381",
    program: "Umrah Reguler",
    periode: "2–10 Oktober 2026",
    jamaah: 36,
    responden: 30,
    nilai: 95,
    muthawwif: "Ustadz Abdul Karim",
    maskapai: "Garuda Indonesia",
    aspek: [
      ["Kepuasan keseluruhan", 96],
      ["Pelayanan sebelum keberangkatan", 94],
      ["Pelayanan Tour Leader", 95],
      ["Pelayanan Muthawwif", 97],
      ["Fasilitas hotel Madinah", 94],
      ["Konsumsi di Madinah", 93],
      ["Fasilitas hotel Makkah", 92],
      ["Konsumsi di Makkah", 91],
      ["Transportasi", 96],
      ["Pelayanan keberangkatan dan kepulangan", 97],
    ],
    testimoni: [
      "Pendampingan selama ibadah sangat membantu.",
      "Tour Leader sigap ketika jamaah membutuhkan bantuan.",
    ],
  },
  {
    id: 3,
    nama: "Fajar Maulana",
    jabatan: "Tour Leader",
    kloter: "382",
    program: "Umrah Plus",
    periode: "25 Oktober–4 November 2026",
    jamaah: 32,
    responden: 28,
    nilai: 89,
    muthawwif: "Ustadz Ahmad",
    maskapai: "Lion Air",
    aspek: [
      ["Kepuasan keseluruhan", 90],
      ["Pelayanan sebelum keberangkatan", 88],
      ["Pelayanan Tour Leader", 89],
      ["Pelayanan Muthawwif", 91],
      ["Fasilitas hotel Madinah", 87],
      ["Konsumsi di Madinah", 86],
      ["Fasilitas hotel Makkah", 88],
      ["Konsumsi di Makkah", 85],
      ["Transportasi", 90],
      ["Pelayanan keberangkatan dan kepulangan", 91],
    ],
    testimoni: [
      "Perjalanan berjalan lancar dan petugas cukup responsif.",
      "Jadwal kegiatan sudah tersusun dengan baik.",
    ],
  },
];

function getKategoriConfig(nilai) {
  if (nilai >= 90) {
    return {
      label: "Sangat Baik",
      badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      barClass: "bg-emerald-500",
    };
  }
  if (nilai >= 80) {
    return {
      label: "Baik",
      badgeClass: "bg-sky-50 text-sky-700 ring-sky-600/20",
      barClass: "bg-sky-500",
    };
  }
  if (nilai >= 70) {
    return {
      label: "Cukup",
      badgeClass: "bg-amber-50 text-amber-700 ring-amber-600/20",
      barClass: "bg-amber-500",
    };
  }
  return {
    label: "Perlu Evaluasi",
    badgeClass: "bg-rose-50 text-rose-700 ring-rose-600/20",
    barClass: "bg-rose-500",
  };
}

function buatKesimpulanEvaluasi(item) {
  const kategori = getKategoriConfig(item.nilai).label;
  const aspekTerendah = [...item.aspek].sort((a, b) => a[1] - b[1])[0];
  const catatanPerbaikan =
    aspekTerendah && aspekTerendah[1] < 80
      ? ` Aspek "${aspekTerendah[0]}" (${aspekTerendah[1]}/100) menjadi catatan utama untuk peningkatan pada keberangkatan berikutnya.`
      : " Seluruh aspek pelayanan terjaga konsisten dan dapat dijadikan standar untuk keberangkatan berikutnya.";

  return `Berdasarkan evaluasi dari ${item.responden} jamaah responden pada Kloter ${item.kloter}, kinerja ${item.nama} memperoleh skor akhir ${item.nilai}/100 dengan kategori ${kategori}.${catatanPerbaikan}`;
}

/**
 * TAHAP 1: Logika Perhitungan Kuesioner
 * Rumus: (totalSkor / jumlahJamaahMengisi) * 20
 */
function hitungRekapKuesioner(daftarRespons) {
  const kelompokMap = new Map();

  daftarRespons.forEach((respons) => {
    const kloter = String(respons.kloter || "").trim();
    const nama = String(respons.nama || "").trim();
    if (!kloter || !nama) return;

    // Pastikan tidak mencampur kloter berbeda meskipun Tour Leader sama
    const key = `${kloter}__${nama.toLowerCase()}`;

    if (!kelompokMap.has(key)) {
      kelompokMap.set(key, {
        nama,
        jabatan: respons.jabatan || "Tour Leader",
        kloter,
        program: respons.program || "Belum tersedia",
        periode: respons.periode || "Belum tersedia",
        jamaah: Number(respons.jamaah) || 0,
        muthawwif: respons.muthawwif || "Belum tersedia",
        maskapai: respons.maskapai || "Belum tersedia",
        respondenValid: 0,
        totalSkorPerAspek: Array(ASPEK_PENILAIAN.length).fill(0),
        jumlahPengisiPerAspek: Array(ASPEK_PENILAIAN.length).fill(0),
        testimoni: [],
      });
    }

    const kelompok = kelompokMap.get(key);
    const skorList = Array.isArray(respons.skorAspek) ? respons.skorAspek : [];

    // Validasi: hanya hitung baris yang memiliki minimal satu skor valid (1-5)
    const adaSkorValid = skorList.some((s) => {
      const angka = Number(s);
      return !Number.isNaN(angka) && angka >= 1 && angka <= 5;
    });

    if (!adaSkorValid) return;

    kelompok.respondenValid += 1;

    ASPEK_PENILAIAN.forEach((_, idx) => {
      const nilaiRaw = Number(skorList[idx]);
      if (!Number.isNaN(nilaiRaw) && nilaiRaw >= 1 && nilaiRaw <= 5) {
        kelompok.totalSkorPerAspek[idx] += nilaiRaw;
        kelompok.jumlahPengisiPerAspek[idx] += 1;
      }
    });

    const komentar = String(respons.komentar || "").trim();
    if (komentar) {
      kelompok.testimoni.push(komentar);
    }
  });

  return Array.from(kelompokMap.values()).map((kelompok, index) => {
    // Hitung nilai akhir tiap aspek: (totalSkor / jumlahJamaahMengisi) * 20
    const rincianAspek = ASPEK_PENILAIAN.map((namaAspek, idx) => {
      const totalSkor = kelompok.totalSkorPerAspek[idx];
      const pengisi = kelompok.jumlahPengisiPerAspek[idx];
      const nilaiAkhirAspek =
        pengisi > 0 ? Math.round((totalSkor / pengisi) * 20) : 0;

      return [namaAspek, nilaiAkhirAspek];
    });

    // Rata-rata keseluruhan dari 10 aspek
    const jumlahNilaiAspek = rincianAspek.reduce(
      (acc, [, val]) => acc + val,
      0,
    );
    const nilaiAkhir =
      rincianAspek.length > 0
        ? Math.round(jumlahNilaiAspek / rincianAspek.length)
        : 0;

    return {
      id: index + 1,
      nama: kelompok.nama,
      jabatan: kelompok.jabatan,
      kloter: kelompok.kloter,
      program: kelompok.program,
      periode: kelompok.periode,
      jamaah: Math.max(kelompok.jamaah, kelompok.respondenValid),
      responden: kelompok.respondenValid,
      nilai: nilaiAkhir,
      muthawwif: kelompok.muthawwif,
      maskapai: kelompok.maskapai,
      aspek: rincianAspek,
      testimoni: kelompok.testimoni,
    };
  });
}

// Parser CSV yang aman terhadap koma di dalam tanda kutip
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      cell += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      row.push(cell.trim());
      cell = "";
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }
  return rows;
}

export default function PenilaianPetugasPage() {
  const [dataPenilaian, setDataPenilaian] = useState(initialDataPenilaian);
  const [search, setSearch] = useState("");
  const [filterKloter, setFilterKloter] = useState("semua");
  const [selected, setSelected] = useState(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);

  const daftarKloter = [...new Set(dataPenilaian.map((item) => item.kloter))];

  const filteredData = useMemo(() => {
    return dataPenilaian.filter((item) => {
      const cocokSearch = `${item.nama} ${item.kloter} ${item.program}`
        .toLowerCase()
        .includes(search.toLowerCase());

      const cocokKloter =
        filterKloter === "semua" || item.kloter === filterKloter;

      return cocokSearch && cocokKloter;
    });
  }, [dataPenilaian, search, filterKloter]);

  const totalResponden = dataPenilaian.reduce(
    (total, item) => total + item.responden,
    0,
  );

  const rataRata =
    dataPenilaian.length > 0
      ? Math.round(
          dataPenilaian.reduce((total, item) => total + item.nilai, 0) /
            dataPenilaian.length,
        )
      : 0;

  async function handleHubungkanSheets() {
    setSyncMessage(null);
    const match = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);

    if (!match) {
      setSyncMessage({
        type: "error",
        text: "URL Google Sheets tidak valid. Pastikan format tautan benar.",
      });
      return;
    }

    const spreadsheetId = match[1];
    setIsSyncing(true);

    try {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`;
      const response = await fetch(csvUrl);

      if (!response.ok) {
        throw new Error("Spreadsheet tidak dapat diakses.");
      }

      const rawText = await response.text();
      if (
        rawText.trim().startsWith("<!DOCTYPE html") ||
        rawText.includes("<html")
      ) {
        throw new Error(
          "Spreadsheet bersifat privat. Ubah akses berbagi menjadi 'Siapa saja yang memiliki link' (Viewer).",
        );
      }

      const rows = parseCSV(rawText);
      if (rows.length < 2) {
        throw new Error("Spreadsheet kosong atau belum memiliki baris data.");
      }

      const headers = rows[0].map((h) => h.toLowerCase());
      const dataRows = rows.slice(1);

      // Deteksi kolom identitas (mendukung format dummy maupun format Paket Umrah)
      const idxKloter = headers.findIndex((h) => h.includes("kloter"));
      const idxTL = headers.findIndex(
        (h) =>
          h.includes("tour leader") &&
          !h.includes("pelayanan") &&
          !h.includes("penilaian"),
      );
      const idxPaket = headers.findIndex((h) => h.includes("paket"));

      // Deteksi indeks 10 kolom aspek
      const aspekKeywords = [
        "keseluruhan",
        "sebelum keberangkatan",
        "tour leader",
        "muthawwif",
        "hotel madinah",
        "hotel mekkah",
        "makanan yang di sajikan di hotel madinah",
        "makanan yang di sajikan di hotel mekkah",
        "transportasi",
        "keberangkatan & kepulangan",
      ];

      const aspekColIndices = aspekKeywords.map((kw, i) => {
        // Fallback kata kunci alternatif untuk konsumsi & kepulangan
        const altKeywords = [
          ["keseluruhan"],
          ["sebelum keberangkatan", "manasik"],
          ["pelayanan tour leader", "profesionalisme tour leader"],
          ["pelayanan muthawwif", "profesionalisme muthawwif"],
          ["hotel madinah"],
          ["konsumsi di madinah", "makanan yang di sajikan di hotel madinah"],
          ["hotel makkah", "hotel mekkah"],
          ["konsumsi di makkah", "makanan yang di sajikan di hotel mekkah"],
          ["transportasi"],
          ["keberangkatan dan kepulangan", "keberangkatan & kepulangan"],
        ][i];

        return headers.findIndex((h) =>
          altKeywords.some((alt) => h.includes(alt)),
        );
      });

      const idxKomentar = headers.findIndex(
        (h) =>
          h.includes("saran") || h.includes("komentar") || h.includes("kritik"),
      );

      const responsTerstruktur = dataRows.map((row) => {
        let kloterVal = idxKloter !== -1 ? row[idxKloter] : "";
        let namaTLVal = idxTL !== -1 ? row[idxTL] : "";
        let programVal = "Belum tersedia";

        // Jika menggunakan kolom gabungan 'Paket Umrah' (contoh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)")
        if ((!kloterVal || !namaTLVal) && idxPaket !== -1 && row[idxPaket]) {
          const paketRaw = row[idxPaket];
          const kurungMatch = paketRaw.match(/\(([^)]+)\)/);
          if (!namaTLVal) {
            namaTLVal = kurungMatch ? kurungMatch[1].trim() : "Tim Petugas";
          }
          if (!kloterVal) {
            kloterVal = paketRaw.replace(/\([^)]+\)/g, "").trim();
          }
          programVal = paketRaw.replace(/\([^)]+\)/g, "").trim();
        }

        const skorAspek = aspekColIndices.map((colIdx) =>
          colIdx !== -1 ? row[colIdx] : null,
        );

        return {
          kloter: kloterVal,
          nama: namaTLVal,
          program: programVal,
          skorAspek,
          komentar: idxKomentar !== -1 ? row[idxKomentar] : "",
        };
      });

      const hasilOlahan = hitungRekapKuesioner(responsTerstruktur);

      if (hasilOlahan.length === 0) {
        throw new Error(
          "Format kolom spreadsheet tidak sesuai atau tidak ditemukan respons valid.",
        );
      }

      setDataPenilaian(hasilOlahan);
      setFilterKloter("semua");
      setSyncMessage({
        type: "success",
        text: `Berhasil mengolah ${hasilOlahan.length} kelompok evaluasi dari Google Sheets.`,
      });
    } catch (error) {
      setSyncMessage({
        type: "error",
        text: error.message || "Gagal memproses data Google Sheets.",
      });
    } finally {
      setIsSyncing(false);
    }
  }

  function cetakPDF() {
    window.print();
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800">
      <div className="screen-only">
        <Topbar
          title="Penilaian Petugas"
          breadcrumbs={["Dashboard", "Petugas", "Penilaian Petugas"]}
        />
      </div>

      <main className="mx-auto max-w-7xl space-y-6 p-5 md:p-8">
        {/* HEADER */}
        <section className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#fdf8ed] px-3 py-1 text-xs font-semibold tracking-wider text-[#a77e2b] ring-1 ring-inset ring-[#b58b32]/20">
              <Award size={14} />
              EVALUASI PERJALANAN
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#17243a] md:text-3xl">
              Penilaian Petugas
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Rekapitulasi performa Tour Leader berdasarkan survei kepuasan
              jamaah per kloter.
            </p>
          </div>
        </section>

        {/* STATISTIK KPI */}
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={<ClipboardCheck size={22} />}
            label="Total Laporan Kloter"
            value={dataPenilaian.length}
            subtext="Kloter terevaluasi"
          />
          <StatCard
            icon={<Users size={22} />}
            label="Total Responden"
            value={totalResponden}
            subtext="Partisipasi survei jamaah"
          />
          <StatCard
            icon={<Star size={22} />}
            label="Rata-rata Skor"
            value={`${rataRata}`}
            unit="/100"
            subtext={getKategoriConfig(rataRata).label}
            highlight
          />
        </section>

        {/* SUMBER DATA GOOGLE SHEETS (COMPACT CARD) */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-600/15">
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-[#17243a]">
                  Integrasi Google Sheets
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tautkan URL Google Sheets respons kuesioner untuk sinkronisasi
                  otomatis.
                </p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-2.5 sm:flex-row lg:w-auto lg:min-w-[460px]">
              <input
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-[#b58b32] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#b58b32]/15"
              />
              <button
                onClick={handleHubungkanSheets}
                disabled={!sheetUrl.trim() || isSyncing}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#17243a] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#223452] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isSyncing && <Loader2 size={15} className="animate-spin" />}
                {isSyncing ? "Memproses..." : "Hubungkan"}
              </button>
            </div>
          </div>

          {syncMessage && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
                syncMessage.type === "success"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                  : "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20"
              }`}
            >
              {syncMessage.type === "success" ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : (
                <AlertCircle size={15} className="shrink-0" />
              )}
              <span>{syncMessage.text}</span>
            </div>
          )}
        </section>

        {/* TABEL & FILTER TERINTEGRASI */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {/* Toolbar Filter */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/40 p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="relative max-w-md flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama petugas, kloter, atau program..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm transition-colors placeholder:text-slate-400 focus:border-[#b58b32] focus:outline-none focus:ring-2 focus:ring-[#b58b32]/15"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">
                Filter:
              </span>
              <select
                value={filterKloter}
                onChange={(e) => setFilterKloter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors focus:border-[#b58b32] focus:outline-none focus:ring-2 focus:ring-[#b58b32]/15"
              >
                <option value="semua">Semua Kloter</option>
                {daftarKloter.map((kloter) => (
                  <option key={kloter} value={kloter}>
                    Kloter {kloter}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabel Data */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Petugas</th>
                  <th className="px-4 py-3.5">Kloter & Program</th>
                  <th className="px-4 py-3.5">Periode</th>
                  <th className="px-4 py-3.5">Partisipasi</th>
                  <th className="px-4 py-3.5">Skor Akhir</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredData.map((item) => {
                  const status = getKategoriConfig(item.nilai);
                  const persentaseResponden =
                    item.jamaah > 0
                      ? Math.min(
                          100,
                          Math.round((item.responden / item.jamaah) * 100),
                        )
                      : 0;

                  return (
                    <tr
                      key={item.id}
                      className="group transition-colors hover:bg-[#fdfbf7]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17243a] text-xs font-bold text-[#e6c67c]">
                            {item.nama
                              .split(" ")
                              .slice(0, 2)
                              .map((n) => n[0])
                              .join("")}
                          </div>
                          <div>
                            <p className="font-semibold text-[#17243a]">
                              {item.nama}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.jabatan}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          Kloter {item.kloter}
                        </span>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.program}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-xs text-slate-600">
                        {item.periode}
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-xs font-medium text-slate-700">
                          {item.responden}{" "}
                          <span className="text-slate-400">
                            / {item.jamaah} jamaah
                          </span>
                        </p>
                        <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#b58b32]"
                            style={{ width: `${persentaseResponden}%` }}
                          />
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="text-base font-bold text-[#17243a]">
                            {item.nilai}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${status.badgeClass}`}
                          >
                            {status.label}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelected(item)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#17243a] shadow-2xs transition-all hover:border-[#b58b32] hover:bg-[#fdf8ed] hover:text-[#967022]"
                        >
                          Detail
                          <ChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredData.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-slate-400"
                    >
                      Data penilaian tidak ditemukan untuk kata kunci tersebut.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* MODAL LAPORAN */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-xs md:p-8">
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/5">
            {/* Modal Topbar */}
            <div className="screen-only sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b58b32]" />
                <h2 className="text-sm font-bold text-[#17243a]">
                  Laporan Evaluasi · Kloter {selected.kloter}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={cetakPDF}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#17243a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#243757]"
                >
                  <FileDown size={15} />
                  Cetak PDF
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Tutup modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Konten Laporan */}
            <article className="report-content p-6 md:p-10">
              {/* Kop Surat / Header Laporan */}
              <div className="flex flex-col justify-between gap-4 border-b-2 border-[#b58b32] pb-6 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-[#b58b32]">
                    RETALI TOUR LEADER
                  </p>
                  <h1 className="mt-1.5 text-2xl font-bold text-[#17243a]">
                    Journey Performance Report
                  </h1>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Laporan Penilaian Petugas dan Pengalaman Jamaah
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="inline-block rounded-lg bg-[#fdf8ed] px-3 py-1 text-xs font-semibold text-[#a77e2b] ring-1 ring-inset ring-[#b58b32]/25">
                    Kloter {selected.kloter}
                  </span>
                </div>
              </div>

              {/* Hero Card Profil & Skor */}
              <div className="mt-6 flex flex-col justify-between gap-6 rounded-2xl bg-gradient-to-br from-[#17243a] to-[#233554] p-6 text-white sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-[#e6c67c]">
                    Tour Leader Bertugas
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight">
                    {selected.nama}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-300">
                    {selected.program} · {selected.periode}
                  </p>
                </div>

                <div className="flex items-center gap-4 rounded-xl bg-white/10 px-5 py-3.5 backdrop-blur-xs sm:text-right">
                  <div>
                    <div className="flex items-baseline gap-1 sm:justify-end">
                      <span className="text-4xl font-extrabold text-[#f2d388]">
                        {selected.nilai}
                      </span>
                      <span className="text-xs text-slate-300">/100</span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-emerald-300">
                      {getKategoriConfig(selected.nilai).label}
                    </p>
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Info
                  icon={<Users size={14} />}
                  label="Total Jamaah"
                  value={`${selected.jamaah} Orang`}
                />
                <Info
                  icon={<ClipboardCheck size={14} />}
                  label="Responden"
                  value={`${selected.responden} Jamaah`}
                />
                <Info
                  icon={<UserCheck size={14} />}
                  label="Muthawwif"
                  value={selected.muthawwif}
                />
                <Info
                  icon={<Plane size={14} />}
                  label="Maskapai"
                  value={selected.maskapai}
                />
              </div>

              {/* Tabel Rincian Aspek dengan Visual Progress Bar */}
              <div className="mt-8">
                <h3 className="text-base font-bold text-[#17243a]">
                  Rincian Skor Per Aspek
                </h3>
                <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Aspek Penilaian</th>
                        <th className="hidden px-4 py-3 text-left sm:table-cell">
                          Indikator
                        </th>
                        <th className="px-4 py-3 text-right">Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selected.aspek.map(([aspek, nilai]) => {
                        const aspekConfig = getKategoriConfig(nilai);
                        return (
                          <tr key={aspek} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-medium text-slate-700">
                              {aspek}
                            </td>
                            <td className="hidden w-48 px-4 py-3 sm:table-cell">
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${aspekConfig.barClass}`}
                                  style={{ width: `${nilai}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-[#17243a]">
                              {nilai}
                              <span className="font-normal text-slate-400">
                                /100
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Testimoni Jamaah */}
              <div className="mt-8">
                <h3 className="flex items-center gap-2 text-base font-bold text-[#17243a]">
                  <MessageSquareQuote size={18} className="text-[#b58b32]" />
                  Catatan & Testimoni Jamaah
                </h3>

                {selected.testimoni.length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {selected.testimoni.map((testimoni, index) => (
                      <blockquote
                        key={index}
                        className="rounded-xl border border-[#b58b32]/20 bg-[#fdfbf6] p-4 text-sm leading-relaxed italic text-slate-600"
                      >
                        "{testimoni}"
                      </blockquote>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-sm text-slate-400">
                    Belum ada testimoni tertulis dari jamaah untuk kloter ini.
                  </p>
                )}
              </div>

              {/* Kesimpulan & Tanda Tangan */}
              <div className="mt-8 flex flex-col justify-between gap-6 border-t border-slate-200 pt-6 sm:flex-row">
                <div className="max-w-xl">
                  <p className="text-sm font-bold text-[#17243a]">
                    Kesimpulan Evaluasi
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {buatKesimpulanEvaluasi(selected)}
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-xs text-slate-400">Mengetahui,</p>
                  <p className="mt-12 text-sm font-bold text-[#17243a]">
                    Administrator Operasional
                  </p>
                </div>
              </div>

              <p className="mt-8 text-center text-[11px] text-slate-400">
                Dokumen dicetak dari sistem internal RETALI Sistem.
              </p>
            </article>
          </div>
        </div>
      )}

      {/* PRINT STYLES */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          .report-content,
          .report-content * {
            visibility: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .report-content {
            position: absolute;
            inset: 0;
            width: 100%;
            padding: 10mm !important;
          }

          .screen-only {
            display: none !important;
          }

          @page {
            size: A4;
            margin: 8mm;
          }
        }
      `}</style>
    </div>
  );
}

function StatCard({ icon, label, value, unit, subtext, highlight = false }) {
  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border p-5 transition-all ${
        highlight
          ? "border-[#b58b32]/30 bg-gradient-to-br from-white to-[#fdf9f0] shadow-xs"
          : "border-slate-200/80 bg-white shadow-xs"
      }`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
          highlight
            ? "bg-[#17243a] text-[#e6c67c]"
            : "bg-[#fdf8ed] text-[#a77e2b]"
        }`}
      >
        {icon}
      </div>
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <div className="mt-0.5 flex items-baseline gap-1">
          <p className="text-2xl font-bold tracking-tight text-[#17243a]">
            {value}
          </p>
          {unit && (
            <span className="text-xs font-medium text-slate-400">{unit}</span>
          )}
        </div>
        {subtext && (
          <p className="mt-0.5 text-[11px] font-medium text-slate-400">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );
}

function Info({ icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
      <div className="flex items-center gap-1.5 text-slate-400">
        {icon}
        <p className="text-[10px] font-semibold uppercase tracking-wider">
          {label}
        </p>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-[#17243a]">{value}</p>
    </div>
  );
}
