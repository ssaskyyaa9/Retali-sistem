import { supabase } from "./supabase";
import { fileToBase64 } from "./uploadCover";

/**
 * Mengunggah file PDF ke Supabase Storage (bucket 'dokumen', fallback ke 'persiapan')
 * Jika gagal mengunggah ke bucket, otomatis fallback ke base64 Data URL
 */
export async function uploadPdfFile(file) {
  if (!file) return null;

  const cleanFileName = `doc-${Date.now()}-${Math.random()
    .toString(36)
    .substring(2, 8)}.pdf`;

  for (const bucket of ["dokumen", "persiapan"]) {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .upload(cleanFileName, file, {
          contentType: "application/pdf",
          cacheControl: "3600",
          upsert: true,
        });

      if (!error) {
        const { data: urlData } = supabase.storage
          .from(bucket)
          .getPublicUrl(cleanFileName);

        return {
          url: urlData.publicUrl,
          name: file.name,
        };
      }

      console.warn(`Upload PDF ke bucket '${bucket}' gagal:`, error.message);
    } catch (err) {
      console.warn(`Storage upload exception (${bucket}):`, err);
    }
  }

  const base64Url = await fileToBase64(file);
  return {
    url: base64Url,
    name: file.name,
  };
}
