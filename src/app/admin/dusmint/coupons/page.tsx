"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import {
  Tag,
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
  Percent,
  IndianRupee,
  Image as ImageIcon,
  Upload,
  X,
} from "lucide-react";

interface DusmintCoupon {
  id: string;
  code: string;
  coupon_type?: "featured" | "simple";
  icon_url?: string | null;
  terms_points?: string[];
  show_in_list?: boolean;
  discount_type: "flat" | "percent";
  discount_value: number;
  max_discount_rupees: number | null;
  min_order_rupees: number;
  title: string | null;
  description: string | null;
  max_redemptions: number | null;
  redemption_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

interface CouponStats {
  total_codes: number;
  active_codes: number;
  total_redemptions: number;
}

export default function AdminDusmintCouponsPage() {
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<DusmintCoupon[]>([]);
  const [stats, setStats] = useState<CouponStats>({
    total_codes: 0,
    active_codes: 0,
    total_redemptions: 0,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [couponToDelete, setCouponToDelete] = useState<DusmintCoupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formCouponType, setFormCouponType] = useState<"featured" | "simple">("featured");
  const [formIconUrl, setFormIconUrl] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formCode, setFormCode] = useState("");
  const [formDiscountType, setFormDiscountType] = useState<"flat" | "percent">("flat");
  const [formDiscountValue, setFormDiscountValue] = useState("50");
  const [formMaxDiscount, setFormMaxDiscount] = useState("");
  const [formMinOrder, setFormMinOrder] = useState("199");
  const [formTermsPoints, setFormTermsPoints] = useState<string[]>(["", ""]);
  const [formMaxRedemptions, setFormMaxRedemptions] = useState("");
  const [formExpiresAt, setFormExpiresAt] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showNotification = (type: "success" | "error", text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/admin/dusmint/coupons");
      const list: DusmintCoupon[] = res?.coupons || [];
      setCoupons(list);
      setStats(
        res?.stats || {
          total_codes: list.length,
          active_codes: list.filter((c) => c.is_active).length,
          total_redemptions: list.reduce((sum, c) => sum + (c.redemption_count || 0), 0),
        }
      );
    } catch (err: any) {
      showNotification("error", err.message || "Failed to load customer promo codes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const generateRandomCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let result = "DM";
    for (let i = 0; i < 4; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormCode(result);
  };

  const resetForm = () => {
    setFormCouponType("featured");
    setFormIconUrl("");
    setFormTitle("");
    setFormCode("");
    setFormDiscountType("flat");
    setFormDiscountValue("50");
    setFormMaxDiscount("");
    setFormMinOrder("199");
    setFormTermsPoints(["", ""]);
    setFormMaxRedemptions("");
    setFormExpiresAt("");
    setFormIsActive(true);
    setFormError("");
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const handlePointChange = (index: number, value: string) => {
    setFormTermsPoints((prev) => prev.map((pt, i) => (i === index ? value : pt)));
  };

  const handleAddPoint = () => {
    if (formTermsPoints.length >= 8) return;
    setFormTermsPoints((prev) => [...prev, ""]);
  };

  const handleRemovePoint = (index: number) => {
    if (formTermsPoints.length <= 1) return;
    setFormTermsPoints((prev) => prev.filter((_, i) => i !== index));
  };

  const handleIconUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setUploadingIcon(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = String(reader.result || "");
          resolve(res.includes(",") ? res.split(",")[1] : res);
        };
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const res = await adminFetch("/admin/dusmint/coupons/upload-icon", {
        method: "POST",
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type || "image/png",
          base64,
        }),
      });
      if (!res?.url) throw new Error("Upload succeeded but no URL returned");
      setFormIconUrl(res.url);
    } catch (err: any) {
      setFormError(err.message || "Failed to upload icon to Supabase.");
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const cleanCode = formCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (cleanCode.length < 4 || cleanCode.length > 12) {
      setFormError("Coupon code must be 4 to 12 alphanumeric characters.");
      return;
    }

    const discountNum = parseFloat(formDiscountValue);
    if (isNaN(discountNum) || discountNum <= 0) {
      setFormError("Enter a valid discount greater than 0.");
      return;
    }
    if (formDiscountType === "percent" && discountNum > 100) {
      setFormError("Percentage discount cannot exceed 100%.");
      return;
    }

    const minOrderNum = formMinOrder ? parseFloat(formMinOrder) : 0;
    if (isNaN(minOrderNum) || minOrderNum < 0) {
      setFormError("Minimum order cannot be negative.");
      return;
    }

    const cleanedPoints =
      formCouponType === "featured"
        ? formTermsPoints.map((p) => p.trim()).filter(Boolean).slice(0, 8)
        : [];

    setSubmitting(true);
    try {
      await adminFetch("/admin/dusmint/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: cleanCode,
          coupon_type: formCouponType,
          icon_url: formCouponType === "featured" ? formIconUrl.trim() || null : null,
          terms_points: cleanedPoints,
          show_in_list: formCouponType === "featured",
          discount_type: formDiscountType,
          discount_value: discountNum,
          max_discount_rupees:
            formDiscountType === "percent" && formMaxDiscount ? parseFloat(formMaxDiscount) : null,
          min_order_rupees: minOrderNum,
          title: formTitle.trim() || null,
          description: cleanedPoints[0] || null,
          max_redemptions: formMaxRedemptions ? parseInt(formMaxRedemptions, 10) : null,
          expires_at: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
          is_active: formIsActive,
        }),
      });

