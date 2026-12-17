"use client";

import React, { useMemo, useState } from "react";
import Topbar from "@/app/components/Topbar";
import {
  TbPrinter,
  TbUserStar,
  TbPlus,
  TbEdit,
  TbEye,
  TbCheck,
  TbX,
  TbSearch,
  TbBuildingMosque,
  TbSparkles,
  TbCalendar,
} from "react-icons/tb";

const hitungNilaiPersen = (totalSkor, jumlahPengisi) => {
  const skor = Number(totalSkor) || 0;
  const pengisi = Number(jumlahPengisi) || 0;
  if (pengisi <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((skor / pengisi) * 20)));
};

const INITIAL_PETUGAS_LIST = [
  {
    id: "amar-aziim",
    peran: "TL",
    namaPetugas: "MUCHAMMAD AMAR AZIIM",
    branch: "Retali Purwokerto Branch Partner",
    telepon: "+62 812-9455-6698",
    ttl: "Jakarta, 26 Maret 1993",
    website: "www.retaliumrah.com",
    kategori: "Tour Leader - Non Ustadz",
    since: "2026",
    karakter: "Details, Tenang, Cermat, Sigap dan Prosedural",
    bahasa: "English - Basic, Arabic - Advance",
    strength: "Guru Bahasa Arab di Indonesia",
    weakness: "Komunikasi Publik dan Jam Terbang",
    riwayatTahun: [
      {
        tahun: "2026",
        season: "1448 H",
        tanggalDokumen: "24/09/2026",
        kodeGrup: "380 - Umrah Ultimo Minimalis",
        periode: "14-22 September 2026",
        pasanganPetugas: "MAHATIR MUHAMMAD",
        maskapai: "SAUDIA AIRLINES",
        kodePenerbangan: "SV 823 (04:55/10:25) - SV 818 (01:55/16:00)",
        jumlahJamaah: 40,
        jumlahPengisi: 24,
        totalSkor: {
          keseluruhan: 111.6,
          manasik: 109.2,
          tourLeader: 110.4,
          muthawwif: 118.8,
          hotelMadinah: 108.0,
          makanMadinah: 104.4,
          hotelMekkah: 91.2,
          makanMekkah: 86.4,
          transportasi: 105.6,
          keberangkatan: 110.4,
        },
        catatanAspek: {
          keseluruhan: "",
          manasik: "Tidak ada manasik",
          tourLeader:
            "Tour Leader dinilai sangat baik, ramah, komunikatif, responsif. Mayoritas jamaah puas dan menyarankan menambah jam terbang serta memperkuat koordinasi lapangan.",
          muthawwif:
            "Muthawwif dinilai sangat profesional, cerdas, komunikatif, dan berpengalaman membimbing ibadah.",
          hotelMadinah: "Riyadh Al-Zahro",
          makanMadinah: "Makanan cukup enak dan selera Indonesia",
          hotelMekkah: "Shuttle kurang optimal",
          makanMekkah: "Kurang cocok dibanding menu di Madinah",
          transportasi: "Armada bus cukup nyaman",
          keberangkatan: "Pelayanan Tim sangat baik",
        },
        loyalitas: {
          merasaTerbimbing: 100,
          bersediaRekomendasi: 96,
          bersediaRepeatOrder: 92,
        },
        disukaiPelayanan:
          "Perjalanan secara keseluruhan dinilai seru, transparan, dan memuaskan dengan dukungan fasilitas, maskapai, serta tim pendamping yang ramah.",
        kritikSaran:
          "Perlu peningkatan pada variasi menu hotel di Makkah, optimalisasi shuttle/bus, serta penguatan koordinasi lapangan.",
        ketidaksesuaianAgenda:
          "Penundaan keberangkatan dari 8 September menjadi 9 September 2026 dan penyesuaian durasi tiket dengan kompensasi pengembalian dana ke jamaah.",
        kondisiKesehatan: "Semua jamaah sehat selama perjalanan.",
        rekomendasiPerbaikan:
          "Untuk keberangkatan perdana kinerjanya sangat baik, responsif (gercep), dan selalu melakukan konfirmasi ulang atas arahan Master Tour Guide.",
        testimoni: [
          {
            nama: "Amidah - Jamaah Umrah 380",
            isi: "Kelebihan: membersamai dan membaur dengan jamaah, penyampaian informasi jelas dan akurat.",
          },
          {
            nama: "Sugi Riyadi - Jamaah Umrah 380",
            isi: "Kelebihan baik bagus, kekurangan tidak ada.",
          },
          {
            nama: "Jannati Herindra - Jamaah Umrah 380",
            isi: "Kelebihan menjelaskan dengan detail.",
          },
          {
            nama: "Anonim - Jamaah Umrah 380",
            isi: "Masih perlu jam terbang sehingga bisa lebih menguasai medan. Ramah dan sigap.",
          },
        ],
        ttd: {
          diperiksaNama: "Fitriana Azwar",
          diperiksaJabatan: "Manager Business Operation",
          dibuatNama: "Muhammad Fio Ramadhan",
          dibuatJabatan: "Retali Master Tour Guide",
          diterimaNama: "Amar Aziim",
          diterimaJabatan: "Tour Leader Kloter 380",
        },
      },
      {
        tahun: "2025",
        season: "1447 H",
        tanggalDokumen: "18/11/2025",
        kodeGrup: "215 - Umrah Reguler Nyaman",
        periode: "05-13 November 2025",
        pasanganPetugas: "USTADZ FAUZAN",
        maskapai: "GARUDA INDONESIA",
        kodePenerbangan: "GA 980 - GA 981",
        jumlahJamaah: 36,
        jumlahPengisi: 20,
        totalSkor: {
          keseluruhan: 92.0,
          manasik: 90.0,
          tourLeader: 91.0,
          muthawwif: 95.0,
          hotelMadinah: 89.0,
          makanMadinah: 88.0,
          hotelMekkah: 86.0,
          makanMekkah: 85.0,
          transportasi: 88.0,
          keberangkatan: 92.0,
        },
        catatanAspek: {
          keseluruhan: "Kesan umum positif",
          manasik: "Manasik berjalan lancar",
          tourLeader: "Sigap membantu jamaah lansia",
          muthawwif: "Bimbingan ibadah sangat jelas",
          hotelMadinah: "Lokasi dekat masjid",
          makanMadinah: "Menu sesuai lidah jamaah",
          hotelMekkah: "Cukup nyaman",
          makanMekkah: "Cukup baik",
          transportasi: "Tepat waktu",
          keberangkatan: "Proses check-in tertib",
        },
        loyalitas: {
          merasaTerbimbing: 95,
          bersediaRekomendasi: 92,
          bersediaRepeatOrder: 90,
        },
        disukaiPelayanan:
          "Pendampingan jamaah lansia sangat perhatian dan jadwal ziarah teratur.",
        kritikSaran: "Antrian saat pembagian konsumsi bisa lebih cepat.",
        ketidaksesuaianAgenda: "Tidak ada perubahan agenda signifikan.",
        kondisiKesehatan: "Semua jamaah dalam kondisi baik.",
        rekomendasiPerbaikan:
          "Pertahankan ketelitian administrasi dan koordinasi tim lapangan.",
        testimoni: [
          {
            nama: "Ibu Ratna - Jamaah Umrah 215",
            isi: "Sangat membantu saat di bandara dan hotel.",
          },
        ],
        ttd: {
          diperiksaNama: "Fitriana Azwar",
          diperiksaJabatan: "Manager Business Operation",
          dibuatNama: "Muhammad Fio Ramadhan",
          dibuatJabatan: "Retali Master Tour Guide",
          diterimaNama: "Amar Aziim",
          diterimaJabatan: "Tour Leader Kloter 215",
        },
      },
    ],
  },
  {
    id: "mahatir-muhammad",
    peran: "MTH",
    namaPetugas: "MAHATIR MUHAMMAD",
    branch: "Retali Makkah - Madinah Partner",
    telepon: "+966 55-123-4567",
    ttl: "Makassar, 14 Mei 1990",
    website: "www.retaliumrah.com",
    kategori: "Muthawwif - Senior",
    since: "2023",
    karakter: "Profesional, Cerdas, Komunikatif, Sabar dan Telaten",
    bahasa: "Arabic - Native/Fluent, Indonesia, English - Basic",
    strength: "Penguasaan fikih umrah, sejarah Islam & medan Haramain",
    weakness: "Kadang terlalu cepat saat memimpin doa thawaf",
    riwayatTahun: [
      {
        tahun: "2026",
        season: "1448 H",
        tanggalDokumen: "24/09/2026",
        kodeGrup: "380 - Umrah Ultimo Minimalis",
        periode: "14-22 September 2026",
        pasanganPetugas: "MUCHAMMAD AMAR AZIIM",
        maskapai: "SAUDIA AIRLINES",
        kodePenerbangan: "SV 823 - SV 818",
        jumlahJamaah: 40,
        jumlahPengisi: 24,
        totalSkor: {
          keseluruhan: 115.2,
          manasik: 112.8,
          tourLeader: 110.4,
          muthawwif: 118.8,
          hotelMadinah: 108.0,
          makanMadinah: 104.4,
          hotelMekkah: 96.0,
          makanMekkah: 91.2,
          transportasi: 108.0,
          keberangkatan: 112.8,
        },
        catatanAspek: {
          keseluruhan: "Bimbingan ibadah sangat menyentuh",
          manasik: "Pemantapan doa jelas",
          tourLeader: "Koordinasi TL dan MTH kompak",
          muthawwif:
            "Muthawwif dinilai sangat profesional, cerdas, komunikatif, dan berpengalaman.",
          hotelMadinah: "Riyadh Al-Zahro",
          makanMadinah: "Cocok",
          hotelMekkah: "Shuttle perlu ditingkatkan",
          makanMekkah: "Cukup",
          transportasi: "Baik",
          keberangkatan: "Lancar",
        },
        loyalitas: {
          merasaTerbimbing: 100,
          bersediaRekomendasi: 98,
          bersediaRepeatOrder: 95,
        },
        disukaiPelayanan:
          "Penjelasan sejarah di Raudhah dan kota Madinah sangat hidup dan mudah dipahami.",
        kritikSaran: "Tempo berjalan saat sa'i bisa lebih pelan untuk lansia.",
        ketidaksesuaianAgenda: "Tidak ada kendala ibadah.",
        kondisiKesehatan: "Semua jamaah sehat.",
        rekomendasiPerbaikan: "Pertahankan kualitas bimbingan spiritual.",
        testimoni: [
          {
            nama: "Pak Rahmat - Jamaah Umrah 380",
            isi: "Bimbingan ibadahnya tenang, jelas, dan bikin makin khusyuk.",
          },
        ],
        ttd: {
          diperiksaNama: "Fitriana Azwar",
          diperiksaJabatan: "Manager Business Operation",
          dibuatNama: "Muhammad Fio Ramadhan",
          dibuatJabatan: "Retali Master Tour Guide",
          diterimaNama: "Mahatir Muhammad",
          diterimaJabatan: "Muthawwif Kloter 380",
        },
      },
    ],
  },
  {
    id: "naufal-hakim",
    peran: "TL",
    namaPetugas: "MUHAMMAD NAUFAL HAKIM",
    branch: "Retali Jakarta Pusat",
    telepon: "+62 813-5500-8821",
    ttl: "Bandung, 11 Juli 1995",
    website: "www.retaliumrah.com",
    kategori: "Tour Leader - Ustadz",
    since: "2025",
    karakter: "Komunikatif, Tegas Terukur, Hangat dan Terstruktur",
    bahasa: "Arabic - Advance, English - Intermediate",
    strength: "Membawakan kajian & doa perjalanan dengan khidmat",
    weakness: "Pencatatan detail teknis perlengkapan",
    riwayatTahun: [
      {
        tahun: "2026",
        season: "1448 H",
        tanggalDokumen: "10/08/2026",
        kodeGrup: "362 - Umrah Plus Thaif",
        periode: "01-09 Agustus 2026",
        pasanganPetugas: "USTADZ ZAKI MUBARAK",
        maskapai: "QATAR AIRWAYS",
        kodePenerbangan: "QR 957 - QR 956",
        jumlahJamaah: 45,
        jumlahPengisi: 30,
        totalSkor: {
          keseluruhan: 142.5,
          manasik: 138.0,
          tourLeader: 141.0,
          muthawwif: 144.0,
          hotelMadinah: 135.0,
          makanMadinah: 132.0,
          hotelMekkah: 129.0,
          makanMekkah: 126.0,
          transportasi: 135.0,
          keberangkatan: 138.0,
        },
        catatanAspek: {
          keseluruhan: "Sangat memuaskan",
          manasik: "Materi manasik lengkap",
          tourLeader: "Komunikasi dua arah berjalan baik",
          muthawwif: "Sangat menguasai rute & sejarah",
          hotelMadinah: "Bersih dan nyaman",
          makanMadinah: "Variatif",
          hotelMekkah: "Akses mudah",
          makanMekkah: "Baik",
          transportasi: "Nyaman",
          keberangkatan: "Lancar",
        },
        loyalitas: {
          merasaTerbimbing: 100,
          bersediaRekomendasi: 97,
          bersediaRepeatOrder: 95,
        },
        disukaiPelayanan:
          "Suasana kebersamaan rombongan sangat hangat dan terarah.",
        kritikSaran: "Rekap checklist koper lebih awal H-2 kepulangan.",
        ketidaksesuaianAgenda:
          "Penyesuaian waktu ziarah karena kepadatan di Masjidil Haram.",
        kondisiKesehatan: "Aman, hanya flu ringan pada 2 jamaah.",
        rekomendasiPerbaikan:
          "Gunakan daftar cek digital agar persiapan kepulangan makin rapi.",
        testimoni: [
          {
            nama: "Bu Sari - Jamaah Umrah 362",
            isi: "Ustadz Naufal sabar sekali membimbing kami.",
          },
        ],
        ttd: {
          diperiksaNama: "Fitriana Azwar",
          diperiksaJabatan: "Manager Business Operation",
          dibuatNama: "Muhammad Fio Ramadhan",
          dibuatJabatan: "Retali Master Tour Guide",
          diterimaNama: "Muhammad Naufal Hakim",
          diterimaJabatan: "Tour Leader Kloter 362",
        },
      },
    ],
  },
];

