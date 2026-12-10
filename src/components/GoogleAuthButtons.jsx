import { useLayoutEffect, useRef, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { authWithGoogle } from "../api/authApi";
import { isGoogleAuthConfigured } from "../config/google";

/**
 * @param {object} props
 * @param {"signin"|"signup"} props.intent
 * @param {(data: { accessToken: string; refreshToken: string; user: object }) => void} props.onSuccess
 * @param {(err: Error) => void} [props.onError]
 */
export function GoogleAuthButtons({ intent, onSuccess, onError }) {
  const wrapRef = useRef(null);
  const [btnWidth, setBtnWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) {
        // GIS button width is in pixels; Google caps at 400.
        setBtnWidth(Math.max(240, Math.min(400, Math.floor(w))));
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!isGoogleAuthConfigured()) {
    return (
      <p className="muted" style={{ fontSize: "0.85rem" }}>
        Google sign-in is not configured. Set <code>VITE_GOOGLE_CLIENT_ID</code> in your frontend env.
      </p>
    );
  }

  const text = intent === "signup" ? "signup_with" : "signin_with";

  async function handleGoogleSuccess(credentialResponse) {
    try {
      const idToken = credentialResponse?.credential;
      if (!idToken) {
        throw new Error("No ID token from Google");
      }
      const response = await authWithGoogle({ id_token: idToken });
      const data = response?.data;
      if (!data?.accessToken || !data?.refreshToken) {
        throw new Error("Missing auth token response");
      }
      onSuccess({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
    } catch (e) {
      (onError || (() => {}))(e instanceof Error ? e : new Error(String(e)));
    }
  }

  function handleGoogleError() {
    (onError || (() => {}))(new Error("Google sign-in failed"));
  }

  return (
    <div className="google-login-wrap" ref={wrapRef}>
      {btnWidth > 0 ? (
        <div className="google-login-slot">
          <GoogleLogin
            key={btnWidth}
            logo_alignment="left"
            onError={handleGoogleError}
            onSuccess={handleGoogleSuccess}
            shape="rectangular"
            size="medium"
            text={text}
            theme="outline"
            useOneTap={false}
            use_fedcm_for_button={false}
            width={`${btnWidth}`}
          />
        </div>
      ) : (
        <div aria-hidden="true" className="google-login-skeleton" />
      )}
    </div>
  );
}