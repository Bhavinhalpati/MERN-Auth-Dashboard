import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";
import api from "../services/api";
import { profileSchema } from "../schemas/profile.schema";
import type { ProfileFormData } from "../schemas/profile.schema";

interface ProfileUser {
  name: string;
  email: string;
  role: string;
}

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    }
  });

  useEffect(() => {
    api.get<{ user: ProfileUser }>("/auth/me")
      .then(({ data }) => {
        setUser(data.user);
        reset({
          name: data.user.name,
          currentPassword: "",
          newPassword: "",
          confirmPassword: ""
        });
      })
      .catch(() => navigate("/login", { replace: true }))
      .finally(() => setLoading(false));
  }, [navigate, reset]);

  const onSubmit = async (data: ProfileFormData) => {
    setServerError("");
    setSuccessMessage("");

    try {
      const { data: response } = await api.patch<{ user: ProfileUser; message: string }>(
        "/auth/profile",
        {
          name: data.name,
          ...(data.newPassword
            ? {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword
              }
            : {})
        }
      );

      setUser(response.user);
      setSuccessMessage(response.message);
      reset({
        name: response.user.name,
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
    } catch (error) {
      if (axios.isAxiosError<{ message?: string }>(error)) {
        setServerError(error.response?.data?.message || "Unable to update your profile. Please try again.");
      } else {
        setServerError("Unable to update your profile. Please try again.");
      }
    }
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
        <p>Loading your profile...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="profile-page">
      <header className="profile-page-header">
        <Link className="profile-back-link" to="/dashboard">
          <ArrowLeft size={18} />
          Back to dashboard
        </Link>
        <span className="profile-header-brand"><ShieldCheck size={19} /> UserPanel</span>
      </header>

      <div className="profile-page-content">
        <section className="profile-page-title">
          <div className="profile-page-avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div>
            <p className="eyebrow">ACCOUNT SETTINGS</p>
            <h1>My profile</h1>
            <p>Manage your personal information and password.</p>
          </div>
        </section>

        <form className="profile-edit-card" onSubmit={handleSubmit(onSubmit)}>
          <div className="profile-form-heading">
            <div className="profile-form-icon"><UserRound size={20} /></div>
            <div>
              <h2>Personal information</h2>
              <p>Update the name associated with your account.</p>
            </div>
          </div>

          {serverError && <div className="error profile-alert" role="alert">{serverError}</div>}
          {successMessage && <div className="success profile-alert" role="status">{successMessage}</div>}

          <div className="profile-form-grid">
            <label className="profile-field">
              <span>Full name</span>
              <input autoComplete="name" {...register("name")} />
              {errors.name && <small>{errors.name.message}</small>}
            </label>

            <label className="profile-field">
              <span>Email address</span>
              <div className="profile-readonly">
                <Mail size={17} />
                <input value={user.email} readOnly aria-readonly="true" />
              </div>
              <small className="field-hint">Email address cannot be changed here.</small>
            </label>
          </div>

          <div className="profile-section-divider" />

          <div className="profile-form-heading">
            <div className="profile-form-icon"><KeyRound size={20} /></div>
            <div>
              <h2>Change password</h2>
              <p>Leave these fields blank if you do not want to change your password.</p>
            </div>
          </div>

          <div className="profile-form-grid">
            <label className="profile-field">
              <span>Current password</span>
              <input type="password" autoComplete="current-password" {...register("currentPassword")} />
              {errors.currentPassword && <small>{errors.currentPassword.message}</small>}
            </label>

            <label className="profile-field">
              <span>New password</span>
              <input type="password" autoComplete="new-password" {...register("newPassword")} />
              {errors.newPassword && <small>{errors.newPassword.message}</small>}
            </label>

            <label className="profile-field">
              <span>Confirm new password</span>
              <input type="password" autoComplete="new-password" {...register("confirmPassword")} />
              {errors.confirmPassword && <small>{errors.confirmPassword.message}</small>}
            </label>
          </div>

          <div className="profile-footer">
            <span className="profile-role"><ShieldCheck size={16} /> Account role: <strong>{user.role}</strong></span>
            <button type="submit" className="profile-save-button" disabled={isSubmitting}>
              {isSubmitting ? "Saving changes..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
