"use client";

import { FormEvent, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { isAdminRole } from "@/lib/auth/session-client";
import { getClientAuth, googleProvider, isFirebaseClientConfigured } from "@/lib/firebase/client";

const DEMO = [
  { label: "Admin", email: "admin@divyakala.in", password: "Admin@123" },
  { label: "Customer", email: "customer@divyakala.in", password: "Customer@123" },
  { label: "Super admin", email: "superadmin@divyakala.in", password: "SuperAdmin@123" },
];

function LoginForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("admin@divyakala.in");
  const [password, setPassword] = useState("Admin@123");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const sp = useSearchParams();

  const destination = (role: string) => {
    const next = sp.get("next");
    if (next) return next;
    return isAdminRole(role) ? "/admin" : "/account";
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { action: "register", email, password, displayName, phone }
            : { email, password },
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not sign in");
        return;
      }
      toast.success(`Signed in as ${data.user.displayName}`);
      // Full navigation so the session cookie is sent to /admin and /account.
      window.location.assign(destination(data.user.role));
    } catch {
      toast.error("Could not reach the login API. Is npm run dev running?");
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    try {
      const { signInWithPopup } = await import("firebase/auth");
      const auth = getClientAuth();
      if (!auth) return toast.error("Google login requires Firebase client keys");
      const cred = await signInWithPopup(auth, googleProvider());
      const idToken = await cred.user.getIdToken();
      const res = await fetch("/api/auth/session", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.error);
      window.location.assign(destination(data.user.role));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in failed");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <p className="text-center font-deva text-gold-deep">नमस्ते</p>
      <h1 className="text-center font-serif text-4xl text-maroon">
        {mode === "login" ? "Sign in" : "Create account"}
      </h1>
      <p className="mt-2 text-center text-sm text-ink-soft">
        One door for customers and admins. Your role decides the next screen.
      </p>
      <form className="mt-8 space-y-3" onSubmit={submit}>
        {mode === "register" && (
          <>
            <Input placeholder="Full name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
            <Input placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </>
        )}
        <Input
          type="email"
          autoComplete="username"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button className="w-full" disabled={loading}>
          {loading ? "Please wait…" : mode === "login" ? "Continue" : "Create account"}
        </Button>
      </form>
      {isFirebaseClientConfigured() && (
        <Button variant="outline" className="mt-3 w-full" type="button" onClick={google}>
          Continue with Google
        </Button>
      )}
      <button
        className="mt-6 w-full text-sm text-gold-deep"
        type="button"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "Need an account? Register" : "Already registered? Sign in"}
      </button>
      <div className="mt-8 rounded-2xl bg-cream-deep p-4 text-xs text-ink-soft">
        <p className="font-medium text-maroon">Demo accounts — click to fill</p>
        <div className="mt-2 grid gap-2">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              className="rounded-xl bg-paper px-3 py-2 text-left hover:bg-cream"
              onClick={() => {
                setMode("login");
                setEmail(d.email);
                setPassword(d.password);
              }}
            >
              {d.label}: {d.email} / {d.password}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
