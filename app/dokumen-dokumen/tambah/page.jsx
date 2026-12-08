"use client";
import React, { useState, useEffect } from "react";
import Topbar from "@/app/components/Topbar";
import { FaArrowLeft, FaCheck } from "react-icons/fa6";
import { FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import CoverImageUpload from "@/app/components/CoverImageUpload";
import PdfFileUpload from "@/app/components/PdfFileUpload";
import DokumenRecipientSelector from "@/app/components/DokumenRecipientSelector";
import { uploadCoverImage } from "@/lib/uploadCover";
import { uploadPdfFile } from "@/lib/uploadPdf";
import { saveDokumenRecipients } from "@/lib/dokumenRecipients";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

export default function TambahDokumenPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 3500);
  };

  const [form, setForm] = useState({
    title: "",
    subjudul: "",
    deskripsiSingkat: "",
    konten: "",
  });
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [pdfName, setPdfName] = useState("");

  const [tourleaders, setTourleaders] = useState([]);
  const [muthawifs, setMuthawifs] = useState([]);
  const [recipientType, setRecipientType] = useState("all");
  const [selectedTLs, setSelectedTLs] = useState([]);
  const [selectedMuthawifs, setSelectedMuthawifs] = useState([]);

  useEffect(() => {
    const fetchPetugas = async () => {
      try {
        const [{ data: tls }, { data: muths }] = await Promise.all([
          supabase.from("profiles").select("id, username, role").eq("role", "tour_leader"),
          supabase.from("profiles").select("id, username, role").eq("role", "muthawif"),
        ]);
        if (tls) setTourleaders(tls);
        if (muths) setMuthawifs(muths);
      } catch (err) {
        console.warn("Gagal memuat daftar petugas:", err.message);
      }
    };
    fetchPetugas();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.title || !form.title.trim()) {
      showToast("Judul Dokumen wajib diisi!", "error");
      return;
    }

    const hasContent =
      form.konten && form.konten !== "<p><br></p>" && form.konten.trim() !== "";

    if (!hasContent && !pdfFile) {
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

    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      let uploadedCoverUrl = null;
      if (coverFile) {
        uploadedCoverUrl = await uploadCoverImage(coverFile);
      }

      let uploadedPdfUrl = null;
      let uploadedPdfName = null;
      if (pdfFile) {
        const pdfRes = await uploadPdfFile(pdfFile);
        if (pdfRes) {
          uploadedPdfUrl = pdfRes.url;
          uploadedPdfName = pdfRes.name;
        }
      }

      const payload = {
        title: form.title.trim(),
        sub_title: form.subjudul ? form.subjudul.trim() : null,
        description: form.deskripsiSingkat
          ? form.deskripsiSingkat.trim()
          : null,
        content: hasContent ? form.konten : "",
        cover: uploadedCoverUrl,
        attachment_url: uploadedCoverUrl,
        pdf_url: uploadedPdfUrl,
        pdf_name: uploadedPdfName,
        category: "dokumen",
        visibility: "public",
        is_published: true,
        created_by: user ? user.id : null,
      };

      const { data: newDoc, error } = await supabase
        .from("dokumen_perjalanan")
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      if (newDoc?.id) {
        await saveDokumenRecipients({
          supabase,
          dokumenId: newDoc.id,
          recipientType,
          selectedTLs,
          selectedMuthawifs,
        });
      }

      sessionStorage.setItem(
        "flash_toast",
        JSON.stringify({
          message: "Dokumen perjalanan berhasil ditambahkan!",
          type: "success",
        })
      );
      router.push("/dokumen-dokumen");
    } catch (err) {
      console.error("Gagal menyimpan ke Supabase:", err);
      showToast(`Gagal menyimpan: ${err.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-[#f8fafc] h-screen overflow-hidden flex flex-col">
      <Topbar
        title="Dokumen-Dokumen"
        breadcrumbs={[
          "Dashboard",
          "Dokumen Perjalanan",
          "Dokumen-Dokumen",
          "Tambah Dokumen",
        ]}
      />

      <div className="flex-1 overflow-y-auto p-10 w-full max-w-5xl no-scrollbar mx-auto">
        <div className="mb-6">
          <button
            onClick={() => router.push("/dokumen-dokumen")}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50 flex items-center gap-2 transition font-medium shadow-sm group cursor-pointer"
          >
            <FaArrowLeft className="w-4 h-4 text-gray-500 group-hover:-translate-x-0.5 transition-transform" />
            Kembali
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 md:p-10">
          <h1 className="text-2xl font-extrabold text-[#0f172a] mb-6">
            Tambah Dokumen Perjalanan Baru
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Judul Dokumen -> kolom title */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Judul Dokumen
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Masukkan judul dokumen..."
                className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-800 focus:ring-2 focus:ring-[#263754] focus:border-transparent outline-none transition bg-white"
              />
            </div>

            {/* Subjudul -> kolom sub_title */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Subjudul (Opsional)
              </label>
              <input
                type="text"
                value={form.subjudul}
                onChange={(e) => setForm({ ...form, subjudul: e.target.value })}
                placeholder="Masukkan subjudul..."
                className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-800 focus:ring-2 focus:ring-[#263754] focus:border-transparent outline-none transition bg-white"
              />
            </div>

            {/* Deskripsi Singkat -> kolom description */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Deskripsi Singkat (Opsional)
              </label>
              <input
                type="text"
                value={form.deskripsiSingkat}
                onChange={(e) =>
                  setForm({ ...form, deskripsiSingkat: e.target.value })
                }
                placeholder="Masukkan deskripsi singkat dokumen..."
                className="w-full border border-gray-300 rounded-xl p-3 text-sm text-gray-800 focus:ring-2 focus:ring-[#263754] focus:border-transparent outline-none transition bg-white"
              />
            </div>

            {/* Penerima Dokumen */}
            <DokumenRecipientSelector
              recipientType={recipientType}
              onRecipientTypeChange={setRecipientType}
              tourleaders={tourleaders}
              muthawifs={muthawifs}
              selectedTLs={selectedTLs}
              onSelectedTLsChange={setSelectedTLs}
              selectedMuthawifs={selectedMuthawifs}
              onSelectedMuthawifsChange={setSelectedMuthawifs}
              disabled={loading}
            />

            {/* Foto Cover Dokumen */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Foto Cover Dokumen (Opsional)
              </label>
              <CoverImageUpload
                coverUrl={coverPreview}
                disabled={loading}
                onCoverChange={(file, previewUrl) => {
                  setCoverFile(file);
                  setCoverPreview(previewUrl);
                }}
                onCoverRemove={() => {
                  setCoverFile(null);
                  setCoverPreview(null);
                }}
              />
            </div>

            {/* Upload File PDF */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Upload File PDF (Opsional)
              </label>
              <PdfFileUpload
                pdfUrl={pdfPreview}
                pdfName={pdfName}
                disabled={loading}
                onPdfChange={(file, previewUrl, fileName) => {
                  setPdfFile(file);
                  setPdfPreview(previewUrl);
                  setPdfName(fileName);
                }}
                onPdfRemove={() => {
                  setPdfFile(null);
                  setPdfPreview(null);
                  setPdfName("");
                }}
              />
            </div>

            {/* Editor Konten -> kolom content */}
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                Isi / Keterangan Dokumen
              </label>
              <div className="bg-white rounded-xl overflow-hidden border border-gray-300 [&_.ql-editor]:text-gray-900 [&_.ql-editor.ql-blank::before]:text-gray-400">
                <ReactQuill
                  theme="snow"
                  value={form.konten}
                  onChange={(value) => setForm({ ...form, konten: value })}
                  modules={modules}
                  placeholder="Tuliskan isi dokumen atau catatan tambahan di sini..."
                  className="h-64 mb-12"
                />
              </div>
            </div>

            {/* Tombol Aksi */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => router.push("/dokumen-dokumen")}
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-5 py-2.5 rounded-lg text-xs font-semibold transition shadow-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-[#263754] hover:bg-[#1e293b] text-white px-6 py-2.5 rounded-lg text-xs font-semibold transition shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <FaCheck className="w-3.5 h-3.5" />
                {loading ? "Menyimpan..." : "Simpan Dokumen Baru"}
              </button>
            </div>
          </form>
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
    </div>
  );
}
