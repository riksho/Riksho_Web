"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { promoterSupabase } from "@/lib/supabaseAdminClient";
import { portalFetch } from "@/lib/portalFetch";
import { AlertCircle, ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, ChevronDown, Loader2, User } from "lucide-react";
import Link from "next/link";
import "@/styles/portal.css";

interface AgencyOption {
  id: string;
  name: string;
}

export default function PromoterLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"input" | "code">("input");
  const [authMode, setAuthMode] = useState<"signup" | "login">("signup");
  const [notRegisteredError, setNotRegisteredError] = useState(false);
  const [alreadyRegisteredError, setAlreadyRegisteredError] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [agencies, setAgencies] = useState<AgencyOption[]>([]);
  const [agenciesLoading, setAgenciesLoading] = useState(true);
  const [selectedAgencyId, setSelectedAgencyId] = useState("");
  const [agencyMenuOpen, setAgencyMenuOpen] = useState(false);
  const [otpArray, setOtpArray] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inputError, setInputError] = useState("");
  const isSubmittingRef = useRef(false);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState("");

  useEffect(() => {
    let active = true;
    const loadAgencies = async () => {
      setAgenciesLoading(true);
      try {
        const res = await portalFetch("/promoters/agencies");
        const list = Array.isArray(res?.agencies) ? res.agencies : [];
        if (active && list.length > 0) {
          setAgencies(list);
          return;
        }
      } catch {}

      try {
        const { data } = await promoterSupabase
          .from("promoter_agencies")
          .select("id, name")
          .eq("is_active", true)
          .order("name", { ascending: true });
        if (active && Array.isArray(data)) {
          setAgencies(data);
        }
      } catch {} finally {
        if (active) setAgenciesLoading(false);
      }
    };

    loadAgencies().finally(() => {
      if (active) setAgenciesLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // 30-second countdown timer for resending OTP
  useEffect(() => {
    if (step !== "code" || resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, resendSeconds]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      const pastedCode = value.slice(0, 6).split("");
      const newOtp = [...otpArray];
      pastedCode.forEach((char, i) => {
        if (index + i < 6) {
          newOtp[index + i] = char;
        }
      });
      setOtpArray(newOtp);

      const nextIndex = Math.min(index + pastedCode.length, 5);
      inputRefs.current[nextIndex]?.focus();

      // If all 6 digits filled by paste, auto submit
      if (newOtp.every((d) => d.length === 1)) {
        triggerVerification(newOtp.join(""));
      }
      return;
    }

    const newOtp = [...otpArray];
    newOtp[index] = value;
    setOtpArray(newOtp);

    if (value !== "" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto submit when 6th digit typed
    if (value !== "" && index === 5 && newOtp.every((d) => d.length === 1)) {
      triggerVerification(newOtp.join(""));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpArray[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || loading) return;

    setInputError("");
    setError("");
    setNotRegisteredError(false);
    setAlreadyRegisteredError(false);

    if (authMode === "signup" && fullName.trim().length < 2) {
      setInputError("Please enter your full name (at least 2 characters).");
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setInputError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (authMode === "signup" && agencies.length > 0 && !selectedAgencyId) {
      setInputError("Please select your agency.");
      return;
    }

    const formattedPhone = cleanPhone.startsWith("91") && cleanPhone.length > 10
      ? `+${cleanPhone}`
      : `+91${cleanPhone.slice(-10)}`;

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      if (authMode === "login") {
        const checkRes = await portalFetch(`/promoters/check-phone?phone=${encodeURIComponent(cleanPhone.slice(-10))}`);
        if (!checkRes?.exists) {
          setNotRegisteredError(true);
          return;
        }
      } else {
        const checkRes = await portalFetch(`/promoters/check-phone?phone=${encodeURIComponent(cleanPhone.slice(-10))}`);
        if (checkRes?.exists) {
          setAlreadyRegisteredError(true);
          return;
        }
      }

      const { error: signInError } = await promoterSupabase.auth.signInWithOtp({
        phone: formattedPhone,
      });

      if (signInError) throw signInError;

      setStep("code");
      setOtpArray(["", "", "", "", "", ""]);
      setResendSeconds(30);
      setResendSuccess("");
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err.message || "Failed to send OTP. Please verify your phone number and try again.");
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0 || resending || loading) return;
    setResending(true);
    setError("");
    setResendSuccess("");

    const cleanPhone = phone.trim().replace(/\D/g, "");
    const formattedPhone = cleanPhone.startsWith("91") && cleanPhone.length > 10
      ? `+${cleanPhone}`
      : `+91${cleanPhone.slice(-10)}`;

    try {
      const { error: resendErr } = await promoterSupabase.auth.signInWithOtp({
        phone: formattedPhone,
      });

      if (resendErr) throw resendErr;

      setResendSeconds(30);
      setResendSuccess("A new 6-digit verification code has been sent via SMS.");
      setOtpArray(["", "", "", "", "", ""]);
      isSubmittingRef.current = false;
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    } catch (err: any) {
      setError(err.message || "Failed to resend verification code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const triggerVerification = async (codeOverride?: string) => {
    if (isSubmittingRef.current) return;
    const cleanCode = (codeOverride || otpArray.join("")).trim();
    if (cleanCode.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "");
    const formattedPhone = cleanPhone.startsWith("91") && cleanPhone.length > 10
      ? `+${cleanPhone}`
      : `+91${cleanPhone.slice(-10)}`;

    isSubmittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const { data, error: verifyError } = await promoterSupabase.auth.verifyOtp({
        phone: formattedPhone,
        token: cleanCode,
        type: "sms",
      });

      if (verifyError) {
        throw verifyError;
      }

      const selectedAgency = agencies.find((a) => a.id === selectedAgencyId);
      if (authMode === "signup" && fullName.trim().length >= 2) {
        await portalFetch("/promoters/register", {
          method: "POST",
          body: JSON.stringify({
            name: fullName.trim(),
            phone: formattedPhone,
            agency_id: selectedAgencyId || undefined,
            agency_name: selectedAgency?.name || undefined,
          }),
        });
      }

      // Instant activation: navigate directly to promoter dashboard (no admin approval gate)
      router.push("/refer-earn/dashboard");
    } catch (err: any) {
      isSubmittingRef.current = false;
      setLoading(false);
      const errMsg = err.message || "";
      if (errMsg.includes("403") || errMsg.toLowerCase().includes("invalid") || errMsg.toLowerCase().includes("expired")) {
        setError("Invalid or expired OTP code. Please enter the latest SMS code received or click Resend OTP.");
      } else {
        setError(errMsg || "Invalid OTP code. Please check SMS and try again.");
      }
    }
  };

  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    triggerVerification();
  };

  return (
    <div className="admin-login-wrapper">
      <header className="portal-top-bar">
        <Link href="/" className="portal-top-brand">
          <img src="/images/final_riksho.png" alt="Riksho" className="portal-top-logo" />
          <span className="portal-type-badge">Brand Promoter</span>
        </Link>
        <Link href="/" className="portal-back-btn">
          <ArrowLeft size={16} />
          <span className="back-full-text">Back to Website</span>
          <span className="back-short-text">Back</span>
        </Link>
      </header>

      <div className="admin-login-container">
        <div className="admin-login-card-wrapper">
          <div className="admin-login-card" style={{ overflow: "visible" }}>
            {/* Left Illustration Panel */}
            <div
              className="admin-login-ill"
              style={{
                backgroundImage: "url('/images/login_ill_promoter.png')",
                backgroundSize: "cover",
                backgroundPosition: "center top",
                backgroundRepeat: "no-repeat",
                backgroundColor: "#EEF2FF",
              }}
            />

            {/* Right Form Area */}
            <div className="admin-login-form-area">
              <div style={{ marginBottom: "18px" }}>
                <h2 className="admin-login-title">Promoter Portal</h2>
                <p className="admin-login-sub">
                  {authMode === "signup"
                    ? "Enter your name, mobile number, and select your agency to start recruiting."
                    : "Enter your registered mobile number to sign in."}
                </p>
              </div>

              {step === "input" && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "6px",
                    backgroundColor: "#F1F5F9",
                    padding: "4px",
                    borderRadius: "12px",
                    marginBottom: "18px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("signup");
                      setInputError("");
                      setError("");
                      setNotRegisteredError(false);
                    }}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "9px",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      backgroundColor: authMode === "signup" ? "#FFFFFF" : "transparent",
                      color: authMode === "signup" ? "#4338CA" : "#64748B",
                      boxShadow: authMode === "signup" ? "0 1px 3px rgba(15, 23, 42, 0.08)" : "none",
                    }}
                  >
                    Sign Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setInputError("");
                      setError("");
                      setNotRegisteredError(false);
                    }}
                    style={{
                      padding: "8px 12px",
                      borderRadius: "9px",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      backgroundColor: authMode === "login" ? "#FFFFFF" : "transparent",
                      color: authMode === "login" ? "#4338CA" : "#64748B",
                      boxShadow: authMode === "login" ? "0 1px 3px rgba(15, 23, 42, 0.08)" : "none",
                    }}
                  >
                    Login
                  </button>
                </div>
              )}

              {error && (
                <div className="admin-error-box" style={{ marginBottom: "20px" }}>
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {step === "input" ? (
                <form onSubmit={handleSendCode} noValidate>
                  {authMode === "signup" && (
                    <div className="admin-field-group">
                      <label className="admin-field-label">Full Name</label>
                      <div className="admin-input-wrapper" style={{ position: "relative" }}>
                        <User
                          size={16}
                          style={{
                            position: "absolute",
                            left: 14,
                            top: "50%",
                            transform: "translateY(-50%)",
                            color: "#64748B",
                            pointerEvents: "none",
                          }}
                        />
                        <input
                          type="text"
                          placeholder="Enter your full name"
                          className="admin-input-enhanced"
                          style={{ paddingLeft: "40px", ...(inputError && fullName.trim().length < 2 ? { borderColor: "#EF4444" } : {}) }}
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (inputError) setInputError("");
                            if (error) setError("");
                          }}
                          autoFocus
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="admin-field-group">
                    <label className="admin-field-label">Mobile Phone Number</label>
                    <div className="admin-input-wrapper">
                      <div className="admin-phone-prefix">
                        <span>🇮🇳</span> +91
                      </div>
                      <input
                        type="tel"
                        placeholder="Enter 10-digit mobile number"
                        className="admin-input-enhanced admin-input-phone"
                        style={inputError && phone.trim().length < 10 ? { borderColor: "#EF4444" } : {}}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, ""));
                          if (inputError) setInputError("");
                          if (error) setError("");
                          if (notRegisteredError) setNotRegisteredError(false);
                          if (alreadyRegisteredError) setAlreadyRegisteredError(false);
                        }}
                        maxLength={10}
                        required
                      />
                    </div>

                    {notRegisteredError && (
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "8px", color: "#DC2626", fontSize: "13px", fontWeight: 600 }}>
                        <AlertCircle size={14} style={{ flexShrink: 0 }} />
                        <span>
                          Promoter doesn&apos;t exist.{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMode("signup");
                              setNotRegisteredError(false);
                              setInputError("");
                            }}
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              color: "#4338CA",
                              fontWeight: 700,
                              textDecoration: "underline",
                              cursor: "pointer",
                              fontSize: "13px",
                            }}
                          >
                            Sign Up →
                          </button>
                        </span>
                      </div>
                    )}

                    {alreadyRegisteredError && (
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "8px", color: "#DC2626", fontSize: "13px", fontWeight: 600 }}>
                        <AlertCircle size={14} style={{ flexShrink: 0 }} />
                        <span>
                          This number is already registered.{" "}
                          <button
                            type="button"
                            onClick={() => {
                              setAuthMode("login");
                              setAlreadyRegisteredError(false);
                              setInputError("");
                            }}
                            style={{
                              background: "none",
                              border: "none",
                              padding: 0,
                              color: "#4338CA",
                              fontWeight: 700,
                              textDecoration: "underline",
                              cursor: "pointer",
                              fontSize: "13px",
                            }}
                          >
                            Login →
                          </button>
                        </span>
                      </div>
                    )}
                  </div>

                  {authMode === "signup" && (
                    <div className="admin-field-group">
                      <label className="admin-field-label">Select Agency / Individual</label>
                      <div className="admin-input-wrapper" style={{ position: "relative" }}>
                        <Building2
                          size={16}
                          style={{
                            position: "absolute",
                            left: 14,
                            top: "50%",
                            transform: "translateY(-50%)",
                            color: "#64748B",
                            pointerEvents: "none",
                            zIndex: 1,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => !agenciesLoading && setAgencyMenuOpen((prev) => !prev)}
                          disabled={agenciesLoading}
                          className="admin-input-enhanced"
                          style={{
                            width: "100%",
                            paddingLeft: "40px",
                            paddingRight: "38px",
                            textAlign: "left",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            cursor: agenciesLoading ? "wait" : "pointer",
                            backgroundColor: "#FFFFFF",
                            color: selectedAgencyId ? "#0F172A" : "#64748B",
                            ...(inputError && agencies.length > 0 && !selectedAgencyId ? { borderColor: "#EF4444" } : {}),
                          }}
                        >
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {agenciesLoading
                              ? "Loading agencies…"
                              : selectedAgencyId
                              ? agencies.find((a) => a.id === selectedAgencyId)?.name || "Select agency / individual"
                              : agencies.length === 0
                              ? "No agencies created yet"
                              : "Select agency / individual"}
                          </span>
                        </button>
                        <ChevronDown
                          size={16}
                          style={{
                            position: "absolute",
                            right: 14,
                            top: "50%",
                            transform: `translateY(-50%) rotate(${agencyMenuOpen ? "180deg" : "0deg"})`,
                            transition: "transform 0.15s ease",
                            color: "#64748B",
                            pointerEvents: "none",
                          }}
                        />

                        {agencyMenuOpen && agencies.length > 0 && (
                          <div
                            style={{
                              position: "absolute",
                              top: "calc(100% + 6px)",
                              left: 0,
                              right: 0,
                              backgroundColor: "#FFFFFF",
                              border: "1.5px solid #E2E8F0",
                              borderRadius: "14px",
                              boxShadow: "0 14px 28px -6px rgba(15, 23, 42, 0.16)",
                              zIndex: 9999,
                              maxHeight: "210px",
                              overflowY: "auto",
                              padding: "6px",
                            }}
                          >
                            {agencies.map((agency) => {
                              const isSelected = agency.id === selectedAgencyId;
                              return (
                                <button
                                  key={agency.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedAgencyId(agency.id);
                                    setAgencyMenuOpen(false);
                                    if (inputError) setInputError("");
                                    if (error) setError("");
                                  }}
                                  style={{
                                    width: "100%",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "10px 12px",
                                    borderRadius: "10px",
                                    border: "none",
                                    backgroundColor: isSelected ? "#EEF2FF" : "transparent",
                                    color: isSelected ? "#4338CA" : "#0F172A",
                                    fontWeight: isSelected ? 700 : 500,
                                    fontSize: "14px",
                                    cursor: "pointer",
                                    textAlign: "left",
                                  }}
                                >
                                  <span>{agency.name}</span>
                                  {isSelected && <Check size={15} color="#4338CA" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {inputError && (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "14px", color: "#EF4444", fontSize: "13px", fontWeight: 600 }}>
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{inputError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="admin-btn-hero"
                    disabled={
                      loading ||
                      phone.trim().length < 10 ||
                      (authMode === "signup" &&
                        (fullName.trim().length < 2 || (agencies.length > 0 && !selectedAgencyId)))
                    }
                  >
                    {loading ? (
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                        <Loader2 size={18} className="admin-spin" />
                        <span>Sending OTP…</span>
                      </span>
                    ) : (
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                        <span>Request Promoter OTP</span>
                        <ArrowRight size={18} />
                      </span>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyCode}>
                  <div className="admin-field-group">
                    <label className="admin-field-label">
                      Enter the 6-digit OTP sent to <strong style={{ color: "#0F172A" }}>+91 {phone}</strong>
                    </label>

                    <div className="admin-otp-group" style={{ marginTop: "12px" }}>
                      {otpArray.map((digit, index) => (
                        <input
                          key={index}
                          ref={(el) => { inputRefs.current[index] = el; }}
                          type="text"
                          inputMode="numeric"
                          className="admin-otp-box"
                          value={digit}
                          onChange={(e) => handleOtpChange(index, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          maxLength={6}
                          required={index === 0}
                          disabled={loading}
                        />
                      ))}
                    </div>

                    {/* 30-Second Resend OTP Button */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "14px", padding: "0 2px" }}>
                      <span style={{ fontSize: "13px", color: "#64748B" }}>
                        Didn&apos;t receive the code?
                      </span>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={resendSeconds > 0 || resending || loading}
                        style={{
                          background: "none",
                          border: "none",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: resendSeconds > 0 || resending || loading ? "#94A3B8" : "#4338CA",
                          cursor: resendSeconds > 0 || resending || loading ? "default" : "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          transition: "color 0.15s ease",
                        }}
                      >
                        {resending ? (
                          <>
                            <Loader2 size={13} className="admin-spin" />
                            <span>Sending…</span>
                          </>
                        ) : resendSeconds > 0 ? (
                          <span>Resend in {resendSeconds}s</span>
                        ) : (
                          <span>Resend OTP</span>
                        )}
                      </button>
                    </div>

                    {resendSuccess && (
                      <div style={{ marginTop: "10px", padding: "8px 12px", borderRadius: "10px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", color: "#065F46", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                        <span>{resendSuccess}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="admin-btn-hero"
                    disabled={loading || otpArray.join("").length < 6}
                  >
                    {loading ? (
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}>
                        <Loader2 size={18} className="admin-spin" />
                        <span>Verifying OTP…</span>
                      </span>
                    ) : (
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                        <span>Verify & Open Dashboard</span>
                        <ArrowRight size={18} />
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    style={{
                      width: "100%",
                      height: "46px",
                      background: "transparent",
                      border: "1.5px solid #E2E8F0",
                      borderRadius: "14px",
                      color: "#475569",
                      fontWeight: 700,
                      fontSize: "14px",
                      cursor: "pointer",
                      marginTop: "12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      transition: "all 0.15s ease",
                    }}
                    onClick={() => {
                      setStep("input");
                      setError("");
                    }}
                    disabled={loading}
                  >
                    <ArrowLeft size={16} /> Edit Phone Number
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Made in India Outside Card */}
          <div className="portal-outer-made-in-india">
            <span className="proudly-indian">Proudly Made in India</span>
            <svg width="20" height="13.5" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" style={{ borderRadius: '2px', objectFit: 'cover' }}>
              <rect width="300" height="66.66" fill="#FF9933"/>
              <rect y="66.66" width="300" height="66.66" fill="#FFFFFF"/>
              <rect y="133.33" width="300" height="66.66" fill="#138808"/>
              <circle cx="150" cy="100" r="24" fill="none" stroke="#000080" strokeWidth="4"/>
              <line x1="150" y1="76" x2="150" y2="124" stroke="#000080" strokeWidth="2"/>
              <line x1="126" y1="100" x2="174" y2="100" stroke="#000080" strokeWidth="2"/>
              <line x1="133" y1="83" x2="167" y2="117" stroke="#000080" strokeWidth="2"/>
              <line x1="167" y1="83" x2="133" y2="117" stroke="#000080" strokeWidth="2"/>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
