import React from "react";
import { Link, useParams } from "react-router-dom";
import { AuthView } from "@neondatabase/auth/react";
import "./auth.css";

export const AuthPage: React.FC = () => {
  const { path } = useParams<{ path: string }>();
  const viewPath = path || "sign-in";

  return (
    <div className="kesari-auth-page">
      <div className="kesari-auth-card">
        <div className="kesari-auth-brand">
          <div className="kesari-auth-logo">U</div>
          <h1>Urban Delights</h1>
          <p>Owner Console — sign in to manage orders, payments &amp; table service.</p>
        </div>

        <AuthView path={viewPath} redirectTo="/owner" />

        <Link to="/" className="kesari-auth-back">
          ← Back to website
        </Link>
      </div>
    </div>
  );
};

export default AuthPage;
