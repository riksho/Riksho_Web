"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import {
  Store,
  Search,
  Phone,
  MapPin,
  ExternalLink,
  RefreshCw,
  CreditCard,
  Building,
  X,
  MessageCircle,
  Eye,
  Calendar,
  Star,
  Package,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

interface DusmintPartner {
  id: string;
  authUserId: string | null;
  name: string;
  ownerName: string;
  ownerPhone: string;
  category: string;
  address: string;
  streetAddress?: string;
  clusterName: string;
  city: string;
  lat: number | null;
  lng: number | null;
  isOpen: boolean;
  score: number;
  status: string;
  payoutVpa: string | null;
  panNumber: string | null;
  aadhaarNumber: string | null;
  aadhaarMasked: string | null;
  bankName: string | null;
  branchName: string | null;
  ifscCode: string | null;
  bankAccountNumber: string | null;
  bankAccountLast4: string | null;
  bankAccountMasked: string | null;
  accountHolderName: string | null;
  bankVerified: boolean;
  bankVerificationMethod: string | null;
  shopPhotos: string[];
  createdAt: string;
}

export default function DusmintPartnersPage() {
  const [partners, setPartners] = useState<DusmintPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPartner, setSelectedPartner] = useState<DusmintPartner | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const [inventoryPartner, setInventoryPartner] = useState<DusmintPartner | null>(null);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeletePartner, setConfirmDeletePartner] = useState<DusmintPartner | null>(null);

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append("q", search.trim());
      if (statusFilter !== "all") params.append("status", statusFilter);

      const data = await adminFetch(`/admin/dusmint/partners?${params.toString()}`);
      const rawList = Array.isArray(data) ? data : [];
      const normalized: DusmintPartner[] = rawList.map((p: any) => ({
        id: p.id,
        authUserId: p.authUserId || p.auth_user_id || null,
        name: p.name || "",
        ownerName: p.ownerName || p.owner_name || "Partner",
        ownerPhone: p.ownerPhone || p.owner_phone || "",
        category: p.category || "groceries",
        address: p.address || (p.clusters ? `${p.clusters.name}, ${p.clusters.city}` : "Patna"),
        clusterName: p.clusterName || p.clusters?.name || "Central Mandi",
        city: p.city || p.clusters?.city || "Patna",
        lat: p.lat ?? null,
        lng: p.lng ?? null,
        isOpen: p.isOpen ?? p.is_open ?? false,
        score: p.score ?? 0,
        status: p.status || "pending",
        payoutVpa: p.payoutVpa || null,
        panNumber: p.panNumber || p.pan_number || null,
        aadhaarNumber: p.aadhaarNumber || p.aadhaar_number || null,
        aadhaarMasked: p.aadhaarMasked || p.aadhaar_masked || null,
        bankName: p.bankName || p.bank_name || null,
        branchName: p.branchName || p.branch_name || null,
        ifscCode: p.ifscCode || p.ifsc_code || null,
        bankAccountNumber: p.bankAccountNumber || null,
        bankAccountLast4: p.bankAccountLast4 || p.bank_account_last4 || null,
        bankAccountMasked: p.bankAccountMasked || p.bank_account_masked || null,
        accountHolderName: p.accountHolderName || p.account_holder_name || null,
        bankVerified: Boolean(p.bankVerified ?? p.bank_verified),
        bankVerificationMethod: p.bankVerificationMethod || p.bank_verification_method || null,
        shopPhotos: p.shopPhotos || p.shop_photo_urls || [],
        createdAt: p.createdAt || p.created_at || "",
      }));
      setPartners(normalized);
      setPage(1);
    } catch (err) {
      console.error("Failed to load DusMint partners:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, [statusFilter]);

  const totalPages = Math.max(1, Math.ceil(partners.length / PAGE_SIZE));
  const paginatedPartners = partners.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleOpenInventory = async (partner: DusmintPartner) => {
    setInventoryPartner(partner);
    setInventoryItems([]);
    setInventoryLoading(true);
    try {
      const data = await adminFetch(`/admin/dusmint/partners/${partner.id}/stock`);
      setInventoryItems(Array.isArray(data) ? data : []);
    } catch {
      setInventoryItems([]);
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleDeleteShop = async (partner: DusmintPartner) => {
    try {
      setDeletingId(partner.id);
      await adminFetch(`/admin/dusmint/partners/${partner.id}`, { method: "DELETE" });
      setPartners((prev) => prev.filter((item) => item.id !== partner.id));
      setConfirmDeletePartner(null);
      setSelectedPartner(null);
    } catch (err: any) {
      alert(err?.message || "Failed to delete shop.");
    } finally {
      setDeletingId(null);
    }
  };

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPartner(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPartners();
  };

  return (
    <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
      {/* Header */}
      <div className="admin-page-header" style={{ marginBottom: "24px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#E8F5EC",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Store size={20} color="#047A36" />
            </div>
            <h1 className="admin-page-title" style={{ fontSize: "24px", fontWeight: "800", color: "var(--admin-ink)" }}>
              DusMint Partners
            </h1>
          </div>
          <p className="admin-page-subtitle" style={{ color: "var(--admin-muted)" }}>
            Verified mandi stores, vegetable sellers, and local partners fulfilled via DusMint.
          </p>
        </div>

        <button
          onClick={() => fetchPartners()}
          disabled={loading}
          style={{
            padding: "9px 16px",
            backgroundColor: "#F3F4F6",
            border: "1px solid #E5E7EB",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "600",
            color: "var(--admin-ink)",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <RefreshCw size={14} className={loading ? "admin-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Filter Toolbar */}
      <div
        className="admin-card"
        style={{
          padding: "16px 20px",
          backgroundColor: "white",
          borderRadius: "14px",
          border: "1px solid var(--admin-border)",
          marginBottom: "20px",
          display: "flex",
          gap: "14px",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <form onSubmit={handleSearchSubmit} style={{ flex: 1, minWidth: "260px", display: "flex", gap: "8px" }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={16}
              color="#9CA3AF"
              style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Search by shop name, owner name, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px 9px 36px",
                borderRadius: "8px",
                border: "1px solid var(--admin-border)",
                fontSize: "13px",
                backgroundColor: "#F9FAFB",
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              padding: "9px 16px",
              backgroundColor: "#047A36",
              color: "white",
              border: "none",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Search
          </button>
        </form>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>Status:</span>
          {["all", "active", "pending", "suspended"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "600",
                textTransform: "capitalize",
                border: statusFilter === st ? "1px solid #047A36" : "1px solid var(--admin-border)",
                backgroundColor: statusFilter === st ? "#E8F5EC" : "white",
                color: statusFilter === st ? "#047A36" : "var(--admin-muted)",
                cursor: "pointer",
              }}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Partners Table */}
      <div
        className="admin-card"
        style={{
          padding: 0,
          backgroundColor: "white",
          borderRadius: "16px",
          border: "1px solid var(--admin-border)",
          overflow: "hidden",
        }}
      >
        <div className="admin-table-container">
          <div className="admin-table-scroll">
            <table className="admin-table" style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB" }}>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    SHOP NAME
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    OWNER NAME
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    OWNER CONTACT
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    PAYOUT BANK
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)", textAlign: "right" }}>
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "48px 20px", textAlign: "center", color: "var(--admin-muted)" }}>
                      Loading DusMint partners...
                    </td>
                  </tr>
                ) : partners.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "64px 20px", textAlign: "center", color: "var(--admin-muted)" }}>
                      <Store size={36} color="#CBD5E1" style={{ margin: "0 auto 12px" }} />
                      <div style={{ fontWeight: "700", fontSize: "15px", color: "var(--admin-ink)", marginBottom: "4px" }}>
                        No DusMint partners found
                      </div>
                      <div style={{ fontSize: "13px" }}>
                        Partners who finish the 4-step vendor onboarding will appear here.
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedPartners.map((p) => {
                    const cleanPhone = (p.ownerPhone || "").replace(/\D/g, "");
                    return (
                      <tr key={p.id} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                        {/* 1. Shop Name */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          <span style={{ fontWeight: "700", color: "var(--admin-ink)", fontSize: "14px" }}>
                            {p.name}
                          </span>
                        </td>

                        {/* 2. Owner Name */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          <span style={{ fontWeight: "600", color: "var(--admin-ink)", fontSize: "13px" }}>
                            {p.ownerName}
                          </span>
                        </td>

                        {/* 3. Owner Contact */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <a
                              href={`tel:${p.ownerPhone}`}
                              style={{
                                fontSize: "13px",
                                color: "#2563EB",
                                fontWeight: "600",
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Phone size={12} /> {p.ownerPhone}
                            </a>
                            {cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  fontSize: "11px",
                                  backgroundColor: "#DCFCE7",
                                  color: "#16A34A",
                                  padding: "2px 8px",
                                  borderRadius: "6px",
                                  fontWeight: "700",
                                  textDecoration: "none",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "3px",
                                }}
                              >
                                <MessageCircle size={11} /> WhatsApp
                              </a>
                            )}
                          </div>
                        </td>

                        {/* 4. Payout Bank */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          {p.bankAccountLast4 || p.payoutVpa ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                              <div
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  padding: "4px 10px",
                                  backgroundColor: p.bankVerified ? "#ECFDF5" : "#F8FAFC",
                                  borderRadius: "6px",
                                  border: p.bankVerified ? "1px solid #A7F3D0" : "1px solid #E2E8F0",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: p.bankVerified ? "#047A36" : "#334155",
                                  width: "fit-content",
                                }}
                              >
                                <CreditCard size={13} color={p.bankVerified ? "#047A36" : "#64748B"} />
                                {p.bankName && p.bankAccountLast4
                                  ? `${p.bankName} •••• ${p.bankAccountLast4}`
                                  : p.payoutVpa}
                              </div>
                              {p.ifscCode && (
                                <span style={{ fontSize: "11px", color: "var(--admin-muted)", fontFamily: "monospace" }}>
                                  IFSC: {p.ifscCode}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span style={{ fontSize: "12px", color: "var(--admin-muted-soft)" }}>—</span>
                          )}
                        </td>

                        {/* 5. View Inventory & View More Buttons */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                            <button
                              onClick={() => handleOpenInventory(p)}
                              style={{
                                padding: "7px 12px",
                                backgroundColor: "#F8FAFC",
                                color: "#0F172A",
                                border: "1px solid #CBD5E1",
                                borderRadius: "8px",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <Package size={13} color="#047A36" /> View Inventory
                            </button>
                            <button
                              onClick={() => setSelectedPartner(p)}
                              style={{
                                padding: "7px 14px",
                                backgroundColor: "#047A36",
                                color: "white",
                                border: "none",
                                borderRadius: "8px",
                                fontSize: "12px",
                                fontWeight: "700",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <Eye size={13} /> View More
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

          {/* Pagination (5 per page) */}
          {partners.length > PAGE_SIZE && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderTop: "1px solid var(--admin-border)", backgroundColor: "#F9FAFB" }}>
              <span style={{ fontSize: "13px", color: "var(--admin-muted)" }}>
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, partners.length)} of {partners.length} partners
              </span>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D1D5DB",
                    backgroundColor: page === 1 ? "#F3F4F6" : "#FFFFFF",
                    color: page === 1 ? "#9CA3AF" : "#111827",
                    fontSize: "12.5px",
                    fontWeight: "600",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    cursor: page === 1 ? "not-allowed" : "pointer",
                  }}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <span style={{ fontSize: "13px", fontWeight: "600", color: "#374151" }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid #D1D5DB",
                    backgroundColor: page === totalPages ? "#F3F4F6" : "#FFFFFF",
                    color: page === totalPages ? "#9CA3AF" : "#111827",
                    fontSize: "12.5px",
                    fontWeight: "600",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    cursor: page === totalPages ? "not-allowed" : "pointer",
                  }}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* View More Partner Modal */}
      {selectedPartner && (
        <div
          className="portal-modal-backdrop"
          onClick={() => setSelectedPartner(null)}
          style={{ zIndex: 1000 }}
        >
          <div
            className="portal-modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "540px",
              padding: "28px",
              borderRadius: "20px",
              border: "1.5px solid #E2E8F0",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.15)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            {/* Close Button */}
            <button
              className="portal-modal-close"
              onClick={() => setSelectedPartner(null)}
              aria-label="Close details"
              style={{ top: "18px", right: "18px" }}
            >
              <X size={16} />
            </button>

            {/* Shop Photos */}
            {selectedPartner.shopPhotos && selectedPartner.shopPhotos.length > 0 ? (
              <div style={{ marginBottom: "18px", borderRadius: "12px", overflow: "hidden", border: "1px solid #E2E8F0" }}>
                <img
                  src={selectedPartner.shopPhotos[0]}
                  alt={selectedPartner.name}
                  style={{ width: "100%", maxHeight: "200px", objectFit: "cover", display: "block" }}
                />
                {selectedPartner.shopPhotos.length > 1 && (
                  <div style={{ display: "flex", gap: "6px", padding: "8px", backgroundColor: "#F8FAFC", overflowX: "auto" }}>
                    {selectedPartner.shopPhotos.slice(1).map((photoUrl, idx) => (
                      <img
                        key={idx}
                        src={photoUrl}
                        alt={`${selectedPartner.name} photo ${idx + 2}`}
                        style={{ width: "60px", height: "45px", borderRadius: "6px", objectFit: "cover", flexShrink: 0 }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* Title & Status */}
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px", marginBottom: "16px" }}>
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "800",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#047A36",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  DusMint Partner Details
                </span>
                <h2 style={{ fontSize: "20px", fontWeight: "800", color: "var(--admin-ink)", margin: 0 }}>
                  {selectedPartner.name}
                </h2>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "3px 10px",
                    borderRadius: "12px",
                    fontSize: "11px",
                    fontWeight: "700",
                    backgroundColor: selectedPartner.isOpen ? "#E8F5EC" : "#F3F4F6",
                    color: selectedPartner.isOpen ? "#047A36" : "#64748B",
                  }}
                >
                  <span
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      backgroundColor: selectedPartner.isOpen ? "#16A34A" : "#9CA3AF",
                    }}
                  />
                  {selectedPartner.isOpen ? "Open" : "Closed"}
                </span>
                {selectedPartner.score > 0 && (
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#B45309", display: "flex", alignItems: "center", gap: "2px" }}>
                    <Star size={11} fill="#F59E0B" color="#F59E0B" /> {selectedPartner.score}
                  </span>
                )}
              </div>
            </div>

            {/* Details Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: "12px",
                backgroundColor: "#F8FAFC",
                padding: "16px",
                borderRadius: "14px",
                border: "1px solid #E2E8F0",
                marginBottom: "20px",
              }}
            >
              {/* Owner */}
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                  Owner Name
                </span>
                <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--admin-ink)", marginTop: "2px" }}>
                  {selectedPartner.ownerName}
                </div>
              </div>

              {/* Shop Category */}
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                  Shop Category
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
                  {(selectedPartner.category && selectedPartner.category !== "groceries"
                    ? selectedPartner.category.split(",")
                    : ["vegetables_fruits"]
                  ).map((cat) => {
                    const labels: Record<string, string> = {
                      vegetables_fruits: "Vegetable & Fruit Store",
                      meat: "Meat Shop",
                      dairy: "Dairy Store",
                      general_store: "General Store",
                      restaurant: "Restaurant",
                      medicine: "Medical Store",
                    };
                    const key = cat.trim();
                    return (
                      <span
                        key={key}
                        style={{
                          fontSize: "12px",
                          fontWeight: "600",
                          padding: "3px 10px",
                          borderRadius: "8px",
                          backgroundColor: "#ECFDF5",
                          border: "1px solid #BBF7D0",
                          color: "#047A36",
                        }}
                      >
                        {labels[key] || key}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Contact */}
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                  Owner Contact
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                  <a
                    href={`tel:${selectedPartner.ownerPhone}`}
                    style={{
                      fontSize: "13px",
                      color: "#2563EB",
                      fontWeight: "700",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Phone size={13} /> {selectedPartner.ownerPhone}
                  </a>
                  {selectedPartner.ownerPhone && (
                    <a
                      href={`https://wa.me/${selectedPartner.ownerPhone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: "11px",
                        backgroundColor: "#DCFCE7",
                        color: "#16A34A",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        fontWeight: "700",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "3px",
                      }}
                    >
                      <MessageCircle size={11} /> WhatsApp
                    </a>
                  )}
                </div>
              </div>

              {/* Owner KYC: PAN & Aadhaar */}
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                  Owner KYC Documents (PAN & Aadhaar)
                </span>
                <div
                  style={{
                    marginTop: "6px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      padding: "8px 10px",
                      backgroundColor: "white",
                      borderRadius: "8px",
                      border: "1px solid #E2E8F0",
                    }}
                  >
                    <div style={{ fontSize: "11px", color: "var(--admin-muted)" }}>PAN Number</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", fontFamily: "monospace", color: "var(--admin-ink)", marginTop: "2px" }}>
                      {selectedPartner.panNumber || "Not submitted"}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: "8px 10px",
                      backgroundColor: "white",
                      borderRadius: "8px",
                      border: "1px solid #E2E8F0",
                    }}
                  >
                    <div style={{ fontSize: "11px", color: "var(--admin-muted)" }}>Aadhaar Number</div>
                    <div style={{ fontSize: "13px", fontWeight: "700", fontFamily: "monospace", color: "var(--admin-ink)", marginTop: "2px" }}>
                      {selectedPartner.aadhaarNumber || selectedPartner.aadhaarMasked || "Not submitted"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Verified Bank Account */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                    Payout Bank Account
                  </span>
                  {selectedPartner.bankVerified ? (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        fontWeight: "700",
                        color: "#047A36",
                        backgroundColor: "#DCFCE7",
                        padding: "2px 8px",
                        borderRadius: "999px",
                      }}
                    >
                      <ShieldCheck size={12} /> Verified
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "600",
                        color: "#B45309",
                        backgroundColor: "#FEF3C7",
                        padding: "2px 8px",
                        borderRadius: "999px",
                      }}
                    >
                      Pending Verification
                    </span>
                  )}
                </div>

                {selectedPartner.bankAccountNumber || selectedPartner.bankAccountLast4 || selectedPartner.payoutVpa ? (
                  <div
                    style={{
                      marginTop: "6px",
                      padding: "10px 12px",
                      backgroundColor: "white",
                      borderRadius: "8px",
                      border: "1px solid #CBD5E1",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <div>
                      <div style={{ color: "var(--admin-muted)", fontSize: "11px" }}>Bank & Branch</div>
                      <div style={{ fontWeight: "700", color: "var(--admin-ink)", marginTop: "1px" }}>
                        {selectedPartner.bankName || "—"}
                        {selectedPartner.branchName ? ` • ${selectedPartner.branchName}` : ""}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: "var(--admin-muted)", fontSize: "11px" }}>Account Holder</div>
                      <div style={{ fontWeight: "700", color: "var(--admin-ink)", marginTop: "1px" }}>
                        {selectedPartner.accountHolderName || selectedPartner.ownerName}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: "var(--admin-muted)", fontSize: "11px" }}>Account Number</div>
                      <div style={{ fontWeight: "700", fontFamily: "monospace", color: "#047A36", marginTop: "1px" }}>
                        {selectedPartner.bankAccountNumber || selectedPartner.bankAccountMasked || selectedPartner.payoutVpa}
                      </div>
                    </div>
                    <div>
                      <div style={{ color: "var(--admin-muted)", fontSize: "11px" }}>IFSC Code</div>
                      <div style={{ fontWeight: "700", fontFamily: "monospace", color: "var(--admin-ink)", marginTop: "1px" }}>
                        {selectedPartner.ifscCode || "—"}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: "4px", fontSize: "13px", color: "var(--admin-muted-soft)" }}>
                    Not configured
                  </div>
                )}
              </div>

              {/* Address */}
              <div>
                {selectedPartner.streetAddress ? (
                  <div style={{ marginBottom: "8px" }}>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                      Street Address (Manual)
                    </span>
                    <div style={{ fontSize: "13px", color: "var(--admin-ink)", marginTop: "2px", lineHeight: "1.4", fontWeight: "600" }}>
                      {selectedPartner.streetAddress}
                    </div>
                  </div>
                ) : null}
                <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--admin-muted)", textTransform: "uppercase" }}>
                  {selectedPartner.streetAddress ? "Auto-Fetched Location Address" : "Shop Address"}
                </span>
                <div style={{ fontSize: "13px", color: "var(--admin-ink)", marginTop: "2px", lineHeight: "1.4" }}>
                  {selectedPartner.address}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "6px" }}>
                  <span style={{ fontSize: "12px", color: "var(--admin-muted)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <Building size={12} /> {selectedPartner.clusterName} ({selectedPartner.city})
                  </span>
                  {selectedPartner.lat && selectedPartner.lng && (
                    <a
                      href={`https://www.google.com/maps?q=${selectedPartner.lat},${selectedPartner.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        fontSize: "12px",
                        color: "#047A36",
                        fontWeight: "700",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "3px",
                        textDecoration: "none",
                      }}
                    >
                      <MapPin size={12} /> View on Google Maps <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              </div>

              {/* Partner ID & Registration */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "8px", borderTop: "1px solid #E2E8F0" }}>
                <span style={{ fontSize: "11px", color: "var(--admin-muted)" }}>
                  ID: <code style={{ fontSize: "11px" }}>{selectedPartner.id.slice(0, 8)}…</code>
                </span>
                {selectedPartner.createdAt && (
                  <span style={{ fontSize: "11px", color: "var(--admin-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Calendar size={11} /> Registered: {new Date(selectedPartner.createdAt).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setConfirmDeletePartner(selectedPartner)}
                disabled={deletingId === selectedPartner.id}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #FECACA",
                  backgroundColor: "#FEF2F2",
                  color: "#DC2626",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Trash2 size={14} /> {deletingId === selectedPartner.id ? "Deleting..." : "Delete Shop"}
              </button>
              <button
                onClick={() => setSelectedPartner(null)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #E2E8F0",
                  backgroundColor: "#F8FAFC",
                  color: "var(--admin-ink)",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Inventory Modal */}
      {inventoryPartner && (
        <div
          className="portal-modal-backdrop"
          onClick={() => setInventoryPartner(null)}
          style={{ zIndex: 1000 }}
        >
          <div
            className="portal-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "540px",
              width: "92%",
              maxHeight: "82vh",
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FFFFFF",
              borderRadius: "20px",
              padding: "24px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.22)",
              position: "relative",
            }}
          >
            <button
              className="portal-modal-close"
              onClick={() => setInventoryPartner(null)}
              aria-label="Close inventory"
              style={{ top: "18px", right: "18px" }}
            >
              <X size={16} />
            </button>

            <div style={{ marginBottom: "14px", paddingRight: "32px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "700", color: "var(--admin-ink)", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <Package size={18} color="#047A36" /> {inventoryPartner.name} — Current Stock
              </h2>
              <p style={{ fontSize: "12.5px", color: "var(--admin-muted)", margin: "4px 0 0" }}>
                {inventoryItems.length} items listed in store
              </p>
            </div>

            <div style={{ overflowY: "auto", flex: 1, border: "1px solid #E2E8F0", borderRadius: "12px" }}>
              {inventoryLoading ? (
                <div style={{ padding: "36px", textAlign: "center", color: "var(--admin-muted)", fontSize: "13.5px" }}>
                  Loading store inventory...
                </div>
              ) : inventoryItems.length === 0 ? (
                <div style={{ padding: "36px", textAlign: "center", color: "var(--admin-muted)", fontSize: "13.5px" }}>
                  No stock items found for this store.
                </div>
              ) : (
                inventoryItems.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      padding: "10px 14px",
                      borderBottom: idx < inventoryItems.length - 1 ? "1px solid #F1F5F9" : "none",
                    }}
                  >
                    {item.photoUrl ? (
                      <img src={item.photoUrl} alt={item.nameEn} style={{ width: "40px", height: "40px", borderRadius: "8px", objectFit: "cover", backgroundColor: "#F1F5F9" }} />
                    ) : (
                      <div style={{ width: "40px", height: "40px", borderRadius: "8px", backgroundColor: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Package size={16} color="#94A3B8" />
                      </div>
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "13.5px", fontWeight: "600", color: "#0F172A" }}>{item.nameEn}</div>
                      <div style={{ fontSize: "12px", color: "#64748B" }}>
                        ₹{item.price} / {item.unit} • Stock: {item.stockKg ?? 0} kg
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "3px 8px",
                        borderRadius: "10px",
                        backgroundColor: item.isInStock ? "#ECFDF5" : "#FEF2F2",
                        color: item.isInStock ? "#047A36" : "#DC2626",
                      }}
                    >
                      {item.isInStock ? "In Stock" : "Out"}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setInventoryPartner(null)}
              style={{
                marginTop: "14px",
                width: "100%",
                padding: "10px",
                borderRadius: "10px",
                border: "1px solid #E2E8F0",
                backgroundColor: "#F8FAFC",
                color: "var(--admin-ink)",
                fontWeight: "700",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
      {/* Custom Delete Shop Confirmation Modal */}
      {confirmDeletePartner && (
        <div
          className="portal-modal-backdrop"
          onClick={() => setConfirmDeletePartner(null)}
          style={{ zIndex: 1100 }}
        >
          <div
            className="portal-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "420px",
              width: "90%",
              backgroundColor: "#FFFFFF",
              borderRadius: "20px",
              padding: "24px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.22)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "24px",
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
              }}
            >
              <Trash2 size={22} color="#DC2626" />
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#0F172A", margin: "0 0 8px" }}>
              Delete &ldquo;{confirmDeletePartner.name}&rdquo;?
            </h3>
            <p style={{ fontSize: "13.5px", color: "#475569", lineHeight: 1.5, margin: "0 0 20px" }}>
              The partner will be automatically logged out from all devices and can create a new shop anytime.
            </p>
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={() => setConfirmDeletePartner(null)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "1px solid #E2E8F0",
                  backgroundColor: "#F8FAFC",
                  color: "#0F172A",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteShop(confirmDeletePartner)}
                disabled={deletingId === confirmDeletePartner.id}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "10px",
                  border: "none",
                  backgroundColor: "#DC2626",
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {deletingId === confirmDeletePartner.id ? "Deleting..." : "Delete Shop"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
