import React, { useEffect, useState } from "react";
import axios from "axios";
import "./PublicRegisterPage.css";
import {
  LEMBAGA_OPTIONS,
  SIDOARJO_KECAMATAN_DESA,
  SIDOARJO_KECAMATAN_LIST,
} from "./data/sidoarjoWilayah";

const DEFAULT_LOGO = "/sidoarjo.png";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://apidoorprize.sidoarjokab.go.id/api"
).replace(/\/+$/, "");

const getPublicHeaders = () => ({
  Accept: "application/json",
  "Content-Type": "application/json",
});

const getEventQueryParams = () => {
  if (typeof window === "undefined") return {};
  const urlParams = new URLSearchParams(window.location.search);
  const params = {};
  const eventSlug = urlParams.get("event_slug");
  const eventId = urlParams.get("event_id");
  if (eventSlug) params.event_slug = eventSlug;
  if (eventId) params.event_id = eventId;
  return params;
};

const normalizeHexColor = (hex) => {
  if (typeof hex !== "string") return null;
  const cleaned = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      "#" +
      cleaned
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("")
    );
  }
  return null;
};

const darkenHexColor = (hex, amount = 0.14) => {
  const valid = normalizeHexColor(hex) || "#f59e0b";
  const num = parseInt(valid.slice(1), 16);
  const r = Math.max(0, Math.round(((num >> 16) & 0xff) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 0xff) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 0xff) * (1 - amount)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

const lightenHexColor = (hex, ratio = 0.86) => {
  const valid = normalizeHexColor(hex) || "#f59e0b";
  const num = parseInt(valid.slice(1), 16);
  const r = Math.min(255, Math.round(((num >> 16) & 0xff) * (1 - ratio) + 255 * ratio));
  const g = Math.min(255, Math.round(((num >> 8) & 0xff) * (1 - ratio) + 255 * ratio));
  const b = Math.min(255, Math.round((num & 0xff) * (1 - ratio) + 255 * ratio));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

const formatEventDate = (dateStr) => {
  if (!dateStr) return null;
  try {
    const parsed = new Date(dateStr);
    if (isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const PublicRegisterPage = () => {
  const [eventInfo, setEventInfo] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState("");
  const [activeTab, setActiveTab] = useState("register"); // 'register' | 'check'

  // Registration Form State (Khusus KTP Kabupaten Sidoarjo)
  const [formData, setFormData] = useState({
    nik: "",
    name: "",
    lembaga: "",
    phone: "",
    kab_name: "Kab. Sidoarjo",
    kecamatan: "",
    desa: "",
    rt: "",
    rw: "",
    email: "",
  });
  const [customLembaga, setCustomLembaga] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formBannerError, setFormBannerError] = useState("");
  const [registrationResult, setRegistrationResult] = useState(null);
  // { type: 'created' | 'already_registered', coupon_number, name, event_name, message }

  // Check Coupon State
  const [checkMode, setCheckMode] = useState("nik"); // 'nik' | 'phone'
  const [checkQuery, setCheckQuery] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [checkResult, setCheckResult] = useState(null);
  const [checkError, setCheckError] = useState("");

  // Copy feedback
  const [copiedCoupon, setCopiedCoupon] = useState(false);

  const eventTitle = eventInfo?.name || "Pendaftaran Doorprize";
  const eventSubtitle = eventInfo?.subtitle || "Silakan lengkapi data diri Anda untuk mendapatkan nomor kupon undian";
  const eventDateFormatted = formatEventDate(eventInfo?.event_date);
  const eventLogo = eventInfo?.logo_url || DEFAULT_LOGO;
  const eventBackground = eventInfo?.background_url || null;
  const eventPrimaryColor = normalizeHexColor(eventInfo?.primary_color) || "#f59e0b";
  const isRegistrationOpen = eventInfo ? eventInfo.registration_open !== false : true;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--primary-color", eventPrimaryColor);
    root.style.setProperty("--color-orange", eventPrimaryColor);
    root.style.setProperty("--color-orange-hover", darkenHexColor(eventPrimaryColor, 0.14));
    root.style.setProperty("--color-orange-light", lightenHexColor(eventPrimaryColor, 0.86));
  }, [eventPrimaryColor]);

  useEffect(() => {
    document.title = eventInfo?.name ? `Daftar - ${eventInfo.name}` : "Pendaftaran Doorprize";
  }, [eventInfo?.name]);

  useEffect(() => {
    const fetchPublicEvent = async () => {
      setLoadingEvent(true);
      setEventError("");
      try {
        const res = await axios.get(`${API_BASE_URL}/public/event`, {
          headers: getPublicHeaders(),
          params: getEventQueryParams(),
        });
        if (res.data?.data) {
          setEventInfo(res.data.data);
        }
      } catch (err) {
        console.error("Gagal memuat info acara publik:", err);
        setEventError("Gagal memuat informasi acara. Pastikan koneksi internet / server aktif.");
      } finally {
        setLoadingEvent(false);
      }
    };

    fetchPublicEvent();
  }, []);

  const handleLogoError = (e) => {
    if (e.currentTarget.src !== window.location.origin + DEFAULT_LOGO) {
      e.currentTarget.onerror = null;
      e.currentTarget.src = DEFAULT_LOGO;
    }
  };

  const handleInputChange = (field, value) => {
    let nextVal = value;
    if (field === "nik") {
      nextVal = value.replace(/\D/g, "").slice(0, 16);
    } else if (field === "phone") {
      nextVal = value.replace(/[^\d+]/g, "").slice(0, 16);
    } else if (field === "rt" || field === "rw") {
      nextVal = value.replace(/\D/g, "").slice(0, 3);
    }
    setFormData((prev) => ({ ...prev, [field]: nextVal }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (formBannerError) setFormBannerError("");
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setFormBannerError("");

    // Basic client-side validation before sending
    const localErrors = {};
    if (!formData.nik || formData.nik.length !== 16) {
      localErrors.nik = ["NIK wajib diisi tepat 16 digit angka."];
    }
    if (!formData.name.trim()) {
      localErrors.name = ["Nama lengkap wajib diisi."];
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 8) {
      localErrors.phone = ["Nomor HP / WhatsApp wajib diisi dengan benar."];
    }
    if (!formData.kecamatan.trim()) {
      localErrors.kecamatan = ["Kecamatan di Kabupaten Sidoarjo wajib dipilih."];
    }
    if (!formData.desa.trim()) {
      localErrors.desa = ["Desa / Kelurahan di Kabupaten Sidoarjo wajib dipilih."];
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    try {
      const resolvedLembaga =
        formData.lembaga === "__OTHER__" ? customLembaga.trim() : formData.lembaga.trim();
      const payload = {
        nik: formData.nik.trim(),
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        kab_name: "Kab. Sidoarjo",
        kecamatan: formData.kecamatan.trim(),
        desa: formData.desa.trim(),
      };
      if (resolvedLembaga) payload.lembaga = resolvedLembaga;
      if (formData.rt.trim()) payload.rt = formData.rt.trim();
      if (formData.rw.trim()) payload.rw = formData.rw.trim();
      if (formData.email.trim()) payload.email = formData.email.trim();

      const res = await axios.post(`${API_BASE_URL}/public/register`, payload, {
        headers: getPublicHeaders(),
        params: getEventQueryParams(),
      });

      const resData = res.data?.data || {};
      setRegistrationResult({
        type: "created",
        coupon_number: resData.coupon_number || "-",
        name: resData.name || formData.name.trim(),
        event_name: resData.event?.name || eventTitle,
        message: res.data?.message || "Pendaftaran berhasil!",
      });
    } catch (error) {
      const status = error?.response?.status;
      const resp = error?.response?.data || {};

      if (status === 409) {
        const resData = resp.data || {};
        setRegistrationResult({
          type: "already_registered",
          coupon_number: resData.coupon_number || "-",
          name: resData.name || formData.name.trim(),
          event_name: resData.event?.name || eventTitle,
          message: resp.message || "Anda sudah terdaftar sebelumnya pada acara ini.",
        });
      } else if (status === 403) {
        setFormBannerError(resp.message || "Pendaftaran untuk acara ini sedang ditutup.");
        setEventInfo((prev) => (prev ? { ...prev, registration_open: false } : prev));
      } else if (status === 422) {
        if (resp.errors && typeof resp.errors === "object") {
          setFieldErrors(resp.errors);
        }
        setFormBannerError(resp.message || "Mohon periksa kembali data yang Anda masukkan.");
      } else {
        setFormBannerError(
          resp.message || "Terjadi kesalahan saat mengirim pendaftaran. Silakan coba lagi."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckCouponSubmit = async (e) => {
    e.preventDefault();
    setCheckError("");
    setCheckResult(null);

    const trimmed = checkQuery.trim();
    if (!trimmed) {
      setCheckError(
        checkMode === "nik"
          ? "Silakan masukkan NIK 16 digit Anda."
          : "Silakan masukkan Nomor HP Anda."
      );
      return;
    }

    setCheckingCoupon(true);
    try {
      const params = {
        ...getEventQueryParams(),
        [checkMode]: trimmed,
      };
      const res = await axios.get(`${API_BASE_URL}/public/coupon`, {
        headers: getPublicHeaders(),
        params,
      });

      const resData = res.data?.data || {};
      setCheckResult({
        coupon_number: resData.coupon_number || "-",
        name: resData.name || "-",
        event_name: resData.event?.name || eventTitle,
      });
    } catch (error) {
      const status = error?.response?.status;
      const resp = error?.response?.data || {};
      if (status === 404) {
        setCheckError(
          resp.message ||
            "Data tidak ditemukan. Anda belum terdaftar pada acara ini atau NIK/No. HP tidak sesuai."
        );
      } else {
        setCheckError(resp.message || "Gagal mengecek nomor kupon. Silakan coba lagi.");
      }
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleCopyCoupon = (coupon) => {
    if (!coupon || coupon === "-") return;
    navigator.clipboard?.writeText(coupon).then(() => {
      setCopiedCoupon(true);
      setTimeout(() => setCopiedCoupon(false), 2500);
    });
  };

  const handleResetRegistration = () => {
    setRegistrationResult(null);
    setFormData({
      nik: "",
      name: "",
      lembaga: "",
      phone: "",
      kab_name: "Kab. Sidoarjo",
      kecamatan: "",
      desa: "",
      rt: "",
      rw: "",
      email: "",
    });
    setCustomLembaga("");
    setFieldErrors({});
    setFormBannerError("");
  };

  const dynamicBackgroundStyle = eventBackground
    ? {
        backgroundImage: `url("${eventBackground}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }
    : undefined;

  return (
    <div
      className={`pub-reg-root ${eventBackground ? "has-custom-bg" : ""}`}
      style={dynamicBackgroundStyle}
    >
      <div className="pub-reg-container">
        {/* Header Card */}
        <header className="pub-reg-header-card">
          <div className="pub-reg-logo-wrap">
            <img
              src={eventLogo}
              alt={eventTitle}
              className="pub-reg-logo"
              onError={handleLogoError}
            />
          </div>
          <h1 className="pub-reg-title">{eventTitle}</h1>
          {eventSubtitle && <p className="pub-reg-subtitle">{eventSubtitle}</p>}
          {eventDateFormatted && (
            <div className="pub-reg-date-badge">📅 {eventDateFormatted}</div>
          )}
        </header>

        {/* Tab Switcher */}
        <div className="pub-reg-tabs">
          <button
            type="button"
            className={`pub-reg-tab-btn ${activeTab === "register" ? "active" : ""}`}
            onClick={() => setActiveTab("register")}
          >
            📝 Daftar Undian
          </button>
          <button
            type="button"
            className={`pub-reg-tab-btn ${activeTab === "check" ? "active" : ""}`}
            onClick={() => setActiveTab("check")}
          >
            🎟️ Cek Nomor Kupon
          </button>
        </div>

        {/* Main Content Card */}
        <main className="pub-reg-card">
          {loadingEvent ? (
            <div className="pub-reg-loading">
              <div className="pub-reg-spinner"></div>
              <p>Memuat informasi acara...</p>
            </div>
          ) : eventError ? (
            <div className="pub-reg-alert error">
              <strong>⚠️ Tidak Dapat Terhubung</strong>
              <p>{eventError}</p>
            </div>
          ) : activeTab === "register" ? (
            registrationResult ? (
              /* Coupon Ticket Success / Already Registered View */
              <div className="pub-coupon-ticket animate-pop">
                <div
                  className={`pub-coupon-status-badge ${
                    registrationResult.type === "already_registered" ? "warning" : "success"
                  }`}
                >
                  {registrationResult.type === "already_registered"
                    ? "ℹ️ ANDA SUDAH TERDAFTAR"
                    : "✅ PENDAFTARAN BERHASIL!"}
                </div>

                <p className="pub-coupon-event-name">{registrationResult.event_name}</p>

                <div className="pub-coupon-number-box">
                  <span className="pub-coupon-number-label">NOMOR KUPON ANDA</span>
                  <div className="pub-coupon-number-value">
                    {registrationResult.coupon_number}
                  </div>
                  <button
                    type="button"
                    className="pub-btn-copy"
                    onClick={() => handleCopyCoupon(registrationResult.coupon_number)}
                  >
                    {copiedCoupon ? "✅ Tersalin!" : "📋 Salin Nomor Kupon"}
                  </button>
                </div>

                <div className="pub-coupon-holder">
                  <span className="pub-coupon-holder-label">Nama Peserta</span>
                  <strong className="pub-coupon-holder-name">{registrationResult.name}</strong>
                </div>

                <div className="pub-screenshot-reminder">
                  📸 <strong>PENTING:</strong> Silakan <strong>SCREENSHOT</strong> halaman ini
                  sebagai bukti nomor kupon undian Anda!
                </div>

                <button
                  type="button"
                  className="pub-btn-secondary"
                  onClick={handleResetRegistration}
                >
                  ← Daftar Peserta Lain
                </button>
              </div>
            ) : !isRegistrationOpen ? (
              /* Registration Closed View */
              <div className="pub-closed-box">
                <div className="pub-closed-icon">🔒</div>
                <h2 className="pub-closed-title">Pendaftaran Ditutup</h2>
                <p className="pub-closed-desc">
                  Maaf, pendaftaran peserta untuk acara <strong>{eventTitle}</strong> saat ini
                  sedang ditutup.
                </p>
                <button
                  type="button"
                  className="pub-btn-primary"
                  onClick={() => setActiveTab("check")}
                >
                  🎟️ Cek Nomor Kupon yang Sudah Terdaftar
                </button>
              </div>
            ) : (
              /* Registration Form */
              <form className="pub-reg-form" onSubmit={handleRegisterSubmit} noValidate>
                <h2 className="pub-form-heading">Formulir Pendaftaran Peserta</h2>
                <p className="pub-form-hint">
                  Khusus warga ber-KTP <strong>Kabupaten Sidoarjo</strong>. Kolom
                  bertanda <span className="req-star">*</span> wajib diisi.
                </p>

                {formBannerError && (
                  <div className="pub-reg-alert error">{formBannerError}</div>
                )}

                <div className="pub-field-group">
                  <label htmlFor="reg-nik">
                    NIK (16 Digit) <span className="req-star">*</span>
                  </label>
                  <input
                    id="reg-nik"
                    type="text"
                    inputMode="numeric"
                    placeholder="Masukkan 16 digit NIK sesuai KTP"
                    value={formData.nik}
                    onChange={(e) => handleInputChange("nik", e.target.value)}
                    className={fieldErrors.nik ? "is-invalid" : ""}
                    maxLength={16}
                    required
                  />
                  <div className="pub-field-meta">
                    <span className="pub-field-error">
                      {fieldErrors.nik ? fieldErrors.nik[0] : ""}
                    </span>
                    <span className="pub-char-count">{formData.nik.length}/16</span>
                  </div>
                </div>

                <div className="pub-field-group">
                  <label htmlFor="reg-name">
                    Nama Lengkap <span className="req-star">*</span>
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="Masukkan nama lengkap sesuai KTP"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    className={fieldErrors.name ? "is-invalid" : ""}
                    required
                  />
                  {fieldErrors.name && (
                    <span className="pub-field-error">{fieldErrors.name[0]}</span>
                  )}
                </div>

                <div className="pub-field-group">
                  <label htmlFor="reg-lembaga">Lembaga / Instansi</label>
                  <select
                    id="reg-lembaga"
                    value={formData.lembaga}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleInputChange("lembaga", val);
                      if (val !== "__OTHER__") setCustomLembaga("");
                    }}
                    className={fieldErrors.lembaga ? "is-invalid" : ""}
                  >
                    <option value="">-- Pilih Lembaga / Instansi --</option>
                    {LEMBAGA_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                    <option value="__OTHER__">Lainnya (Ketik Manual)</option>
                  </select>
                  {formData.lembaga === "__OTHER__" && (
                    <input
                      type="text"
                      placeholder="Ketik nama lembaga / instansi..."
                      value={customLembaga}
                      onChange={(e) => setCustomLembaga(e.target.value)}
                      style={{ marginTop: "6px" }}
                    />
                  )}
                  {fieldErrors.lembaga && (
                    <span className="pub-field-error">{fieldErrors.lembaga[0]}</span>
                  )}
                </div>

                <div className="pub-field-group">
                  <label htmlFor="reg-phone">
                    Nomor HP / WhatsApp <span className="req-star">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="Contoh: 081234567890"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    className={fieldErrors.phone ? "is-invalid" : ""}
                    required
                  />
                  {fieldErrors.phone && (
                    <span className="pub-field-error">{fieldErrors.phone[0]}</span>
                  )}
                </div>

                <div className="pub-field-group">
                  <label htmlFor="reg-kab">
                    Kota / Kabupaten <span className="req-star">*</span>
                  </label>
                  <input
                    id="reg-kab"
                    type="text"
                    value="Kab. Sidoarjo"
                    readOnly
                    className="is-locked"
                  />
                  {fieldErrors.kab_name && (
                    <span className="pub-field-error">{fieldErrors.kab_name[0]}</span>
                  )}
                </div>

                <div className="pub-field-row">
                  <div className="pub-field-group">
                    <label htmlFor="reg-kec">
                      Kecamatan <span className="req-star">*</span>
                    </label>
                    <select
                      id="reg-kec"
                      value={formData.kecamatan}
                      onChange={(e) => {
                        const nextKec = e.target.value;
                        setFormData((prev) => ({ ...prev, kecamatan: nextKec, desa: "" }));
                        if (fieldErrors.kecamatan) {
                          setFieldErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.kecamatan;
                            return copy;
                          });
                        }
                      }}
                      className={fieldErrors.kecamatan ? "is-invalid" : ""}
                      required
                    >
                      <option value="">-- Pilih Kecamatan (18) --</option>
                      {SIDOARJO_KECAMATAN_LIST.map((kec) => (
                        <option key={kec} value={kec}>
                          Kec. {kec}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.kecamatan && (
                      <span className="pub-field-error">{fieldErrors.kecamatan[0]}</span>
                    )}
                  </div>

                  <div className="pub-field-group">
                    <label htmlFor="reg-desa">
                      Desa / Kelurahan <span className="req-star">*</span>
                    </label>
                    <select
                      id="reg-desa"
                      value={formData.desa}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.includes("::")) {
                          const [kec, desaName] = val.split("::");
                          setFormData((prev) => ({ ...prev, kecamatan: kec, desa: desaName }));
                          setFieldErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.kecamatan;
                            delete copy.desa;
                            return copy;
                          });
                        } else {
                          handleInputChange("desa", val);
                        }
                      }}
                      className={fieldErrors.desa ? "is-invalid" : ""}
                      required
                    >
                      <option value="">-- Pilih Desa / Kelurahan --</option>
                      {formData.kecamatan ? (
                        (SIDOARJO_KECAMATAN_DESA[formData.kecamatan] || []).map((desa) => (
                          <option key={`${formData.kecamatan}-${desa}`} value={desa}>
                            {desa}
                          </option>
                        ))
                      ) : (
                        SIDOARJO_KECAMATAN_LIST.map((kec) => (
                          <optgroup key={kec} label={`Kecamatan ${kec}`}>
                            {SIDOARJO_KECAMATAN_DESA[kec].map((desa) => (
                              <option key={`${kec}-${desa}`} value={`${kec}::${desa}`}>
                                {desa}
                              </option>
                            ))}
                          </optgroup>
                        ))
                      )}
                    </select>
                    {fieldErrors.desa && (
                      <span className="pub-field-error">{fieldErrors.desa[0]}</span>
                    )}
                  </div>
                </div>

                <div className="pub-field-row">
                  <div className="pub-field-group">
                    <label htmlFor="reg-rt">RT (Opsional)</label>
                    <input
                      id="reg-rt"
                      type="text"
                      inputMode="numeric"
                      placeholder="Contoh: 01"
                      value={formData.rt}
                      onChange={(e) => handleInputChange("rt", e.target.value)}
                      className={fieldErrors.rt ? "is-invalid" : ""}
                      maxLength={3}
                    />
                    {fieldErrors.rt && (
                      <span className="pub-field-error">{fieldErrors.rt[0]}</span>
                    )}
                  </div>

                  <div className="pub-field-group">
                    <label htmlFor="reg-rw">RW (Opsional)</label>
                    <input
                      id="reg-rw"
                      type="text"
                      inputMode="numeric"
                      placeholder="Contoh: 02"
                      value={formData.rw}
                      onChange={(e) => handleInputChange("rw", e.target.value)}
                      className={fieldErrors.rw ? "is-invalid" : ""}
                      maxLength={3}
                    />
                    {fieldErrors.rw && (
                      <span className="pub-field-error">{fieldErrors.rw[0]}</span>
                    )}
                  </div>
                </div>

                <div className="pub-field-group">
                  <label htmlFor="reg-email">Email (Opsional)</label>
                  <input
                    id="reg-email"
                    type="email"
                    placeholder="Contoh: nama@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className={fieldErrors.email ? "is-invalid" : ""}
                  />
                  {fieldErrors.email && (
                    <span className="pub-field-error">{fieldErrors.email[0]}</span>
                  )}
                </div>

                <button
                  type="submit"
                  className="pub-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "⏳ Memproses Pendaftaran..." : "🎟️ Daftar & Dapatkan Kupon"}
                </button>
              </form>
            )
          ) : (
            /* Check Coupon Tab */
            <div className="pub-check-section">
              <h2 className="pub-form-heading">Cek Nomor Kupon Anda</h2>
              <p className="pub-form-hint">
                Lupa atau kehilangan screenshot kupon? Masukkan NIK atau Nomor HP yang Anda
                gunakan saat mendaftar.
              </p>

              <div className="pub-check-mode-pills">
                <button
                  type="button"
                  className={`pub-mode-pill ${checkMode === "nik" ? "active" : ""}`}
                  onClick={() => {
                    setCheckMode("nik");
                    setCheckQuery("");
                    setCheckError("");
                    setCheckResult(null);
                  }}
                >
                  🆔 Cari dengan NIK
                </button>
                <button
                  type="button"
                  className={`pub-mode-pill ${checkMode === "phone" ? "active" : ""}`}
                  onClick={() => {
                    setCheckMode("phone");
                    setCheckQuery("");
                    setCheckError("");
                    setCheckResult(null);
                  }}
                >
                  📞 Cari dengan No. HP
                </button>
              </div>

              <form className="pub-reg-form" onSubmit={handleCheckCouponSubmit}>
                <div className="pub-field-group">
                  <label htmlFor="check-input">
                    {checkMode === "nik" ? "Masukkan NIK (16 Digit)" : "Masukkan Nomor HP"}
                  </label>
                  <input
                    id="check-input"
                    type={checkMode === "nik" ? "text" : "tel"}
                    inputMode={checkMode === "nik" ? "numeric" : "tel"}
                    placeholder={
                      checkMode === "nik" ? "Contoh: 3515010101900001" : "Contoh: 081234567890"
                    }
                    value={checkQuery}
                    onChange={(e) => {
                      const val =
                        checkMode === "nik"
                          ? e.target.value.replace(/\D/g, "").slice(0, 16)
                          : e.target.value.replace(/[^\d+]/g, "").slice(0, 16);
                      setCheckQuery(val);
                      if (checkError) setCheckError("");
                    }}
                  />
                </div>

                <button
                  type="submit"
                  className="pub-btn-primary"
                  disabled={checkingCoupon}
                >
                  {checkingCoupon ? "⏳ Mencari Kupon..." : "🔍 Cek Nomor Kupon"}
                </button>
              </form>

              {checkError && (
                <div className="pub-reg-alert error" style={{ marginTop: "16px" }}>
                  {checkError}
                </div>
              )}

              {checkResult && (
                <div className="pub-coupon-ticket animate-pop" style={{ marginTop: "20px" }}>
                  <div className="pub-coupon-status-badge success">✅ KUPON DITEMUKAN</div>
                  <p className="pub-coupon-event-name">{checkResult.event_name}</p>

                  <div className="pub-coupon-number-box">
                    <span className="pub-coupon-number-label">NOMOR KUPON ANDA</span>
                    <div className="pub-coupon-number-value">{checkResult.coupon_number}</div>
                    <button
                      type="button"
                      className="pub-btn-copy"
                      onClick={() => handleCopyCoupon(checkResult.coupon_number)}
                    >
                      {copiedCoupon ? "✅ Tersalin!" : "📋 Salin Nomor Kupon"}
                    </button>
                  </div>

                  <div className="pub-coupon-holder">
                    <span className="pub-coupon-holder-label">Nama Peserta</span>
                    <strong className="pub-coupon-holder-name">{checkResult.name}</strong>
                  </div>

                  <div className="pub-screenshot-reminder">
                    📸 Silakan <strong>SCREENSHOT</strong> nomor kupon ini agar tidak hilang.
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="pub-reg-footer">
          <span>Sistem Pengundian Doorprize Digital</span>
        </footer>
      </div>
    </div>
  );
};

export default PublicRegisterPage;
