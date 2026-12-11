import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import { authClient } from "@/lib/auth-client";
import "./auth.css";

type AuthStatus = {
  registrationOpen: boolean;
  isOwner: boolean;
  isAllowlisted: boolean;
};

export const AuthPage: React.FC = () => {
  const { path } = useParams<{ path: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<AuthStatus | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth-status", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setStatus(data as AuthStatus);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const requestedPath = path || "sign-in";
  // Public sign-up is closed: only allowlisted owner emails may register
  // (enforced server-side in the auth proxy). Send everyone else to sign-in.
  const registrationClosed = status !== null && !status.registrationOpen;
  const viewPath =
    requestedPath === "sign-up" && registrationClosed ? "sign-in" : requestedPath;

  const signOutAndGoHome = async () => {
    try {
      await authClient.signOut({ fetchOptions: {} });
    } catch {
      /* already signed out */
    }
    navigate("/");
  };

  return (
    <div className="kesari-auth-page">
      <div className="kesari-auth-card">
        <div className="kesari-auth-brand">
          <div className="kesari-auth-logo">U</div>
          <h1>Urban Delights</h1>
          <p>Owner Console — sign in to manage orders, payments &amp; table service.</p>
        </div>

        {status && !status.isOwner ? (
          <div className="kesari-auth-closed">
            <p className="kesari-auth-closed-title">Owner access is restricted</p>
            <p>
              Registration is closed — only the authorized owner accounts can
              sign in to the Owner Console.
            </p>
            <button type="button" onClick={signOutAndGoHome} className="kesari-auth-closed-btn">
              Sign out &amp; go to website
            </button>
          </div>
        ) : (
          <AuthView path={viewPath} redirectTo="/owner" />
        )}

        {registrationClosed && viewPath === "sign-in" && (
          <p className="kesari-auth-note">
            New owner registration is closed. Only authorized owner accounts can sign in.
          </p>
        )}

        <Link to="/" className="kesari-auth-back">
          ← Back to website
        </Link>
      </div>
    </div>
  );
};

export default AuthPage;
