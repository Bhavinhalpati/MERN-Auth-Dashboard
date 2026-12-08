
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../schemas/auth.schema";
import type { RegisterFormData } from "../schemas/auth.schema";
import api from "../services/api";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

export default function Register() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema)
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setServerError("");

      await api.post("/auth/register", data);

      navigate("/login");

    }catch (error) {
       console.error("Registration Error:", error);

    if (axios.isAxiosError(error)) {
    console.log("Backend Response:", error.response?.data);

    setServerError(
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === "ERR_NETWORK"
        ? "Cannot reach the server. Make sure the backend is running on port 5000."
        : error.message)
    );
  } else {
    setServerError("Something went wrong. Please try again.");
  }
}
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <h1>Create Account</h1>
        <p>Register for your dashboard</p>

        {serverError && <div className="error">{serverError}</div>}

        <label>Full Name</label>
        <input
          placeholder="Enter your name"
          {...register("name")}
        />
        {errors.name && <small>{errors.name.message}</small>}

        <label>Email Address</label>
        <input
          type="email"
          placeholder="Enter your email"
          {...register("email")}
        />
        {errors.email && <small>{errors.email.message}</small>}

        <label>Password</label>
        <input
          type="password"
          placeholder="Create a password"
          {...register("password")}
        />
        {errors.password && <small>{errors.password.message}</small>}

        <button disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Register"}
        </button>

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
