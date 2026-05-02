import { useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ShieldCheck, Loader2, Info, Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const emailSchema = z.string().trim().email({ message: "Invalid email" }).max(255);
const passwordSchema = z.string().min(6, { message: "Password must be at least 6 characters" }).max(72);
const nameSchema = z.string().trim().min(1, { message: "Name is required" }).max(100);
const otpSchema = z.string().length(6, { message: "OTP must be exactly 6 digits" });

export default function AuthPage() {
  const { user, role, loading, signIn, signUp, verify, resend } = useAuth();
  const navigate = useNavigate();
  
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [view, setView] = useState<"form" | "otp">("form");
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [otp, setOtp] = useState("");
  
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    document.title = "Sign in — Vehicle Vault";
  }, []);

  if (!loading && user) {
    return <Navigate to={role === "admin" ? "/admin" : "/"} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      emailSchema.parse(email);
      passwordSchema.parse(password);
    } catch (err: any) {
      return toast.error(err.errors?.[0]?.message ?? "Invalid input");
    }
    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);
    
    if (error) {
      if (error.toLowerCase().includes("verify")) {
        // If account exists but not verified, jump to OTP
        setView("otp");
        toast.info("Please verify your account.");
      } else {
        return toast.error(error);
      }
    } else {
      toast.success("Welcome back");
      navigate("/");
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      nameSchema.parse(fullName);
      emailSchema.parse(email);
      passwordSchema.parse(password);
    } catch (err: any) {
      return toast.error(err.errors?.[0]?.message ?? "Invalid input");
    }
    setSubmitting(true);
    const { error, message } = await signUp(fullName, email, password);
    setSubmitting(false);
    
    if (error) return toast.error(error);
    
    toast.success(message || "OTP sent to your email.");
    setView("otp");
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      otpSchema.parse(otp);
    } catch (err: any) {
      return toast.error(err.errors?.[0]?.message ?? "Invalid OTP");
    }
    setSubmitting(true);
    const { error } = await verify(email, otp);
    setSubmitting(false);
    
    if (error) return toast.error(error);
    
    toast.success("Account verified and registered successfully!");
    navigate("/");
  };

  const handleResend = async () => {
    setResending(true);
    const { error, message } = await resend(email);
    setResending(false);
    if (error) return toast.error(error);
    toast.success(message || "New OTP sent.");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-soft p-4">
      <Card className="w-full max-w-md p-8 shadow-card border-border/60">
        {view === "form" ? (
          <>
            <div className="flex flex-col items-center text-center mb-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow mb-3">
                <ShieldCheck className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="font-display text-2xl font-bold">Vehicle Vault</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Secure your vehicle documents with ease.
              </p>
            </div>

            <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login">Sign in</TabsTrigger>
                <TabsTrigger value="signup">Create account</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-6">
                <form onSubmit={handleLogin} className="space-y-4">
                  <Field id="login-email" label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
                  <Field id="login-pw" label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
                  <Button type="submit" className="w-full bg-gradient-primary" disabled={submitting}>
                    {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Sign in
                  </Button>
                </form>

                <div className="mt-5 flex items-start gap-2 rounded-lg border border-border/60 bg-muted/40 p-3 text-xs text-muted-foreground">
                  <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                  <div>
                    <span className="font-medium text-foreground">Demo admin login:</span><br />
                    <code className="font-mono">admin@vault.app</code> · <code className="font-mono">admin123</code>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="signup" className="mt-6">
                <form onSubmit={handleSignup} className="space-y-4">
                  <Field id="su-name" label="Full name" value={fullName} onChange={setFullName} placeholder="Jane Doe" />
                  <Field id="su-email" label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
                  <Field id="su-pw" label="Password" type="password" value={password} onChange={setPassword} placeholder="At least 6 characters" />
                  <Button type="submit" className="w-full bg-gradient-primary" disabled={submitting}>
                    {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Create account
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    Registration requires email verification via OTP.
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Button 
              variant="ghost" 
              size="sm" 
              className="mb-4 -ml-2 text-muted-foreground hover:text-foreground"
              onClick={() => setView("form")}
            >
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            
            <div className="flex flex-col items-center text-center mb-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3">
                <Mail className="h-6 w-6" />
              </div>
              <h2 className="font-display text-2xl font-bold">Verify your email</h2>
              <p className="text-sm text-muted-foreground mt-2">
                We've sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>
              </p>
            </div>

            <form onSubmit={handleVerify} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="otp" className="text-center block text-sm font-medium">Verification Code</Label>
                <Input 
                  id="otp" 
                  value={otp} 
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="text-center text-2xl tracking-[0.5em] font-bold h-14"
                  maxLength={6}
                  required
                />
              </div>

              <Button type="submit" className="w-full bg-gradient-primary h-11" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Verify & Register
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-sm text-primary hover:underline font-medium disabled:text-muted-foreground disabled:no-underline"
                >
                  {resending ? "Sending..." : "Didn't receive a code? Resend"}
                </button>
              </div>
            </form>
          </div>
        )}

        <p className="text-[10px] text-muted-foreground text-center mt-6">
          Powered by AutoVault API · Data stored securely in MongoDB
        </p>
      </Card>
    </div>
  );
}

function Field({ id, label, type = "text", value, onChange, placeholder }: any) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required />
    </div>
  );
}
