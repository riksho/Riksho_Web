"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { promoterSupabase } from "@/lib/supabaseAdminClient";
import { portalFetch } from "@/lib/portalFetch";
import {
  Users,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  LogOut,
  Sparkles,
  Building,
  X,
  LayoutDashboard,
  ArrowRight,
  ShieldCheck,
  Menu,
} from "lucide-react";
import { Html5Qrcode } from "html5-qrcode";
import Link from "next/link";
import "@/styles/portal.css";

export default function PromoterDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [activeListTab, setActiveListTab] = useState<"drivers" | "shops">("drivers");
  const [recruitsPage, setRecruitsPage] = useState(0);
  const [shopsPage, setShopsPage] = useState(0);
  const RECRUITS_PER_PAGE = 5;
  const [approvalStatus, setApprovalStatus] = useState<"unregistered" | "approved" | "rejected">("unregistered");
  const [promoterProfile, setPromoterProfile] = useState<any>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Fallback Onboarding Form State (only shown if profile incomplete)
  const [onboardingName, setOnboardingName] = useState("");
  const [onboardingAgencyId, setOnboardingAgencyId] = useState("");
  const [agencies, setAgencies] = useState<Array<{ id: string; name: string }>>([]);
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [onboardingError, setOnboardingError] = useState("");

  // QR Scanner Modal State
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualDriverId, setManualDriverId] = useState("");
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState("");
  const [scanSuccessModal, setScanSuccessModal] = useState<any>(null);
  const [alreadyRecruitedModal, setAlreadyRecruitedModal] = useState<any>(null);
  const [selfScanErrorModal, setSelfScanErrorModal] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isLinkingRef = useRef(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const evaluateStatus = useCallback(async () => {
    try {
      const me = await portalFetch("/promoters/me");
      setPromoterProfile(me);

      if (!me.registered || !me.name) {
        setApprovalStatus("unregistered");
        try {
          const agRes = await portalFetch("/promoters/agencies");
          setAgencies(Array.isArray(agRes?.agencies) ? agRes.agencies : []);
        } catch {}
        return;
      }

      if (me.approval_status === "rejected") {
        setApprovalStatus("rejected");
        return;
      }

      setApprovalStatus("approved");
      // Load live dashboard metrics immediately (auto-approved)
      try {
        const res = await portalFetch("/promoters/dashboard");
        setData(res);
      } catch {}
    } catch (err: any) {
      console.warn("evaluateStatus fetch error:", err);
      if (err.message?.includes("404") || err.message?.includes("not registered")) {
        setApprovalStatus("unregistered");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await promoterSupabase.auth.getSession();
      if (!session) {
        router.push("/refer-earn/login");
        return;
      }
      evaluateStatus();
    };
    checkSession();
  }, [router, evaluateStatus]);

  // Start & Stop QR Scanner
  useEffect(() => {
    if (scannerOpen) {
      setScanError("");
      setScanSuccessModal(null);
      setAlreadyRecruitedModal(null);
      setManualDriverId("");

      const qrTimer = setTimeout(async () => {
        try {
          const html5QrCode = new Html5Qrcode("promoter-qr-reader");
          scannerRef.current = html5QrCode;

          await html5QrCode.start(
            { facingMode: "environment" },
            {
              fps: 10,
              qrbox: { width: 250, height: 250 },
            },
            (decodedText) => {
              handleQrDetected(decodedText);
            },
            () => {}
          );
        } catch (e: any) {
          console.warn("Camera start failed:", e);
          setScanError("Camera access failed. Please ensure camera permissions are allowed, or enter Driver ID manually.");
        }
      }, 300);

      return () => {
        clearTimeout(qrTimer);
        if (scannerRef.current) {
          scannerRef.current.stop().catch(() => {}).finally(() => {
            scannerRef.current = null;
          });
        }
      };
    }
  }, [scannerOpen]);

  const handleCloseScanner = async () => {
    isLinkingRef.current = false;
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
      } catch (e) {}
      scannerRef.current = null;
    }
    setScannerOpen(false);
  };

  const handleQrDetected = async (decodedText: string) => {
    if (isLinkingRef.current || scanLoading) return;
    isLinkingRef.current = true;

    // Immediately stop the camera scanner so subsequent frames cannot trigger another call
    if (scannerRef.current) {
      try { await scannerRef.current.stop(); } catch (e) {}
      scannerRef.current = null;
    }
    setScannerOpen(false);

    let rawText = decodedText.trim();
    let payloadToSend = rawText;

    try {
      if (rawText.startsWith("{") || rawText.startsWith("[")) {
        const parsed = JSON.parse(rawText);
        if (parsed.vendor_id) {
          payloadToSend = `dusmint-shop:${parsed.vendor_id}`;
        } else if (parsed.driver_id || parsed.id || parsed.userId) {
          payloadToSend = parsed.driver_id || parsed.id || parsed.userId;
        }
      }
    } catch (e) {}

    handleLinkDriver(payloadToSend);
  };

  const handleLinkDriver = async (driverId: string) => {
    if (!driverId || scanLoading) return;
    setScanLoading(true);
    setScanError("");

    try {
      const res = await portalFetch("/promoters/link-driver", {
        method: "POST",
        body: JSON.stringify({ driver_id: driverId }),
      });

      // Stop camera if still open
      if (scannerRef.current) {
        try { await scannerRef.current.stop(); } catch (e) {}
        scannerRef.current = null;
      }
      setScannerOpen(false);

      const isShop = res.partner_type === "shop";
      if (isShop) {
        setActiveListTab("shops");
      } else {
        setActiveListTab("drivers");
      }

      // Open Success Dialog Box
      setScanSuccessModal({
        partner_type: isShop ? "shop" : "driver",
        driver_name: isShop
          ? (res.shop_referral?.shop_name || "DusMint Shop")
          : (res.referral?.driver_name || "Riksho Partner"),
        driver_phone: isShop
          ? (res.shop_referral?.owner_phone || "Registered Shop")
          : (res.referral?.driver_phone || "Registered Driver"),
        reward_amount: (isShop ? res.shop_referral?.reward_amount : res.referral?.reward_amount) || 2000,
        coins: 20,
        message: res.message || (isShop ? "Shop successfully registered!" : "Driver successfully verified and added to your recruits!"),
      });

      await evaluateStatus();
    } catch (err: any) {
      const errMsg = err.message || "";
      const isSelfScan =
        errMsg.includes("SELF_SCAN_NOT_ALLOWED") ||
        errMsg.toLowerCase().includes("same phone number") ||
        errMsg.toLowerCase().includes("same number") ||
        errMsg.toLowerCase().includes("your own driver qr");
      const isYou = errMsg.toLowerCase().includes("you have already recruited") || errMsg.includes("ALREADY_LINKED_BY_YOU");
      const isAnother = errMsg.toLowerCase().includes("another promoter") || errMsg.includes("DRIVER_ALREADY_LINKED");

      if (isSelfScan) {
        if (scannerRef.current) {
          try { await scannerRef.current.stop(); } catch (e) {}
          scannerRef.current = null;
        }
        setScannerOpen(false);
        setSelfScanErrorModal(
          errMsg || "Same phone number detected. You cannot scan your own driver QR code."
        );
      } else if (isYou || isAnother || errMsg.toLowerCase().includes("already") || errMsg.includes("409")) {
        // Stop camera and close scanner modal
        if (scannerRef.current) {
          try { await scannerRef.current.stop(); } catch (e) {}
          scannerRef.current = null;
        }
        setScannerOpen(false);

        // Open Already Recruited Dialog Box
        setAlreadyRecruitedModal({
          is_you: isYou,
          message: errMsg || (isYou ? "You have already recruited this driver." : "This driver has already been recruited and verified by another promoter."),
        });
      } else {
        setScanError(errMsg || "Failed to link driver. Please verify that this driver is registered.");
      }
    } finally {
      setScanLoading(false);
      isLinkingRef.current = false;
    }
  };

  const handleSaveOnboardingName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = onboardingName.trim();
    if (cleanName.length < 2) {
      setOnboardingError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (agencies.length > 0 && !onboardingAgencyId) {
      setOnboardingError("Please select your agency.");
      return;
    }

    setOnboardingLoading(true);
    setOnboardingError("");

    try {
      const { data: { session } } = await promoterSupabase.auth.getSession();
      const phone = session?.user?.phone;
      const selectedAgency = agencies.find((a) => a.id === onboardingAgencyId);

      await portalFetch("/promoters/register", {
        method: "POST",
        body: JSON.stringify({
          name: cleanName,
          phone: phone || undefined,
          agency_id: onboardingAgencyId || undefined,
          agency_name: selectedAgency?.name || undefined,
        }),
      });

      setApprovalStatus("approved");
      await evaluateStatus();
    } catch (err: any) {
      setOnboardingError(err.message || "Failed to save promoter registration.");
    } finally {
      setOnboardingLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await promoterSupabase.auth.signOut();
    } finally {
      router.push("/refer-earn/login");
    }
  };

  if (loading) {
    return (
      <div className="admin-layout" style={{ alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <div className="admin-loading-center">
          <RefreshCw size={18} className="admin-spin" />
          Loading promoter portal…
        </div>
      </div>
    );
  }

  const promoter = data?.promoter || promoterProfile || {};
  const stats = data?.stats || { total_recruits: 0, total_shop_recruits: 0 };
  const referrals = data?.referrals || [];
  const shopReferrals = data?.shop_referrals || [];
  const driverCount = referrals.length;
  const shopCount = shopReferrals.length;
  const activeRows = activeListTab === "drivers" ? referrals : shopReferrals;
  const activePage = activeListTab === "drivers" ? recruitsPage : shopsPage;
  const setActivePage = activeListTab === "drivers" ? setRecruitsPage : setShopsPage;

  return (
    <div className="admin-layout">
      {/* Mobile Backdrop Overlay */}
      <div
        className={`admin-sidebar-backdrop ${mobileNavOpen ? "open" : ""}`}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar matching Riksho Admin */}
      <aside className={`admin-sidebar ${mobileNavOpen ? "open" : ""}`}>
        {/* Mobile Sidebar Header with Close Button */}
        <div className="admin-sidebar-header-mobile">
          <img src="/images/final_riksho.png" alt="Riksho Promoter" style={{ height: "26px" }} />
          <button
            className="admin-sidebar-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="admin-sidebar-logo">
          <img src="/images/final_riksho.png" alt="Riksho Promoter" />
        </div>

        <nav className="admin-sidebar-nav">
          <div className="admin-nav-section-label">Promoter Hub</div>
          <button
            onClick={() => setMobileNavOpen(false)}
            className="admin-nav-item active"
            style={{ width: "100%", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
          >
            <LayoutDashboard /> Overview & Recruits
          </button>
        </nav>
      </aside>

      {/* Main Area */}
      <main className="admin-main">
        {/* Top Header */}
        <header className="admin-header">
          {/* Mobile Hamburger & Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              className="admin-mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="admin-mobile-brand">
              <img src="/images/final_riksho.png" alt="Riksho Promoter" />
            </div>
          </div>

          <div className="admin-header-user">
            <span
              className="admin-header-email"
              style={{
                maxWidth: 160,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {promoter.name || "Promoter"} ({promoter.phone || "Partner"})
            </span>
            <button onClick={handleSignOut} disabled={isLoggingOut} className="admin-logout-btn" title="Log out" style={{ whiteSpace: "nowrap" }}>
              {isLoggingOut ? <RefreshCw size={14} className="admin-spin" /> : <><LogOut size={14} /> <span>Log out</span></>}
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="admin-content">
          {/* Top Title & Actions */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: "24px",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <h1 className="admin-page-title">Promoter Dashboard</h1>
              <p className="admin-page-subtitle">
                Recruit drivers &amp; DusMint shops on the field and verify onboarding QR codes directly from your phone.
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                {promoter.agency_name ? (
                  <span
                    className="admin-header-chip"
                    style={{
                      backgroundColor: "#EEF2FF",
                      color: "#4338CA",
                      display: "inline-flex",
                    }}
                  >
                    <Building size={13} />
                    {promoter.agency_name}
                  </span>
                ) : null}
                <span
                  className="admin-header-chip"
                  style={{
                    backgroundColor: "#ECFDF5",
                    color: "#047857",
                    display: "inline-flex",
                  }}
                >
                  <CheckCircle2 size={13} />
                  Active Promoter
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", width: "100%", maxWidth: "360px" }}>
              <button
                onClick={() => {
                  isLinkingRef.current = false;
                  setScannerOpen(true);
                }}
                className="admin-btn admin-btn-primary"
                style={{
                  gap: "10px",
                  width: "100%",
                  height: "52px",
                  fontSize: "15.5px",
                  fontWeight: 700,
                  borderRadius: "14px",
                  justifyContent: "center",
                }}
              >
                <QrCode size={19} /> Scan Driver / Shop QR
              </button>
            </div>
          </div>

          {/* Focused Stat Box + Referral & Payout Info Card */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "16px",
              marginBottom: "28px",
            }}
          >
            <div className="admin-stat-card">
              <div className="admin-stat-head">
                <span className="admin-stat-title">Total Verified Referrals</span>
                <span className="admin-stat-icon cyan">
                  <Users size={18} />
                </span>
              </div>
              <div className="admin-stat-value">{driverCount + shopCount}</div>
              <div style={{ fontSize: "12px", color: "var(--admin-muted)", marginTop: "4px" }}>
                {driverCount} Drivers &bull; {shopCount} Shops registered
              </div>
            </div>

            <div
              className="admin-stat-card"
              style={{
                borderColor: "#C7D2FE",
                backgroundColor: "#F5F7FF",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#0F172A", lineHeight: 1.5 }}>
                1. 1 referral = ₹20 (20 rs.)
              </div>
              <div style={{ fontSize: "13px", fontWeight: 500, color: "#334155", lineHeight: 1.5 }}>
                2. To request payout, refer to your agency or if registered individually email us at{" "}
                <a
                  href="mailto:team.anga9@gmail.com"
                  style={{ color: "#4338CA", fontWeight: 700, textDecoration: "underline" }}
                >
                  team.anga9@gmail.com
                </a>
              </div>
            </div>
          </div>

          {/* Section Header with Drivers Registered & Shops Registered Tabs */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--admin-border)", marginBottom: "20px", gap: "12px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "20px" }}>
              <button
                type="button"
                onClick={() => setActiveListTab("drivers")}
                style={{
                  padding: "10px 4px",
                  border: "none",
                  borderBottom: activeListTab === "drivers" ? "2px solid #4338CA" : "2px solid transparent",
                  background: "none",
                  fontWeight: 700,
                  fontSize: 14,
                  color: activeListTab === "drivers" ? "#4338CA" : "#64748B",
                  cursor: "pointer",
                }}
              >
                Drivers Registered ({driverCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveListTab("shops")}
                style={{
                  padding: "10px 4px",
                  border: "none",
                  borderBottom: activeListTab === "shops" ? "2px solid #047A36" : "2px solid transparent",
                  background: "none",
                  fontWeight: 700,
                  fontSize: 14,
                  color: activeListTab === "shops" ? "#047A36" : "#64748B",
                  cursor: "pointer",
                }}
              >
                Shops Registered ({shopCount})
              </button>
            </div>

            <button
              onClick={evaluateStatus}
              style={{
                fontSize: 12,
                color: "var(--admin-muted)",
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={13} /> Refresh Data
            </button>
          </div>

          {/* Recruited Drivers / Shops Table */}
          <div className="admin-table-container">
            {activeRows.length === 0 ? (
              <div style={{ textAlign: "center", padding: "48px 16px" }}>
                <Users size={36} color="#94a3b8" style={{ margin: "0 auto 12px auto" }} />
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#1e293b", marginBottom: 4 }}>
                  {activeListTab === "drivers" ? "No Drivers Registered Yet" : "No Shops Registered Yet"}
                </h3>
                <p style={{ fontSize: 13, color: "#64748b", maxWidth: 360, margin: "0 auto 16px auto" }}>
                  {activeListTab === "drivers"
                    ? "Scan the QR code on a newly onboarded driver's phone to verify your referral immediately."
                    : "Scan the QR code in a partner's DusMint Partner app to register the shop under you."}
                </p>
                <button
                  onClick={() => {
                    isLinkingRef.current = false;
                    setScannerOpen(true);
                  }}
                  className="admin-btn admin-btn-primary admin-btn-sm"
                >
                  {activeListTab === "drivers" ? "Scan First Driver" : "Scan First Shop"}
                </button>
              </div>
            ) : (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{activeListTab === "drivers" ? "Driver Name" : "Shop Name"}</th>
                      <th>Phone Number</th>
                      <th>Date Verified</th>
                      <th style={{ textAlign: "right" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeRows
                      .slice(activePage * RECRUITS_PER_PAGE, (activePage + 1) * RECRUITS_PER_PAGE)
                      .map((r: any) => {
                      const rawName = activeListTab === "drivers" ? r.driver_name : r.shop_name;
                      const rawPhone = activeListTab === "drivers" ? r.driver_phone : r.owner_phone;
                      const fallbackLabel = activeListTab === "drivers" ? "Riksho Partner" : "DusMint Shop";
                      const isLate = rawName?.includes("[TEST]") || rawName?.includes("[LATE]") || r.is_test;
                      const cleanName = rawName?.replace(/\[(TEST|LATE)\]/gi, "").trim() || fallbackLabel;
                      return (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 600, color: "#0F172A" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span>{cleanName}</span>
                              {isLate && (
                                <span style={{ fontSize: 10, fontWeight: 800, background: "#FEF3C7", color: "#B45309", padding: "2px 6px", borderRadius: 4, border: "1px solid #FDE68A" }}>
                                  LATE
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ fontFamily: "monospace", color: "#64748b" }}>
                            {rawPhone || "—"}
                          </td>
                          <td style={{ color: "#64748b" }}>
                            {new Date(r.created_at).toLocaleDateString()} {new Date(r.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <span className="admin-chip" style={{ backgroundColor: "#ECFDF5", color: "#047857" }}>
                              <CheckCircle2 size={12} /> Verified
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {activeRows.length > RECRUITS_PER_PAGE && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 16px",
                  borderTop: "1px solid var(--admin-border, #E2E8F0)",
                  fontSize: "12.5px",
                  color: "#64748B",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <span>
                  Showing {activePage * RECRUITS_PER_PAGE + 1}–
                  {Math.min((activePage + 1) * RECRUITS_PER_PAGE, activeRows.length)} of {activeRows.length}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setActivePage((p) => Math.max(0, p - 1))}
                    disabled={activePage === 0}
                    style={{
                      padding: "5px 11px",
                      borderRadius: "8px",
                      border: "1px solid #CBD5E1",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: activePage === 0 ? "not-allowed" : "pointer",
                      opacity: activePage === 0 ? 0.5 : 1,
                    }}
                  >
                    Prev
                  </button>
                  <span style={{ fontWeight: 700, color: "#0F172A" }}>
                    {activePage + 1} / {Math.ceil(activeRows.length / RECRUITS_PER_PAGE)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePage((p) =>
                        Math.min(Math.ceil(activeRows.length / RECRUITS_PER_PAGE) - 1, p + 1)
                      )
                    }
                    disabled={activePage >= Math.ceil(activeRows.length / RECRUITS_PER_PAGE) - 1}
                    style={{
                      padding: "5px 11px",
                      borderRadius: "8px",
                      border: "1px solid #CBD5E1",
                      backgroundColor: "#FFFFFF",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor:
                        activePage >= Math.ceil(activeRows.length / RECRUITS_PER_PAGE) - 1
                          ? "not-allowed"
                          : "pointer",
                      opacity:
                        activePage >= Math.ceil(activeRows.length / RECRUITS_PER_PAGE) - 1 ? 0.5 : 1,
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* DIALOG 1: Fallback Complete Promoter Profile Modal (Only if missing profile fields) */}
      {approvalStatus === "unregistered" && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 24, border: "1.5px solid #0F172A", maxWidth: 460, width: "100%", padding: 36, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)" }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: "#EEF2FF", border: "1.5px solid #C7D2FE", color: "#4338CA", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
              <Sparkles size={26} />
            </div>

            <h3 style={{ fontSize: 22, fontWeight: 900, color: "#0F172A", marginBottom: 8, letterSpacing: "-0.02em" }}>
              Complete Promoter Profile
            </h3>
            <p style={{ fontSize: 14, color: "#64748B", lineHeight: 1.5, marginBottom: 24 }}>
              Enter your name and select your agency to activate your promoter dashboard right away.
            </p>

            {onboardingError && (
              <div className="admin-error-box" style={{ marginBottom: 16 }}>
                <AlertCircle size={16} />
                <span>{onboardingError}</span>
              </div>
            )}

            <form onSubmit={handleSaveOnboardingName}>
              <div className="admin-field-group" style={{ marginBottom: 16 }}>
                <label className="admin-field-label">Full Name *</label>
                <div className="admin-input-wrapper">
                  <input
                    type="text"
                    required
                    value={onboardingName}
                    onChange={(e) => {
                      setOnboardingName(e.target.value);
                      if (onboardingError) setOnboardingError("");
                    }}
                    placeholder="Enter your full name (e.g. Rahul Sharma)"
                    className="admin-input-enhanced"
                    style={{ paddingLeft: "16px" }}
                    autoFocus
                  />
                </div>
              </div>

              <div className="admin-field-group" style={{ marginBottom: 20 }}>
                <label className="admin-field-label">Select Agency {agencies.length > 0 ? "*" : ""}</label>
                <div className="admin-input-wrapper">
                  <select
                    className="admin-input-enhanced"
                    style={{ paddingLeft: "14px", backgroundColor: "#FFFFFF" }}
                    value={onboardingAgencyId}
                    onChange={(e) => {
                      setOnboardingAgencyId(e.target.value);
                      if (onboardingError) setOnboardingError("");
                    }}
                    required={agencies.length > 0}
                  >
                    <option value="">{agencies.length === 0 ? "No agencies available" : "Choose your agency"}</option>
                    {agencies.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {onboardingName.trim().length >= 2 && (agencies.length === 0 || onboardingAgencyId) && (
                <button
                  type="submit"
                  disabled={onboardingLoading}
                  className="admin-btn-hero"
                  style={{ marginTop: 8 }}
                >
                  <span>{onboardingLoading ? "Activating Account…" : "Activate Promoter Account"}</span>
                  <ArrowRight size={18} />
                </button>
              )}
            </form>
          </div>
        </div>
      )}

      {/* DIALOG 3: Rejected Dialog */}
      {approvalStatus === "rejected" && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 24, border: "1.5px solid #0F172A", maxWidth: 460, width: "100%", padding: 36, textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)" }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: "#FEE2E2", border: "1.5px solid #FECACA", color: "#DC2626", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px auto" }}>
              <AlertCircle size={32} />
            </div>

            <h3 style={{ fontSize: 22, fontWeight: 900, color: "#0F172A", marginBottom: 10 }}>
              Application Not Approved
            </h3>
            <p style={{ fontSize: 14, color: "#64748B", lineHeight: 1.6, marginBottom: 24 }}>
              {promoter.rejection_reason || "Your promoter application was not approved at this time. Please contact support for more details."}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Link
                href="/support"
                className="admin-btn admin-btn-primary"
                style={{ width: "100%", height: 46, justifyContent: "center", textDecoration: "none" }}
              >
                Contact Support
              </Link>
              <button
                onClick={handleSignOut}
                disabled={isLoggingOut}
                className="admin-btn admin-btn-secondary"
                style={{ width: "100%", height: 46, justifyContent: "center" }}
              >
                {isLoggingOut ? <RefreshCw size={14} className="admin-spin" /> : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG 4: QR Scanner Modal */}
      {scannerOpen && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 20, border: "1.5px solid #0F172A", maxWidth: 440, width: "100%", padding: 24, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <QrCode size={20} color="#4338CA" />
                <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0F172A" }}>Scan Driver / Shop QR Code</h3>
              </div>
              <button
                onClick={handleCloseScanner}
                style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {scanError && (
              <div className="admin-error-box" style={{ marginBottom: 14 }}>
                <AlertCircle size={16} />
                <span>{scanError}</span>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ borderRadius: 14, overflow: "hidden", background: "#000000", maxWidth: 280, aspectRatio: "1/1", margin: "0 auto", width: "100%" }}>
                <div id="promoter-qr-reader" style={{ width: "100%", height: "100%" }} />
              </div>

              <p style={{ textAlign: "center", fontSize: 12.5, color: "#64748B" }}>
                Point camera at the QR code in the driver&apos;s Ridus app or shop&apos;s DusMint Partner app.
              </p>

              <div style={{ borderTop: "1px solid var(--admin-border)", paddingTop: 14 }}>
                <label className="admin-field-label" style={{ fontSize: 12 }}>Or enter Driver / Shop ID manually:</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    value={manualDriverId}
                    onChange={(e) => setManualDriverId(e.target.value)}
                    placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                    className="admin-input"
                    style={{ fontSize: 12, fontFamily: "monospace" }}
                  />
                  <button
                    onClick={() => handleLinkDriver(manualDriverId)}
                    disabled={scanLoading || !manualDriverId.trim()}
                    className="admin-btn admin-btn-primary admin-btn-sm"
                  >
                    {scanLoading ? <RefreshCw className="admin-spin" size={14} /> : "Verify"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG: Driver Successfully Recruited Modal */}
      {scanSuccessModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 24, border: "1.5px solid #0F172A", maxWidth: 460, width: "100%", padding: 32, textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)" }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: "#ECFDF5", border: "1.5px solid #A7F3D0", color: "#059669", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px auto" }}>
              <CheckCircle2 size={34} />
            </div>

            <h3 style={{ fontSize: 22, fontWeight: 900, color: "#0F172A", marginBottom: 6, letterSpacing: "-0.02em" }}>
              {scanSuccessModal.partner_type === "shop" ? "Shop Successfully Registered!" : "Driver Successfully Recruited!"}
            </h3>
            <p style={{ fontSize: 13.5, color: "#64748B", marginBottom: 20 }}>
              {scanSuccessModal.partner_type === "shop"
                ? "The DusMint partner shop has been verified and added to your roster."
                : "The driver has been verified and added to your recruitment roster."}
            </p>

            <div style={{ backgroundColor: "#F8FAFC", border: "1.5px solid #E2E8F0", borderRadius: 16, padding: "18px 20px", marginBottom: 24, textAlign: "left" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: "#64748B" }}>
                  {scanSuccessModal.partner_type === "shop" ? "Shop Name:" : "Driver Name:"}
                </span>
                <strong style={{ fontSize: 14, color: "#0F172A" }}>{scanSuccessModal.driver_name}</strong>
              </div>
              {scanSuccessModal.driver_phone && scanSuccessModal.driver_phone !== "—" && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: "#64748B" }}>Contact Phone:</span>
                  <span style={{ fontSize: 13, fontFamily: "monospace", color: "#334155" }}>{scanSuccessModal.driver_phone}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed #CBD5E1", paddingTop: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#059669" }}>Referral Status:</span>
                <span className="admin-chip" style={{ backgroundColor: "#ECFDF5", color: "#047857" }}>
                  <CheckCircle2 size={12} /> Verified
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setScanSuccessModal(null)}
                className="admin-btn admin-btn-secondary"
                style={{ flex: 1, height: 46, justifyContent: "center" }}
              >
                Done
              </button>
              <button
                onClick={() => {
                  setScanSuccessModal(null);
                  isLinkingRef.current = false;
                  setScannerOpen(true);
                }}
                className="admin-btn admin-btn-primary"
                style={{ flex: 1.3, height: 46, justifyContent: "center", gap: 6 }}
              >
                <QrCode size={16} /> Scan Next Driver / Shop
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG: Same Phone Number / Self-Scan Blocked Modal */}
      {selfScanErrorModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 24, border: "1.5px solid #0F172A", maxWidth: 460, width: "100%", padding: 32, textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: "#FEE2E2",
                border: "1.5px solid #FECACA",
                color: "#DC2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 18px auto",
              }}
            >
              <AlertCircle size={34} />
            </div>

            <h3 style={{ fontSize: 22, fontWeight: 900, color: "#0F172A", marginBottom: 8, letterSpacing: "-0.02em" }}>
              Same Number Detected
            </h3>
            <p style={{ fontSize: 13.5, color: "#64748B", lineHeight: 1.5, marginBottom: 20 }}>
              {selfScanErrorModal}
            </p>

            <div
              style={{
                backgroundColor: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: 14,
                padding: "14px 16px",
                marginBottom: 24,
                fontSize: 13,
                color: "#991B1B",
                textAlign: "left",
                display: "flex",
                gap: 8,
                alignItems: "flex-start",
              }}
            >
              <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: 2, color: "#DC2626" }} />
              <span>
                Your promoter mobile number cannot match the scanned driver&apos;s Ridus / shop&apos;s DusMint Partner mobile number. Please scan another partner&apos;s QR code.
              </span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setSelfScanErrorModal(null)}
                className="admin-btn admin-btn-secondary"
                style={{ flex: 1, height: 46, justifyContent: "center" }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  setSelfScanErrorModal(null);
                  isLinkingRef.current = false;
                  setScannerOpen(true);
                }}
                className="admin-btn admin-btn-primary"
                style={{ flex: 1.3, height: 46, justifyContent: "center", gap: 6 }}
              >
                <QrCode size={16} /> Scan Another Driver
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIALOG: Driver Already Recruited Modal */}
      {alreadyRecruitedModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 24, border: "1.5px solid #0F172A", maxWidth: 460, width: "100%", padding: 32, textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)" }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: alreadyRecruitedModal.is_you ? "#ECFDF5" : "#FEF3C7",
                border: alreadyRecruitedModal.is_you ? "1.5px solid #A7F3D0" : "1.5px solid #FDE68A",
                color: alreadyRecruitedModal.is_you ? "#059669" : "#D97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 18px auto",
              }}
            >
              {alreadyRecruitedModal.is_you ? <CheckCircle2 size={34} /> : <AlertCircle size={34} />}
            </div>

            <h3 style={{ fontSize: 22, fontWeight: 900, color: "#0F172A", marginBottom: 8, letterSpacing: "-0.02em" }}>
              {alreadyRecruitedModal.is_you ? "Already in Your Recruits" : "Driver Already Recruited"}
            </h3>
            <p style={{ fontSize: 13.5, color: "#64748B", lineHeight: 1.5, marginBottom: 20 }}>
              {alreadyRecruitedModal.message || (alreadyRecruitedModal.is_you ? "You have already recruited and verified this driver." : "This driver has already completed registration with another recruiter. Driver rewards are awarded only once per partner.")}
            </p>

            <div
              style={{
                backgroundColor: alreadyRecruitedModal.is_you ? "#F0FDF4" : "#FFFBEB",
                border: alreadyRecruitedModal.is_you ? "1px solid #BBF7D0" : "1px solid #FDE68A",
                borderRadius: 14,
                padding: "14px 16px",
                marginBottom: 24,
                fontSize: 13,
                color: alreadyRecruitedModal.is_you ? "#166534" : "#92400E",
                textAlign: "left",
                display: "flex",
                gap: 8,
                alignItems: "flex-start",
              }}
            >
              <Clock size={16} style={{ flexShrink: 0, marginTop: 2, color: alreadyRecruitedModal.is_you ? "#059669" : "#D97706" }} />
              <span>
                {alreadyRecruitedModal.is_you
                  ? "You have already verified this driver in your referral list. Each driver partner can only be referred once."
                  : "Each unique driver partner account can only be verified once."}
              </span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setAlreadyRecruitedModal(null)}
                className="admin-btn admin-btn-secondary"
                style={{ flex: 1, height: 46, justifyContent: "center" }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  setAlreadyRecruitedModal(null);
                  isLinkingRef.current = false;
                  setScannerOpen(true);
                }}
                className="admin-btn admin-btn-primary"
                style={{ flex: 1.3, height: 46, justifyContent: "center", gap: 6 }}
              >
                <QrCode size={16} /> Scan Another Driver
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
