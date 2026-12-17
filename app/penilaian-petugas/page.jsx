"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import Topbar from "@/app/components/Topbar";
import {
  Search,
  Star,
  Users,
  ClipboardCheck,
  FileDown,
  X,
  MessageSquareQuote,
  ChevronRight,
  Award,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Plane,
  UserCheck,
  RotateCcw,
} from "lucide-react";

const SURVEY_TABLE = "tour_leader_surveys_1447";

const ASPEK_PENILAIAN = [
  "Kepuasan Penilaian Keseluruhan",
  "Pelayanan Persiapan sebelum keberangkatan",
  "Pelayanan dan Kinerja Tour Leader",
  "Pelayanan dan Kinerja Muthawwif",
  "Kebersihan dan Fasilitas Hotel Madinah",
  "Makanan di Hotel Madinah",
  "Kebersihan dan Fasilitas Hotel Mekkah",
  "Makanan di Hotel Mekkah",
  "Transportasi",
  "Pelayanan Proses Keberangkatan dan Kepulangan",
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
      ? ` Aspek "${aspekTerendah[0]}" (${aspekTerendah[1]}%) menjadi catatan utama untuk peningkatan pada keberangkatan berikutnya.`
      : " Seluruh aspek pelayanan terjaga konsisten dan dapat dijadikan standar untuk keberangkatan berikutnya.";

  return `Berdasarkan evaluasi dari ${item.responden} jamaah responden pada ${item.kloter}, kinerja ${item.nama} memperoleh skor akhir ${item.nilai}% dengan kategori ${kategori}.${catatanPerbaikan}`;
}

const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  String(value).trim() === "" ||
  String(value).trim() === "-" ||
  String(value).trim().toLowerCase() === "null";

const ambilField = (raw, answers, keys, fallback = "") => {
  for (const key of keys) {
    if (!isEmpty(raw?.[key])) return raw[key];
  }

  for (const key of keys) {
    if (!isEmpty(answers?.[key])) return answers[key];
  }

  return fallback;
};

const angkaSkor = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value !== "string") return 0;

  const match = value
    .trim()
    .replace(",", ".")
    .match(/^(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : 0;
};

/**
 * Mengekstrak nama petugas & muthawwif (jika tertulis di dalam tanda kurung paket_umrah),
 * contoh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)"
 */
function ekstrakPetugasDariPaket(paket) {
  const match = String(paket || "").match(/\(([^)]+)\)\s*$/);
  if (!match) return { tourLeader: "", muthawwif: "" };

  const bagianNama = match[1]
    .split(/\s*(?:&|,|dan|\+)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    tourLeader: bagianNama[0] || "",
    muthawwif: bagianNama.slice(1).join(", ") || "",
  };
}

/**
 * Mengekstrak tanggal dari teks paket_umrah jika ada, contoh: "11 Juli 2025"
 */
