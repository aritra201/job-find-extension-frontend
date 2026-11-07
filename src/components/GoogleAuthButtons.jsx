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
  if (!isGoogleAuthConfigured()) {
    return (
      <p className="muted" style={{ fontSize: "0.85rem" }}>
        Google sign-in is not configured. Set{" "}
        <code>VITE_GOOGLE_CLIENT_ID</code> in your frontend env.
      </p>
    );
  }

  const text = intent === "signup" ? "signup_with" : "signin_with";

  return (
    <div className="google-login-wrap">
      <GoogleLogin
        text={text}
        onSuccess={async (credentialResponse) => {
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
        }}
        onError={() => {
          (onError || (() => {}))(new Error("Google sign-in failed"));
        }}
      />
    </div>
  );
}
