/**
 * Helper untuk menyimpan, membaca, dan memformat Penerima Dokumen Perjalanan
 * (Tour Leader & Muthawif), mengikuti pola fitur Itinerary.
 */

export async function saveDokumenRecipients({
  supabase,
  dokumenId,
  recipientType = "all",
  selectedTLs = [],
  selectedMuthawifs = [],
}) {
  if (!dokumenId) return;

  // Bersihkan rule lama terlebih dahulu (cascade menghapus dokumen_recipient_users)
  const { error: deleteErr } = await supabase
    .from("dokumen_recipient_rules")
    .delete()
    .eq("dokumen_id", dokumenId);

  if (deleteErr) {
    throw deleteErr;
  }

  if (recipientType === "all") {
    const { error } = await supabase.from("dokumen_recipient_rules").insert([
      { dokumen_id: dokumenId, recipient_role: "tour_leader", recipient_mode: "all" },
      { dokumen_id: dokumenId, recipient_role: "muthawif", recipient_mode: "all" },
    ]);
    if (error) throw error;
    return;
  }

  if (recipientType === "tour_leader_only") {
    const { error } = await supabase.from("dokumen_recipient_rules").insert([
      { dokumen_id: dokumenId, recipient_role: "tour_leader", recipient_mode: "all" },
    ]);
    if (error) throw error;
    return;
  }

  if (recipientType === "selected") {
    const { data: ruleTL, error: tlErr } = await supabase
      .from("dokumen_recipient_rules")
      .insert([
        { dokumen_id: dokumenId, recipient_role: "tour_leader", recipient_mode: "selected" },
      ])
      .select()
      .single();

    if (tlErr) throw tlErr;

    if (ruleTL && selectedTLs.length > 0) {
      const { error: tlUsersErr } = await supabase
        .from("dokumen_recipient_users")
        .insert(selectedTLs.map((uid) => ({ rule_id: ruleTL.id, profile_id: uid })));
      if (tlUsersErr) throw tlUsersErr;
    }

    const { data: ruleMuth, error: muthErr } = await supabase
      .from("dokumen_recipient_rules")
      .insert([
        { dokumen_id: dokumenId, recipient_role: "muthawif", recipient_mode: "selected" },
      ])
      .select()
      .single();

    if (muthErr) throw muthErr;

    if (ruleMuth && selectedMuthawifs.length > 0) {
      const { error: muthUsersErr } = await supabase
        .from("dokumen_recipient_users")
        .insert(selectedMuthawifs.map((uid) => ({ rule_id: ruleMuth.id, profile_id: uid })));
      if (muthUsersErr) throw muthUsersErr;
    }
  }
}

export function parseDokumenRecipients(rules = []) {
  if (!rules || rules.length === 0) {
    return {
      recipientType: "all",
      selectedTLs: [],
      selectedMuthawifs: [],
      tlNames: [],
      muthawifNames: [],
      summaryType: "Semua Petugas",
      summaryDetail: null,
    };
  }

  const tlRule = rules.find((r) => r.recipient_role === "tour_leader");
  const muthawifRule = rules.find((r) => r.recipient_role === "muthawif");

  if (tlRule?.recipient_mode === "all" && muthawifRule?.recipient_mode === "all") {
    return {
      recipientType: "all",
      selectedTLs: [],
      selectedMuthawifs: [],
      tlNames: [],
      muthawifNames: [],
      summaryType: "Semua Petugas",
      summaryDetail: null,
    };
  }

  if (
    tlRule?.recipient_mode === "all" &&
    (!muthawifRule || muthawifRule?.recipient_mode !== "selected")
  ) {
    return {
      recipientType: "tour_leader_only",
      selectedTLs: [],
      selectedMuthawifs: [],
      tlNames: [],
      muthawifNames: [],
      summaryType: "Semua Tour Leader",
      summaryDetail: null,
    };
  }

  const selectedTLs = [];
  const selectedMuthawifs = [];
  const tlNames = [];
  const muthawifNames = [];

  rules.forEach((rule) => {
    (rule.dokumen_recipient_users || []).forEach((u) => {
      const role = u.profiles?.role || rule.recipient_role;
      const name = u.profiles?.username || "Petugas";
      if (role === "tour_leader") {
        selectedTLs.push(u.profile_id);
        tlNames.push(name);
      } else if (role === "muthawif") {
        selectedMuthawifs.push(u.profile_id);
        muthawifNames.push(name);
      }
    });
  });

  return {
    recipientType: "selected",
    selectedTLs,
    selectedMuthawifs,
    tlNames,
    muthawifNames,
    summaryType: "Pengguna Tertentu",
    summaryDetail: `(${selectedTLs.length} TL, ${selectedMuthawifs.length} Muthawif)`,
  };
}

export function canUserViewDokumen(rules = [], userId, userRole, isAdmin = false) {
  if (isAdmin) return true;
  if (!rules || rules.length === 0) return true;

  return rules.some((rule) => {
    if (rule.recipient_role !== userRole) return false;
    if (rule.recipient_mode === "all") return true;
    return (rule.dokumen_recipient_users || []).some((u) => u.profile_id === userId);
  });
}