const emptyFormState = {
  peran: "TL",
  namaPetugas: "",
  branch: "Retali Pusat",
  telepon: "",
  ttl: "",
  kategori: "Tour Leader - Non Ustadz",
  since: "2026",
  karakter: "",
  bahasa: "Indonesia, English - Basic",
  strength: "",
  weakness: "",
  tahun: "2026",
  season: "1448 H",
  tanggalDokumen: "17/12/2026",
  kodeGrup: "",
  periode: "",
  pasanganPetugas: "",
  maskapai: "",
  kodePenerbangan: "",
  jumlahJamaah: 30,
  jumlahPengisi: 20,
  totalSkor: {
    keseluruhan: 90,
    manasik: 90,
    tourLeader: 90,
    muthawwif: 90,
    hotelMadinah: 90,
    makanMadinah: 90,
    hotelMekkah: 90,
    makanMekkah: 90,
    transportasi: 90,
    keberangkatan: 90,
  },
  catatanPeran: "",
  disukaiPelayanan: "",
  kritikSaran: "",
  ketidaksesuaianAgenda: "",
  kondisiKesehatan: "Semua jamaah sehat.",
  rekomendasiPerbaikan: "",
  testimoniNama: "",
  testimoniIsi: "",
};

function getScoreForPetugas(petugas, tahunData) {
  if (!tahunData) return 0;
  const raw =
    petugas.peran === "MTH"
      ? tahunData.totalSkor?.muthawwif
      : tahunData.totalSkor?.tourLeader;
  return hitungNilaiPersen(raw, tahunData.jumlahPengisi);
}

