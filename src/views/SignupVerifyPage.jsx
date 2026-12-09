import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { signupStart, signupVerifyOtp } from "../api/authApi";
import { HIREREACH_LOGO_URL } from "../constants/branding";
import { useAuth } from "../state/useAuth";

const OTP_LEN = 4;

export function SignupVerifyPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { completeSessionFromAuthPayload } = useAuth();
  const state = location.state || {};
  const [digits, setDigits] = useState(() => Array(OTP_LEN).fill(""));
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState("");
  const inputsRef = useRef([]);
  const verifyingRef = useRef(false);

  const email = state.email || "";
  const password = state.password || "";

  const focusInput = useCallback((i) => {
    requestAnimationFrame(() => {
      inputsRef.current[i]?.focus();
      inputsRef.current[i]?.select();
    });
  }, []);

  const runVerify = useCallback(
    async (code) => {
      if (verifyingRef.current) return;
      verifyingRef.current = true;
      setLoading(true);
      setError("");
      try {
        const response = await signupVerifyOtp({
          email,
          otp: code,
        });
        const data = response?.data;
        if (!data?.accessToken || !data?.refreshToken) {
          throw new Error("Missing auth token response");
        }
        completeSessionFromAuthPayload(data);
        toast.success(response.message || "Welcome to HireReach");
        navigate("/app/dashboard", { replace: true });
      } catch (err) {
        setError(err.message || "Verification failed");
        toast.error(err.message || "Verification failed");
        setDigits(Array(OTP_LEN).fill(""));
        focusInput(0);
      } finally {
        setLoading(false);
        verifyingRef.current = false;
      }
    },
    [completeSessionFromAuthPayload, email, focusInput, navigate],
  );

  useEffect(() => {
    const code = digits.join("");
    if (code.length !== OTP_LEN) return;
    runVerify(code);
  }, [digits, runVerify]);

  useEffect(() => {
    if (email && password) {
      focusInput(0);
    }
  }, [email, password, focusInput]);

  if (!email || !password) {
    return (
      <div className="auth-shell">
        <section className="auth-card auth-card-elevated">
          <p className="eyebrow">HireReach</p>
          <h1>Start signup first</h1>
          <p className="muted">We need your email and password from the signup step.</p>
          <div className="auth-links auth-links-verify">
            <Link className="ghost-btn auth-link-pill" to="/signup">
              Back to signup
            </Link>
          </div>
        </section>
      </div>
    );
  }

  function setDigitAt(index, raw) {
    const ch = raw.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = ch;
      return next;
    });
    if (ch && index < OTP_LEN - 1) {
      focusInput(index + 1);
    }
  }

  function handleChange(index, e) {
    const v = e.target.value;
    if (v.length > 1) {
      const pasted = v.replace(/\D/g, "").slice(0, OTP_LEN);
      if (pasted.length === OTP_LEN) {
        setDigits(pasted.split(""));
        focusInput(OTP_LEN - 1);
      }
      return;
    }
    setDigitAt(index, v);
  }

  function handleKeyDown(index, e) {
    if (e.key === "Backspace") {
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
        return;
      }
      e.preventDefault();
      if (index > 0) {
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        focusInput(index - 1);
      }
    }
    if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusInput(index - 1);
    }
    if (e.key === "ArrowRight" && index < OTP_LEN - 1) {
      e.preventDefault();
      focusInput(index + 1);
    }
  }

  function handlePaste(e) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LEN);
    if (text.length === OTP_LEN) {
      e.preventDefault();
      setDigits(text.split(""));
      focusInput(OTP_LEN - 1);
    }
  }

  async function handleResend() {
    setResendLoading(true);
    setError("");
    try {
      const response = await signupStart({ email, password });
      if (response?.data?.dev_otp != null) {
        toast.info(`Dev OTP: ${response.data.dev_otp}`, { autoClose: 8000 });
      }
      toast.success("We sent a new code to your email.");
      setDigits(Array(OTP_LEN).fill(""));
      focusInput(0);
    } catch (err) {
      setError(err.message || "Could not resend code");
      toast.error(err.message || "Could not resend code");
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <section className="auth-card auth-card-elevated">
        <div className="auth-brand-row">
          <img alt="HireReach logo" className="auth-brand-logo" src={HIREREACH_LOGO_URL} />
          {/* <p className="eyebrow">HireReach</p> */}
        </div>
        <p className="eyebrow">Verify email</p>
        <h1>Enter the 4-digit code</h1>
        <p className="muted">
          We sent a code to <strong>{email}</strong>
        </p>

        <div className="otp-row" onPaste={handlePaste} role="group" aria-label="Verification code">
          {digits.map((d, i) => (
            <input
              // eslint-disable-next-line react/no-array-index-key -- fixed OTP slots
              key={i}
              aria-label={`Digit ${i + 1}`}
              autoComplete={i === 0 ? "one-time-code" : "off"}
              className="otp-digit"
              disabled={loading}
              inputMode="numeric"
              maxLength={4}
              onChange={(e) => handleChange(i, e)}
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => handleKeyDown(i, e)}
              ref={(el) => {
                inputsRef.current[i] = el;
              }}
              type="text"
              value={d}
            />
          ))}
        </div>

        {loading ? (
          <p className="muted" style={{ textAlign: "center", marginTop: 8 }}>
            Verifying…
          </p>
        ) : null}
        {error ? <p className="error-text">{error}</p> : null}

        <div className="auth-links auth-links-verify">
          <button
            className="ghost-btn auth-link-pill"
            disabled={resendLoading || loading}
            onClick={handleResend}
            type="button"
          >
            {resendLoading ? "Sending..." : "Resend code"}
          </button>
          <Link className="ghost-btn auth-link-pill" to="/signup">
            Change email
          </Link>
        </div>
      </section>
    </div>
  );
}
