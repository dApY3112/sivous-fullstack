import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import { notifyAuthChange } from "../auth";    // ⬅ thêm dòng này
const defaultForm = {
  email: "",
  password: "",
};

function Login() {
  const [formData, setFormData] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/admin";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await apiClient.post("/auth/login", {
        email: formData.email,
        password: formData.password,
      });

      const { accessToken, user } = res.data;
      localStorage.setItem("authToken", accessToken);
      localStorage.setItem("authUser", JSON.stringify(user));
      notifyAuthChange(); // ⬅ thêm dòng này
      navigate(from, { replace: true });
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      setError(
        err.response?.data?.message || "Login failed. Please check your credentials."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section" style={{ maxWidth: 420, margin: "0 auto" }}>
      <div className="section-header">
        <h1 className="section-title">Admin login</h1>
        <p className="section-subtitle">
          Sign in to access the SiVous admin dashboard.
        </p>
      </div>

      <form className="booking-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            className="input"
            value={formData.email}
            onChange={handleChange}
            type="email"
            placeholder="admin@sivous.fi"
            required
          />
        </div>

        <div className="form-row">
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            className="input"
            type="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Your admin password"
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting}
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>

        {error && (
          <div
            className="admin-info admin-info-error"
            style={{ marginTop: 8 }}
          >
            {error}
          </div>
        )}
      </form>
    </div>
  );
}

export default Login;
