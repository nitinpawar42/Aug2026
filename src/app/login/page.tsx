"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { isAdminRole } from "@/lib/auth/session-client";
import { getClientAuth, googleProvider, isFirebaseClientConfigured } from "@/lib/firebase/client";
import { signInWithPopup } from "firebase/auth";
import { Suspense } from "react";

function LoginForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const { refresh } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();

  const redirect = (role: string) => {
    const next = sp.get("next");
    if (next) router.push(next);
    else if (isAdminRole(role)) router.push("/admin");
    else router.push("/account");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        mode === "register"
          ? { action: "register", email, password, displayName, phone }
          : { email, password },
      ),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return toast.error(data.error || "Could not sign in");
    await refresh();
    redirect(data.user.role);
  };

  const google = async () => {
    const auth = getClientAuth();
    if (!auth) return toast.error("Google login requires Firebase client keys");
    const cred = await signInWithPopup(auth, googleProvider());
    const idToken = await cred.user.getIdToken();
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error);
    await refresh();
    redirect(data.user.role);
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
        <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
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
        <p className="font-medium text-maroon">Demo accounts</p>
        <p>Admin: admin@divyakala.in / Admin@123</p>
        <p>Customer: customer@divyakala.in / Customer@123</p>
        <p>Super admin: superadmin@divyakala.in / SuperAdmin@123</p>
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
