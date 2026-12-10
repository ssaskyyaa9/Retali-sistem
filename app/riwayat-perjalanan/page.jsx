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

const MOCK_RIWAYAT_10 = [
  {
    id: "1",
    nama_jamaah: "Haura azzah nabila",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "< 30 Tahun",
    jenis_kelamin: "Perempuan",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T10:58:52+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Kelebihan nya selalu ada saat di butuhkan",
    skor_muthawif: 5,
    catatan_muthawif: "Kelebihan menerangkan materi secara jelas",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 5,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 5,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Dapat ilmu baru",
    ilmu_baru: "Banyak",
    hal_disukai: "Kekompakan",
    perlu_diperbaiki: "-",
    saran_travel: "Tidak ada",
  },
  {
    id: "2",
    nama_jamaah: "Pandji Bagus Satyawira",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "50 Tahun",
    jenis_kelamin: "Laki-laki",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T11:16:34+07:00",
    skor_keseluruhan: 4,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "komunikatif dan sangat membantu",
    skor_muthawif: 5,
    catatan_muthawif: "penjelasannya bagus n komunikatif",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 3,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 4,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "bisa sholat di masjid nabahi dan melihat langsing ka'bah",
    ilmu_baru: "semoga menjadi penyemangat dalam kehidupan dan bisa menjafi lebih baik setelah kepulangan di indonesia",
    hal_disukai: "dapat beribadah lebih baik",
    perlu_diperbaiki: "menyiapkan rencana cadangan bila ada hal yg tidak sesuai rencana",
    saran_travel: "semoga semakin baik",
  },
  {
    id: "3",
    nama_jamaah: "Hamba Allah",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "< 30 Tahun",
    jenis_kelamin: "Perempuan",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T11:19:35+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Perhatian",
    skor_muthawif: 4,
    catatan_muthawif: "Perhatian kpd seluruh jamaah",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 3,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 3,
    skor_transportasi: 4,
    skor_keberangkatan: 4,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Ada",
    ilmu_baru: "Belajar sabar dan bersyukur",
    hal_disukai: "Selurus ibadah nya",
    perlu_diperbaiki: "Dri hotel makkah ke terminal bus lumayan jauh dan jalan yg naik turun",
    saran_travel: "-",
  },
  {
    id: "4",
    nama_jamaah: "Prabu sadad",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "< 30 Tahun",
    jenis_kelamin: "Laki-laki",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T11:26:44+07:00",
    skor_keseluruhan: 4,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Kelebihannya ialah ust muthawif yg cepat tanggap",
    skor_muthawif: 5,
    catatan_muthawif: "Kelebihannya ialah cepat tanggap dan peduli terhadap jamaah",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 2,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 3,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Ada",
    ilmu_baru: "",
    hal_disukai: "Banyak ibadah",
    perlu_diperbaiki: "Jangan pesan hotel yg jauh dari masjidil haram/nabawi",
    saran_travel: "",
  },
  {
    id: "5",
    nama_jamaah: "Budi farizal",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "30-50 Tahun",
    jenis_kelamin: "Laki-laki",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T11:33:50+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Alhamdulillah tdk ada kurang, mantap, sangat rekomended",
    skor_muthawif: 5,
    catatan_muthawif: "Kelebihan muthawwif, bisa bahasa arab dengan lancar",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 4,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 4,
    skor_keberangkatan: 4,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Muthawwif menjelaskan perjuangan Rasulullah serta sahabatnya",
    ilmu_baru: "Tidak semua ibadah harus dipaksakan dg hawa nafsu",
    hal_disukai: "Mendengar muthawwif bercerita tentang sirah atau sejarah",
    perlu_diperbaiki: "Retali sangat memuaskan tp semoga bs berkembang diberbagai provinsi",
    saran_travel: "Smg bs bertahan dg identitas sunnah nya",
  },
  {
    id: "6",
    nama_jamaah: "Zarma astuti",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "30-50 Tahun",
    jenis_kelamin: "Perempuan",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T11:51:43+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Pandai berbahasa arab",
    skor_muthawif: 5,
    catatan_muthawif: "Pandai bahasa Arab dan luas ilmunya",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 4,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 5,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Penyampaiannya sesuai sunnah",
    ilmu_baru: "Penjelasan perjuangan Rasulullah serta sejarah sahabat",
    hal_disukai: "Penyampain muthowwif berkaitan sirah-sirah para sahabat",
    perlu_diperbaiki: "Tingkatkan lagi cabang retali disetiap provinsi serta media sosial",
    saran_travel: "Pertahakan pelayanan dan sllu menjaga kualitas",
  },
  {
    id: "7",
    nama_jamaah: "Syarifah binti ruhim abas",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "50 Tahun",
    jenis_kelamin: "Perempuan",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-08T12:52:49+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Mantap, pandai bahasa arab",
    skor_muthawif: 5,
    catatan_muthawif: "Pandai bahasa arab dan luas pengetahuannya",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 4,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 5,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Ceramah dan caranya bagus",
    ilmu_baru: "Paham akan sunnah sesuai tuntunan Rasulullah",
    hal_disukai: "Sirah dan nasihat setiap perjalanan",
    perlu_diperbaiki: "Tingkat dan pertahankan selalu pelayanan",
    saran_travel: "Tumbuhlah dan berkembang di tengah persaingan trevel non sunnah",
  },
  {
    id: "8",
    nama_jamaah: "Hanafi",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "50 Tahun",
    jenis_kelamin: "Laki-laki",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-09T10:22:30+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "alhamdulillah sangat baik sekali kerjasamanya",
    skor_muthawif: 5,
    catatan_muthawif: "in syaa alloh baik sekali",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 5,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 5,
    skor_transportasi: 5,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "alhamdulillah ya alloh semua berjln baik",
    ilmu_baru: "bnyk sekalian",
    hal_disukai: "kerjasamanya luar biasa baik sekali",
    perlu_diperbaiki: "tidak ada",
    saran_travel: "alhamdulillah semoga semakin istiqomah dlm kebaikan",
  },
  {
    id: "9",
    nama_jamaah: "Yayan Mulyana",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "30-50 Tahun",
    jenis_kelamin: "Laki-laki",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-09T10:31:54+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 5,
    skor_tl: 5,
    catatan_tl: "Kelebihan : sopan, baik, sangat membantu jamaah",
    skor_muthawif: 5,
    catatan_muthawif: "Kelebihan : pengetahuannya luas, berilmu, sopan, baik",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 4,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 5,
    skor_transportasi: 4,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Satu hari full yg hanya ke masjid",
    ilmu_baru: "Menambah ilmu tentang sejarah Islam saat city tour",
    hal_disukai: "Masjid Nabawi dan masjidil harom",
    perlu_diperbaiki: "Jumlah hari perjalanan umrohnya dari 9 hari ke 11 hari",
    saran_travel: "Sudah ok",
  },
  {
    id: "10",
    nama_jamaah: "Susana Balik",
    paket_umroh: "Umrah Cerdas Go 3 - 11 Juli 2025 (Ustadz Arif & Ustadz Mahatir)",
    usia: "50 Tahun",
    jenis_kelamin: "Perempuan",
    petugas: "Ustadz Arif & Ustadz Mahatir",
    tanggal_isi: "2025-07-09T10:41:11+07:00",
    skor_keseluruhan: 5,
    skor_manasik: 4,
    skor_tl: 5,
    catatan_tl: "Sangat perhatian terutama untuk yg sudah sepuh seperti saya.",
    skor_muthawif: 5,
    catatan_muthawif: "Tidak kaku dlm sikap dan dlm memberi penjelasan",
    skor_hotel_madinah: 5,
    skor_hotel_mekkah: 4,
    skor_makan_madinah: 5,
    skor_makan_mekkah: 4,
    skor_transportasi: 4,
    skor_keberangkatan: 5,
    sesuai_ekspektasi: "Iya",
    rekomendasi: "Iya",
    ikut_kembali: "Iya",
    ibadah_terbimbing: "Ya",
    pengalaman_spiritual: "Di Mekkah saya bisa menyelesaikan tawaf dan sa'i dengan lancar",
    ilmu_baru: "Selalu berbuat baik meskipun pada orang yang tidak anda kenal",
    hal_disukai: "Suasana dan teman2 yg baik.",
    perlu_diperbaiki: "Transportasi ke Masjidil haram.",
    saran_travel: "Sampai saat ini semua baik.",
  },
];