// Output Export PDF otomatis menggunakan tema Ungu
function buildPurpleReportHTML({ petugas, tahunData, nilai, rowsPenilaian }) {
  const peranLabel =
    petugas.peran === "MTH" ? "MUTHAWWIF (MTH)" : "TOUR LEADER (TL)";
  const skorUtama =
    petugas.peran === "MTH" ? nilai.muthawwif : nilai.tourLeader;

  const tableRowsHTML = rowsPenilaian
    .map(
      (r) => `
      <tr>
        <td style="text-align:center;font-weight:700;">${r.no}</td>
        <td style="font-weight:600;color:#2e1065;">${r.aspek}</td>
        <td style="text-align:center;font-weight:800;color:#6d28d9;background:#f5f3ff;">${r.skor}%</td>
        <td style="color:#475569;">${r.catatan || "-"}</td>
      </tr>
    `
    )
    .join("");

  const testimoniHTML = (tahunData.testimoni || [])
    .map(
      (t) => `
      <div class="testi-card">
        <div class="testi-name">${t.nama}</div>
        <div class="testi-body">${t.isi}</div>
      </div>
    `
    )
    .join("");

  return `<!DOCTYPE html>
  <html lang="id">
  <head>
    <meta charset="UTF-8" />
    <title>Rapor ${petugas.peran} - ${petugas.namaPetugas} (${tahunData.tahun})</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Arial, Helvetica, sans-serif;
        color: #1e1b4b;
        background: #ffffff;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page { page-break-after: always; break-after: page; }
      .page:last-child { page-break-after: auto; break-after: auto; }
      .purple-banner {
        background: linear-gradient(135deg, #3b0764 0%, #5b21b6 55%, #7e22ce 100%);
        color: #ffffff;
        border-radius: 16px;
        padding: 20px 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        border: 2px solid #c084fc;
      }
      .badge-purple {
        display: inline-block;
        background: rgba(255,255,255,0.16);
        border: 1px solid rgba(233,213,255,0.5);
        color: #f3e8ff;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 14px; }
      .grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 14px; }
      .card { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 12px; padding: 12px 14px; }
      .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #7e22ce; }
      .val { font-size: 13px; font-weight: 700; color: #1e1b4b; margin-top: 4px; }
      .exp-box { margin-top: 14px; border: 1.5px solid #d8b4fe; border-radius: 14px; overflow: hidden; }
      .exp-head { background: #581c87; color: #f3e8ff; padding: 8px 14px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
      .exp-body { padding: 14px; background: #fff; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
      .score-box { background: #f3e8ff; border: 2px solid #9333ea; border-radius: 12px; padding: 10px 18px; text-align: center; min-width: 130px; }
      .score-num { font-size: 28px; font-weight: 800; color: #4c1d95; }
      .testi-card { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 10px; padding: 10px 12px; }
      .testi-name { font-size: 12px; font-weight: 700; color: #4c1d95; }
      .testi-body { font-size: 11px; color: #334155; margin-top: 4px; line-height: 1.45; }
      .doc-header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #6b21a8; padding-bottom: 8px; margin-bottom: 14px; }
      .doc-title { font-size: 18px; font-weight: 800; color: #4c1d95; text-transform: uppercase; }
      .sec-title { font-size: 12px; font-weight: 800; color: #581c87; text-transform: uppercase; margin: 14px 0 6px; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th { background: #581c87; color: #fff; border: 1px solid #6b21a8; padding: 7px 8px; text-align: left; }
      td { border: 1px solid #e9d5ff; padding: 7px 8px; vertical-align: top; }
      .ttd-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; margin-top: 36px; text-align: center; font-size: 12px; }
      .ttd-name { margin-top: 48px; font-weight: 700; text-decoration: underline; color: #3b0764; }
    </style>
  </head>
  <body>
    <div class="page">
      <div class="purple-banner">
        <div>
          <div class="badge-purple">RETALI • RAPOR ${peranLabel}</div>
          <h1 style="margin:8px 0 4px;font-size:22px;">${petugas.namaPetugas}</h1>
          <div style="font-size:12px;color:#f3e8ff;">${petugas.branch} • ${petugas.telepon}</div>
          <div style="font-size:11px;color:#e9d5ff;margin-top:2px;">${petugas.ttl} • ${petugas.website}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px;font-weight:700;color:#f3e8ff;">Tahun ${tahunData.tahun} (${tahunData.season})</div>
          <div style="font-size:11px;color:#e9d5ff;margin-top:2px;">Tanggal: ${tahunData.tanggalDokumen}</div>
          <div class="badge-purple" style="margin-top:8px;">Since ${petugas.since}</div>
        </div>
      </div>

      <div class="grid-3">
        <div class="card"><div class="label">Kategori</div><div class="val">${petugas.kategori}</div></div>
        <div class="card"><div class="label">Karakter</div><div class="val">${petugas.karakter}</div></div>
        <div class="card"><div class="label">Bahasa</div><div class="val">${petugas.bahasa}</div></div>
      </div>

      <div class="exp-box">
        <div class="exp-head">Pengalaman Kloter &amp; Nilai (${tahunData.tahun})</div>
        <div class="exp-body">
          <div style="font-size:12px;line-height:1.5;">
            <div><strong>Kloter:</strong> ${tahunData.kodeGrup}</div>
            <div><strong>Periode:</strong> ${tahunData.periode} • <strong>Maskapai:</strong> ${tahunData.maskapai}</div>
            <div><strong>Partner:</strong> ${tahunData.pasanganPetugas} • <strong>Jamaah/Pengisi:</strong> ${tahunData.jumlahJamaah}/${tahunData.jumlahPengisi}</div>
          </div>
          <div class="score-box">
            <div class="label">Nilai ${petugas.peran}</div>
            <div class="score-num">${skorUtama}%</div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card"><div class="label">Strength</div><div class="val">${petugas.strength}</div></div>
        <div class="card"><div class="label">Weakness</div><div class="val">${petugas.weakness}</div></div>
      </div>

      <div class="sec-title">Testimoni Jamaah</div>
      <div class="grid-2">${testimoniHTML || '<div class="card">Belum ada testimoni.</div>'}</div>
    </div>

    <div class="page">
      <div class="doc-header">
        <div>
          <div class="doc-title">Laporan Perjalanan Umrah</div>
          <div style="font-size:11px;color:#6b21a8;font-weight:700;">Tema Ungu • Rapor Kinerja ${peranLabel}</div>
        </div>
        <div style="font-size:11px;color:#64748b;">Halaman 2 dari 3</div>
      </div>

      <div class="sec-title">I. Informasi Umum Keberangkatan</div>
      <div class="card" style="font-size:12px;line-height:1.6;">
        <div><strong>Nama ${petugas.peran}:</strong> ${petugas.namaPetugas} &nbsp;|&nbsp; <strong>Partner:</strong> ${tahunData.pasanganPetugas}</div>
        <div><strong>Kloter &amp; Periode:</strong> ${tahunData.kodeGrup} (${tahunData.periode})</div>
        <div><strong>Maskapai &amp; Penerbangan:</strong> ${tahunData.maskapai} (${tahunData.kodePenerbangan || "-"})</div>
        <div><strong>Jumlah Jamaah / Pengisi:</strong> ${tahunData.jumlahJamaah} Jamaah / ${tahunData.jumlahPengisi} Pengisi</div>
      </div>

      <div class="sec-title">II. Penilaian Layanan (Rumus: Total ÷ Pengisi × 20)</div>
      <table>
        <thead>
          <tr>
            <th style="width:42px;text-align:center;">No</th>
            <th style="width:32%;">Aspek Penilaian</th>
            <th style="width:76px;text-align:center;">Nilai</th>
            <th>Catatan</th>
          </tr>
        </thead>
        <tbody>${tableRowsHTML}</tbody>
      </table>
    </div>

    <div class="page">
      <div class="doc-header">
        <div>
          <div class="doc-title">Laporan Perjalanan Umrah</div>
          <div style="font-size:11px;color:#6b21a8;font-weight:700;">Loyalitas, Ulasan &amp; Pengesahan</div>
        </div>
        <div style="font-size:11px;color:#64748b;">Halaman 3 dari 3</div>
      </div>

      <div class="sec-title">III. Kepuasan &amp; Loyalitas Pelanggan</div>
      <table>
        <thead>
          <tr><th style="width:42px;text-align:center;">No</th><th>Aspek</th><th style="width:110px;text-align:center;">Persentase</th></tr>
        </thead>
        <tbody>
          <tr><td style="text-align:center;">1</td><td>Jamaah merasa terbimbing</td><td style="text-align:center;font-weight:700;">${tahunData.loyalitas.merasaTerbimbing}%</td></tr>
          <tr><td style="text-align:center;">2</td><td>Jamaah bersedia merekomendasikan</td><td style="text-align:center;font-weight:700;">${tahunData.loyalitas.bersediaRekomendasi}%</td></tr>
          <tr><td style="text-align:center;">3</td><td>Jamaah bersedia repeat order</td><td style="text-align:center;font-weight:700;">${tahunData.loyalitas.bersediaRepeatOrder}%</td></tr>
        </tbody>
      </table>

      <div class="sec-title">IV. Ulasan, Agenda &amp; Kesehatan Jamaah</div>
      <div class="card" style="margin-bottom:8px;">
        <div class="label">Hal yang Disukai Jamaah</div>
        <div class="val" style="font-weight:500;">${tahunData.disukaiPelayanan || "-"}</div>
      </div>
      <div class="card" style="margin-bottom:8px;">
        <div class="label">Kritik &amp; Saran Jamaah</div>
        <div class="val" style="font-weight:500;">${tahunData.kritikSaran || "-"}</div>
      </div>
      <div class="card" style="margin-bottom:8px;">
        <div class="label">V. Ketidaksesuaian Agenda</div>
        <div class="val" style="font-weight:500;">${tahunData.ketidaksesuaianAgenda || "-"}</div>
      </div>
      <div class="card">
        <div class="label">VI. Kondisi Kesehatan Jamaah</div>
        <div class="val" style="font-weight:500;">${tahunData.kondisiKesehatan || "-"}</div>
      </div>

      <div class="sec-title">VII. Kesimpulan &amp; Rekomendasi Perbaikan</div>
      <div class="card">
        <div class="val" style="font-weight:500;">${tahunData.rekomendasiPerbaikan || "-"}</div>
      </div>

      <div class="ttd-grid">
        <div>
          <div>Diperiksa Oleh,</div>
          <div class="ttd-name">${tahunData.ttd.diperiksaNama}</div>
          <div style="font-size:11px;color:#64748b;">${tahunData.ttd.diperiksaJabatan}</div>
        </div>
        <div>
          <div>Dibuat Oleh,</div>
          <div class="ttd-name">${tahunData.ttd.dibuatNama}</div>
          <div style="font-size:11px;color:#64748b;">${tahunData.ttd.dibuatJabatan}</div>
        </div>
        <div>
          <div>Diterima Oleh,</div>
          <div class="ttd-name">${tahunData.ttd.diterimaNama}</div>
          <div style="font-size:11px;color:#64748b;">${tahunData.ttd.diterimaJabatan}</div>
        </div>
      </div>
    </div>

    <script>
      window.onload = function() {
        setTimeout(function() { window.print(); }, 250);
      };
    </script>
  </body>
  </html>`;
}

