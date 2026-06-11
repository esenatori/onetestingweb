"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";
import { db } from "@/lib/db";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signUp.email({ name, email, password });
      if (result.error) {
        setError(result.error.message ?? "Registration failed");
      } else {
        // Organization is created server-side via onboarding flow
        router.push("/onboarding?orgName=" + encodeURIComponent(orgName));
      }
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border shadow-sm p-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="text-muted-foreground text-sm">Get started with OnTesting</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {[
          { id: "name", label: "Full name", value: name, setter: setName, type: "text", placeholder: "Jane Smith" },
          { id: "email", label: "Work email", value: email, setter: setEmail, type: "email", placeholder: "jane@company.com" },
          { id: "org", label: "Organization name", value: orgName, setter: setOrgName, type: "text", placeholder: "Acme Corp" },
          { id: "password", label: "Password", value: password, setter: setPassword, type: "password", placeholder: "Min. 8 characters" },
        ].map(({ id, label, value, setter, type, placeholder }) => (
          <div key={id} className="space-y-1">
            <label className="text-sm font-medium" htmlFor={id}>{label}</label>
            <input
              id={id}
              type={type}
              value={value}
              onChange={(e) => setter(e.target.value)}
              required
              placeholder={placeholder}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        ))}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-primary-foreground rounded-md py-2 text-sm font-medium hover:opacity-90 disabled:opacity-50 transition"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