const toNumber = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val === "string") {
    const cleaned = Number(val.replace(",", ".").trim());
    return Number.isFinite(cleaned) ? cleaned : 0;
  }
  return 0;
};

const extractPetugasDariPaket = (paket) => {
  if (!paket || typeof paket !== "string") return "";
  const match = paket.match(/\(([^)]+)\)\s*$/);
  return match ? match[1].trim() : "";
};

const normalizeRow = (raw, idx) => {
  const namaJamaah = raw.nama_jamaah ?? raw["Nama Jamaah"] ?? "";
  const paketUmrah =
    raw.paket_umroh ?? raw["Paket Umrah"] ?? raw["Paket Umrah "] ?? "";
  const usia = raw.usia ?? raw["Usia"] ?? "";
  const jenisKelamin = raw.jenis_kelamin ?? raw["Jenis Kelamin"] ?? "";
  const petugas =
    raw.petugas ?? raw["Petugas"] ?? extractPetugasDariPaket(paketUmrah);

  const skorKeseluruhan =
    raw.skor_keseluruhan ??
    raw[
      "1. Bagaimana kepuasan Anda terhadap pelayanan Umrah secara keseluruhan?"
    ] ??
    0;
  const skorManasik =
    raw.skor_manasik ??
    raw["2. Pelaksanaan manasik sebelum keberangkatan"] ??
    0;
  const skorTl =
    raw.skor_tl ??
    raw[
      "3. Bagaimana penilaian Anda terhadap Pelayanan dan profesionalisme Tour Leader kami?"
    ] ??
    0;
  const catatanTl =
    raw.catatan_tl ??
    raw["3.2 Apa Kelebihan dan Kekurangan Tour Leader Kami ?"] ??
    "";
  const skorMuthawif =
    raw.skor_muthawif ??
    raw[
      "4. Bagaimana penilaian Anda terhadap Pelayanan dan profesionalisme Muthawwif?"
    ] ??
    0;
  const catatanMuthawif =
    raw.catatan_muthawif ??
    raw["4.2 Apa Kelebihan dan Kekurangan Muthawwif Kami ?"] ??
    "";
  const skorHotelMadinah =
    raw.skor_hotel_madinah ??
    raw[
      "5. Bagaimana penilaian Anda terhadap kebersihan dan fasilitas hotel Madinah ?"
    ] ??
    0;
  const skorHotelMekkah =
    raw.skor_hotel_mekkah ??
    raw[
      "6. Bagaimana penilaian Anda terhadap kebersihan dan fasilitas hotel Mekkah?"
    ] ??
    0;
  const skorMakanMadinah =
    raw.skor_makan_madinah ??
    raw[
      "7. Bagaimana penilaian Anda terhadap Makanan yang di sajikan di Hotel Madinah ?"
    ] ??
    0;
  const skorMakanMekkah =
    raw.skor_makan_mekkah ??
    raw[
      "8. Bagaimana penilaian Anda terhadap Makanan yang di sajikan di Hotel Mekkah ?"
    ] ??
    0;
  const skorTransportasi =
    raw.skor_transportasi ??
    raw[
      "9. Transportasi & mobilisasi (Pesawat, bus, jadwal tepat waktu)"
    ] ??
    0;
  const skorKeberangkatan =
    raw.skor_keberangkatan ??
    raw["10. Proses keberangkatan & kepulangan"] ??
    0;

  const sesuaiEkspektasi =
    raw.sesuai_ekspektasi ??
    raw["11. Apakah perjalanan umrah ini sesuai dengan ekspektasi Anda?"] ??
    "";
  const rekomendasi =
    raw.rekomendasi ??
    raw[
      "12,  Apakah Anda bersedia merekomendasikan travel ini kepada orang lain?"
    ] ??
    "";
  const ikutKembali =
    raw.ikut_kembali ??
    raw[
      "13. Apakah Anda bersedia ikut kembali bersama travel ini jika berumrah/haji lagi?"
    ] ??
    "";
  const ibadahTerbimbing =
    raw.ibadah_terbimbing ??
    raw["1. Apakah Anda merasa ibadah umrah terbimbing dengan baik?"] ??
    "";
  const pengalamanSpiritual =
    raw.pengalaman_spiritual ??
    raw[
      "2. Adakah pengalaman spiritual yang paling berkesan selama perjalanan ini?"
    ] ??
    "";
  const ilmuBaru =
    raw.ilmu_baru ??
    raw[
      "3. Apa pelajaran atau ilmu baru yang Anda dapat selama perjalanan umrah ini?"
    ] ??
    "";
  const halDisukai =
    raw.hal_disukai ??
    raw["1. Apa hal yang paling Anda sukai dari perjalanan ini?"] ??
    "";
  const perluDiperbaiki =
    raw.perlu_diperbaiki ??
    raw[
      "2. Apa hal yang menurut Anda perlu diperbaiki atau ditingkatkan?"
    ] ??
    "";
  const saranTravel =
    raw.saran_travel ?? raw["3. Saran tambahan untuk Travel?"] ?? "";

  return {
    id: raw.id ?? String(idx + 1),
    nama_jamaah: namaJamaah,
    paket_umroh: paketUmrah,
    usia,
    jenis_kelamin: jenisKelamin,
    petugas,
    tanggal_isi: raw.tanggal_isi ?? raw.Timestamp ?? "",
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
  const [dataList, setDataList] = useState(MOCK_RIWAYAT_10);
  const [loading, setLoading] = useState(true);

  const [selectedPaket, setSelectedPaket] = useState("ALL");
  const [selectedPetugas, setSelectedPetugas] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    async function fetchRiwayat() {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("riwayat_perjalanan")
          .select("*")
          .limit(1000);

        if (!error && Array.isArray(data) && data.length > 0) {
          setDataList(data.map((row, idx) => normalizeRow(row, idx)));
        } else {
          setDataList(MOCK_RIWAYAT_10.map((row, idx) => normalizeRow(row, idx)));
        }
      } catch (err) {
        console.error("Gagal memuat riwayat perjalanan:", err);
        setDataList(MOCK_RIWAYAT_10.map((row, idx) => normalizeRow(row, idx)));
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
                {loading && filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center">
                      <div className="inline-flex items-center gap-2 text-[#263754]/70 text-xs">
                        <TbLoader2 className="w-5 h-5 animate-spin text-[#263754]" />
                        <span>Memuat data...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-5 py-10 text-center text-[#263754]/60 text-xs sm:text-sm"
                    >
                      Tidak ada data yang sesuai filter.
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
              {/* Usia, Jenis Kelamin, dan Petugas lebih rapi */}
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

              {/* Kotak-kotak bintang warna navy */}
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

              {/* Pertanyaan Ya / Iya dikotaki satu-satu: 2 ke samping x 2 ke bawah */}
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