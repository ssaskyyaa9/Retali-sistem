"use client";
import React, { useState, useEffect } from "react";
import Topbar from "@/app/components/Topbar";
import PageHeader from "@/app/components/PageHeader";
import { FaRegFilePdf, FaPenToSquare, FaTrashCan, FaFolderOpen } from "react-icons/fa6";
import { HiDocumentText } from "react-icons/hi2";
import { PlusIcon } from "@/app/components/CustomIcons";
import { FiCheckCircle, FiAlertCircle, FiExternalLink, FiUsers } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { exportMateriToPDF } from "@/lib/exportPdf";
import { parseDokumenRecipients, canUserViewDokumen } from "@/lib/dokumenRecipients";

export default function DokumenDokumenPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [dokumenList, setDokumenList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [exportingId, setExportingId] = useState(null);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  const confirmDelete = (item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("dokumen_perjalanan")
        .delete()
        .eq("id", itemToDelete.id);

      if (error) {
        console.error("Gagal menghapus dokumen:", error.message);
        showToast(`Gagal menghapus dokumen: ${error.message}`, "error");
        return;
      }

      setDokumenList((prev) => prev.filter((d) => d.id !== itemToDelete.id));
      setDeleteModalOpen(false);
      setItemToDelete(null);
      showToast("Dokumen perjalanan berhasil dihapus.", "success");
    } catch (err) {
      console.error("Error deleting:", err);
      showToast("Terjadi kesalahan saat menghapus dokumen.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        let currentUserId = null;
        let currentUserRole = null;
        let userIsAdmin = false;

        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          currentUserId = user.id;
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

          if (profile) {
            currentUserRole = profile.role;
            userIsAdmin = profile.role === "admin";
            setIsAdmin(userIsAdmin);
          }
        }

        let { data, error } = await supabase
          .from("dokumen_perjalanan")
          .select(`
            id, title, sub_title, description, content, cover, attachment_url, pdf_url, pdf_name,
            dokumen_recipient_rules (
              id,
              recipient_role,
              recipient_mode,
              dokumen_recipient_users (
                profile_id,
                profiles (id, username, role)
              )
            )
          `)
          .order("created_at", { ascending: false });

        if (error && error.message?.includes("dokumen_recipient_rules")) {
          const fallback = await supabase
            .from("dokumen_perjalanan")
            .select("id, title, sub_title, description, content, cover, attachment_url, pdf_url, pdf_name")
            .order("created_at", { ascending: false });
          data = fallback.data;
          error = fallback.error;
        }

        if (error) throw error;

        if (data) {
          const visibleDocs = data.filter((doc) =>
            canUserViewDokumen(
              doc.dokumen_recipient_rules,
              currentUserId,
              currentUserRole,
              userIsAdmin
            )
          );
          setDokumenList(visibleDocs);
        }
      } catch (err) {
        console.error("Gagal memuat data dokumen:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    if (typeof window !== "undefined") {
      const flash = sessionStorage.getItem("flash_toast");
      if (flash) {
        sessionStorage.removeItem("flash_toast");
        const timer = setTimeout(() => {
          try {
            const parsed = JSON.parse(flash);
            showToast(parsed.message, parsed.type || "success");
          } catch {
            showToast(flash, "success");
          }
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleExportPDF = async (item, e) => {
    e.stopPropagation();

    let dataToExport = item;
    if (!dataToExport.content && dataToExport.id) {
      try {
        const { data } = await supabase
          .from("dokumen_perjalanan")
          .select("id, title, sub_title, description, content, cover, attachment_url")
          .eq("id", dataToExport.id)
          .single();
        if (data) {
          dataToExport = data;
        }
      } catch (err) {
        console.error("Gagal memuat detail dokumen untuk PDF:", err);
      }
    }

    try {
      setExportingId(item.id);
      exportMateriToPDF({
        title: dataToExport.title,
        sub_title: dataToExport.sub_title,
        description: dataToExport.description,
        content: dataToExport.content,
        cover: dataToExport.cover || dataToExport.attachment_url,
        onAfterPrint: () => {
          setExportingId(null);
          showToast("Dokumen berhasil diekspor ke PDF!", "success");
        },
        onError: (err) => {
          setExportingId(null);
          showToast("Gagal mengekspor PDF: " + err.message, "error");
        },
      });
    } catch (err) {
      console.error("Export PDF error:", err);
      setExportingId(null);
      showToast("Gagal mengekspor PDF: " + err.message, "error");
    }
  };

  return (
    <div className="w-full bg-[#f8fafc] h-screen overflow-hidden flex flex-col">
      <Topbar
        title="Dokumen-Dokumen"
        breadcrumbs={["Dashboard", "Dokumen Perjalanan", "Dokumen-Dokumen"]}
      />

      <div className="flex-1 overflow-y-auto px-6 py-8 md:p-10 w-full max-w-5xl no-scrollbar mx-auto">
        <PageHeader
          title="Dokumen-Dokumen Perjalanan"
          description="Kelola dokumen perjalanan umroh & haji, mulai dari panduan tertulis lengkap dengan gambar cover hingga lampiran file PDF."
          icon={<FaFolderOpen className="w-[26px] h-[26px] text-[#eab308]" />}
          buttonText={isAdmin ? "Tambah Dokumen" : undefined}
          buttonIcon={
            isAdmin ? <PlusIcon className="w-[16px] h-[16px]" /> : undefined
          }
          buttonOnClick={
            isAdmin ? () => router.push("/dokumen-dokumen/tambah") : undefined
          }
        />

        {/* DAFTAR DOKUMEN */}
        <div className="space-y-4 mt-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mb-3"></div>
              <p className="text-sm text-gray-500 font-medium">
                Memuat daftar dokumen...
              </p>
            </div>
          ) : dokumenList.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm px-4">
              <HiDocumentText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <h3 className="text-base font-semibold text-gray-800">
                Belum ada dokumen
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Belum ada dokumen perjalanan yang tersedia saat ini.
              </p>
            </div>
          ) : (
            dokumenList.map((item) => {
              const penerima = parseDokumenRecipients(item.dokumen_recipient_rules);
              return (
              <div
                key={item.id}
                onClick={() => router.push(`/dokumen-dokumen/${item.id}`)}
                className="bg-white rounded-2xl shadow-xs border border-gray-200/80 p-6 md:p-7 relative transition-all duration-200 cursor-pointer hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5 group"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Kiri: Cover & Info */}
                  <div className="flex items-center gap-4 flex-1 min-w-0 pr-2">
                    <div className="w-18 h-18 sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-2xl shrink-0 overflow-hidden border border-gray-200 bg-slate-50 flex items-center justify-center p-1.5 shadow-2xs group-hover:border-amber-300/80 transition-colors">
                      {item.cover || item.attachment_url ? (
                        <img
                          src={item.cover || item.attachment_url}
                          alt={item.title || "Cover"}
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <img
                          src="/logoretali-ungu.png"
                          alt="Retali Logo"
                          className="w-10 h-10 md:w-11 md:h-11 object-contain grayscale opacity-30 group-hover:opacity-40 transition-opacity"
                        />
                      )}
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl md:text-2xl font-bold text-[#0f172a] tracking-tight group-hover:text-amber-600 transition-colors">
                          {item.title}
                        </h2>
                        {item.pdf_url && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
                            <FaRegFilePdf className="w-3 h-3" />
                            PDF Terlampir
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-[#263754] border border-blue-200/70">
                          <FiUsers className="w-3 h-3" />
                          {penerima.summaryType}
                          {penerima.summaryDetail ? ` ${penerima.summaryDetail}` : ""}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 font-normal leading-relaxed line-clamp-2">
                        {item.description ||
                          item.sub_title ||
                          "Belum ada deskripsi untuk dokumen ini."}
                      </p>
                    </div>
                  </div>

                  {/* Kanan: Tombol Aksi */}
                  <div className="shrink-0 self-end md:self-center pt-2 md:pt-0 flex flex-wrap items-center gap-2">
                    {item.pdf_url && (
                      <a
                        href={item.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs px-3.5 py-2.5 rounded-lg font-medium transition-all border border-rose-200/80 flex items-center gap-2 shadow-xs"
                        title="Buka File PDF"
                      >
                        <FiExternalLink className="w-3.5 h-3.5 text-rose-600" />
                        Buka PDF
                      </a>
                    )}

                    {(item.content || !item.pdf_url) && (
                      <button
                        type="button"
                        disabled={exportingId === item.id}
                        onClick={(e) => handleExportPDF(item, e)}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs px-3.5 py-2.5 rounded-lg font-medium transition-all cursor-pointer border border-transparent flex items-center gap-2 shadow-xs disabled:opacity-60"
                        title="Export to PDF"
                      >
                        <FaRegFilePdf className="w-3.5 h-3.5 text-red-500" />
                        {exportingId === item.id ? "Menyiapkan PDF..." : "Export to pdf"}
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/dokumen-dokumen/${item.id}?edit=true`);
                        }}
                        className="bg-[#263754] hover:bg-[#1e293b] text-white text-xs px-3.5 py-2.5 rounded-lg font-semibold transition-all cursor-pointer shadow-xs flex items-center gap-1.5"
                        title="Edit Dokumen"
                      >
                        <FaPenToSquare className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          confirmDelete(item);
                        }}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs px-3.5 py-2.5 rounded-lg font-semibold transition-all cursor-pointer border border-rose-200/80 flex items-center gap-1.5 shadow-xs"
                        title="Hapus Dokumen"
                      >
                        <FaTrashCan className="w-3.5 h-3.5 text-rose-600" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal Konfirmasi Hapus */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100 space-y-4 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <FaTrashCan className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Hapus Dokumen Perjalanan</h3>
              <p className="text-xs text-gray-500 mt-1">
                Apakah Anda yakin ingin menghapus dokumen <span className="font-bold text-gray-800">&quot;{itemToDelete?.title}&quot;</span> secara permanen?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2.5 text-xs font-bold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDelete}
                className="px-4 py-2.5 text-xs font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast.show && (
        <div className="fixed top-6 right-6 z-50 animate-bounce">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-bold ${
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