export default function PenilaianPetugasPage() {
  const [petugasList, setPetugasList] = useState(INITIAL_PETUGAS_LIST);
  const [filterPeran, setFilterPeran] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [detailPetugasId, setDetailPetugasId] = useState(null);
  const [selectedTahun, setSelectedTahun] = useState("2026");

  const [showAdminForm, setShowAdminForm] = useState(false);
  const [formMode, setFormMode] = useState("add");
  const [editingPetugasId, setEditingPetugasId] = useState(null);
  const [form, setForm] = useState(emptyFormState);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return petugasList.filter((p) => {
      const matchPeran = filterPeran === "ALL" || p.peran === filterPeran;
      const matchSearch =
        !q ||
        p.namaPetugas.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q) ||
        p.branch.toLowerCase().includes(q);
      return matchPeran && matchSearch;
    });
  }, [petugasList, filterPeran, searchQuery]);

  const activePetugas = useMemo(
    () => petugasList.find((p) => p.id === detailPetugasId) || null,
    [petugasList, detailPetugasId]
  );

  const activeTahunData = useMemo(() => {
    if (!activePetugas) return null;
    return (
      activePetugas.riwayatTahun.find((r) => r.tahun === selectedTahun) ||
      activePetugas.riwayatTahun[0]
    );
  }, [activePetugas, selectedTahun]);

  const buildRowsAndNilai = (tahunData) => {
    const p = Number(tahunData?.jumlahPengisi) || 1;
    const s = tahunData?.totalSkor || {};
    const c = tahunData?.catatanAspek || {};
    const nilai = {
      keseluruhan: hitungNilaiPersen(s.keseluruhan, p),
      manasik: hitungNilaiPersen(s.manasik, p),
      tourLeader: hitungNilaiPersen(s.tourLeader, p),
      muthawwif: hitungNilaiPersen(s.muthawwif, p),
      hotelMadinah: hitungNilaiPersen(s.hotelMadinah, p),
      makanMadinah: hitungNilaiPersen(s.makanMadinah, p),
      hotelMekkah: hitungNilaiPersen(s.hotelMekkah, p),
      makanMekkah: hitungNilaiPersen(s.makanMekkah, p),
      transportasi: hitungNilaiPersen(s.transportasi, p),
      keberangkatan: hitungNilaiPersen(s.keberangkatan, p),
    };
    const rowsPenilaian = [
      { no: 1, aspek: "Kepuasan Penilaian Keseluruhan", skor: nilai.keseluruhan, catatan: c.keseluruhan },
      { no: 2, aspek: "Pelayanan Persiapan sebelum keberangkatan", skor: nilai.manasik, catatan: c.manasik },
      { no: 3, aspek: "Pelayanan dan Kinerja Tour Leader", skor: nilai.tourLeader, catatan: c.tourLeader },
      { no: 4, aspek: "Pelayanan dan Kinerja Muthawwif", skor: nilai.muthawwif, catatan: c.muthawwif },
      { no: 5, aspek: "Kebersihan dan Fasilitas Hotel Madinah", skor: nilai.hotelMadinah, catatan: c.hotelMadinah },
      { no: 6, aspek: "Makanan di Hotel Madinah", skor: nilai.makanMadinah, catatan: c.makanMadinah },
      { no: 7, aspek: "Kebersihan dan Fasilitas Hotel Mekkah", skor: nilai.hotelMekkah, catatan: c.hotelMekkah },
      { no: 8, aspek: "Makanan di Hotel Mekkah", skor: nilai.makanMekkah, catatan: c.makanMekkah },
      { no: 9, aspek: "Transportasi", skor: nilai.transportasi, catatan: c.transportasi },
      { no: 10, aspek: "Pelayanan Proses Keberangkatan dan Kepulangan", skor: nilai.keberangkatan, catatan: c.keberangkatan },
    ];
    return { nilai, rowsPenilaian };
  };

  const handleExportPurplePDF = (petugas, tahunData) => {
    if (!petugas || !tahunData) return;
    const { nilai, rowsPenilaian } = buildRowsAndNilai(tahunData);
    const html = buildPurpleReportHTML({
      petugas,
      tahunData,
      nilai,
      rowsPenilaian,
    });
    const printWin = window.open("", "_blank", "width=960,height=720");
    if (!printWin) {
      window.print();
      return;
    }
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const openDetailModal = (petugas) => {
    setDetailPetugasId(petugas.id);
    setSelectedTahun(petugas.riwayatTahun[0]?.tahun || "2026");
  };

  const openAddForm = () => {
    setFormMode("add");
    setEditingPetugasId(null);
    setForm(emptyFormState);
    setShowAdminForm(true);
  };

  const openEditForm = (petugas, tahunEntry) => {
    const t = tahunEntry || petugas.riwayatTahun[0];
    setFormMode("edit");
    setEditingPetugasId(petugas.id);
    setForm({
      peran: petugas.peran,
      namaPetugas: petugas.namaPetugas,
      branch: petugas.branch,
      telepon: petugas.telepon,
      ttl: petugas.ttl,
      kategori: petugas.kategori,
      since: petugas.since,
      karakter: petugas.karakter,
      bahasa: petugas.bahasa,
      strength: petugas.strength,
      weakness: petugas.weakness,
      tahun: t.tahun,
      season: t.season,
      tanggalDokumen: t.tanggalDokumen,
      kodeGrup: t.kodeGrup,
      periode: t.periode,
      pasanganPetugas: t.pasanganPetugas || "",
      maskapai: t.maskapai,
      kodePenerbangan: t.kodePenerbangan,
      jumlahJamaah: t.jumlahJamaah,
      jumlahPengisi: t.jumlahPengisi,
      totalSkor: { ...t.totalSkor },
      catatanPeran:
        petugas.peran === "MTH"
          ? t.catatanAspek?.muthawwif || ""
          : t.catatanAspek?.tourLeader || "",
      disukaiPelayanan: t.disukaiPelayanan || "",
      kritikSaran: t.kritikSaran || "",
      ketidaksesuaianAgenda: t.ketidaksesuaianAgenda || "",
      kondisiKesehatan: t.kondisiKesehatan || "",
      rekomendasiPerbaikan: t.rekomendasiPerbaikan || "",
      testimoniNama: "",
      testimoniIsi: "",
    });
    setShowAdminForm(true);
  };

  const handleSaveAdminForm = (e) => {
    e.preventDefault();
    if (!form.namaPetugas.trim()) return;

    const existingPetugas =
      formMode === "edit"
        ? petugasList.find((p) => p.id === editingPetugasId)
        : null;
    const existingTahun = existingPetugas?.riwayatTahun.find(
      (r) => r.tahun === form.tahun
    );

    const newTahunEntry = {
      tahun: form.tahun || "2026",
      season: form.season || "1448 H",
      tanggalDokumen: form.tanggalDokumen || "17/12/2026",
      kodeGrup: form.kodeGrup || "Kloter Baru",
      periode: form.periode || "-",
      pasanganPetugas: form.pasanganPetugas || "-",
      maskapai: form.maskapai || "-",
      kodePenerbangan: form.kodePenerbangan || "-",
      jumlahJamaah: Number(form.jumlahJamaah) || 0,
      jumlahPengisi: Number(form.jumlahPengisi) || 1,
      totalSkor: Object.fromEntries(
        Object.entries(form.totalSkor).map(([k, v]) => [k, Number(v) || 0])
      ),
      catatanAspek: {
        ...(existingTahun?.catatanAspek || {}),
        ...(form.peran === "MTH"
          ? { muthawwif: form.catatanPeran }
          : { tourLeader: form.catatanPeran }),
      },
      loyalitas: existingTahun?.loyalitas || {
        merasaTerbimbing: 95,
        bersediaRekomendasi: 92,
        bersediaRepeatOrder: 90,
      },
      disukaiPelayanan: form.disukaiPelayanan,
      kritikSaran: form.kritikSaran,
      ketidaksesuaianAgenda: form.ketidaksesuaianAgenda,
      kondisiKesehatan: form.kondisiKesehatan,
      rekomendasiPerbaikan: form.rekomendasiPerbaikan,
      testimoni: [
        ...(existingTahun?.testimoni || []),
        ...(form.testimoniNama.trim() && form.testimoniIsi.trim()
          ? [{ nama: form.testimoniNama.trim(), isi: form.testimoniIsi.trim() }]
          : []),
      ],
      ttd: existingTahun?.ttd || {
        diperiksaNama: "Fitriana Azwar",
        diperiksaJabatan: "Manager Business Operation",
        dibuatNama: "Muhammad Fio Ramadhan",
        dibuatJabatan: "Retali Master Tour Guide",
        diterimaNama: form.namaPetugas.trim(),
        diterimaJabatan: `${form.peran === "MTH" ? "Muthawwif" : "Tour Leader"} ${form.kodeGrup}`,
      },
    };

    if (formMode === "add") {
      const newId = `${form.namaPetugas.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}`;
      setPetugasList((prev) => [
        {
          id: newId,
          peran: form.peran,
          namaPetugas: form.namaPetugas.trim().toUpperCase(),
          branch: form.branch,
          telepon: form.telepon || "-",
          ttl: form.ttl || "-",
          website: "www.retaliumrah.com",
          kategori: form.kategori,
          since: form.since || "2026",
          karakter: form.karakter || "-",
          bahasa: form.bahasa || "-",
          strength: form.strength || "-",
          weakness: form.weakness || "-",
          riwayatTahun: [newTahunEntry],
        },
        ...prev,
      ]);
    } else {
      setPetugasList((prev) =>
        prev.map((p) => {
          if (p.id !== editingPetugasId) return p;
          const idx = p.riwayatTahun.findIndex((r) => r.tahun === newTahunEntry.tahun);
          const nextRiwayat = [...p.riwayatTahun];
          if (idx >= 0) nextRiwayat[idx] = newTahunEntry;
          else nextRiwayat.unshift(newTahunEntry);
          return {
            ...p,
            peran: form.peran,
            namaPetugas: form.namaPetugas.trim().toUpperCase(),
            branch: form.branch,
            telepon: form.telepon,
            ttl: form.ttl,
            kategori: form.kategori,
            since: form.since,
            karakter: form.karakter,
            bahasa: form.bahasa,
            strength: form.strength,
            weakness: form.weakness,
            riwayatTahun: nextRiwayat,
          };
        })
      );
    }

    setShowAdminForm(false);
  };

  return (
    <div className="w-full min-h-screen bg-[#f4f7fb] text-[#1e293b] flex flex-col">
      <Topbar
        title="Penilaian Petugas"
        breadcrumbs={["Dashboard", "Penilaian Petugas"]}
      />

      <div className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Header Tema Navy */}
        <div className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-amber-300/35 flex items-center justify-center shrink-0 text-amber-300">
              <TbUserStar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">
                Penilaian &amp; Rapor Petugas (TL &amp; MTH)
              </h1>
              <p className="text-xs text-blue-100/85 mt-0.5">
                Daftar tabel petugas • Data dummy &amp; input manual admin • Export PDF otomatis tema ungu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-[#0f172a] font-bold text-xs shadow-sm cursor-pointer self-start sm:self-auto"
          >
            <TbPlus className="w-4 h-4" />
            <span>Input Petugas Baru</span>
          </button>
        </div>

        {/* Filter Bar: Cari + Pembeda TL / MTH */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <TbSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama petugas, kategori, cabang..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300/90 text-xs font-normal focus:outline-none focus:border-[#1b3167]"
            />
          </div>

          <div className="flex items-center gap-2">
            {[
              { id: "ALL", label: "Semua Petugas" },
              { id: "TL", label: "TL (Tour Leader)" },
              { id: "MTH", label: "MTH (Muthawwif)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterPeran(tab.id)}
                className={`px-3.5 h-10 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  filterPeran === tab.id
                    ? "bg-[#1b3167] text-amber-300"
                    : "bg-white border border-slate-300/90 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabel Utama Daftar Petugas (Navy) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white text-[11px] uppercase tracking-wider font-bold">
                  <th className="px-4 py-3.5 w-12 text-center">No</th>
                  <th className="px-4 py-3.5">Nama Petugas</th>
                  <th className="px-4 py-3.5 w-28 text-center">Peran</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Cabang / Partner</th>
                  <th className="px-4 py-3.5 w-36">Tahun Tersedia</th>
                  <th className="px-4 py-3.5 w-24 text-center text-amber-300">
                    Nilai Terbaru
                  </th>
                  <th className="px-4 py-3.5 w-44 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/75 text-xs">
                {filteredList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      Tidak ada data petugas yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredList.map((p, idx) => {
                    const latest = p.riwayatTahun[0];
                    const score = getScoreForPetugas(p, latest);
                    const isTL = p.peran === "TL";
                    return (
                      <tr
                        key={p.id}
                        className="odd:bg-white even:bg-slate-50/50 hover:bg-amber-50/40 transition-colors"
                      >
                        <td className="px-4 py-3.5 text-center text-slate-500 font-semibold">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#0f172a]">
                          {p.namaPetugas}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              isTL
                                ? "bg-blue-100 text-[#1b3167] border border-blue-200"
                                : "bg-amber-100 text-amber-900 border border-amber-300"
                            }`}
                          >
                            {p.peran}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {p.kategori}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {p.branch}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {p.riwayatTahun.map((r) => (
                              <span
                                key={r.tahun}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-[#1b3167] font-semibold text-[10px]"
                              >
                                {r.tahun}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="px-2.5 py-1 rounded-lg bg-[#1b3167] text-amber-300 font-bold">
                            {score}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDetailModal(p)}
                              title="Lihat Detail Rapor"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1b3167] hover:bg-[#122249] text-white font-bold cursor-pointer"
                            >
                              <TbEye className="w-3.5 h-3.5" />
                              <span>Rapor</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(p, latest)}
                              title="Edit Data & Nilai"
                              className="p-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <TbEdit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportPurplePDF(p, latest)}
                              title="Export PDF (Berubah Tema Ungu)"
                              className="p-1.5 rounded-lg bg-purple-100 text-[#581c87] hover:bg-purple-200 cursor-pointer"
                            >
                              <TbPrinter className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

      {/* Modal Detail Rapor Per Petugas Per Tahun (Tema Navy) */}
      {activePetugas && activeTahunData && (() => {
        const { nilai, rowsPenilaian } = buildRowsAndNilai(activeTahunData);
        const skorUtama =
          activePetugas.peran === "MTH" ? nilai.muthawwif : nilai.tourLeader;
        return (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
              <div className="bg-gradient-to-r from-[#0f172a] via-[#1b3167] to-[#26417e] text-white px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white/10 border border-amber-300/35 flex items-center justify-center shrink-0 text-amber-300">
                    <TbBuildingMosque className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                      Rapor {activePetugas.peran} • Tahun {activeTahunData.tahun}
                    </p>
                    <h2 className="text-lg font-bold truncate">
                      {activePetugas.namaPetugas}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditForm(activePetugas, activeTahunData)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    <TbEdit className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleExportPurplePDF(activePetugas, activeTahunData)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <TbPrinter className="w-4 h-4" />
                    <span>Export PDF (Ungu)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailPetugasId(null)}
                    className="p-2 rounded-xl hover:bg-white/10 cursor-pointer"
                  >
                    <TbX className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#1b3167]">
                  <TbCalendar className="w-4 h-4" />
                  <span>Pilih Tahun Rapor:</span>
                  {activePetugas.riwayatTahun.map((r) => (
                    <button
                      key={r.tahun}
                      type="button"
                      onClick={() => setSelectedTahun(r.tahun)}
                      className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                        r.tahun === activeTahunData.tahun
                          ? "bg-[#1b3167] text-amber-300"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      {r.tahun} ({r.season})
                    </button>
                  ))}
                </div>
                <div className="font-bold text-[#0f172a]">
                  Nilai {activePetugas.peran}: {skorUtama}%
                </div>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Kategori</p>
                    <p className="font-bold mt-0.5 text-[#0f172a]">{activePetugas.kategori}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Karakter</p>
                    <p className="font-bold mt-0.5 text-[#0f172a]">{activePetugas.karakter}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Bahasa</p>
                    <p className="font-bold mt-0.5 text-[#0f172a]">{activePetugas.bahasa}</p>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <strong>Kloter:</strong> {activeTahunData.kodeGrup} ({activeTahunData.periode}) •{" "}
                  <strong>Maskapai:</strong> {activeTahunData.maskapai} •{" "}
                  <strong>Partner:</strong> {activeTahunData.pasanganPetugas} •{" "}
                  <strong>Jamaah/Pengisi:</strong> {activeTahunData.jumlahJamaah}/
                  {activeTahunData.jumlahPengisi}
                </div>

                <table className="w-full border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-[#1b3167] text-white text-[11px]">
                      <th className="p-2 w-10 text-center">No</th>
                      <th className="p-2 text-left">Aspek Penilaian</th>
                      <th className="p-2 w-20 text-center">Nilai</th>
                      <th className="p-2 text-left">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {rowsPenilaian.map((row) => (
                      <tr key={row.no} className="odd:bg-white even:bg-slate-50/60">
                        <td className="p-2 text-center font-bold">{row.no}</td>
                        <td className="p-2 font-semibold">{row.aspek}</td>
                        <td className="p-2 text-center font-bold text-[#1b3167]">
                          {row.skor}%
                        </td>
                        <td className="p-2 text-slate-600">{row.catatan || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="space-y-2">
                  <p className="font-bold text-[#1b3167] flex items-center gap-1.5">
                    <TbSparkles className="w-4 h-4 text-amber-500" />
                    <span>Testimoni Jamaah</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(activeTahunData.testimoni || []).map((t, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <p className="font-bold text-[#0f172a]">{t.nama}</p>
                        <p className="text-slate-600 mt-1">{t.isi}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Form Input / Edit Manual Admin (Tema Navy) */}
      {showAdminForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAdminForm}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-xs"
          >
            <div className="bg-gradient-to-r from-[#0f172a] to-[#1b3167] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">
                {formMode === "add"
                  ? "Input Petugas & Nilai Rapor Baru (Admin)"
                  : "Edit Data & Nilai Rapor Petugas"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAdminForm(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Peran (TL / MTH) *
                  </label>
                  <select
                    value={form.peran}
                    onChange={(e) => setForm({ ...form, peran: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="TL">TL (Tour Leader)</option>
                    <option value="MTH">MTH (Muthawwif)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Nama Petugas *
                  </label>
                  <input
                    required
                    type="text"
                    value={form.namaPetugas}
                    onChange={(e) =>
                      setForm({ ...form, namaPetugas: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={form.kategori}
                    onChange={(e) =>
                      setForm({ ...form, kategori: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Tahun Rapor
                  </label>
                  <input
                    type="text"
                    value={form.tahun}
                    onChange={(e) => setForm({ ...form, tahun: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Jumlah Jamaah
                  </label>
                  <input
                    type="number"
                    value={form.jumlahJamaah}
                    onChange={(e) =>
                      setForm({ ...form, jumlahJamaah: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Jumlah Pengisi Survei
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.jumlahPengisi}
                    onChange={(e) =>
                      setForm({ ...form, jumlahPengisi: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <p className="font-bold text-[#1b3167]">
                  Total Skor Mentah (Otomatis ÷ Pengisi × 20)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    ["keseluruhan", "Keseluruhan"],
                    ["manasik", "Manasik"],
                    ["tourLeader", "Tour Leader"],
                    ["muthawwif", "Muthawwif"],
                    ["hotelMadinah", "Hotel Madinah"],
                    ["makanMadinah", "Makan Madinah"],
                    ["hotelMekkah", "Hotel Mekkah"],
                    ["makanMekkah", "Makan Mekkah"],
                    ["transportasi", "Transportasi"],
                    ["keberangkatan", "Keberangkatan"],
                  ].map(([key, label]) => (
                    <div key={key}>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={form.totalSkor[key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            totalSkor: {
                              ...form.totalSkor,
                              [key]: e.target.value,
                            },
                          })
                        }
                        className="w-full h-8 px-2 rounded-md border border-slate-300 bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#1b3167] mb-1">
                  Catatan Kinerja ({form.peran})
                </label>
                <textarea
                  rows={2}
                  value={form.catatanPeran}
                  onChange={(e) =>
                    setForm({ ...form, catatanPeran: e.target.value })
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Tambah Nama Testimoni (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.testimoniNama}
                    onChange={(e) =>
                      setForm({ ...form, testimoniNama: e.target.value })
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#1b3167] mb-1">
                    Isi Testimoni (Opsional)
                  </label>
                  <input
                    type="text"
                    value={form.testimoniIsi}
                    onChange={(e) =>
                      setForm({ ...form, testimoniIsi: e.target.value })
                    }
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdminForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b3167] hover:bg-[#122249] text-amber-200 font-bold cursor-pointer"
              >
                <TbCheck className="w-4 h-4" />
                <span>Simpan</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}