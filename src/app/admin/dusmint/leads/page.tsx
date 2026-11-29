"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/adminApi";
import {
  UserMinus,
  Search,
  Phone,
  MessageCircle,
  RefreshCw,
  Clock,
  CheckCircle,
  ShieldAlert,
} from "lucide-react";

interface DusmintLead {
  id: string;
  phone: string;
  stage?: string;
  statusLabel?: string;
  otp_requested_at?: string;
  otpRequestedAt?: string;
  created_at?: string;
  first_seen?: string;
  firstSeen?: string;
  last_active?: string;
  lastActive?: string;
  has_verified_otp?: boolean;
}

function formatLeadDate(dateStr?: string) {
  if (!dateStr) return { date: "—", time: "" };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { date: "Recent", time: "" };
  return {
    date: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    time: d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
  };
}

export default function DusmintLeadsPage() {
  const [leads, setLeads] = useState<DusmintLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const data = await adminFetch("/admin/dusmint/leads");
      setLeads(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load DusMint partner leads:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const filteredLeads = leads.filter((lead) => {
    if (!search.trim()) return true;
    const cleanSearch = search.replace(/\D/g, "");
    const cleanPhone = (lead.phone || "").replace(/\D/g, "");
    return cleanPhone.includes(cleanSearch) || lead.phone.includes(search.trim());
  });

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
      {/* Header */}
      <div className="admin-page-header" style={{ marginBottom: "20px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#FEF3C7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <UserMinus size={20} color="#D97706" />
            </div>
            <h1 className="admin-page-title" style={{ fontSize: "24px", fontWeight: "800", color: "var(--admin-ink)" }}>
              Partner Leads
            </h1>
            <span
              style={{
                backgroundColor: "#F3F4F6",
                color: "#4B5563",
                padding: "3px 10px",
                borderRadius: "12px",
                fontSize: "12px",
                fontWeight: "700",
              }}
            >
              DusMint
            </span>
          </div>
          <p className="admin-page-subtitle" style={{ color: "var(--admin-muted)" }}>
            Mobile numbers where OTP was sent for DusMint shop owner onboarding.
          </p>
        </div>

        <button
          onClick={() => fetchLeads()}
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

      {/* Minimal Filter Toolbar */}
      <div
        className="admin-card"
        style={{
          padding: "14px 18px",
          backgroundColor: "white",
          borderRadius: "14px",
          border: "1px solid var(--admin-border)",
          marginBottom: "18px",
          display: "flex",
          gap: "14px",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: "260px", maxWidth: "420px" }}>
          <Search
            size={16}
            color="#9CA3AF"
            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            placeholder="Search by mobile number..."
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

        <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--admin-muted)" }}>
          Total Leads: <span style={{ color: "var(--admin-ink)", fontWeight: "700" }}>{filteredLeads.length}</span>
        </div>
      </div>

      {/* Leads Table */}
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
                    MOBILE NUMBER
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    OTP REQUESTED TIME
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)" }}>
                    STATUS
                  </th>
                  <th style={{ padding: "14px 20px", borderBottom: "1px solid var(--admin-border)", fontSize: "12px", fontWeight: "700", color: "var(--admin-muted)", textAlign: "right" }}>
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "48px 20px", textAlign: "center", color: "var(--admin-muted)" }}>
                      Loading partner leads...
                    </td>
                  </tr>
                ) : filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "64px 20px", textAlign: "center", color: "var(--admin-muted)" }}>
                      <CheckCircle size={36} color="#16A34A" style={{ margin: "0 auto 12px" }} />
                      <div style={{ fontWeight: "700", fontSize: "15px", color: "var(--admin-ink)", marginBottom: "4px" }}>
                        No partner leads pending
                      </div>
                      <div style={{ fontSize: "13px" }}>
                        All users who requested an OTP have either completed onboarding or no pending leads exist.
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => {
                    const cleanPhone = (lead.phone || "").replace(/\D/g, "");
                    const isVerified = lead.stage === "otp_verified" || lead.has_verified_otp;
                    const dateRaw = lead.otp_requested_at || lead.otpRequestedAt || lead.created_at || lead.first_seen || lead.firstSeen;
                    const { date, time } = formatLeadDate(dateRaw);
                    const waMessage = encodeURIComponent(
                      isVerified
                        ? "Namaste! We noticed you verified your mobile number on DusMint Partner app. Complete your shop registration in 2 minutes to start receiving daily orders directly to your shop!"
                        : "Namaste! We saw you requested an OTP on DusMint Partner app. Do you need any assistance getting started?"
                    );

                    return (
                      <tr key={lead.id} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                        {/* Mobile Number */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--admin-ink)" }}>
                            {lead.phone}
                          </span>
                        </td>

                        {/* OTP Requested Time */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <Clock size={13} color="#9CA3AF" />
                            <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--admin-ink)" }}>
                              {date}
                            </span>
                            {time && (
                              <span style={{ fontSize: "12px", color: "var(--admin-muted)" }}>
                                {time}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle" }}>
                          {isVerified ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                backgroundColor: "#FEF3C7",
                                color: "#B45309",
                                border: "1px solid #FDE68A",
                                padding: "3px 9px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              <CheckCircle size={12} color="#D97706" /> OTP Verified
                            </span>
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                backgroundColor: "#E8F5EC",
                                color: "#047A36",
                                border: "1px solid #BBF7D0",
                                padding: "3px 9px",
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              <Clock size={12} color="#047A36" /> OTP Sent
                            </span>
                          )}
                        </td>

                        {/* Actions (Call / WhatsApp) */}
                        <td style={{ padding: "16px 20px", verticalAlign: "middle", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                            <a
                              href={`tel:${lead.phone}`}
                              style={{
                                padding: "6px 12px",
                                borderRadius: "6px",
                                backgroundColor: "#EFF6FF",
                                border: "1px solid #BFDBFE",
                                color: "#2563EB",
                                fontSize: "12px",
                                fontWeight: "600",
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Phone size={12} /> Call
                            </a>

                            {cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone}?text=${waMessage}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: "6px",
                                  backgroundColor: "#DCFCE7",
                                  border: "1px solid #BBF7D0",
                                  color: "#16A34A",
                                  fontSize: "12px",
                                  fontWeight: "700",
                                  textDecoration: "none",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <MessageCircle size={12} /> WhatsApp
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
