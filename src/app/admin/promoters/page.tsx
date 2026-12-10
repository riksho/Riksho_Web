"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import {
  Users,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
  X,
  RefreshCw,
  Search,
  Building,
  CreditCard,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Eye,
  ShieldCheck,
  Loader2,
  Phone,
  UserCheck,
  Building2,
  Plus,
  Trash2,
  Pencil,
} from "lucide-react";

export default function AdminPromotersPage() {
  const [activeTab, setActiveTab] = useState<"promoters" | "payouts">("promoters");
  const [loading, setLoading] = useState(true);
  const [promoters, setPromoters] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [agencies, setAgencies] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [agencyFilter, setAgencyFilter] = useState<string>("all");
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal State for Adding New Agency
  const [agencyModalOpen, setAgencyModalOpen] = useState(false);
  const [newAgencyName, setNewAgencyName] = useState("");
  const [agencySaving, setAgencySaving] = useState(false);
  const [agencyModalError, setAgencyModalError] = useState("");
  const [editingAgencyId, setEditingAgencyId] = useState<string | null>(null);
  const [editingAgencyName, setEditingAgencyName] = useState("");

  // Modal & pagination states
  const [detailModalPromoterId, setDetailModalPromoterId] = useState<string | null>(null);
  const [modalPartnerTab, setModalPartnerTab] = useState<"drivers" | "shops">("drivers");
  const [modalPage, setModalPage] = useState(0);
  const [promoterPage, setPromoterPage] = useState(0);
  const PROMOTERS_PER_PAGE = 10;
  const RECRUITS_PER_PAGE = 5;

  // Modal State for Rejecting Promoter
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedPromoterId, setSelectedPromoterId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Modal State for Paying Payout Request
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [transactionRef, setTransactionRef] = useState("");

  const fetchAgencies = async () => {
    try {
      const res = await adminFetch("/admin/promoter-agencies");
      setAgencies(res.agencies || []);
    } catch {}
  };

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      await fetchAgencies();
      if (activeTab === "promoters") {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (agencyFilter !== "all") params.set("agencyId", agencyFilter);
        const query = params.toString() ? `?${params.toString()}` : "";
        const res = await adminFetch(`/admin/promoters${query}`);
        setPromoters(res.promoters || []);
      } else {
        const query = statusFilter !== "all" ? `?status=${statusFilter}` : "";
        const res = await adminFetch(`/admin/promoters/payouts${query}`);
        setPayouts(res.payouts || []);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPromoterPage(0);
    fetchData();
  }, [activeTab, statusFilter, agencyFilter]);

  const handleCreateAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newAgencyName.trim();
    if (clean.length < 2) {
      setAgencyModalError("Agency name must be at least 2 characters.");
      return;
    }
    setAgencySaving(true);
    setAgencyModalError("");
    try {
      await adminFetch("/admin/promoter-agencies", {
        method: "POST",
        body: JSON.stringify({ name: clean }),
      });
      setNewAgencyName("");
      setSuccess(`Agency "${clean}" added successfully!`);
      await fetchAgencies();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setAgencyModalError(err.message || "Failed to create agency.");
    } finally {
      setAgencySaving(false);
    }
  };

  const handleRenameAgency = async (id: string) => {
    const clean = editingAgencyName.trim();
    if (clean.length < 2) {
      setAgencyModalError("Agency name must be at least 2 characters.");
      return;
    }
    setAgencySaving(true);
    setAgencyModalError("");
    try {
      await adminFetch(`/admin/promoter-agencies/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: clean }),
      });
      setEditingAgencyId(null);
      setEditingAgencyName("");
      await fetchData();
      setSuccess(`Agency renamed to "${clean}".`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setAgencyModalError(err.message || "Failed to rename agency.");
    } finally {
      setAgencySaving(false);
    }
  };

  const handleDeleteAgency = async (id: string, name: string) => {
    if (!confirm(`Delete agency "${name}"? Existing promoters under this agency will keep their record.`)) {
      return;
    }
    setAgencySaving(true);
    try {
      await adminFetch(`/admin/promoter-agencies/${id}`, { method: "DELETE" });
      await fetchAgencies();
      setSuccess(`Agency "${name}" removed.`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      setAgencyModalError(err.message || "Failed to remove agency.");
    } finally {
      setAgencySaving(false);
    }
  };

  const handleApprovePromoter = async (id: string) => {
    setActionLoading(true);
    setError("");
    try {
      await adminFetch(`/admin/promoters/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: "approved" }),
      });
      setSuccess("Promoter approved successfully!");
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to approve promoter");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPromoter = async () => {
    if (!selectedPromoterId) return;
    setActionLoading(true);
    setError("");
    try {
      await adminFetch(`/admin/promoters/${selectedPromoterId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status: "rejected",
          rejection_reason: rejectionReason.trim() || "Application not approved",
        }),
      });
      setSuccess("Promoter application rejected.");
      setRejectModalOpen(false);
      setSelectedPromoterId(null);
      setRejectionReason("");
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to reject promoter");
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkPayoutPaid = async () => {
    if (!selectedPayoutId) return;
    setActionLoading(true);
    setError("");
    try {
      await adminFetch(`/admin/promoters/payouts/${selectedPayoutId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status: "paid",
          transaction_ref: transactionRef.trim() || "MANUAL_UPI_TRANSFER",
        }),
      });
      setSuccess("Payout marked as Paid successfully!");
      setPayModalOpen(false);
      setSelectedPayoutId(null);
      setTransactionRef("");
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to update payout request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectPayout = async (payoutId: string) => {
    if (!confirm("Are you sure you want to reject this payout request? The amount will be refunded to the promoter's balance.")) {
      return;
    }
    setActionLoading(true);
    setError("");
    try {
      await adminFetch(`/admin/promoters/payouts/${payoutId}/status`, {
        method: "PUT",
        body: JSON.stringify({
          status: "rejected",
          admin_notes: "Rejected by admin",
        }),
      });
      setSuccess("Payout rejected and balance refunded to promoter.");
      fetchData();
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err.message || "Failed to reject payout");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", paddingBottom: 60 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
        <div>
          <h1 className="admin-page-title">Brand Promoters & Payouts</h1>
          <p className="admin-page-subtitle">
            Manage promoter agencies, track verified driver recruits, and process referral payouts.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={() => {
              setAgencyModalError("");
              setAgencyModalOpen(true);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 8,
              backgroundColor: "#4f46e5",
              color: "#ffffff",
              border: "none",
              fontWeight: 600,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            <Plus size={15} /> Add Agency
          </button>
          <button
            onClick={fetchData}
            disabled={loading}
            className="admin-btn-secondary"
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <RefreshCw size={14} className={loading ? "admin-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div style={{ padding: "12px 16px", backgroundColor: "#fee2e2", color: "#b91c1c", borderRadius: 8, marginBottom: 16, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}
      {success && (
        <div style={{ padding: "12px 16px", backgroundColor: "#dcfce7", color: "#15803d", borderRadius: 8, marginBottom: 16, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {/* Referral & Payout Policy Summary */}
      <div
        style={{
          padding: "14px 18px",
          backgroundColor: "#F5F7FF",
          border: "1px solid #C7D2FE",
          borderRadius: 12,
          marginBottom: 20,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>
          1. 1 referral = ₹20 (20 rs.)
        </div>
        <div style={{ fontSize: 13, fontWeight: 500, color: "#334155" }}>
          2. To request payout, refer to your agency or if registered individually email us at{" "}
          <a href="mailto:team.anga9@gmail.com" style={{ color: "#4338CA", fontWeight: 700, textDecoration: "underline" }}>
            team.anga9@gmail.com
          </a>
        </div>
      </div>

      {/* Navigation Tabs & Filter */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e5e7eb", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 16 }}>
          <button
            onClick={() => { setActiveTab("promoters"); setStatusFilter("all"); }}
            style={{
              padding: "10px 16px",
              borderBottom: activeTab === "promoters" ? "2px solid #4f46e5" : "2px solid transparent",
              fontWeight: 600,
              fontSize: 14,
              color: activeTab === "promoters" ? "#4f46e5" : "#6b7280",
              background: "none",
              cursor: "pointer",
            }}
          >
            Promoters List ({promoters.length})
          </button>
          <button
            onClick={() => { setActiveTab("payouts"); setStatusFilter("all"); }}
            style={{
              padding: "10px 16px",
              borderBottom: activeTab === "payouts" ? "2px solid #4f46e5" : "2px solid transparent",
              fontWeight: 600,
              fontSize: 14,
              color: activeTab === "payouts" ? "#4f46e5" : "#6b7280",
              background: "none",
              cursor: "pointer",
            }}
          >
            Payout Requests ({payouts.length})
          </button>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {activeTab === "promoters" && (
            <select
              value={agencyFilter}
              onChange={(e) => setAgencyFilter(e.target.value)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #d1d5db",
                fontSize: 13,
                backgroundColor: "#fff",
              }}
            >
              <option value="all">All Agencies</option>
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #d1d5db",
              fontSize: 13,
              backgroundColor: "#fff",
            }}
          >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          {activeTab === "promoters" ? (
            <>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </>
          ) : (
            <>
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
            </>
          )}
          </select>
        </div>
      </div>

      {/* TAB 1: Promoters Table */}
      {activeTab === "promoters" && (
        <div className="admin-table-container">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Promoter</th>
                  <th>Agency</th>
                  <th>Status</th>
                  <th>Recruits</th>
                  <th>Joined</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 40 }}>
                      <Loader2 className="admin-spin" style={{ margin: "0 auto" }} />
                    </td>
                  </tr>
                ) : promoters.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>
                      No promoters found.
                    </td>
                  </tr>
                ) : (
                  promoters
                    .slice(promoterPage * PROMOTERS_PER_PAGE, (promoterPage + 1) * PROMOTERS_PER_PAGE)
                    .map((p) => {
                      const recruitsList = p.recruits_list || [];
                      const shopRecruitsList = p.shop_recruits_list || [];
                      const driverCount = recruitsList.length || p.total_recruits || 0;
                      const shopCount = shopRecruitsList.length || p.total_shop_recruits || 0;

                      return (
                        <tr key={p.id} style={{ borderBottom: "1px solid var(--admin-border, #E5E7EB)" }}>
                          <td>
                            <div style={{ fontWeight: 600, color: "#111827" }}>{p.name || "Unnamed"}</div>
                            <div style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>{p.phone}</div>
                          </td>
                          <td>
                            {p.agency_name ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  padding: "3px 10px",
                                  borderRadius: 999,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  backgroundColor: "#EEF2FF",
                                  color: "#4338CA",
                                  border: "1px solid #C7D2FE",
                                }}
                              >
                                <Building2 size={12} />
                                {p.agency_name}
                              </span>
                            ) : (
                              <span style={{ fontSize: 12, color: "#9ca3af" }}>—</span>
                            )}
                          </td>
                          <td>
                            {p.approval_status === "approved" && (
                              <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#dcfce7", color: "#15803d" }}>
                                Approved
                              </span>
                            )}
                            {p.approval_status === "pending" && (
                              <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#fef3c7", color: "#b45309" }}>
                                Pending
                              </span>
                            )}
                            {p.approval_status === "rejected" && (
                              <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#fee2e2", color: "#b91c1c" }}>
                                Rejected
                              </span>
                            )}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            <span>{driverCount + shopCount}</span>
                            <div style={{ fontSize: 11.5, fontWeight: 500, color: "#64748B" }}>
                              {driverCount} Drivers &bull; {shopCount} Shops
                            </div>
                          </td>
                          <td style={{ fontSize: 12, color: "#6b7280" }}>{new Date(p.created_at).toLocaleDateString()}</td>
                          <td style={{ textAlign: "right" }}>
                            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", alignItems: "center" }}>
                              {p.approval_status === "pending" && (
                                <>
                                  <button
                                    onClick={() => handleApprovePromoter(p.id)}
                                    disabled={actionLoading}
                                    style={{
                                      padding: "4px 10px",
                                      borderRadius: 6,
                                      fontSize: 12,
                                      fontWeight: 600,
                                      backgroundColor: "#4f46e5",
                                      color: "#fff",
                                      border: "none",
                                      cursor: "pointer",
                                    }}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() => { setSelectedPromoterId(p.id); setRejectModalOpen(true); }}
                                    disabled={actionLoading}
                                    style={{
                                      padding: "4px 10px",
                                      borderRadius: 6,
                                      fontSize: 12,
                                      fontWeight: 600,
                                      backgroundColor: "#fee2e2",
                                      color: "#b91c1c",
                                      border: "none",
                                      cursor: "pointer",
                                    }}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {p.approval_status === "rejected" && (
                                <button
                                  onClick={() => handleApprovePromoter(p.id)}
                                  disabled={actionLoading}
                                  style={{
                                    padding: "4px 10px",
                                    borderRadius: 6,
                                    fontSize: 12,
                                    fontWeight: 600,
                                    backgroundColor: "#f3f4f6",
                                    color: "#374151",
                                    border: "1px solid #d1d5db",
                                    cursor: "pointer",
                                  }}
                                >
                                  Re-approve
                                </button>
                              )}

                              {/* View More Recruits Modal Trigger */}
                              <button
                                onClick={() => {
                                  setDetailModalPromoterId(p.id);
                                  setModalPartnerTab("drivers");
                                  setModalPage(0);
                                }}
                                style={{
                                  padding: "5px 11px",
                                  borderRadius: 7,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  border: "1px solid #d1d5db",
                                  backgroundColor: "#ffffff",
                                  color: "#374151",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  transition: "all 0.15s ease",
                                }}
                              >
                                <Eye size={13} />
                                View More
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

          {/* Modal Dialog for Selected Promoter: Ridus (Drivers) & DusMint Partner (Shops) */}
          {detailModalPromoterId && (() => {
            const currentPromoter = promoters.find((p) => p.id === detailModalPromoterId);
            if (!currentPromoter) return null;
            const driversList = currentPromoter.recruits_list || [];
            const shopsList = currentPromoter.shop_recruits_list || [];
            const activeList = modalPartnerTab === "drivers" ? driversList : shopsList;
            const totalSubPages = Math.ceil(activeList.length / RECRUITS_PER_PAGE) || 1;
            const safePage = Math.min(modalPage, totalSubPages - 1);
            const paginatedItems = activeList.slice(
              safePage * RECRUITS_PER_PAGE,
              (safePage + 1) * RECRUITS_PER_PAGE
            );

            return (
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
                    maxWidth: 780,
                    maxHeight: "90vh",
                    display: "flex",
                    flexDirection: "column",
                    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.22)",
                    overflow: "hidden",
                  }}
                >
                  {/* Modal Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid #E2E8F0" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0F172A", margin: 0 }}>
                          Referrals for {currentPromoter.name || "Promoter"}
                        </h3>
                        <span style={{ padding: "2px 9px", borderRadius: 999, fontSize: 11.5, fontWeight: 700, backgroundColor: "#EEF2FF", color: "#4338CA" }}>
                          {driversList.length} Ridus &bull; {shopsList.length} DusMint
                        </span>
                      </div>
                      <span style={{ fontSize: 12.5, color: "#64748B" }}>
                        Registered phone: {currentPromoter.phone}
                        {currentPromoter.agency_name ? ` • Agency: ${currentPromoter.agency_name}` : ""}
                      </span>
                    </div>

                    <button
                      onClick={() => setDetailModalPromoterId(null)}
                      style={{
                        padding: 6,
                        borderRadius: 8,
                        border: "1px solid #E2E8F0",
                        backgroundColor: "#F8FAFC",
                        color: "#475569",
                        cursor: "pointer",
                      }}
                      aria-label="Close modal"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Two Tabs: Ridus & DusMint Partner */}
                  <div style={{ display: "flex", gap: 20, padding: "0 22px", borderBottom: "1px solid #E2E8F0", backgroundColor: "#F8FAFC" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setModalPartnerTab("drivers");
                        setModalPage(0);
                      }}
                      style={{
                        padding: "12px 4px",
                        border: "none",
                        borderBottom: modalPartnerTab === "drivers" ? "2px solid #4338CA" : "2px solid transparent",
                        background: "none",
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: modalPartnerTab === "drivers" ? "#4338CA" : "#64748B",
                        cursor: "pointer",
                      }}
                    >
                      Ridus (Drivers: {driversList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalPartnerTab("shops");
                        setModalPage(0);
                      }}
                      style={{
                        padding: "12px 4px",
                        border: "none",
                        borderBottom: modalPartnerTab === "shops" ? "2px solid #047A36" : "2px solid transparent",
                        background: "none",
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: modalPartnerTab === "shops" ? "#047A36" : "#64748B",
                        cursor: "pointer",
                      }}
                    >
                      DusMint Partner (Shops: {shopsList.length})
                    </button>
                  </div>

                  {/* Modal Body Table */}
                  <div style={{ padding: "18px 22px", overflowY: "auto" }}>
                    {activeList.length === 0 ? (
                      <div style={{ padding: "36px 0", textAlign: "center", color: "#64748B", fontSize: 13.5 }}>
                        {modalPartnerTab === "drivers"
                          ? "No Ridus drivers have been registered under this promoter yet."
                          : "No DusMint Partner shops have been registered under this promoter yet."}
                      </div>
                    ) : (
                      <div style={{ overflowX: "auto", backgroundColor: "#FFFFFF", borderRadius: 10, border: "1px solid #E2E8F0" }}>
                        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse", fontSize: 13 }}>
                          <thead>
                            <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                              <th style={{ padding: "10px 14px", fontWeight: 700, color: "#475569", fontSize: 12 }}>
                                {modalPartnerTab === "drivers" ? "DRIVER NAME" : "SHOP NAME"}
                              </th>
                              <th style={{ padding: "10px 14px", fontWeight: 700, color: "#475569", fontSize: 12 }}>
                                PHONE NUMBER
                              </th>
                              <th style={{ padding: "10px 14px", fontWeight: 700, color: "#475569", fontSize: 12 }}>
                                REGISTERED DATE
                              </th>
                              <th style={{ padding: "10px 14px", fontWeight: 700, color: "#475569", fontSize: 12 }}>
                                TAG
                              </th>
                              <th style={{ padding: "10px 14px", fontWeight: 700, color: "#475569", fontSize: 12 }}>
                                REWARD
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {paginatedItems.map((r: any) => {
                              const rawName = modalPartnerTab === "drivers" ? r.driver_name : r.shop_name;
                              const isLate = r.is_late || rawName?.includes("[LATE]") || rawName?.includes("[TEST]");
                              const displayName =
                                (modalPartnerTab === "drivers" ? r.clean_driver_name : r.clean_shop_name) ||
                                (rawName || "").replace(/\[LATE\]/gi, "").replace(/\[TEST\]/gi, "").trim() ||
                                (modalPartnerTab === "drivers" ? "Driver Partner" : "DusMint Shop");
                              const displayPhone = modalPartnerTab === "drivers" ? r.driver_phone : r.owner_phone;
                              const formattedDate = r.created_at
                                ? new Date(r.created_at).toLocaleString([], {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : "—";

                              return (
                                <tr key={r.id || r.driver_id || r.vendor_id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                                  <td style={{ padding: "10px 14px", fontWeight: 600, color: "#0F172A" }}>
                                    {displayName}
                                  </td>
                                  <td style={{ padding: "10px 14px", fontFamily: "monospace", color: "#334155" }}>
                                    {displayPhone || "—"}
                                  </td>
                                  <td style={{ padding: "10px 14px", color: "#64748B", fontSize: 12 }}>
                                    {formattedDate}
                                  </td>
                                  <td style={{ padding: "10px 14px" }}>
                                    {isLate ? (
                                      <span style={{ display: "inline-flex", padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, backgroundColor: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA" }}>
                                        LATE
                                      </span>
                                    ) : (
                                      <span style={{ display: "inline-flex", padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, backgroundColor: "#F0FDF4", color: "#16A34A", border: "1px solid #BBF7D0" }}>
                                        ON-TIME
                                      </span>
                                    )}
                                  </td>
                                  <td style={{ padding: "10px 14px", fontWeight: 600, color: "#059669" }}>
                                    20 Coins (₹20.00)
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>

                        {/* Pagination of 5 inside Modal */}
                        {totalSubPages > 1 && (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              padding: "10px 14px",
                              borderTop: "1px solid #E2E8F0",
                              backgroundColor: "#F8FAFC",
                              fontSize: 12,
                              color: "#64748B",
                            }}
                          >
                            <span>
                              Showing {safePage * RECRUITS_PER_PAGE + 1}–
                              {Math.min((safePage + 1) * RECRUITS_PER_PAGE, activeList.length)} of {activeList.length}
                            </span>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button
                                onClick={() => setModalPage(Math.max(0, safePage - 1))}
                                disabled={safePage === 0}
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: 6,
                                  border: "1px solid #CBD5E1",
                                  backgroundColor: "#FFFFFF",
                                  cursor: safePage === 0 ? "not-allowed" : "pointer",
                                  opacity: safePage === 0 ? 0.5 : 1,
                                  fontSize: 12,
                                  fontWeight: 600,
                                }}
                              >
                                Prev
                              </button>
                              <span style={{ padding: "4px 8px", fontWeight: 700, color: "#0F172A" }}>
                                {safePage + 1} / {totalSubPages}
                              </span>
                              <button
                                onClick={() => setModalPage(Math.min(totalSubPages - 1, safePage + 1))}
                                disabled={safePage >= totalSubPages - 1}
                                style={{
                                  padding: "4px 10px",
                                  borderRadius: 6,
                                  border: "1px solid #CBD5E1",
                                  backgroundColor: "#FFFFFF",
                                  cursor: safePage >= totalSubPages - 1 ? "not-allowed" : "pointer",
                                  opacity: safePage >= totalSubPages - 1 ? 0.5 : 1,
                                  fontSize: 12,
                                  fontWeight: 600,
                                }}
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Pagination of 10 for Main Promoters Table */}
          {promoters.length > PROMOTERS_PER_PAGE && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 20px",
                borderTop: "1px solid var(--admin-border, #E5E7EB)",
                backgroundColor: "#FFFFFF",
                fontSize: 13,
                color: "#6B7280",
              }}
            >
              <span>
                Showing {promoterPage * PROMOTERS_PER_PAGE + 1}–
                {Math.min((promoterPage + 1) * PROMOTERS_PER_PAGE, promoters.length)} of {promoters.length} promoters
              </span>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  onClick={() => setPromoterPage((p) => Math.max(0, p - 1))}
                  disabled={promoterPage === 0}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #D1D5DB",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: promoterPage === 0 ? "not-allowed" : "pointer",
                    opacity: promoterPage === 0 ? 0.5 : 1,
                  }}
                >
                  Previous
                </button>
                <span style={{ fontWeight: 700, color: "#111827" }}>
                  Page {promoterPage + 1} of {Math.ceil(promoters.length / PROMOTERS_PER_PAGE)}
                </span>
                <button
                  onClick={() =>
                    setPromoterPage((p) =>
                      Math.min(Math.ceil(promoters.length / PROMOTERS_PER_PAGE) - 1, p + 1)
                    )
                  }
                  disabled={promoterPage >= Math.ceil(promoters.length / PROMOTERS_PER_PAGE) - 1}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #D1D5DB",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor:
                      promoterPage >= Math.ceil(promoters.length / PROMOTERS_PER_PAGE) - 1
                        ? "not-allowed"
                        : "pointer",
                    opacity:
                      promoterPage >= Math.ceil(promoters.length / PROMOTERS_PER_PAGE) - 1 ? 0.5 : 1,
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Payout Requests Table */}
      {activeTab === "payouts" && (
        <div className="admin-table-container">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Promoter</th>
                  <th>Amount</th>
                  <th>Destination</th>
                  <th>Date Requested</th>
                  <th>Status</th>
                  <th>Txn Ref</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 40 }}>
                      <Loader2 className="admin-spin" style={{ margin: "0 auto" }} />
                    </td>
                  </tr>
                ) : payouts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: 40, color: "#6b7280" }}>
                      No payout requests found.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: "#111827" }}>{p.promoters?.name || "Promoter"}</div>
                        <div style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>{p.promoters?.phone}</div>
                      </td>
                      <td style={{ fontWeight: 700, fontSize: 14 }}>₹{(p.amount / 100).toFixed(2)}</td>
                      <td>
                        {p.payout_method === "upi" ? (
                          <div style={{ fontFamily: "monospace", fontSize: 12, color: "#4f46e5" }}>
                            UPI: {p.upi_id}
                          </div>
                        ) : (
                          <div style={{ fontSize: 12 }}>
                            <div><strong>A/C:</strong> {p.bank_account_no}</div>
                            <div><strong>IFSC:</strong> {p.bank_ifsc}</div>
                            {p.bank_name && <div style={{ color: "#6b7280" }}>{p.bank_name}</div>}
                          </div>
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: "#6b7280" }}>{new Date(p.requested_at).toLocaleDateString()}</td>
                      <td>
                        {p.status === "paid" && (
                          <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#dcfce7", color: "#15803d" }}>
                            Paid
                          </span>
                        )}
                        {p.status === "pending" && (
                          <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#fef3c7", color: "#b45309" }}>
                            Pending
                          </span>
                        )}
                        {p.status === "rejected" && (
                          <span style={{ padding: "3px 8px", borderRadius: 12, fontSize: 11, fontWeight: 600, backgroundColor: "#fee2e2", color: "#b91c1c" }}>
                            Rejected
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: 12, fontFamily: "monospace", color: "#6b7280" }}>
                        {p.transaction_ref || "—"}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {p.status === "pending" && (
                          <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                            <button
                              onClick={() => { setSelectedPayoutId(p.id); setPayModalOpen(true); }}
                              disabled={actionLoading}
                              style={{
                                padding: "4px 10px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: "#059669",
                                color: "#fff",
                                border: "none",
                                cursor: "pointer",
                              }}
                            >
                              Mark Paid
                            </button>
                            <button
                              onClick={() => handleRejectPayout(p.id)}
                              disabled={actionLoading}
                              style={{
                                padding: "4px 10px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 600,
                                backgroundColor: "#fee2e2",
                                color: "#b91c1c",
                                border: "none",
                                cursor: "pointer",
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                        {p.status === "paid" && (
                          <span style={{ fontSize: 12, color: "#059669" }}>Completed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: Add / Manage Agencies */}
      {agencyModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.55)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}>
          <div style={{ backgroundColor: "#fff", borderRadius: 16, maxWidth: 460, width: "100%", padding: 24, boxShadow: "0 20px 30px -10px rgba(0, 0, 0, 0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: "#EEF2FF", color: "#4f46e5", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>Promoter Agencies</h3>
                  <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>Create agencies selectable in promoter signup</p>
                </div>
              </div>
              <button
                onClick={() => setAgencyModalOpen(false)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {agencyModalError && (
              <div style={{ padding: "8px 12px", backgroundColor: "#fee2e2", color: "#b91c1c", borderRadius: 8, marginBottom: 12, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                <AlertCircle size={14} /> {agencyModalError}
              </div>
            )}

            <form onSubmit={handleCreateAgency} style={{ display: "flex", gap: 8, marginBottom: 18 }}>
              <input
                type="text"
                value={newAgencyName}
                onChange={(e) => {
                  setNewAgencyName(e.target.value);
                  if (agencyModalError) setAgencyModalError("");
                }}
                placeholder="Add a new agency (e.g. Delhi Field Force)"
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #d1d5db",
                  fontSize: 13,
                }}
                autoFocus
                required
              />
              <button
                type="submit"
                disabled={agencySaving || newAgencyName.trim().length < 2}
                style={{
                  padding: "9px 16px",
                  borderRadius: 8,
                  backgroundColor: "#4f46e5",
                  color: "#fff",
                  border: "none",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {agencySaving ? <Loader2 size={14} className="admin-spin" /> : <Plus size={14} />}
                Add
              </button>
            </form>

            <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8 }}>
                Active Agencies ({agencies.length})
              </div>
              {agencies.length === 0 ? (
                <div style={{ padding: "18px 12px", textAlign: "center", fontSize: 13, color: "#6b7280", backgroundColor: "#f8fafc", borderRadius: 10 }}>
                  No agencies added yet. Add your first agency above.
                </div>
              ) : (
                <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
                  {agencies.map((a) => {
                    const isEditing = editingAgencyId === a.id;
                    return (
                      <div
                        key={a.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 12px",
                          borderRadius: 8,
                          backgroundColor: "#f8fafc",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingAgencyName}
                            onChange={(e) => setEditingAgencyName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleRenameAgency(a.id);
                              } else if (e.key === "Escape") {
                                setEditingAgencyId(null);
                              }
                            }}
                            style={{
                              flex: 1,
                              padding: "5px 8px",
                              borderRadius: 6,
                              border: "1px solid #4f46e5",
                              fontSize: 13,
                              backgroundColor: "#fff",
                            }}
                            autoFocus
                          />
                        ) : (
                          <div>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{a.name}</span>
                            <span style={{ fontSize: 11.5, color: "#64748b", marginLeft: 8 }}>
                              ({a.promoter_count || 0} promoters)
                            </span>
                          </div>
                        )}
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRenameAgency(a.id)}
                                disabled={agencySaving}
                                title="Save name"
                                style={{ background: "none", border: "none", color: "#059669", cursor: "pointer", padding: 4 }}
                              >
                                <Check size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAgencyId(null);
                                  setEditingAgencyName("");
                                }}
                                disabled={agencySaving}
                                title="Cancel"
                                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", padding: 4 }}
                              >
                                <X size={15} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAgencyId(a.id);
                                  setEditingAgencyName(a.name);
                                  setAgencyModalError("");
                                }}
                                disabled={agencySaving}
                                title="Rename agency"
                                style={{
                                  background: "none",
                                  border: "none",
                                  color: "#4f46e5",
                                  cursor: "pointer",
                                  padding: 4,
                                }}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAgency(a.id, a.name)}
                                disabled={agencySaving}
                                title="Remove agency"
                                style={{
                                  background: "none",
                                  border: "none",
                                  color: "#dc2626",
                                  cursor: "pointer",
                                  padding: 4,
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Reject Promoter */}
      {rejectModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}>
          <div style={{ backgroundColor: "#fff", borderRadius: 12, maxWidth: 400, width: "100%", padding: 24, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Reject Promoter Application</h3>
            <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 16 }}>
              Provide a reason for rejecting this promoter application (visible to the promoter):
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Incomplete identification documents"
              rows={3}
              style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13, marginBottom: 16 }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                onClick={() => setRejectModalOpen(false)}
                className="admin-btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectPromoter}
                disabled={actionLoading}
                style={{ padding: "8px 16px", borderRadius: 8, backgroundColor: "#b91c1c", color: "#fff", border: "none", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Mark Payout Paid */}
      {payModalOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16 }}>
          <div style={{ backgroundColor: "#fff", borderRadius: 12, maxWidth: 400, width: "100%", padding: 24, boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)" }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Mark Payout as Paid</h3>
            <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 16 }}>
              Enter the bank/UPI transaction UTR or reference number for record keeping:
            </p>
            <input
              type="text"
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. UTR49281940184"
              style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #d1d5db", fontSize: 13, marginBottom: 16 }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                onClick={() => setPayModalOpen(false)}
                className="admin-btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleMarkPayoutPaid}
                disabled={actionLoading}
                style={{ padding: "8px 16px", borderRadius: 8, backgroundColor: "#059669", color: "#fff", border: "none", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
              >
                Confirm & Mark Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
