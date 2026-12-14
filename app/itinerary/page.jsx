"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Topbar from "@/app/components/Topbar";
import PageHeader from "@/app/components/PageHeader";
import { PlusIcon } from "@/app/components/CustomIcons";
import { createClient } from "@/lib/supabase";
import { deleteItineraryAction, createItineraryPackageAction } from "@/app/actions/itinerary";
import {
  FiEye,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiX,
  FiMapPin,
  FiUpload,
  FiDownload,
  FiFileText,
  FiAlertCircle,
  FiDatabase,
  FiEdit3,
  FiCheckCircle,
  FiCalendar,
  FiUsers,
} from "react-icons/fi";
import { FaCalendarAlt } from "react-icons/fa";
import { BsBuildings } from "react-icons/bs";
import { parseItineraryFile } from "@/lib/itineraryParser";

export default function ItineraryPage() {
  const router = useRouter();
  const supabase = createClient();

  const [itinerariesList, setItinerariesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCityModal, setShowCityModal] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const showToast = useCallback((message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  }, []);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importPreviewData, setImportPreviewData] = useState(null);
  const [directSaving, setDirectSaving] = useState(false);
  const [importingFile, setImportingFile] = useState(false);

  const fetchItinerariesData = useCallback(
    async ({ isInitial = false } = {}) => {
      if (isInitial) {
        setLoading(true);
      }

      try {
        const { data, error } = await supabase
          .from("itineraries")
          .select(`
            *,
            itinerary_days (
              id,
              day_number,
              activity_date,
              title
            ),
            itinerary_recipient_rules (
              id,
              recipient_role,
              recipient_mode,
              itinerary_recipient_users (
                id,
                profile_id,
                profiles (
                  id,
                  username,
                  role
                )
              )
            )
          `)
          .order("created_at", { ascending: false });

        if (error) {
          console.warn("Relational fetch notice:", error.message);
          const { data: simpleData, error: simpleErr } = await supabase
            .from("itineraries")
            .select("*")
            .order("created_at", { ascending: false });

          if (simpleErr) throw simpleErr;
          setItinerariesList(simpleData || []);
        } else {
          setItinerariesList(data || []);
        }
      } catch (error) {
        console.error("Gagal memuat daftar paket itinerary:", error.message);
      } finally {
        setLoading(false);
      }
    },
    [supabase]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    const flash = sessionStorage.getItem("flash_toast");
    if (flash) {
      try {
        const parsed = JSON.parse(flash);
        showToast(parsed.message, parsed.type || "success");
      } catch {
        showToast(flash, "success");
      }
      sessionStorage.removeItem("flash_toast");
      router.refresh();
      fetchItinerariesData({ isInitial: false });
    }
  }, [fetchItinerariesData, router, showToast]);

  useEffect(() => {
    fetchItinerariesData({ isInitial: true });

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
        fetchItinerariesData({ isInitial: false });
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [fetchItinerariesData, router]);

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportingFile(true);
      const res = await parseItineraryFile(file);
      if (!res.success) {
        showToast(res.error || "Gagal membaca file CSV/Excel.", "error");
        return;
      }

      setImportPreviewData({
        packageName: res.packageName || "Paket Itinerary Umrah",
        startDate: res.startDate,
        endDate: res.endDate,
        days: res.days,
        totalActivities: res.totalActivities,
      });
      setImportModalOpen(true);
    } catch (err) {
      console.error("Gagal membaca file itinerary:", err);
      showToast("Gagal membaca file: " + err.message, "error");
    } finally {
      setImportingFile(false);
      e.target.value = "";
    }
  };

  const handleOpenInForm = () => {
    if (!importPreviewData) return;
    try {
      sessionStorage.setItem("imported_itinerary_data", JSON.stringify(importPreviewData));
      router.push("/itinerary/tambah");
    } catch (e) {
      console.error("Gagal simpan ke sessionStorage:", e);
      router.push("/itinerary/tambah");
    }
  };

  const handleDirectSave = async () => {
    if (!importPreviewData) return;
    try {
      setDirectSaving(true);
      const payload = {
        title: importPreviewData.packageName,
        start_date: importPreviewData.startDate,
        end_date: importPreviewData.endDate,
        status: "published",
        recipient_type: "all",
        days: importPreviewData.days.map((d) => ({
          day_number: d.day_number,
          title: d.title,
          date: d.date || importPreviewData.startDate,
          activities: d.activities.filter((a) => a.title.trim().length > 0),
        })),
      };

      const res = await createItineraryPackageAction(payload);
      if (!res.success) {
        throw new Error(res.error);
      }

      setImportModalOpen(false);
      showToast("Paket itinerary dari file berhasil disimpan ke Supabase.", "success");
      await fetchItinerariesData({ isInitial: false });
    } catch (err) {
      console.error("Gagal simpan langsung ke Supabase:", err);
      showToast("Gagal menyimpan ke Supabase: " + err.message, "error");
    } finally {
      setDirectSaving(false);
    }
  };

  const confirmDeleteItem = (item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const executeDeleteItem = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);

    try {
      const res = await deleteItineraryAction(itemToDelete.id);
      if (!res.success) {
        const { error } = await supabase.from("itineraries").delete().eq("id", itemToDelete.id);
        if (error) throw error;
      }
      setItinerariesList((prev) => prev.filter((item) => item.id !== itemToDelete.id));
      setDeleteModalOpen(false);
      setItemToDelete(null);
      showToast("Paket itinerary berhasil dihapus.", "success");
    } catch (error) {
      console.error("Gagal menghapus itinerary:", error.message);
      showToast("Gagal menghapus data: " + error.message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const parseSafeDate = (dateStr) => {
    if (!dateStr) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split("-").map(Number);
      return new Date(y, m - 1, d);
    }
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = parseSafeDate(dateStr);
    if (!d) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ];
    return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const getDayCount = (item) => {
    if (item.itinerary_days && item.itinerary_days.length > 0) {
      return item.itinerary_days.length;
    }
    if (!item.start_date || !item.end_date) return 1;
    const start = parseSafeDate(item.start_date);
    const end = parseSafeDate(item.end_date);
    if (!start || !end) return 1;
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return isNaN(diffDays) ? 1 : diffDays;
  };

  const isPublishedItem = (item) =>
    item.status === "published" || item.status === "Terkirim" || item.status === "terkirim";

  const formatPenerima = (item) => {
    const rules = item.itinerary_recipient_rules || [];
    if (rules.length === 0) {
      return {
        type: "Pengguna Tertentu",
        detail: "0 TL · 0 Muthawif",
        isAll: false,
      };
    }

    const tlRule = rules.find((r) => r.recipient_role === "tour_leader");
    const muthawifRule = rules.find((r) => r.recipient_role === "muthawif");

    if (tlRule?.recipient_mode === "all" && muthawifRule?.recipient_mode === "all") {
      return {
        type: "Semua Petugas",
        detail: "TL & Muthawif",
        isAll: true,
      };
    }

    if (tlRule?.recipient_mode === "all" && (!muthawifRule || muthawifRule?.recipient_mode !== "selected")) {
      return {
        type: "Semua Tourleader",
        detail: "Role Tour Leader",
        isAll: true,
      };
    }

    if (muthawifRule?.recipient_mode === "all" && (!tlRule || tlRule?.recipient_mode !== "selected")) {
      return {
        type: "Semua Muthawif",
        detail: "Role Muthawif",
        isAll: true,
      };
    }

    let tlCount = 0;
    let muthawifCount = 0;

    rules.forEach((rule) => {
      (rule.itinerary_recipient_users || []).forEach((u) => {
        const role = u.profiles?.role || rule.recipient_role;
        if (role === "tour_leader") tlCount++;
        else if (role === "muthawif") muthawifCount++;
      });
    });

    return {
      type: "Pengguna Tertentu",
      detail: `${tlCount} TL · ${muthawifCount} Muthawif`,
      isAll: false,
    };
  };

  const filteredList = useMemo(() => {
    return itinerariesList.filter((item) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;

      const titleMatch = (item.title || "").toLowerCase().includes(q);
      const penerima = formatPenerima(item);
      const penerimaMatch = `${penerima.type} ${penerima.detail || ""}`.toLowerCase().includes(q);
      return titleMatch || penerimaMatch;
    });
  }, [itinerariesList, searchTerm]);

  return (
    <div className="w-full bg-gradient-to-br from-slate-50 via-[#f8fafc] to-blue-50/30 h-screen overflow-hidden flex flex-col font-sans text-slate-800">
      <Topbar title="Itinerary" breadcrumbs={["Dashboard", "Itinerary"]} />

      <main className="p-4 sm:p-6 w-full max-w-7xl mx-auto flex-1 no-scrollbar overflow-y-auto overflow-x-hidden space-y-5">
        <PageHeader
          title="Manajemen Itinerary"
          description="Kelola semua itinerary perjalanan umroh & haji, jadwal aktivitas harian, dan pembagian tugas petugas."
          icon={<FaCalendarAlt className="w-[26px] h-[26px] text-[#eab308]" />}
          buttonText="Buat Itinerary"
          buttonIcon={<PlusIcon className="w-4 h-4" />}
          buttonOnClick={() => router.push("/itinerary/tambah")}
          buttonBgColor="bg-[#1b3167] hover:bg-[#14254f] shadow-sm shadow-[#1b3167]/20"
        />

        {/* SEARCH & TOMBOL AKSI (TANPA FILTER STATUS & MUAT ULANG) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="relative w-full sm:w-64">
            <FiSearch className="w-4 h-4 text-[#0f172a]/60 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari judul atau penerima..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-7 py-2 bg-transparent focus:bg-white/70 placeholder:text-slate-400 text-[#0f172a] border border-slate-200/90 rounded-xl text-xs transition-all focus:outline-none focus:ring-2 focus:ring-[#0f172a]/15 focus:border-[#0f172a]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="text-slate-400 hover:text-[#0f172a] absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer"
                title="Bersihkan pencarian"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-start sm:justify-end">
            <a
              href="/dummy_itinerary_template.xlsx"
              download="dummy_itinerary_template.xlsx"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-2 rounded-xl border border-emerald-200/80 transition-colors cursor-pointer"
              title="Unduh template format Excel (.xlsx)"
            >
              <FiDownload className="w-3.5 h-3.5 text-emerald-600" />
              <span>Template Excel</span>
            </a>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1b3167] hover:bg-[#14254f] active:scale-[0.99] px-3 py-2 rounded-xl transition-all shadow-2xs cursor-pointer">
              <FiUpload className="w-3.5 h-3.5" />
              <span>{importingFile ? "Membaca..." : "Import File"}</span>
              <input
                type="file"
                accept=".csv, .txt, .xlsx, .xls"
                onChange={handleImportFile}
                className="hidden"
                disabled={importingFile}
              />
            </label>

            <button
              type="button"
              onClick={() => setShowCityModal(true)}
              className="inline-flex items-center gap-1.5 bg-white/80 hover:bg-white text-slate-700 border border-slate-200 hover:border-slate-300 px-2.5 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
            >
              <BsBuildings className="w-3.5 h-3.5 text-[#1b3167]" />
              <span>Daftar Kota</span>
            </button>
          </div>
        </div>

        {/* TABEL DATA ITINERARY */}
        <div className="bg-white rounded-2xl shadow-2xs border border-slate-200/75 overflow-hidden">
          <div className="overflow-x-hidden">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/90 text-[#0f172a] font-extrabold text-[11px] border-b border-slate-200/75 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Judul Paket</th>
                  <th className="py-3 px-3">Periode</th>
                  <th className="py-3 px-2.5 text-center">Durasi</th>
                  <th className="py-3 px-3">Penerima</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Dibuat</th>
                  <th className="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-slate-400 text-center text-xs">
                      <div className="flex flex-col items-center justify-center gap-2.5">
                        <div className="w-6 h-6 border-2 border-[#0f172a] border-t-transparent rounded-full animate-spin" />
                        <span className="font-medium">Memuat data paket itinerary...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <div className="flex flex-col items-center justify-center gap-2 max-w-md mx-auto px-4">
                        <div className="w-11 h-11 rounded-2xl bg-[#0f172a]/8 text-[#0f172a] flex items-center justify-center">
                          <FiCalendar className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-[#0f172a]">
                          {itinerariesList.length === 0
                            ? "Belum ada paket itinerary"
                            : "Tidak ada paket yang sesuai"}
                        </p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {itinerariesList.length === 0
                            ? "Klik tombol 'Buat Itinerary' di atas untuk membuat jadwal perjalanan baru."
                            : "Coba ubah kata kunci pencarian."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => {
                    const daysCount = getDayCount(item);
                    const penerima = formatPenerima(item);
                    const published = isPublishedItem(item);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-blue-50/25 transition-colors group"
                      >
                        <td className="py-3.5 px-3.5 max-w-[240px]">
                          <div className="font-bold text-[#0f172a] text-xs sm:text-sm leading-snug break-words">
                            {item.title || "Tanpa Judul"}
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                          <div className="font-semibold text-slate-700">
                            {formatDate(item.start_date)}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            s.d. {formatDate(item.end_date)}
                          </div>
                        </td>

                        <td className="py-3.5 px-2.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#0f172a]/8 text-[#0f172a] border border-[#0f172a]/12">
                            <span className="text-xs font-extrabold">{daysCount}</span>
                            <span className="text-[11px] font-medium text-[#0f172a]/75">hari</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                penerima.isAll
                                  ? "bg-indigo-50 text-indigo-600 border border-indigo-200/60"
                                  : "bg-slate-100 text-slate-600 border border-slate-200/70"
                              }`}
                            >
                              <FiUsers className="w-3.5 h-3.5" />
                            </span>
                            <div>
                              <div className="font-semibold text-slate-800 leading-tight">
                                {penerima.type}
                              </div>
                              {penerima.detail && (
                                <div className="text-[11px] text-slate-400 mt-0.5 leading-tight">
                                  {penerima.detail}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {published ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Terkirim
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Draft
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-xs text-slate-500 font-medium whitespace-nowrap">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-3">
                            <button
                              type="button"
                              onClick={() => router.push(`/itinerary/edit/${item.id}`)}
                              className="text-slate-500 hover:text-slate-700 hover:scale-110 transition-all cursor-pointer"
                              title="Edit Itinerary"
                              aria-label="Edit Itinerary"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => router.push(`/itinerary/lihat/${item.id}`)}
                              className="text-blue-600 hover:text-blue-700 hover:scale-110 transition-all cursor-pointer"
                              title="Lihat Detail Itinerary"
                              aria-label="Lihat Detail Itinerary"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => confirmDeleteItem(item)}
                              className="text-rose-500 hover:text-rose-600 hover:scale-110 transition-all cursor-pointer"
                              title="Hapus Itinerary"
                              aria-label="Hapus Itinerary"
                            >
                              <FiTrash2 className="w-4 h-4" />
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
      </main>

      {showCityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200/80 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1b3167]/10 text-[#1b3167] flex items-center justify-center">
                  <BsBuildings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Daftar Kota Tujuan</h3>
                  <p className="text-xs text-slate-500">
                    Destinasi utama perjalanan ibadah umroh & haji
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCityModal(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {[
                {
                  name: "Makkah Al-Mukarramah",
                  role: "Kota Suci",
                  desc: "Masjidil Haram, Ka'bah, Mina, Arafah, Muzdalifah",
                },
                {
                  name: "Madinah Al-Munawwarah",
                  role: "Kota Suci",
                  desc: "Masjid Nabawi, Raudhah, Makam Rasulullah SAW, Quba",
                },
                {
                  name: "Jeddah",
                  role: "Gerbang Masuk",
                  desc: "Bandara King Abdulaziz, Corniche, Masjid Terapung",
                },
                {
                  name: "Taif",
                  role: "Miqat & Ziarah",
                  desc: "Miqat Qarnul Manazil, Kebun Mawar, Masjid Abdullah bin Abbas",
                },
                {
                  name: "Riyadh",
                  role: "Ibukota",
                  desc: "Pusat pemerintahan & Bandara Internasional King Khalid",
                },
                {
                  name: "Istanbul / Dubai / Amman",
                  role: "Transit Plus",
                  desc: "Kota persinggahan untuk program Umrah Plus Wisata",
                },
              ].map((city, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/60 hover:border-slate-300/80 transition-colors"
                >
                  <FiMapPin className="w-4 h-4 text-[#1b3167] mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-800 text-sm truncate">
                        {city.name}
                      </h4>
                      <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#1b3167]/10 text-[#1b3167] shrink-0">
                        {city.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{city.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowCityModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {importModalOpen && importPreviewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 border border-slate-200/80 space-y-5">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1b3167]/10 text-[#1b3167] flex items-center justify-center">
                  <FiFileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pratinjau Hasil Impor File
                  </h3>
                  <p className="text-xs text-slate-500">
                    Periksa ringkasan jadwal sebelum disimpan atau dibuka di formulir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/70 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  Nama Paket Itinerary
                </label>
                <input
                  type="text"
                  value={importPreviewData.packageName}
                  onChange={(e) =>
                    setImportPreviewData((prev) => ({ ...prev, packageName: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b3167]/15 focus:border-[#1b3167]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    value={importPreviewData.startDate}
                    onChange={(e) =>
                      setImportPreviewData((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    value={importPreviewData.endDate}
                    onChange={(e) =>
                      setImportPreviewData((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 font-semibold">
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#1b3167]/10 text-[#1b3167]">
                  {importPreviewData.days.length} Hari Perjalanan
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/60">
                  {importPreviewData.totalActivities} Agenda Kegiatan
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">
                Ringkasan Jadwal Harian
              </span>
              <div className="max-h-44 overflow-y-auto no-scrollbar space-y-2 border border-slate-200/70 rounded-xl p-3 bg-slate-50/50">
                {importPreviewData.days.map((d, i) => (
                  <div
                    key={i}
                    className="bg-white p-3 rounded-xl border border-slate-200/60 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800 mb-1">
                      <span className="text-[#1b3167]">
                        Hari {d.day_number} — {d.title}
                      </span>
                      <span className="text-slate-400 font-normal">{d.date || "-"}</span>
                    </div>
                    <p className="text-slate-500 text-[11px]">
                      {d.activities.length} Kegiatan:{" "}
                      <span className="text-slate-700 font-medium">
                        {d.activities
                          .slice(0, 2)
                          .map((a) => a.title)
                          .join(", ")}
                        {d.activities.length > 2 && "..."}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleOpenInForm}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <FiEdit3 className="w-3.5 h-3.5 text-slate-600" />
                  <span>Tinjau di Form</span>
                </button>

                <button
                  type="button"
                  disabled={directSaving}
                  onClick={handleDirectSave}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1b3167] hover:bg-[#14254f] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <FiDatabase className="w-3.5 h-3.5" />
                  <span>{directSaving ? "Menyimpan..." : "Simpan ke Database"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200/80 space-y-4 text-center">
            <div className="w-11 h-11 bg-rose-50 text-rose-600 border border-rose-200/70 rounded-xl flex items-center justify-center mx-auto">
              <FiTrash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0f172a]">Hapus Paket Itinerary</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Yakin ingin menghapus{" "}
                <span className="font-semibold text-slate-800">
                  &ldquo;{itemToDelete?.title || "Paket Itinerary"}&rdquo;
                </span>{" "}
                secara permanen? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={executeDeleteItem}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast.show && (
        <div className="fixed top-6 right-6 z-50">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold ${
              toast.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-800"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            {toast.type === "error" ? (
              <FiAlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <FiCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}