"use client";

import React, { useState, useEffect, useMemo } from "react";
import Topbar from "@/app/components/Topbar";
import PageHeader from "@/app/components/PageHeader";
import { PlusIcon } from "@/app/components/CustomIcons";
import { TbPlaneDepartureFilled } from "react-icons/tb";
import { FiTrash2, FiAlertCircle, FiSearch, FiEdit2 } from "react-icons/fi";
import { supabase } from "@/lib/supabase";

const initialForm = {
  name: "",
  start_date: "",
  end_date: "",
};

// Fungsi helper untuk mengubah format tanggal dari "2026-11-01" menjadi "01 November 2026"
function formatDateIndonesian(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const options = { day: "2-digit", month: "long", year: "numeric" };
  return date.toLocaleDateString("id-ID", options);
}

// Fungsi helper untuk mengambil tahun dari string tanggal (misal "2026-11-01" -> "2026")
function extractYear(dateString) {
  if (!dateString) return null;
  const match = String(dateString).match(/^(\d{4})/);
  if (match) return match[1];
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return null;
  return String(date.getFullYear());
}

export default function KloterPage() {
  const [view, setView] = useState(0); // 0 = Tabel List, 1 = Popup Modal Form Tambah/Edit
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    id: null,
    name: "",
  });

  const [kloters, setKloters] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const [loading, setLoading] = useState(false);

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  // Ambil data dari Supabase saat komponen dimuat
  useEffect(() => {
    fetchKloters();
  }, []);

  async function fetchKloters() {
    setLoading(true);
    // Diurutkan berdasarkan created_at terbaru (data baru di atas)
    // Jika tidak ada kolom created_at, bisa diganti "start_date" atau "id"
    const { data, error } = await supabase
      .from("kloter")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal memuat data kloter:", error.message);
    } else {
      const formattedData = data.map((item) => ({
        ...item,
        start_date: item.start_date || "",
        end_date: item.end_date || "",
      }));
      setKloters(formattedData);
    }
    setLoading(false);
  }

  // Daftar tahun unik dari tanggal mulai dan berakhir kloter
  const availableYears = useMemo(() => {
    const yearsSet = new Set();
    kloters.forEach((item) => {
      const startYear = extractYear(item.start_date);
      const endYear = extractYear(item.end_date);
      if (startYear) yearsSet.add(startYear);
      if (endYear) yearsSet.add(endYear);
    });
    return Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));
  }, [kloters]);

  // Filter data kloter berdasarkan nama dan tahun
  const filteredKloters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return kloters.filter((item) => {
      const matchesName =
        !query || String(item.name || "").toLowerCase().includes(query);

      const startYear = extractYear(item.start_date);
      const endYear = extractYear(item.end_date);
      const matchesYear =
        !filterYear || startYear === filterYear || endYear === filterYear;

      return matchesName && matchesYear;
    });
  }, [kloters, searchQuery, filterYear]);

  function openCreateForm() {
    setForm(initialForm);
    setEditingId(null);
    setView(1);
  }

  function openEditForm(kloter) {
    setForm({
      name: kloter.name || "",
      start_date: kloter.start_date || "",
      end_date: kloter.end_date || "",
    });
    setEditingId(kloter.id);
    setView(1);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim()) {
      showToast("Nama kloter wajib diisi.", "error");
      return;
    }

    setIsSubmitting(true);

    if (editingId) {
      const { error } = await supabase
        .from("kloter")
        .update({
          name: form.name,
          start_date: form.start_date || null,
          end_date: form.end_date || null,
        })
        .eq("id", editingId);

      if (error) {
        console.error("Gagal memperbarui kloter:", error.message);
        showToast("Gagal memperbarui data kloter: " + error.message, "error");
        setIsSubmitting(false);
        return;
      }

      showToast("Data kloter berhasil diperbarui.");
    } else {
      const { error } = await supabase.from("kloter").insert([
        {
          name: form.name,
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          status: "aktif",
        },
      ]);

      if (error) {
        console.error("Gagal menambahkan kloter:", error.message);
        showToast("Gagal menambahkan kloter: " + error.message, "error");
        setIsSubmitting(false);
        return;
      }

      showToast("Data kloter berhasil ditambahkan.");
    }

    setIsSubmitting(false);
    setForm(initialForm);
    setEditingId(null);
    setView(0);
    fetchKloters();
  }

  function confirmDelete(kloter) {
    setConfirmModal({
      show: true,
      id: kloter.id,
      name: kloter.name,
    });
  }

  async function handleDelete() {
    const id = confirmModal.id;
    if (!id) return;

    setConfirmModal({ show: false, id: null, name: "" });

    const { error } = await supabase.from("kloter").delete().eq("id", id);

    if (error) {
      console.error("Gagal menghapus kloter:", error.message);
      showToast("Gagal menghapus data kloter: " + error.message, "error");
      return;
    }

    showToast("Data kloter berhasil dihapus.");
    fetchKloters();
  }

  function closeModal() {
    setView(0);
    setEditingId(null);
    setForm(initialForm);
  }

  return (
    <>
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="w-full bg-[#f8fafc] h-screen overflow-hidden flex flex-col font-sans relative">
        <Topbar title="Kloter" breadcrumbs={["Dashboard", "Kloter"]} />

        {toast.show && (
          <div className="fixed top-6 right-6 z-50 animate-bounce">
            <div
              className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-bold ${
                toast.type === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-800"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              <FiAlertCircle className="w-4 h-4" />
              {toast.message}
            </div>
          </div>
        )}

        <main className="p-6 lg:p-8 space-y-6 flex-1 max-w-7xl w-full mx-auto no-scrollbar overflow-y-auto">
          <PageHeader
            title="Manajemen Kloter"
            description={`Kelola jadwal dan periode kloter keberangkatan umrah. Total terdaftar: ${kloters.length} kloter.`}
            icon={
              <TbPlaneDepartureFilled className="w-[26px] h-[26px] text-[#eab308]" />
            }
            buttonText="Tambah Kloter"
            buttonIcon={<PlusIcon />}
            buttonOnClick={openCreateForm}
          />

          <div
            className="animate-fade-in-up space-y-4"
            style={{ animationDelay: "200ms" }}
          >
            {/* Bar Pencarian Nama & Filter Tahun */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                <div className="relative w-full sm:w-72">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                    <FiSearch className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari berdasarkan nama kloter..."
                    className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-4 py-2.5 text-xs font-medium text-gray-800 placeholder:text-gray-400 shadow-2xs focus:outline-none focus:border-[#1b3167] transition-colors"
                  />
                </div>

                <select
                  value={filterYear}
                  onChange={(e) => setFilterYear(e.target.value)}
                  aria-label="Filter periode tahun kloter"
                  className="w-full sm:w-48 rounded-xl border border-gray-200 bg-white pl-4 pr-9 py-2.5 text-xs font-semibold text-gray-700 shadow-2xs focus:outline-none focus:border-[#1b3167] transition-colors"
                >
                  <option value="">Semua Tahun</option>
                  {availableYears.map((year) => (
                    <option key={year} value={year}>
                      Tahun {year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-xs text-gray-500 font-medium whitespace-nowrap">
                Menampilkan{" "}
                <span className="font-bold text-gray-800">
                  {filteredKloters.length}
                </span>{" "}
                dari{" "}
                <span className="font-bold text-gray-800">{kloters.length}</span>{" "}
                kloter
              </div>
            </div>

            {/* Tabel Daftar Kloter */}
            <div className="rounded-2xl bg-white shadow-md border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#1b3167] text-white text-xs font-bold tracking-wide">
                    <tr>
                      <th className="py-5 pl-5 pr-3 rounded-tl-xl w-14 text-center whitespace-nowrap">
                        NO
                      </th>
                      <th className="py-5 pl-4 pr-5 whitespace-nowrap">
                        NAMA KLOTER
                      </th>
                      <th className="py-5 px-4 whitespace-nowrap">
                        TANGGAL MULAI
                      </th>
                      <th className="py-5 px-4 whitespace-nowrap">
                        TANGGAL BERAKHIR
                      </th>
                      <th className="py-5 px-4 rounded-tr-xl text-center w-24 whitespace-nowrap">
                        AKSI
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {loading ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-12 text-center text-gray-400 text-xs font-semibold"
                        >
                          Memuat data kloter...
                        </td>
                      </tr>
                    ) : filteredKloters.length === 0 ? (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-12 text-center text-gray-400 text-xs font-semibold"
                        >
                          {searchQuery || filterYear
                            ? "Data kloter tidak ditemukan untuk kriteria filter yang dipilih."
                            : "Belum ada data kloter yang tersedia."}
                        </td>
                      </tr>
                    ) : (
                      filteredKloters.map((kloter, index) => (
                        <tr
                          key={kloter.id}
                          className="hover:bg-gray-50/85 transition-colors"
                        >
                          <td className="py-4 pl-5 pr-3 text-center font-semibold text-gray-500 text-xs whitespace-nowrap">
                            {index + 1}
                          </td>
                          <td className="py-4 pl-4 pr-5 font-bold text-gray-900 whitespace-nowrap">
                            {kloter.name}
                          </td>
                          {/* Badge Tanggal Mulai (Biru) */}
                          <td className="py-4 px-4 font-medium whitespace-nowrap">
                            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-200/60 shadow-2xs whitespace-nowrap">
                              {formatDateIndonesian(kloter.start_date)}
                            </span>
                          </td>
                          {/* Badge Tanggal Berakhir (Amber/Kuning) */}
                          <td className="py-4 px-4 font-medium whitespace-nowrap">
                            <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200/60 shadow-2xs whitespace-nowrap">
                              {formatDateIndonesian(kloter.end_date)}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center whitespace-nowrap">
                            <div className="inline-flex items-center justify-center gap-1.5">
                              {/* Tombol Edit (Ikon) */}
                              <button
                                type="button"
                                onClick={() => openEditForm(kloter)}
                                title="Perbarui Data Kloter"
                                aria-label={`Perbarui ${kloter.name}`}
                                className="inline-flex items-center justify-center rounded-lg border border-gray-200/90 bg-white p-2 text-gray-600 shadow-2xs hover:bg-gray-50 hover:text-[#1b3167] transition-colors"
                              >
                                <FiEdit2 className="w-3.5 h-3.5 shrink-0" />
                              </button>
                              {/* Tombol Hapus (Ikon) */}
                              <button
                                type="button"
                                onClick={() => confirmDelete(kloter)}
                                title="Hapus Data Kloter"
                                aria-label={`Hapus ${kloter.name}`}
                                className="inline-flex items-center justify-center rounded-lg border border-rose-200/90 bg-rose-50/60 p-2 text-rose-600 shadow-2xs hover:bg-rose-100 transition-colors"
                              >
                                <FiTrash2 className="w-3.5 h-3.5 shrink-0" />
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
          </div>
        </main>
      </div>

      {/* Popup Modal Form Tambah / Edit Kloter */}
      {view === 1 && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-xl border border-gray-100 overflow-hidden animate-scale-up">
            <div className="bg-[#121c2d] px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 shrink-0">
                  <TbPlaneDepartureFilled className="w-5 h-5 text-amber-400" />
                </div>
                <h2 className="text-sm font-bold">
                  {editingId ? "Perbarui Data Kloter" : "Tambah Kloter Baru"}
                </h2>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="name"
                    className="mb-1.5 block text-xs font-bold text-gray-700"
                  >
                    Nama Kloter <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Masukkan nama kloter"
                    required
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#121c2d]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="start_date"
                      className="mb-1.5 block text-xs font-bold text-gray-700"
                    >
                      Tanggal Mulai <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="start_date"
                      name="start_date"
                      type="date"
                      value={form.start_date}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-xs text-gray-900 focus:outline-none focus:border-[#121c2d]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="end_date"
                      className="mb-1.5 block text-xs font-bold text-gray-700"
                    >
                      Tanggal Berakhir <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="end_date"
                      name="end_date"
                      type="date"
                      value={form.end_date}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-gray-200 px-4 py-3 text-xs text-gray-900 focus:outline-none focus:border-[#121c2d]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-xs font-bold text-white bg-[#121c2d] hover:bg-[#1a2942] rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Menyimpan..."
                    : editingId
                    ? "Simpan Perubahan"
                    : "Simpan Kloter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Popup Modal Konfirmasi Hapus */}
      {confirmModal.show && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100 space-y-4 text-center animate-scale-up">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <FiTrash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Konfirmasi Penghapusan Kloter
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Apakah Anda yakin ingin menghapus kloter{" "}
                <span className="font-bold text-gray-800">
                  "{confirmModal.name}"
                </span>
                ? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  setConfirmModal({ show: false, id: null, name: "" })
                }
                className="px-4 py-2.5 text-xs font-bold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2.5 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors"
              >
                Hapus Data
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}