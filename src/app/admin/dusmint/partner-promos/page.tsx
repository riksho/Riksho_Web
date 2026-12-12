"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import { adminSupabase } from "@/lib/supabaseAdminClient";
import {
  Tag,
  Gift,
  Plus,
  Search,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Calendar,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Coins,
  Clock,
  ShieldCheck,
} from "lucide-react";

interface PartnerPromoCode {
  id: string;
  code: string;
  type?: "credit" | "free_pass";
  amount: number;
  duration_days?: number | null;
  plan_name?: string | null;
  max_redemptions: number | null;
  redemption_count: number;
  expires_at: string | null;
  usage_validity_hours?: number | null;
  is_active: boolean;
  is_deleted?: boolean;
  deleted_at?: string | null;
  description: string | null;
  created_at: string;
}

interface PromoStats {
  total_codes: number;
  active_codes: number;
  total_redemptions: number;
  total_value_distributed: number;
}

const isValidStrict6CharCode = (code: string) => /^[A-Z0-9]{6}$/.test(code);

export default function AdminDusmintPartnerPromosPage() {
  const [loading, setLoading] = useState(true);
  const [promos, setPromos] = useState<PartnerPromoCode[]>([]);
  const [stats, setStats] = useState<PromoStats>({
    total_codes: 0,
    active_codes: 0,
    total_redemptions: 0,
    total_value_distributed: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "credit" | "free_pass">("all");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [promoToDelete, setPromoToDelete] = useState<PartnerPromoCode | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formType, setFormType] = useState<"credit" | "free_pass">("credit");
  const [formCode, setFormCode] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDurationDays, setFormDurationDays] = useState("7");
  const [formPlanName, setFormPlanName] = useState("");
  const [formMaxRedemptions, setFormMaxRedemptions] = useState("");
  const [formExpiresAt, setFormExpiresAt] = useState("");
  const [formUsageTimerEnabled, setFormUsageTimerEnabled] = useState(false);
  const [formUsageHours, setFormUsageHours] = useState("24");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showNotification = (type: "success" | "error", text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4500);
  };

  const calculateStats = (promoList: PartnerPromoCode[]): PromoStats => ({
    total_codes: promoList.length,
    active_codes: promoList.filter((p) => p.is_active).length,
    total_redemptions: promoList.reduce((sum, p) => sum + (p.redemption_count || 0), 0),
    total_value_distributed: promoList.reduce(
      (sum, p) => sum + (p.redemption_count || 0) * Number(p.amount || 0),
      0
    ),
  });

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/admin/dusmint/partner-promos");
      if (res?.promos) {
        setPromos(res.promos);
        setStats(res.stats || calculateStats(res.promos));
        setLoading(false);
        return;
      }
    } catch {
      // Fallback to direct Supabase query
    }

    try {
      const { data: supaPromos, error: supaErr } = await adminSupabase
        .from("vendor_promo_codes")
        .select("*")
        .or("is_deleted.is.null,is_deleted.eq.false")
        .order("created_at", { ascending: false });

      if (supaErr) throw supaErr;
      const list = supaPromos || [];
      setPromos(list);
      setStats(calculateStats(list));
    } catch (err: any) {
      showNotification("error", err?.message || "Failed to load partner promo codes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  // Generate strict 6-character letter + number combo (e.g. 4 letters + 2 digits shuffled)
  const generateRandomCode = () => {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const digits = "23456789";
    const chars = [
      letters.charAt(Math.floor(Math.random() * letters.length)),
      letters.charAt(Math.floor(Math.random() * letters.length)),
      letters.charAt(Math.floor(Math.random() * letters.length)),
      letters.charAt(Math.floor(Math.random() * letters.length)),
      digits.charAt(Math.floor(Math.random() * digits.length)),
      digits.charAt(Math.floor(Math.random() * digits.length)),
    ];
    for (let i = chars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    setFormCode(chars.join(""));
    setFormError("");
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const resetForm = () => {
    setFormType("credit");
    setFormCode("");
    setFormAmount("");
    setFormDurationDays("7");
    setFormPlanName("");
    setFormMaxRedemptions("");
    setFormExpiresAt("");
    setFormUsageTimerEnabled(false);
    setFormUsageHours("24");
    setFormDescription("");
    setFormIsActive(true);
    setFormError("");
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = formCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

    if (!cleanCode) {
      setFormError("Please enter or generate a 6-character promo code.");
      return;
    }
    if (!isValidStrict6CharCode(cleanCode)) {
      setFormError(
        "Promo code must be strictly 6 characters (letters and/or numbers, e.g. DUSMNT, SHOP50, 123456)."
      );
      return;
    }

    let payloadAmount = 0;
    let payloadDays: number | null = null;
    let payloadPlanName: string | null = null;

    if (formType === "credit") {
      const parsedAmount = parseFloat(formAmount);
      if (isNaN(parsedAmount) || parsedAmount === 0) {
        setFormError("Please enter a non-zero credit amount (positive to add, negative to reduce).");
        return;
      }
      payloadAmount = parsedAmount;
    } else {
      const parsedDays = parseInt(formDurationDays, 10);
      if (isNaN(parsedDays) || parsedDays <= 0) {
        setFormError("Please enter valid duration in days (at least 1 day).");
        return;
      }
      payloadDays = parsedDays;
      payloadPlanName = formPlanName.trim() || `Free ${parsedDays}-Day Shop Pass`;
    }

    const payloadUsageHours =
      formUsageTimerEnabled && parseInt(formUsageHours, 10) > 0
        ? parseInt(formUsageHours, 10)
        : null;

    setSubmitting(true);
    setFormError("");

    try {
      await adminFetch("/admin/dusmint/partner-promos", {
        method: "POST",
        body: JSON.stringify({
          code: cleanCode,
          type: formType,
          amount: payloadAmount,
          duration_days: payloadDays,
          plan_name: payloadPlanName,
          max_redemptions: formMaxRedemptions ? parseInt(formMaxRedemptions, 10) : null,
          expires_at: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
          usage_validity_hours: payloadUsageHours,
          description: formDescription.trim() || null,
          is_active: formIsActive,
        }),
      });

      showNotification("success", `Partner promo code "${cleanCode}" created successfully!`);
      setCreateModalOpen(false);
      resetForm();
      fetchPromos();
    } catch (err: any) {
      setFormError(err?.message || "Failed to create partner promo code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (promo: PartnerPromoCode) => {
    try {
      await adminFetch(`/admin/dusmint/partner-promos/${promo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !promo.is_active }),
      });
      showNotification(
        "success",
        `Code "${promo.code}" is now ${!promo.is_active ? "Active" : "Inactive"}.`
      );
      fetchPromos();
    } catch (err: any) {
      showNotification("error", err?.message || "Failed to update status.");
    }
  };

  const confirmDeletePromo = async () => {
    if (!promoToDelete) return;
    setDeleting(true);
    try {
      await adminFetch(`/admin/dusmint/partner-promos/${promoToDelete.id}`, {
        method: "DELETE",
      });
      showNotification(
        "success",
        `Promo code "${promoToDelete.code}" deleted. New claims are now blocked.`
      );
      setPromoToDelete(null);
      fetchPromos();
    } catch (err: any) {
      showNotification("error", err?.message || "Failed to delete promo code.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredPromos = promos.filter((p) => {
    const matchesSearch =
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.plan_name && p.plan_name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;
    if (statusFilter === "active" && !p.is_active) return false;
    if (statusFilter === "inactive" && p.is_active) return false;
    if (typeFilter === "credit" && p.type === "free_pass") return false;
    if (typeFilter === "free_pass" && p.type !== "free_pass") return false;
    return true;
  });

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", paddingBottom: 60 }}>
      {notification && (
        <div
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 9999,
            backgroundColor: notification.type === "success" ? "#064E3B" : "#7F1D1D",
            color: "#FFFFFF",
            padding: "14px 20px",
            borderRadius: 12,
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {notification.type === "success" ? <Check size={18} /> : <Trash2 size={18} />}
          {notification.text}
        </div>
      )}

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "#0F172A",
              margin: "0 0 4px 0",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Gift size={26} color="#047A36" /> DusMint Partner Promo Codes
          </h1>
          <p style={{ fontSize: 14, color: "#64748B", margin: 0 }}>
            Issue strict 6-character letter + number promo codes for shop wallet credit (₹) or free subscription passes.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            generateRandomCode();
            setCreateModalOpen(true);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#047A36",
            color: "#FFFFFF",
            padding: "10px 18px",
            borderRadius: 12,
            border: "none",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(4, 122, 54, 0.25)",
          }}
        >
          <Plus size={18} /> Create Partner Promo
        </button>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            padding: 20,
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748B",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            <span>Active Codes</span>
            <Tag size={18} color="#047A36" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#0F172A" }}>
            {stats.active_codes}{" "}
            <span style={{ fontSize: 14, fontWeight: 500, color: "#94A3B8" }}>
              / {stats.total_codes} total
            </span>
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#FFFFFF",
            padding: 20,
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748B",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            <span>Total Claims</span>
            <Sparkles size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#0F172A" }}>
            {stats.total_redemptions}
          </div>
        </div>

        <div
          style={{
            backgroundColor: "#FFFFFF",
            padding: 20,
            borderRadius: 16,
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748B",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 8,
            }}
          >
            <span>Credit Value Issued</span>
            <Coins size={18} color="#D97706" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#047A36" }}>
            ₹{stats.total_value_distributed.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #E2E8F0",
          padding: "16px 20px",
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={18} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search 6-char code or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ border: "none", outline: "none", fontSize: 14, width: "100%", color: "#0F172A" }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            style={{
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid #CBD5E1",
              fontSize: 13,
              color: "#334155",
              fontWeight: 500,
              outline: "none",
              backgroundColor: "#F8FAFC",
            }}
          >
            <option value="all">All Promo Types</option>
            <option value="credit">Wallet Credit (₹)</option>
            <option value="free_pass">Free Pass (Days)</option>
          </select>

          <div style={{ display: "flex", backgroundColor: "#F1F5F9", borderRadius: 10, padding: 3 }}>
            {(["all", "active", "inactive"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "none",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  backgroundColor: statusFilter === s ? "#FFFFFF" : "transparent",
                  color: statusFilter === s ? "#047A36" : "#64748B",
                  boxShadow: statusFilter === s ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                  textTransform: "capitalize",
                }}
              >
                {s}
              </button>
            ))}
          </div>

          <button
            onClick={fetchPromos}
            title="Refresh"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              borderRadius: 10,
              border: "1px solid #CBD5E1",
              backgroundColor: "#FFFFFF",
              cursor: "pointer",
              color: "#64748B",
            }}
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #E2E8F0",
          overflow: "hidden",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "#64748B" }}>
            <Loader2
              className="animate-spin"
              size={28}
              style={{ margin: "0 auto 10px auto", color: "#047A36" }}
            />
            Loading partner promo codes...
          </div>
        ) : filteredPromos.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center" }}>
            <Tag size={40} color="#CBD5E1" style={{ margin: "0 auto 12px auto" }} />
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#334155", margin: "0 0 6px 0" }}>
              No partner promo codes found
            </h3>
            <p style={{ fontSize: 13, color: "#64748B", margin: 0 }}>
              Create a new strict 6-character promo code for DusMint Partners.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
              <thead>
                <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                  <th style={{ padding: "14px 18px", fontWeight: 600, color: "#475569" }}>
                    Code &amp; Description
                  </th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, color: "#475569" }}>
                    Promo Type &amp; Benefit
                  </th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, color: "#475569" }}>
                    Redemptions
                  </th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, color: "#475569" }}>
                    Expires At
                  </th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, color: "#475569" }}>Status</th>
                  <th
                    style={{
                      padding: "14px 18px",
                      fontWeight: 600,
                      color: "#475569",
                      textAlign: "right",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredPromos.map((promo) => {
                  const isExpired = promo.expires_at && new Date(promo.expires_at) < new Date();
                  const isLimitReached =
                    promo.max_redemptions && promo.redemption_count >= promo.max_redemptions;
                  const isFreePass = promo.type === "free_pass";

                  return (
                    <tr key={promo.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span
                            style={{
                              fontFamily: "monospace",
                              fontWeight: 700,
                              fontSize: 15,
                              letterSpacing: 1.5,
                              backgroundColor: isFreePass ? "#ECFDF5" : "#F0FDF4",
                              color: "#047A36",
                              padding: "4px 9px",
                              borderRadius: 6,
                              border: "1px solid #BBF7D0",
                            }}
                          >
                            {promo.code}
                          </span>
                          <button
                            onClick={() => handleCopy(promo.code)}
                            title="Copy code"
                            style={{
                              border: "none",
                              background: "none",
                              cursor: "pointer",
                              color: copiedCode === promo.code ? "#047A36" : "#94A3B8",
                              padding: 4,
                            }}
                          >
                            {copiedCode === promo.code ? <Check size={16} /> : <Copy size={16} />}
                          </button>
                        </div>
                        {promo.description && (
                          <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                            {promo.description}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        {isFreePass ? (
                          <div>
                            <span
                              style={{
                                backgroundColor: "#ECFDF5",
                                color: "#047A36",
                                padding: "3px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Clock size={13} /> {promo.duration_days || 7} Days Free Pass
                            </span>
                            <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
                              {promo.plan_name || "Unlimited Shop Access"}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span
                              style={{
                                fontWeight: 700,
                                color: Number(promo.amount) < 0 ? "#DC2626" : "#0F172A",
                                fontSize: 15,
                              }}
                            >
                              {Number(promo.amount) < 0
                                ? `-₹${Math.abs(Number(promo.amount)).toFixed(2)}`
                                : `₹${Number(promo.amount).toFixed(2)}`}
                            </span>
                            <div style={{ fontSize: 11, color: "#64748B" }}>
                              {Number(promo.amount) < 0
                                ? "Balance Reduction Voucher"
                                : "Partner Credit Voucher"}
                            </div>
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ fontWeight: 600, color: "#334155" }}>
                          {promo.redemption_count}{" "}
                          {promo.max_redemptions ? `/ ${promo.max_redemptions}` : "(Unlimited)"}
                        </div>
                        {promo.max_redemptions && (
                          <div
                            style={{
                              width: 100,
                              height: 4,
                              backgroundColor: "#E2E8F0",
                              borderRadius: 2,
                              marginTop: 4,
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(100, (promo.redemption_count / promo.max_redemptions) * 100)}%`,
                                height: "100%",
                                backgroundColor: isLimitReached ? "#EF4444" : "#047A36",
                              }}
                            />
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", color: isExpired ? "#EF4444" : "#475569" }}>
                        {promo.expires_at ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <Calendar size={14} />
                            <span>
                              {new Date(promo.expires_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: "#94A3B8" }}>Never expires</span>
                        )}
                        {promo.usage_validity_hours && (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              backgroundColor: "#FEF3C7",
                              color: "#B45309",
                              border: "1px solid #FDE68A",
                              padding: "2px 7px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 700,
                              marginTop: 4,
                            }}
                          >
                            <Clock size={11} /> {promo.usage_validity_hours}h timer after claim
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        {isExpired ? (
                          <span
                            style={{
                              backgroundColor: "#FEE2E2",
                              color: "#DC2626",
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            Expired
                          </span>
                        ) : isLimitReached ? (
                          <span
                            style={{
                              backgroundColor: "#FEF3C7",
                              color: "#D97706",
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            Limit Reached
                          </span>
                        ) : promo.is_active ? (
                          <span
                            style={{
                              backgroundColor: "#DCFCE7",
                              color: "#15803D",
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            Active
                          </span>
                        ) : (
                          <span
                            style={{
                              backgroundColor: "#F1F5F9",
                              color: "#64748B",
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            Inactive
                          </span>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: 8,
                          }}
                        >
                          <button
                            onClick={() => handleToggleStatus(promo)}
                            title={promo.is_active ? "Deactivate" : "Activate"}
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              color: promo.is_active ? "#047A36" : "#94A3B8",
                              padding: 4,
                            }}
                          >
                            {promo.is_active ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                          </button>
                          <button
                            onClick={() => setPromoToDelete(promo)}
                            title="Delete / Discontinue Promo"
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              color: "#EF4444",
                              padding: 4,
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal (Strict 6-Character Letter + Number Combo) */}
      {createModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: 20,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              width: "100%",
              maxWidth: 520,
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "#ECFDF5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Gift size={20} color="#047A36" />
                </div>
                <div>
                  <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0F172A" }}>
                    Create Partner Promo Code
                  </h2>
                  <p style={{ fontSize: 12, color: "#64748B", margin: 0 }}>
                    Strict 6-character code (letters and/or numbers) for DusMint shops
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: 20,
                  color: "#94A3B8",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePromo}>
              {formError && (
                <div
                  style={{
                    backgroundColor: "#FEE2E2",
                    color: "#DC2626",
                    padding: "10px 14px",
                    borderRadius: 8,
                    fontSize: 13,
                    marginBottom: 16,
                  }}
                >
                  {formError}
                </div>
              )}

              <div style={{ marginBottom: 18 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 8,
                  }}
                >
                  Promo Reward Type
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setFormType("credit")}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: formType === "credit" ? "2px solid #047A36" : "1px solid #CBD5E1",
                      backgroundColor: formType === "credit" ? "#ECFDF5" : "#FFFFFF",
                      color: formType === "credit" ? "#047A36" : "#64748B",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 4,
                      cursor: "pointer",
                    }}
                  >
                    <Coins size={18} />
                    <span>Wallet Credit (₹)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormType("free_pass")}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: formType === "free_pass" ? "2px solid #047A36" : "1px solid #CBD5E1",
                      backgroundColor: formType === "free_pass" ? "#ECFDF5" : "#FFFFFF",
                      color: formType === "free_pass" ? "#047A36" : "#64748B",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 4,
                      cursor: "pointer",
                    }}
                  >
                    <ShieldCheck size={18} />
                    <span>Free Pass (Days)</span>
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 6,
                  }}
                >
                  <label style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
                    Promo Code (Strictly 6 Characters)
                  </label>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: isValidStrict6CharCode(formCode) ? "#047A36" : "#94A3B8",
                    }}
                  >
                    {formCode.length} / 6
                  </span>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => {
                      const val = e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, "")
                        .slice(0, 6);
                      setFormCode(val);
                      if (formError) setFormError("");
                    }}
                    placeholder="SHOP50"
                    maxLength={6}
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: 2,
                      fontFamily: "monospace",
                      textTransform: "uppercase",
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={generateRandomCode}
                    style={{
                      padding: "10px 14px",
                      backgroundColor: "#F1F5F9",
                      border: "1px solid #CBD5E1",
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#475569",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Sparkles size={14} color="#047A36" /> 6-Char
                  </button>
                </div>
              </div>

              {formType === "credit" ? (
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: 6,
                    }}
                  >
                    Usable Balance Adjustment (₹, negative allowed)
                  </label>
                  <div style={{ position: "relative" }}>
                    <span
                      style={{
                        position: "absolute",
                        left: 14,
                        top: 11,
                        fontWeight: 700,
                        color: "#475569",
                      }}
                    >
                      ₹
                    </span>
                    <input
                      type="number"
                      step="1"
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                      placeholder="e.g. 50 or -10"
                      required
                      style={{
                        width: "100%",
                        padding: "10px 14px 10px 32px",
                        borderRadius: 10,
                        border: "1px solid #CBD5E1",
                        fontSize: 15,
                        fontWeight: 600,
                        outline: "none",
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: 6,
                        }}
                      >
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={formDurationDays}
                        onChange={(e) => setFormDurationDays(e.target.value)}
                        placeholder="7"
                        required
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: 10,
                          border: "1px solid #CBD5E1",
                          fontSize: 15,
                          fontWeight: 600,
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#334155",
                          marginBottom: 6,
                        }}
                      >
                        Plan Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={formPlanName}
                        onChange={(e) => setFormPlanName(e.target.value)}
                        placeholder={`Free ${formDurationDays || 7}-Day Shop Pass`}
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: 10,
                          border: "1px solid #CBD5E1",
                          fontSize: 13,
                          outline: "none",
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: 6,
                    }}
                  >
                    Max Claims (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formMaxRedemptions}
                    onChange={(e) => setFormMaxRedemptions(e.target.value)}
                    placeholder="Unlimited"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#334155",
                      marginBottom: 6,
                    }}
                  >
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formExpiresAt}
                    onChange={(e) => setFormExpiresAt(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 13,
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: 14,
                  padding: "14px 16px",
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: formUsageTimerEnabled ? 12 : 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: "#0F172A",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Clock size={16} color="#047A36" /> Set Usage Expiration Timer
                    </div>
                    <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                      Optional post-claim validity limit in hours.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormUsageTimerEnabled(!formUsageTimerEnabled)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      padding: 0,
                    }}
                  >
                    {formUsageTimerEnabled ? (
                      <ToggleRight size={30} color="#047A36" />
                    ) : (
                      <ToggleLeft size={30} color="#94A3B8" />
                    )}
                  </button>
                </div>

                {formUsageTimerEnabled && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                      Hours:
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formUsageHours}
                      onChange={(e) => setFormUsageHours(e.target.value)}
                      placeholder="24"
                      style={{
                        width: 90,
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid #CBD5E1",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#0F172A",
                        outline: "none",
                      }}
                    />
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 20 }}>
                <label
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#334155",
                    marginBottom: 6,
                  }}
                >
                  Campaign Note / Description (Optional)
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. Launch Partner Reward"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 10,
                    border: "1px solid #CBD5E1",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: 10,
                    border: "1px solid #CBD5E1",
                    backgroundColor: "#FFFFFF",
                    color: "#475569",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 2,
                    padding: "12px",
                    borderRadius: 10,
                    border: "none",
                    backgroundColor: "#047A36",
                    color: "#FFFFFF",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: submitting ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    boxShadow: "0 4px 12px rgba(4, 122, 54, 0.2)",
                  }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> Creating...
                    </>
                  ) : (
                    "Create Partner Promo"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {promoToDelete && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: 20,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 20,
              width: "100%",
              maxWidth: 460,
              padding: 26,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 8px 0", color: "#0F172A" }}>
              Delete Partner Promo Code?
            </h2>
            <p style={{ fontSize: 13.5, color: "#475569", margin: "0 0 20px 0", lineHeight: 1.5 }}>
              Code <strong>{promoToDelete.code}</strong> will be disabled for all new claims. Partners
              who already redeemed it retain their existing credits or active pass until expiry.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPromoToDelete(null)}
                style={{
                  flex: 1,
                  padding: "11px",
                  borderRadius: 10,
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  color: "#475569",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDeletePromo}
                style={{
                  flex: 1.4,
                  padding: "11px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: "#DC2626",
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: deleting ? "not-allowed" : "pointer",
                }}
              >
                {deleting ? "Deleting..." : "Yes, Delete Promo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
