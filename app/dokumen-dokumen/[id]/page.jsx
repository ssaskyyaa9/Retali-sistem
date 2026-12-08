"use client";
import React, { useState, useEffect } from "react";
import Topbar from "@/app/components/Topbar";
import {
  FaArrowLeft,
  FaPenToSquare,
  FaRegFilePdf,
  FaCheck,
  FaTrashCan,
} from "react-icons/fa6";
import {
  FiCheckCircle,
  FiAlertCircle,
  FiExternalLink,
  FiDownload,
  FiFileText,
  FiUsers,
} from "react-icons/fi";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import CoverImageUpload from "@/app/components/CoverImageUpload";
import PdfFileUpload from "@/app/components/PdfFileUpload";
import DokumenRecipientSelector from "@/app/components/DokumenRecipientSelector";
import { uploadCoverImage } from "@/lib/uploadCover";
import { uploadPdfFile } from "@/lib/uploadPdf";
import { saveDokumenRecipients, parseDokumenRecipients } from "@/lib/dokumenRecipients";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";
import { exportMateriToPDF } from "@/lib/exportPdf";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

export default function DetailDokumenPage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("edit") === "true") {
        const timer = setTimeout(() => setIsEditing(true), 0);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const { error } = await supabase
        .from("dokumen_perjalanan")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Gagal menghapus dokumen:", error.message);
        showToast(`Gagal menghapus dokumen: ${error.message}`, "error");
        return;
      }

      setShowDeleteModal(false);
      sessionStorage.setItem(
        "flash_toast",
        JSON.stringify({
          message: "Dokumen perjalanan berhasil dihapus.",
          type: "success",
        })
      );
      router.push("/dokumen-dokumen");
    } catch (err) {
      console.error("Error deleting:", err);
      showToast("Terjadi kesalahan saat menghapus dokumen.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const [dokumen, setDokumen] = useState({
    id: "",
    title: "",
    sub_title: "",
    description: "",
    content: "",
    cover: null,
    pdf_url: null,
    pdf_name: "",
  });
  const [newCoverFile, setNewCoverFile] = useState(null);
  const [newPdfFile, setNewPdfFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const [tourleaders, setTourleaders] = useState([]);
  const [muthawifs, setMuthawifs] = useState([]);
  const [recipientType, setRecipientType] = useState("all");
  const [selectedTLs, setSelectedTLs] = useState([]);
  const [selectedMuthawifs, setSelectedMuthawifs] = useState([]);
  const [recipientSummary, setRecipientSummary] = useState({
    summaryType: "Semua Petugas",
    summaryDetail: null,
    tlNames: [],
    muthawifNames: [],
  });

  const modules = {
    toolbar: [
      [{ header: [1, 2, 3, 4, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ align: [] }],
      [{ list: "ordered" }, { list: "bullet" }],
      [{ indent: "-1" }, { indent: "+1" }],
      ["clean"],
    ],
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

          if (profile) {
            setIsAdmin(profile.role === "admin");
          }
        }

        const [{ data: tls }, { data: muths }] = await Promise.all([
          supabase.from("profiles").select("id, username, role").eq("role", "tour_leader"),
          supabase.from("profiles").select("id, username, role").eq("role", "muthawif"),
        ]);
        if (tls) setTourleaders(tls);
        if (muths) setMuthawifs(muths);

        let { data: dataDokumen, error } = await supabase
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
          .eq("id", id)
          .single();

        if (error && error.message?.includes("dokumen_recipient_rules")) {
          const fallback = await supabase
            .from("dokumen_perjalanan")
            .select("id, title, sub_title, description, content, cover, attachment_url, pdf_url, pdf_name")
            .eq("id", id)
            .single();
          dataDokumen = fallback.data;
          error = fallback.error;
        }

        if (error) throw error;

        if (dataDokumen) {
          setDokumen({
            id: dataDokumen.id,
            title: dataDokumen.title || "",
            sub_title: dataDokumen.sub_title || "",
            description: dataDokumen.description || "",
            content: dataDokumen.content || "",
            cover: dataDokumen.cover || dataDokumen.attachment_url || null,
            pdf_url: dataDokumen.pdf_url || null,
            pdf_name: dataDokumen.pdf_name || "",
          });

          const parsed = parseDokumenRecipients(dataDokumen.dokumen_recipient_rules);
          setRecipientType(parsed.recipientType);
          setSelectedTLs(parsed.selectedTLs);
          setSelectedMuthawifs(parsed.selectedMuthawifs);
          setRecipientSummary({
            summaryType: parsed.summaryType,
            summaryDetail: parsed.summaryDetail,
            tlNames: parsed.tlNames,
            muthawifNames: parsed.muthawifNames,
          });
        }
      } catch (err) {
        console.error("Gagal memuat data dari Supabase:", err);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchData();
  }, [id]);

  const formatContent = (html) => {
    if (!html) return "";
    return html.replace(/&nbsp;/g, " ").replace(/\u00a0/g, " ");
  };

  const handleSave = async () => {
    try {
      if (!dokumen.title || !dokumen.title.trim()) {
        showToast("Judul Dokumen wajib diisi!", "error");
        return;
      }

      const hasContent =
        dokumen.content &&
        dokumen.content !== "<p><br></p>" &&
        dokumen.content.trim() !== "";

      if (!hasContent && !dokumen.pdf_url && !newPdfFile) {
        showToast(
          "Isi Dokumen atau File PDF wajib diisi minimal salah satu!",
          "error"
        );
        return;
      }

      if (
        recipientType === "selected" &&
        selectedTLs.length === 0 &&
        selectedMuthawifs.length === 0
      ) {
        showToast(
          "Pilih minimal satu Tour Leader atau Muthawif sebagai penerima dokumen!",
          "error"
        );
        return;
      }

      setSaving(true);
      let finalCover = dokumen.cover;
      if (newCoverFile) {
        finalCover = await uploadCoverImage(newCoverFile);
      }

      let finalPdfUrl = dokumen.pdf_url;
      let finalPdfName = dokumen.pdf_name || null;
      if (newPdfFile) {
        const pdfRes = await uploadPdfFile(newPdfFile);
        if (pdfRes) {
          finalPdfUrl = pdfRes.url;
          finalPdfName = pdfRes.name;
        }
      }

      const payload = {
        title: dokumen.title.trim(),
        sub_title: dokumen.sub_title ? dokumen.sub_title.trim() : null,
        description: dokumen.description ? dokumen.description.trim() : null,
        content: hasContent ? dokumen.content : "",
        cover: finalCover,
        attachment_url: finalCover,
        pdf_url: finalPdfUrl,
        pdf_name: finalPdfName,
      };

      const { data, error } = await supabase
        .from("dokumen_perjalanan")
        .update(payload)
        .eq("id", id)
        .select();

      if (error) {
        console.error("Supabase Update Error:", error);
        showToast(`Gagal menyimpan: ${error.message}`, "error");
        return;
      }

      if (!data || data.length === 0) {
        showToast(
          "Gagal update: Terhalang aturan RLS Supabase (Pastikan Policy UPDATE sudah dibuat).",
          "error"
        );
        return;
      }

      await saveDokumenRecipients({
        supabase,
        dokumenId: id,
        recipientType,
        selectedTLs,
        selectedMuthawifs,
      });

      const updatedTlNames = tourleaders
        .filter((tl) => selectedTLs.includes(tl.id))
        .map((tl) => tl.username || "TL");
      const updatedMuthNames = muthawifs
        .filter((m) => selectedMuthawifs.includes(m.id))
        .map((m) => m.username || "Muthawif");

      setRecipientSummary({
        summaryType:
          recipientType === "all"
            ? "Semua Petugas"
            : recipientType === "tour_leader_only"
            ? "Semua Tour Leader"
            : "Pengguna Tertentu",
        summaryDetail:
          recipientType === "selected"
            ? `(${selectedTLs.length} TL, ${selectedMuthawifs.length} Muthawif)`
            : null,
        tlNames: updatedTlNames,
        muthawifNames: updatedMuthNames,
      });

      setDokumen((prev) => ({
        ...prev,
        cover: finalCover,
        pdf_url: finalPdfUrl,
        pdf_name: finalPdfName || "",
      }));
      setNewCoverFile(null);
      setNewPdfFile(null);
      setIsEditing(false);
      showToast("Dokumen perjalanan berhasil disimpan!", "success");
    } catch (err) {
      console.error("System Error:", err);
      showToast("Terjadi kesalahan sistem saat menyimpan.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleExportPDF = () => {
    try {
      setIsExporting(true);
      exportMateriToPDF({
        title: dokumen.title || `Dokumen ${id}`,
        sub_title: dokumen.sub_title,
        description: dokumen.description,
        content: dokumen.content,
        cover: dokumen.cover,
        onAfterPrint: () => {
          setIsExporting(false);
          showToast("Dokumen berhasil diekspor ke PDF!", "success");
        },
        onError: (err) => {
          setIsExporting(false);
          showToast("Gagal mengekspor PDF: " + err.message, "error");
        },
      });
    } catch (err) {
      console.error("Export error:", err);
      setIsExporting(false);
      showToast("Gagal mengekspor PDF: " + err.message, "error");
    }
  };

  if (loading) {
    return (
      <div className="w-full bg-[#f8fafc] h-screen flex items-center justify-center text-gray-500 font-medium">
        Memuat data dokumen...
      </div>
    );
  }

  const hasRichContent =
    dokumen.content &&
    dokumen.content !== "<p><br></p>" &&
    dokumen.content.trim() !== "";

  return (
    <div className="w-full bg-[#f8fafc] min-h-screen overflow-x-hidden flex flex-col">
      <Topbar
        title="Dokumen-Dokumen"
        breadcrumbs={[
          "Dashboard",
          "Dokumen Perjalanan",
          "Dokumen-Dokumen",
          dokumen.title || `Dokumen`,
        ]}
      />

      <div className="flex-1 overflow-y-auto p-6 md:p-10 w-full max-w-5xl mx-auto">
        {/* Tombol Kembali */}
        <div className="mb-6 print:hidden">
          <button
            onClick={() => router.push("/dokumen-dokumen")}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50 flex items-center gap-2 transition font-medium shadow-sm group cursor-pointer"
          >
            <FaArrowLeft className="w-4 h-4 text-gray-500 group-hover:-translate-x-0.5 transition-transform" />
            Kembali ke Daftar Dokumen
          </button>
        </div>

        {/* CONTAINER UTAMA DETAIL DOKUMEN */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 md:p-10 w-full box-border">
          {/* HEADER ATAS */}
          <div className="flex flex-wrap justify-between items-center gap-4 pb-6 border-b border-gray-100 mb-6 print:hidden">
            <span className="text-xs font-bold tracking-wider text-[#263754] uppercase bg-blue-50 px-2.5 py-1 rounded-md">
              Dokumen Perjalanan
            </span>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isEditing && (
                <>
                  {isAdmin && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="bg-[#263754] hover:bg-[#1e293b] text-white text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-2 font-semibold shadow-sm cursor-pointer"
                    >
                      <FaPenToSquare className="w-3.5 h-3.5" />
                      Edit Dokumen
                    </button>
                  )}

                  {dokumen.pdf_url && (
                    <a
                      href={dokumen.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-2 font-semibold border border-rose-200 cursor-pointer"
                    >
                      <FiExternalLink className="w-3.5 h-3.5 text-rose-600" />
                      Buka File PDF
                    </a>
                  )}

                  {(hasRichContent || !dokumen.pdf_url) && (
                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleExportPDF}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-2 font-semibold border border-gray-200 cursor-pointer disabled:opacity-60"
                    >
                      <FaRegFilePdf className="w-3.5 h-3.5 text-red-500" />
                      {isExporting ? "Menyiapkan PDF..." : "Export to PDF"}
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      onClick={() => setShowDeleteModal(true)}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs px-4 py-2 rounded-lg transition-all flex items-center gap-2 font-semibold border border-rose-200 cursor-pointer"
                    >
                      <FaTrashCan className="w-3.5 h-3.5 text-rose-600" />
                      Hapus Dokumen
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* KONTEN UTAMA */}
          <div className="w-full">
            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Judul Dokumen
                  </label>
                  <input
                    type="text"
                    value={dokumen.title}
                    onChange={(e) =>
                      setDokumen({ ...dokumen, title: e.target.value })
                    }
                    className="text-xl font-bold text-gray-900 border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#263754] w-full bg-white"
                    placeholder="Judul dokumen..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Subjudul (Opsional)
                  </label>
                  <input
                    type="text"
                    value={dokumen.sub_title}
                    onChange={(e) =>
                      setDokumen({ ...dokumen, sub_title: e.target.value })
                    }
                    className="text-sm text-gray-900 border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#263754] w-full bg-white"
                    placeholder="Masukkan subjudul..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                    Deskripsi Singkat (Opsional)
                  </label>
                  <input
                    type="text"
                    value={dokumen.description}
                    onChange={(e) =>
                      setDokumen({ ...dokumen, description: e.target.value })
                    }
                    className="text-sm text-gray-900 border border-gray-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-[#263754] w-full bg-white"
                    placeholder="Masukkan deskripsi singkat..."
                  />
                </div>

                <DokumenRecipientSelector
                  recipientType={recipientType}
                  onRecipientTypeChange={setRecipientType}
                  tourleaders={tourleaders}
                  muthawifs={muthawifs}
                  selectedTLs={selectedTLs}
                  onSelectedTLsChange={setSelectedTLs}
                  selectedMuthawifs={selectedMuthawifs}
                  onSelectedMuthawifsChange={setSelectedMuthawifs}
                  disabled={saving}
                />

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Foto Cover Dokumen (Opsional)
                  </label>
                  <CoverImageUpload
                    coverUrl={dokumen.cover}
                    disabled={saving}
                    onCoverChange={(file, previewUrl) => {
                      setNewCoverFile(file);
                      setDokumen({ ...dokumen, cover: previewUrl });
                    }}
                    onCoverRemove={() => {
                      setNewCoverFile(null);
                      setDokumen({ ...dokumen, cover: null });
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Upload File PDF (Opsional)
                  </label>
                  <PdfFileUpload
                    pdfUrl={dokumen.pdf_url}
                    pdfName={dokumen.pdf_name}
                    disabled={saving}
                    onPdfChange={(file, previewUrl, fileName) => {
                      setNewPdfFile(file);
                      setDokumen({
                        ...dokumen,
                        pdf_url: previewUrl,
                        pdf_name: fileName,
                      });
                    }}
                    onPdfRemove={() => {
                      setNewPdfFile(null);
                      setDokumen({
                        ...dokumen,
                        pdf_url: null,
                        pdf_name: "",
                      });
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                    Isi / Keterangan Dokumen
                  </label>
                  <div className="bg-white rounded-xl overflow-hidden border border-gray-300 [&_.ql-editor]:text-gray-900 [&_.ql-editor.ql-blank::before]:text-gray-400">
                    <ReactQuill
                      theme="snow"
                      value={dokumen.content}
                      onChange={(value) =>
                        setDokumen({ ...dokumen, content: value })
                      }
                      modules={modules}
                      placeholder="Tuliskan isi dokumen di sini..."
                      className="h-64 mb-12"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    onClick={() => setIsEditing(false)}
                    disabled={saving}
                    className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-5 py-2 rounded-lg text-xs font-semibold transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-[#263754] hover:bg-[#1e293b] text-white px-6 py-2 rounded-lg text-xs font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <FaCheck className="w-3.5 h-3.5" />
                    {saving ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full space-y-4">
                <h1 className="text-2xl md:text-3xl font-extrabold text-[#0f172a] tracking-tight !not-italic break-words">
                  {dokumen.title || `Dokumen ${id}`}
                </h1>

                {dokumen.sub_title && (
                  <h2 className="text-base md:text-lg font-semibold text-gray-700 !not-italic break-words mt-1">
                    {dokumen.sub_title}
                  </h2>
                )}

                {dokumen.description && (
                  <p className="text-sm text-gray-500 font-normal !not-italic leading-relaxed break-words mt-1">
                    {dokumen.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-[#263754] border border-blue-200/70">
                    <FiUsers className="w-3.5 h-3.5" />
                    Penerima: {recipientSummary.summaryType}
                    {recipientSummary.summaryDetail ? ` ${recipientSummary.summaryDetail}` : ""}
                  </span>
                  {recipientType === "selected" &&
                    recipientSummary.tlNames.map((name, idx) => (
                      <span
                        key={`tl-${idx}`}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#1b3167]/10 text-[#1b3167]"
                      >
                        TL: {name}
                      </span>
                    ))}
                  {recipientType === "selected" &&
                    recipientSummary.muthawifNames.map((name, idx) => (
                      <span
                        key={`muth-${idx}`}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                      >
                        Muthawif: {name}
                      </span>
                    ))}
                </div>

                {dokumen.cover && (
                  <div className="w-full my-5 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3 md:p-4 flex items-center justify-center overflow-hidden">
                    <img
                      src={dokumen.cover}
                      alt={dokumen.title || "Cover Dokumen"}
                      className="w-auto h-auto max-h-[460px] max-w-full object-contain rounded-xl shadow-2xs"
                    />
                  </div>
                )}

                {dokumen.pdf_url && (
                  <div className="my-5 rounded-2xl border border-gray-200 bg-slate-50/70 p-4 space-y-4 print:hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center shrink-0">
                          <FiFileText className="w-5 h-5 text-rose-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">
                            {dokumen.pdf_name || "Lampiran Dokumen PDF"}
                          </p>
                          <p className="text-xs text-gray-500">
                            File PDF terlampir
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={dokumen.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#263754] bg-white border border-gray-200 hover:bg-gray-50 flex items-center gap-1.5 shadow-2xs transition-all"
                        >
                          <FiExternalLink className="w-3.5 h-3.5" />
                          Buka di Tab Baru
                        </a>
                        <a
                          href={dokumen.pdf_url}
                          download={dokumen.pdf_name || "dokumen.pdf"}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#263754] hover:bg-[#1e293b] flex items-center gap-1.5 shadow-2xs transition-all"
                        >
                          <FiDownload className="w-3.5 h-3.5" />
                          Unduh PDF
                        </a>
                      </div>
                    </div>

                    <div className="w-full h-[560px] rounded-xl overflow-hidden border border-gray-200 bg-white">
                      <iframe
                        src={dokumen.pdf_url}
                        title={dokumen.pdf_name || dokumen.title}
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                )}

                {hasRichContent && (
                  <>
                    <hr className="border-t border-gray-100 my-4" />
                    <div
                      className="w-full text-sm md:text-base text-gray-800 font-normal leading-relaxed break-words whitespace-normal [&_em]:italic [&_i]:italic [&_strong]:font-bold [&_b]:font-bold [&_u]:underline [&_p]:mb-4 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_li]:mb-1.5 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h1]:text-[#0f172a] [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:text-[#0f172a] [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mb-2 [&_h3]:text-[#0f172a] [&_blockquote]:border-l-4 [&_blockquote]:border-gray-300 [&_blockquote]:pl-4 [&_blockquote]:my-3 [&_blockquote]:text-gray-600 [&_.ql-align-center]:text-center [&_.ql-align-right]:text-right [&_.ql-align-justify]:text-justify [&_.ql-indent-1]:pl-6 [&_.ql-indent-2]:pl-12 [&_.ql-indent-3]:pl-18"
                      dangerouslySetInnerHTML={{
                        __html: formatContent(dokumen.content),
                      }}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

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

      {/* Modal Konfirmasi Hapus */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100 space-y-4 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
              <FaTrashCan className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Hapus Dokumen Perjalanan
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Apakah Anda yakin ingin menghapus dokumen{" "}
                <span className="font-bold text-gray-800">
                  &quot;{dokumen.title || `Dokumen ${id}`}&quot;
                </span>{" "}
                secara permanen?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteModal(false)}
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
    </div>
  );
}