      showNotification("success", `Coupon "${cleanCode}" published live.`);
      setCreateModalOpen(false);
      resetForm();
      fetchCoupons();
    } catch (err: any) {
      setFormError(err.message || "Failed to create coupon.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon: DusmintCoupon) => {
    try {
      await adminFetch(`/admin/dusmint/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !coupon.is_active }),
      });
      showNotification(
        "success",
        `Coupon "${coupon.code}" is now ${!coupon.is_active ? "Active" : "Paused"}.`
      );
      fetchCoupons();
    } catch (err: any) {
      showNotification("error", err.message || "Failed to update status.");
    }
  };

  const confirmDelete = async () => {
    if (!couponToDelete) return;
    setDeleting(true);
    try {
      await adminFetch(`/admin/dusmint/coupons/${couponToDelete.id}`, {
        method: "DELETE",
      });
      showNotification("success", `Coupon "${couponToDelete.code}" removed.`);
      setCouponToDelete(null);
      fetchCoupons();
    } catch (err: any) {
      showNotification("error", err.message || "Failed to delete coupon.");
    } finally {
      setDeleting(false);
    }
  };

  const filteredCoupons = coupons.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.code.toLowerCase().includes(q) ||
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.description && c.description.toLowerCase().includes(q));
    if (!matchesSearch) return false;
    if (statusFilter === "active" && !c.is_active) return false;
    if (statusFilter === "inactive" && c.is_active) return false;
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
            padding: "12px 18px",
            borderRadius: 12,
            boxShadow: "0 10px 25px rgba(0,0,0,0.18)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          {notification.type === "success" ? <Check size={17} /> : <Trash2 size={17} />}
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
            <Tag size={24} color="#4338CA" /> Customer Promo Codes
          </h1>
          <p style={{ fontSize: 14, color: "#64748B", margin: 0 }}>
            Create Card Coupons (with icon &amp; up to 8 T&amp;C points) or Simple Code-Only coupons. Syncs live via WebSocket.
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
            backgroundColor: "#4338CA",
            color: "#FFFFFF",
            padding: "10px 18px",
            borderRadius: 12,
            border: "none",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(67, 56, 202, 0.25)",
          }}
        >
          <Plus size={18} /> Create Coupon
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
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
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
            <span>Active Coupons</span>
            <Tag size={18} color="#4338CA" />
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
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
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
            <span>Total Redemptions</span>
            <Sparkles size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "#0F172A" }}>
            {stats.total_redemptions}
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 16,
          border: "1px solid #E2E8F0",
          padding: "14px 18px",
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 240 }}>
          <Search size={17} color="#94A3B8" />
          <input
            type="text"
            placeholder="Search coupon code or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              border: "none",
              outline: "none",
              fontSize: 14,
              width: "100%",
              color: "#0F172A",
            }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            style={{
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid #E2E8F0",
              fontSize: 13,
              color: "#0F172A",
              backgroundColor: "#F8FAFC",
              fontWeight: 500,
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Paused</option>
          </select>

          <button
            onClick={fetchCoupons}
            style={{
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid #E2E8F0",
              backgroundColor: "#FFFFFF",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              color: "#475569",
              fontWeight: 600,
            }}
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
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
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        {loading ? (
          <div style={{ padding: 56, textAlign: "center", color: "#64748B" }}>
            <Loader2 size={24} className="admin-spin" style={{ margin: "0 auto 10px" }} />
            Loading customer promo codes...
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div style={{ padding: 56, textAlign: "center", color: "#64748B" }}>
            <Tag size={32} color="#CBD5E1" style={{ margin: "0 auto 10px" }} />
            <div style={{ fontSize: 15, fontWeight: 600, color: "#0F172A", marginBottom: 4 }}>
              No customer promo codes yet
            </div>
            <div style={{ fontSize: 13 }}>
              Click &ldquo;Create Coupon&rdquo; to publish one live to the customer Apply Coupon screen.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid #E2E8F0",
                    backgroundColor: "#F8FAFC",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#64748B",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  <th style={{ padding: "14px 18px" }}>Coupon</th>
                  <th style={{ padding: "14px 18px" }}>Type</th>
                  <th style={{ padding: "14px 18px" }}>Offer</th>
                  <th style={{ padding: "14px 18px" }}>Min Order</th>
                  <th style={{ padding: "14px 18px" }}>Claims</th>
                  <th style={{ padding: "14px 18px" }}>Expires</th>
                  <th style={{ padding: "14px 18px" }}>Status</th>
                  <th style={{ padding: "14px 18px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCoupons.map((c) => {
                  const isExpired = c.expires_at ? new Date(c.expires_at) < new Date() : false;
                  const isSimple = c.coupon_type === "simple";
                  return (
                    <tr
                      key={c.id}
                      style={{ borderBottom: "1px solid #F1F5F9", fontSize: 13.5, color: "#0F172A" }}
                    >
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {c.icon_url ? (
                            <img
                              src={c.icon_url}
                              alt=""
                              style={{ width: 32, height: 32, borderRadius: 8, objectFit: "cover", border: "1px solid #E2E8F0" }}
                            />
                          ) : null}
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span
                                style={{
                                  fontFamily: "monospace",
                                  fontWeight: 700,
                                  fontSize: 13,
                                  backgroundColor: "#EEF2FF",
                                  color: "#4338CA",
                                  padding: "3px 9px",
                                  borderRadius: 8,
                                  border: "1px solid #C7D2FE",
                                }}
                              >
                                {c.code}
                              </span>
                              <button
                                onClick={() => handleCopyCode(c.code)}
                                title="Copy code"
                                style={{
                                  border: "none",
                                  background: "transparent",
                                  cursor: "pointer",
                                  color: copiedCode === c.code ? "#059669" : "#94A3B8",
                                  padding: 4,
                                }}
                              >
                                {copiedCode === c.code ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                            </div>
                            {c.title && (
                              <div style={{ fontSize: 12.5, fontWeight: 600, color: "#334155", marginTop: 3 }}>
                                {c.title}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 600,
                            padding: "4px 9px",
                            borderRadius: 999,
                            backgroundColor: isSimple ? "#F8FAFC" : "#EEF2FF",
                            color: isSimple ? "#475569" : "#4338CA",
                            border: isSimple ? "1px solid #E2E8F0" : "1px solid #C7D2FE",
                          }}
                        >
                          {isSimple ? "Code Only" : `Card (${c.terms_points?.length || 0} pts)`}
                        </span>
                      </td>

                      <td style={{ padding: "14px 18px", fontWeight: 600 }}>
                        {c.discount_type === "percent" ? (
                          <span style={{ color: "#059669" }}>
                            {c.discount_value}% OFF
                            {c.max_discount_rupees ? ` (up to ₹${c.max_discount_rupees})` : ""}
                          </span>
                        ) : (
                          <span style={{ color: "#059669" }}>Flat ₹{c.discount_value} OFF</span>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", color: "#475569" }}>
                        {c.min_order_rupees > 0 ? `₹${c.min_order_rupees}` : "No min"}
                      </td>

                      <td style={{ padding: "14px 18px", color: "#475569" }}>
                        {c.redemption_count}
                        {c.max_redemptions ? ` / ${c.max_redemptions}` : " / ∞"}
                      </td>

                      <td style={{ padding: "14px 18px", color: isExpired ? "#DC2626" : "#64748B", fontSize: 12.5 }}>
                        {c.expires_at ? (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Calendar size={13} />
                            {new Date(c.expires_at).toLocaleDateString()}
                            {isExpired ? " (Expired)" : ""}
                          </span>
                        ) : (
                          "Never"
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <button
                          onClick={() => handleToggleStatus(c)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "5px 10px",
                            borderRadius: 999,
                            border: "none",
                            cursor: "pointer",
                            fontSize: 12,
                            fontWeight: 600,
                            backgroundColor: c.is_active ? "#ECFDF5" : "#F1F5F9",
                            color: c.is_active ? "#059669" : "#64748B",
                          }}
                        >
                          {c.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                          {c.is_active ? "Active" : "Paused"}
                        </button>
                      </td>

                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <button
                          onClick={() => setCouponToDelete(c)}
                          title="Delete coupon"
                          style={{
                            padding: 7,
                            borderRadius: 8,
                            border: "1px solid #FEE2E2",
                            backgroundColor: "#FEF2F2",
                            color: "#DC2626",
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {createModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              width: "100%",
              maxWidth: 540,
              padding: 24,
              boxShadow: "0 20px 50px rgba(0,0,0,0.22)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <h2 style={{ fontSize: 19, fontWeight: 700, color: "#0F172A", margin: "0 0 4px 0" }}>
              Create Customer Coupon
            </h2>
            <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 16px 0" }}>
              Choose between a rich Card Coupon or a Simple Code-Only coupon.
            </p>

            {/* Type Selector */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
              <button
                type="button"
                onClick={() => setFormCouponType("featured")}
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: formCouponType === "featured" ? "1.5px solid #4338CA" : "1px solid #E2E8F0",
                  backgroundColor: formCouponType === "featured" ? "#EEF2FF" : "#FFFFFF",
                  color: formCouponType === "featured" ? "#4338CA" : "#475569",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div>1. Card Coupon</div>
                <div style={{ fontSize: 11, fontWeight: 500, opacity: 0.8, marginTop: 2 }}>
                  Icon, name, code &amp; up to 8 points
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFormCouponType("simple")}
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: formCouponType === "simple" ? "1.5px solid #4338CA" : "1px solid #E2E8F0",
                  backgroundColor: formCouponType === "simple" ? "#EEF2FF" : "#FFFFFF",
                  color: formCouponType === "simple" ? "#4338CA" : "#475569",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div>2. Simple Code</div>
                <div style={{ fontSize: 11, fontWeight: 500, opacity: 0.8, marginTop: 2 }}>
                  Name, code &amp; discount (input box)
                </div>
              </button>
            </div>

            {formError && (
              <div
                style={{
                  backgroundColor: "#FEF2F2",
                  border: "1px solid #FECACA",
                  color: "#B91C1C",
                  padding: "10px 12px",
                  borderRadius: 10,
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCoupon} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {formCouponType === "featured" && (
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    Coupon Icon (Upload to Supabase)
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 10,
                        border: "1px solid #E2E8F0",
                        backgroundColor: "#F8FAFC",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        flexShrink: 0,
                      }}
                    >
                      {formIconUrl.trim() ? (
                        <img
                          src={formIconUrl.trim()}
                          alt="Icon preview"
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <ImageIcon size={18} color="#94A3B8" />
                      )}
                    </div>
                    <label
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: "1px dashed #CBD5E1",
                        backgroundColor: "#F8FAFC",
                        color: "#334155",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: uploadingIcon ? "wait" : "pointer",
                      }}
                    >
                      {uploadingIcon ? (
                        <>
                          <Loader2 size={15} className="admin-spin" /> Uploading...
                        </>
                      ) : (
                        <>
                          <Upload size={15} color="#4338CA" />
                          {formIconUrl ? "Change Icon" : "Upload Icon Image"}
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleIconUpload}
                        disabled={uploadingIcon}
                        style={{ display: "none" }}
                      />
                    </label>
                    {formIconUrl && (
                      <button
                        type="button"
                        onClick={() => setFormIconUrl("")}
                        title="Remove icon"
                        style={{
                          padding: 8,
                          borderRadius: 8,
                          border: "1px solid #E2E8F0",
                          backgroundColor: "#FFFFFF",
                          color: "#64748B",
                          cursor: "pointer",
                        }}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                  Coupon Name
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Flat ₹50 OFF"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 10,
                    border: "1px solid #CBD5E1",
                    fontSize: 14,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                  Coupon Code (4–12 characters)
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) =>
                      setFormCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 12))
                    }
                    placeholder="e.g. TATANEW50"
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 14,
                      fontWeight: 700,
                      letterSpacing: 1,
                    }}
                  />
                  <button
                    type="button"
                    onClick={generateRandomCode}
                    style={{
                      padding: "0 14px",
                      borderRadius: 10,
                      border: "1px solid #E2E8F0",
                      backgroundColor: "#F8FAFC",
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: "#4338CA",
                      cursor: "pointer",
                    }}
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    Discount Type
                  </label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setFormDiscountType("flat")}
                      style={{
                        flex: 1,
                        padding: "9px 10px",
                        borderRadius: 10,
                        border: formDiscountType === "flat" ? "1.5px solid #4338CA" : "1px solid #E2E8F0",
                        backgroundColor: formDiscountType === "flat" ? "#EEF2FF" : "#FFFFFF",
                        color: formDiscountType === "flat" ? "#4338CA" : "#475569",
                        fontWeight: 600,
                        fontSize: 13,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <IndianRupee size={13} /> Flat
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormDiscountType("percent")}
                      style={{
                        flex: 1,
                        padding: "9px 10px",
                        borderRadius: 10,
                        border: formDiscountType === "percent" ? "1.5px solid #4338CA" : "1px solid #E2E8F0",
                        backgroundColor: formDiscountType === "percent" ? "#EEF2FF" : "#FFFFFF",
                        color: formDiscountType === "percent" ? "#4338CA" : "#475569",
                        fontWeight: 600,
                        fontSize: 13,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <Percent size={13} /> % Off
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    {formDiscountType === "percent" ? "Percent (%)" : "Discount Amount (₹)"}
                  </label>
                  <input
                    type="number"
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(e.target.value)}
                    min="1"
                    step="1"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: formDiscountType === "percent" ? "1fr 1fr" : "1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    value={formMinOrder}
                    onChange={(e) => setFormMinOrder(e.target.value)}
                    min="0"
                    placeholder="0"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 14,
                    }}
                  />
                </div>

                {formDiscountType === "percent" && (
                  <div>
                    <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                      Max Discount Cap (₹)
                    </label>
                    <input
                      type="number"
                      value={formMaxDiscount}
                      onChange={(e) => setFormMaxDiscount(e.target.value)}
                      min="1"
                      placeholder="Optional"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: 10,
                        border: "1px solid #CBD5E1",
                        fontSize: 14,
                      }}
                    />
                  </div>
                )}
              </div>

              {formCouponType === "featured" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label style={{ fontSize: 12.5, fontWeight: 600, color: "#334155" }}>
                      Coupon Points ({formTermsPoints.length}/8 — first 2 visible, rest under + Read more)
                    </label>
                    {formTermsPoints.length < 8 && (
                      <button
                        type="button"
                        onClick={handleAddPoint}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#4338CA",
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        + Add Point
                      </button>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {formTermsPoints.map((pt, idx) => (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <input
                          type="text"
                          value={pt}
                          onChange={(e) => handlePointChange(idx, e.target.value)}
                          placeholder={`Point ${idx + 1} (e.g. Valid on orders above ₹199)`}
                          style={{
                            flex: 1,
                            padding: "8px 11px",
                            borderRadius: 10,
                            border: "1px solid #CBD5E1",
                            fontSize: 13,
                          }}
                        />
                        {formTermsPoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePoint(idx)}
                            style={{
                              padding: 7,
                              borderRadius: 8,
                              border: "1px solid #E2E8F0",
                              backgroundColor: "#F8FAFC",
                              color: "#64748B",
                              cursor: "pointer",
                            }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    Max Uses (Optional)
                  </label>
                  <input
                    type="number"
                    value={formMaxRedemptions}
                    onChange={(e) => setFormMaxRedemptions(e.target.value)}
                    min="1"
                    placeholder="Unlimited"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={formExpiresAt}
                    onChange={(e) => setFormExpiresAt(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 10,
                      border: "1px solid #CBD5E1",
                      fontSize: 14,
                    }}
                  />
                </div>
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "#334155", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                />
                Activate immediately
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: "1px solid #E2E8F0",
                    backgroundColor: "#FFFFFF",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "#475569",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 10,
                    border: "none",
                    backgroundColor: "#4338CA",
                    color: "#FFFFFF",
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    opacity: submitting ? 0.7 : 1,
                  }}
                >
                  {submitting ? "Publishing..." : "Publish Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {couponToDelete && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              width: "100%",
              maxWidth: 400,
              padding: 24,
              boxShadow: "0 20px 50px rgba(0,0,0,0.22)",
            }}
          >
            <h3 style={{ fontSize: 18, fontWeight: 700, color: "#0F172A", margin: "0 0 8px 0" }}>
              Delete Coupon &ldquo;{couponToDelete.code}&rdquo;?
            </h3>
            <p style={{ fontSize: 13.5, color: "#64748B", margin: "0 0 20px 0" }}>
              It will disappear immediately from the customer Apply Coupon screen.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                onClick={() => setCouponToDelete(null)}
                style={{
                  padding: "9px 15px",
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  backgroundColor: "#FFFFFF",
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: "#475569",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                style={{
                  padding: "9px 15px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: "#DC2626",
                  color: "#FFFFFF",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
