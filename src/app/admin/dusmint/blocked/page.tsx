"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import { Ban, Phone, Plus, RefreshCw, Trash2, ShieldAlert } from "lucide-react";

interface BlockedPartner {
  id: string;
  phone: string;
  reason: string;
  created_at: string;
}

export default function BlockedPartnersPage() {
  const [blockedList, setBlockedList] = useState<BlockedPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [phoneInput, setPhoneInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchBlocked = async () => {
    try {
      setLoading(true);
      const data = await adminFetch("/admin/dusmint/blocked-partners");
      setBlockedList(Array.isArray(data) ? data : []);
    } catch {
      setBlockedList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlocked();
  }, []);

  const handleBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const clean = phoneInput.replace(/\D/g, "").slice(-10);
    if (clean.length !== 10) {
      setErrorMsg("Please enter a valid 10-digit mobile number.");
      return;
    }

    try {
      setSubmitting(true);
      await adminFetch("/admin/dusmint/blocked-partners", {
        method: "POST",
        body: JSON.stringify({
          phone: clean,
          reason: reasonInput.trim() || "Blocked by Admin",
        }),
      });
      setPhoneInput("");
      setReasonInput("");
      await fetchBlocked();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to block number.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async (phone: string) => {
    try {
      await adminFetch(`/admin/dusmint/blocked-partners/${encodeURIComponent(phone)}`, {
        method: "DELETE",
      });
      setBlockedList((prev) => prev.filter((item) => item.phone !== phone));
    } catch (err: any) {
      alert(err?.message || "Failed to unblock number.");
    }
  };

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "700", color: "#111827", display: "flex", alignItems: "center", gap: "10px", margin: 0 }}>
            <span style={{ padding: "8px", backgroundColor: "#FEF2F2", borderRadius: "10px", color: "#DC2626", display: "inline-flex" }}>
              <Ban size={22} />
            </span>
            Blocked Partners
          </h1>
          <p style={{ color: "#6B7280", fontSize: "14px", marginTop: "4px" }}>
            Phone numbers listed here are blocked from requesting OTP or creating any new DusMint shop.
          </p>
        </div>

        <button
          onClick={fetchBlocked}
          disabled={loading}
          style={{
            padding: "9px 16px",
            backgroundColor: "#F3F4F6",
            border: "1px solid #E5E7EB",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "600",
            color: "#374151",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* Add Blocked Number Form */}
      <form
        onSubmit={handleBlock}
        style={{
          backgroundColor: "#FFFFFF",
          border: "1px solid #E5E7EB",
          borderRadius: "14px",
          padding: "18px 20px",
          marginBottom: "20px",
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          alignItems: "flex-end",
        }}
      >
        <div style={{ flex: "1 1 220px" }}>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
            Mobile Number (10 digits)
          </label>
          <div style={{ display: "flex", alignItems: "center", border: "1px solid #D1D5DB", borderRadius: "10px", padding: "0 12px", height: "42px", backgroundColor: "#F9FAFB" }}>
            <span style={{ fontSize: "13px", fontWeight: "600", color: "#6B7280", marginRight: "6px" }}>+91</span>
            <input
              type="text"
              placeholder="9876543210"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
              style={{ border: "none", outline: "none", backgroundColor: "transparent", width: "100%", fontSize: "14px", color: "#111827" }}
            />
          </div>
        </div>

        <div style={{ flex: "2 1 280px" }}>
          <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>
            Reason (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Policy violation or spam onboarding"
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            style={{ width: "100%", height: "42px", border: "1px solid #D1D5DB", borderRadius: "10px", padding: "0 12px", fontSize: "14px", backgroundColor: "#F9FAFB", outline: "none" }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            height: "42px",
            padding: "0 18px",
            backgroundColor: "#DC2626",
            color: "#FFFFFF",
            border: "none",
            borderRadius: "10px",
            fontSize: "13.5px",
            fontWeight: "600",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <Plus size={16} /> {submitting ? "Blocking..." : "Block Number"}
        </button>

        {errorMsg && (
          <div style={{ width: "100%", color: "#DC2626", fontSize: "13px", fontWeight: "500" }}>
            {errorMsg}
          </div>
        )}
      </form>

      {/* Blocked Numbers Table */}
      <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "14px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #E5E7EB" }}>
              <th style={{ padding: "14px 20px", fontSize: "11.5px", fontWeight: "700", color: "#6B7280", textTransform: "uppercase" }}>Phone Number</th>
              <th style={{ padding: "14px 20px", fontSize: "11.5px", fontWeight: "700", color: "#6B7280", textTransform: "uppercase" }}>Reason</th>
              <th style={{ padding: "14px 20px", fontSize: "11.5px", fontWeight: "700", color: "#6B7280", textTransform: "uppercase" }}>Blocked On</th>
              <th style={{ padding: "14px 20px", fontSize: "11.5px", fontWeight: "700", color: "#6B7280", textTransform: "uppercase", textAlign: "right" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} style={{ padding: "36px", textAlign: "center", color: "#6B7280", fontSize: "14px" }}>
                  Loading blocked numbers...
                </td>
              </tr>
            ) : blockedList.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: "40px", textAlign: "center", color: "#6B7280", fontSize: "14px" }}>
                  <ShieldAlert size={28} style={{ margin: "0 auto 8px", color: "#9CA3AF" }} />
                  No partner numbers are currently blocked.
                </td>
              </tr>
            ) : (
              blockedList.map((item) => (
                <tr key={item.id || item.phone} style={{ borderBottom: "1px solid #F3F4F6" }}>
                  <td style={{ padding: "14px 20px", fontSize: "14px", fontWeight: "600", color: "#111827" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <Phone size={14} color="#DC2626" /> {item.phone}
                    </span>
                  </td>
                  <td style={{ padding: "14px 20px", fontSize: "13.5px", color: "#4B5563" }}>
                    {item.reason || "Blocked by Admin"}
                  </td>
                  <td style={{ padding: "14px 20px", fontSize: "13px", color: "#6B7280" }}>
                    {item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  </td>
                  <td style={{ padding: "14px 20px", textAlign: "right" }}>
                    <button
                      onClick={() => handleUnblock(item.phone)}
                      style={{
                        padding: "6px 12px",
                        backgroundColor: "#FEF2F2",
                        border: "1px solid #FECACA",
                        borderRadius: "8px",
                        color: "#DC2626",
                        fontSize: "12.5px",
                        fontWeight: "600",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={13} /> Unblock
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