function ekstrakPeriodeDariPaket(paket, fallbackTimestamp) {
  const matchTanggal = String(paket || "").match(
    /(\d{1,2}(?:\s*[-–]\s*\d{1,2})?\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+\d{4})/i,
  );

  if (matchTanggal?.[1]) {
    return matchTanggal[1].trim();
  }

  const tanggal = fallbackTimestamp ? new Date(fallbackTimestamp) : null;
  if (tanggal && !Number.isNaN(tanggal.getTime())) {
    return tanggal.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  return "Belum tersedia";
}

/**
 * Menormalkan satu baris respons dari tabel tour_leader_surveys_1447.
 */
function normalisasiRespons(raw, index) {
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

  const paket = String(
    ambilField(raw, answers, ["paket_umrah", "paket_umroh", "kloter"]),
  ).trim();

  const dariPaket = ekstrakPetugasDariPaket(paket);

  const petugas = String(
    ambilField(raw, answers, [
      "petugas",
      "nama_petugas",
      "tour_leader",
      "muthawwif",
      "q4_muthawwif",
    ]) || dariPaket.tourLeader,
  ).trim();

  const muthawwif = String(
    ambilField(raw, answers, ["nama_muthawwif", "muthawwif"]) ||
      dariPaket.muthawwif,
  ).trim();

  const telepon = String(
    ambilField(raw, answers, ["respondent_phone", "no_telp", "telepon"]),
  ).trim();

  const email = String(
    ambilField(raw, answers, ["respondent_email", "email"]),
  ).trim();

  // Urutan skor harus sama persis dengan ASPEK_PENILAIAN
  const skorAspek = [
    ambilField(raw, answers, ["q1_kepuasan"]),
    ambilField(raw, answers, ["q2_manasik"]),
    ambilField(raw, answers, ["q3_tour_leader"]),
    ambilField(raw, answers, ["q4_muthawwif"]),
    ambilField(raw, answers, ["q5_hotel_madinah"]),
    ambilField(raw, answers, ["q7_makanan_madinah"]),
    ambilField(raw, answers, ["q6_hotel_mekkah"]),
    ambilField(raw, answers, ["q8_makanan_mekkah"]),
    ambilField(raw, answers, ["q9_transportasi"]),
    ambilField(raw, answers, ["q10_keberangkatan_kepulangan"]),
  ].map(angkaSkor);

  // Catatan per aspek (urutan sesuai ASPEK_PENILAIAN)
  const catatanAspek = [
    "",
    "",
    String(ambilField(raw, answers, ["q3_2_kelebihan_kekurangan_tl"])).trim(),
    String(
      ambilField(raw, answers, ["q4_2_kelebihan_kekurangan_muthawwif"]),
    ).trim(),
    "",
    "",
    "",
    "",
    "",
    "",
  ];

  const komentar = [
    String(ambilField(raw, answers, ["q3_2_kelebihan_kekurangan_tl"])).trim(),
    String(
      ambilField(raw, answers, ["q4_2_kelebihan_kekurangan_muthawwif"]),
    ).trim(),
    String(ambilField(raw, answers, ["q15_kritik_saran"])).trim(),
    String(ambilField(raw, answers, ["q17_pengalaman_spiritual"])).trim(),
    String(ambilField(raw, answers, ["q18_pelajaran_baru"])).trim(),
    String(
      ambilField(raw, answers, [
        "q19_hal_disukai_perjalanan",
        "q14_hal_disukai_layanan",
      ]),
    ).trim(),
    String(ambilField(raw, answers, ["q20_hal_perlu_diperbaiki"])).trim(),
    String(ambilField(raw, answers, ["q21_saran_tambahan"])).trim(),
    String(ambilField(raw, answers, ["notes"])).trim(),
  ].filter((value) => !isEmpty(value));

  const timestamp = ambilField(raw, answers, [
    "response_timestamp",
    "created_at",
  ]);

  const periode = ekstrakPeriodeDariPaket(paket, timestamp);

  return {
    id: raw?.id ?? index,
    nama: petugas,
    telepon,
    email,
    muthawwif,
    kloter: paket,
    program: paket,
    periode,
    skorAspek,
    catatanAspek,
    komentar,
  };
}

/**
 * Mengelompokkan respons per petugas & paket, menghitung skor (0-100) dengan rumus
 * (totalSkor / jumlahPengisi) * 20, serta menyatukan catatan per aspek.
 */
function hitungRekapKuesioner(responsList) {
  const kelompokMap = new Map();

  responsList.forEach((respons) => {
    if (!respons.nama || !respons.kloter) return;

    const key = `${respons.nama.toLowerCase()}__${respons.kloter.toLowerCase()}`;

    if (!kelompokMap.has(key)) {
      kelompokMap.set(key, {
        nama: respons.nama,
        telepon: respons.telepon || "Belum tersedia",
        email: respons.email || "Belum tersedia",
        cabang: "Belum tersedia",
        muthawwif: respons.muthawwif || "Belum tersedia",
        maskapai: "Belum tersedia",
        kloter: respons.kloter,
        program: respons.program,
        periode: respons.periode,
        totalSkor: Array(10).fill(0),
        jumlahPengisi: Array(10).fill(0),
        catatanPerAspek: Array.from({ length: 10 }, () => []),
        responden: 0,
        testimoni: [],
      });
    }

    const kelompok = kelompokMap.get(key);

    if (respons.telepon && kelompok.telepon === "Belum tersedia") {
      kelompok.telepon = respons.telepon;
    }
    if (respons.email && kelompok.email === "Belum tersedia") {
      kelompok.email = respons.email;
    }
    if (respons.muthawwif && kelompok.muthawwif === "Belum tersedia") {
      kelompok.muthawwif = respons.muthawwif;
    }

    const adaSkorValid = respons.skorAspek.some(
      (nilai) => nilai >= 1 && nilai <= 5,
    );

    if (!adaSkorValid) return;

    kelompok.responden += 1;

    respons.skorAspek.forEach((nilai, index) => {
      if (nilai >= 1 && nilai <= 5) {
        kelompok.totalSkor[index] += nilai;
        kelompok.jumlahPengisi[index] += 1;
      }
    });

    respons.catatanAspek.forEach((catatan, index) => {
      if (
        !isEmpty(catatan) &&
        !kelompok.catatanPerAspek[index].includes(catatan)
      ) {
        kelompok.catatanPerAspek[index].push(catatan);
      }
    });

    respons.komentar.forEach((komentar) => {
      if (!kelompok.testimoni.includes(komentar)) {
        kelompok.testimoni.push(komentar);
      }
    });
  });

  return Array.from(kelompokMap.values()).map((kelompok, index) => {
    const aspek = ASPEK_PENILAIAN.map((namaAspek, i) => {
      const total = kelompok.totalSkor[i];
      const jumlah = kelompok.jumlahPengisi[i];
      const nilaiAkhir = jumlah > 0 ? Math.round((total / jumlah) * 20) : 0;
      const catatanGabungan =
        kelompok.catatanPerAspek[i].length > 0
          ? kelompok.catatanPerAspek[i].join(" • ")
          : "-";

      return [namaAspek, nilaiAkhir, catatanGabungan];
    });

    const nilai = Math.round(
      aspek.reduce((total, [, skor]) => total + skor, 0) /
        ASPEK_PENILAIAN.length,
    );

    return {
      id: index + 1,
      nama: kelompok.nama,
      jabatan: "Tour Leader",
      telepon: kelompok.telepon,
      email: kelompok.email,
      cabang: kelompok.cabang,
      muthawwif: kelompok.muthawwif,
      maskapai: kelompok.maskapai,
      kloter: kelompok.kloter,
      program: kelompok.program,
      periode: kelompok.periode,
      jamaah: kelompok.responden,
      responden: kelompok.responden,
      nilai,
      aspek,
      testimoni: kelompok.testimoni,
    };
  });
}

export default function PenilaianPetugasPage() {
  const [dataPenilaian, setDataPenilaian] = useState([]);
  const [search, setSearch] = useState("");
  const [filterKloter, setFilterKloter] = useState("semua");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    let aktif = true;

    async function ambilDataPenilaian() {
      setLoading(true);
      setFetchError("");

      const { data, error } = await supabase
        .from(SURVEY_TABLE)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2000);

      if (!aktif) return;

      if (error) {
        console.error("Gagal mengambil data penilaian:", error);
        setFetchError(error.message || "Gagal mengambil data dari Supabase.");
        setDataPenilaian([]);
      } else {
        const respons = (data || []).map(normalisasiRespons);
        const hasilRekap = hitungRekapKuesioner(respons);
        setDataPenilaian(hasilRekap);
      }

      setLoading(false);
    }

    ambilDataPenilaian();

    return () => {
      aktif = false;
    };
  }, []);

  const daftarKloter = useMemo(
    () => [...new Set(dataPenilaian.map((item) => item.kloter))],
    [dataPenilaian],
  );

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

  const totalResponden = useMemo(
    () => dataPenilaian.reduce((total, item) => total + item.responden, 0),
    [dataPenilaian],
  );

  const rataRata = useMemo(
    () =>
      dataPenilaian.length > 0
        ? Math.round(
            dataPenilaian.reduce((total, item) => total + item.nilai, 0) /
              dataPenilaian.length,
          )
        : 0,
    [dataPenilaian],
  );

  const hasActiveFilter = search.trim() !== "" || filterKloter !== "semua";

  function resetFilter() {
    setSearch("");
    setFilterKloter("semua");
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

        {/* TABEL & FILTER TERINTEGRASI */}
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          {/* Toolbar Filter */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:px-6">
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

            <div className="flex flex-wrap items-center gap-2.5">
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
                    {kloter}
                  </option>
                ))}
              </select>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilter}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-[#17243a]"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              )}

              <span className="hidden text-xs text-slate-400 md:inline">
                {filteredData.length} dari {dataPenilaian.length} data
              </span>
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
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-slate-400"
                    >
                      Memuat data penilaian...
                    </td>
                  </tr>
                ) : fetchError ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-rose-600"
                    >
                      {fetchError}
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-sm text-slate-400"
                    >
                      {hasActiveFilter
                        ? "Data penilaian tidak ditemukan untuk kata kunci atau filter tersebut."
                        : "Belum ada data penilaian petugas."}
                    </td>
                  </tr>
                ) : (
                  filteredData.map((item) => {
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
                            {item.kloter}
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
                              / {item.jamaah} pengisi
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
                            type="button"
                            onClick={() => setSelected(item)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#17243a] shadow-2xs transition-all hover:border-[#b58b32] hover:bg-[#fdf8ed] hover:text-[#967022]"
                          >
                            Detail
                            <ChevronRight size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* MODAL LAPORAN DETAIL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-xs md:p-8">
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/5">
            {/* Modal Topbar */}
            <div className="screen-only sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b58b32]" />
                <h2 className="text-sm font-bold text-[#17243a]">
                  Laporan Penilaian Petugas · {selected.kloter}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cetakPDF}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#17243a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#243757]"
                >
                  <FileDown size={15} />
                  Cetak PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Tutup modal"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Konten Laporan */}
            <article className="report-content space-y-7 p-6 md:p-10">
              {/* Kop Laporan */}
              <div className="flex flex-col justify-between gap-4 border-b-2 border-[#b58b32] pb-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-[#b58b32]">
                    RETALI · LAPORAN PERJALANAN UMRAH
                  </p>
                  <h1 className="mt-1 text-2xl font-bold text-[#17243a]">
                    Detail Penilaian Petugas
                  </h1>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Rekapitulasi data petugas, informasi keberangkatan, dan
                    hasil kuesioner jamaah.
                  </p>
                </div>

                <div className="rounded-xl bg-[#17243a] px-4 py-2.5 text-white sm:text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#e6c67c]">
                    Skor Keseluruhan
                  </p>
                  <p className="text-2xl font-extrabold text-[#f2d388]">
                    {selected.nilai}%
                  </p>
                </div>
              </div>

              {/* 1. DATA PETUGAS */}
              <section>
                <h3 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#17243a]">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#17243a] text-xs font-bold text-[#e6c67c]">
                    1
                  </span>
                  Data Petugas
                </h3>

                <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                  <Info
                    icon={<UserCheck size={14} />}
                    label="Nama Petugas"
                    value={selected.nama}
                  />
                  <Info
                    icon={<Award size={14} />}
                    label="Jabatan / Peran"
                    value={selected.jabatan}
                  />
                  <Info
                    icon={<Phone size={14} />}
                    label="Nomor Telepon"
                    value={selected.telepon}
                  />
                  <Info
                    icon={<Mail size={14} />}
                    label="Email"
                    value={selected.email}
                  />
                  <Info
                    icon={<MapPin size={14} />}
                    label="Cabang / Domisili"
                    value={selected.cabang}
                  />
                  <Info
                    icon={<Star size={14} />}
                    label="Kategori Nilai"
                    value={getKategoriConfig(selected.nilai).label}
                  />
                </div>
              </section>

              {/* 2. INFORMASI UMUM KEBERANGKATAN */}
              <section>
                <h3 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#17243a]">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#17243a] text-xs font-bold text-[#e6c67c]">
                    2
                  </span>
                  Informasi Umum Keberangkatan
                </h3>

                <div className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Info
                    icon={<ClipboardCheck size={14} />}
                    label="Kloter / Nama Paket"
                    value={selected.program}
                  />
                  <Info
                    icon={<Calendar size={14} />}
                    label="Periode / Tanggal"
                    value={selected.periode}
                  />
                  <Info
                    icon={<Users size={14} />}
                    label="Jumlah Pengisi Survei"
                    value={`${selected.responden} Jamaah`}
                  />
                  <Info
                    icon={<UserCheck size={14} />}
                    label="Nama Muthawwif"
                    value={selected.muthawwif}
                  />
                  <Info
                    icon={<Plane size={14} />}
                    label="Maskapai"
                    value={selected.maskapai}
                  />
                  <Info
                    icon={<Star size={14} />}
                    label="Nilai Kepuasan"
                    value={`${selected.nilai}%`}
                  />
                </div>
              </section>

              {/* 3. PENILAIAN LAYANAN (TABEL: NO, ASPEK PENILAIAN, NILAI (%), CATATAN) */}
              <section>
                <h3 className="flex items-center gap-2 border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#17243a]">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#17243a] text-xs font-bold text-[#e6c67c]">
                    3
                  </span>
                  Penilaian Layanan (Kuesioner Jamaah)
                </h3>

                <div className="mt-3.5 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#17243a] text-xs font-semibold uppercase tracking-wider text-white">
                        <th className="w-14 px-3.5 py-3 text-center">NO</th>
                        <th className="px-4 py-3 text-left">ASPEK PENILAIAN</th>
                        <th className="w-28 px-4 py-3 text-center">
                          NILAI (%)
                        </th>
                        <th className="px-4 py-3 text-left">CATATAN</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200">
                      {selected.aspek.map(([aspek, nilai, catatan], idx) => (
                        <tr
                          key={aspek}
                          className="align-top odd:bg-white even:bg-slate-50/60"
                        >
                          <td className="px-3.5 py-3 text-center font-semibold text-slate-600">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#17243a]">
                            {aspek}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-[#17243a]">
                            {nilai}%
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {catatan}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* CATATAN & KESIMPULAN EVALUASI */}
              <section className="space-y-5 border-t border-slate-200 pt-5">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-bold text-[#17243a]">
                    <MessageSquareQuote size={16} className="text-[#b58b32]" />
                    Catatan & Komentar Jamaah
                  </h4>

                  {selected.testimoni.length > 0 ? (
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                      {selected.testimoni.map((testimoni, index) => (
                        <blockquote
                          key={index}
                          className="rounded-xl border border-[#b58b32]/20 bg-[#fdfbf6] p-3.5 text-xs leading-relaxed italic text-slate-600"
                        >
                          "{testimoni}"
                        </blockquote>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 text-xs text-slate-400">
                      Belum ada catatan tambahan tertulis dari jamaah.
                    </p>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-6 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-end">
                  <div className="max-w-xl">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#17243a]">
                      Kesimpulan Evaluasi
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {buatKesimpulanEvaluasi(selected)}
                    </p>
                  </div>

                  <div className="shrink-0 text-left sm:text-right">
                    <p className="text-[11px] text-slate-400">Mengetahui,</p>
                    <p className="mt-10 text-xs font-bold text-[#17243a]">
                      Administrator Operasional
                    </p>
                  </div>
                </div>
              </section>

              <p className="text-center text-[11px] text-slate-400">
                Dokumen dicetak dari sistem internal RETALI.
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
