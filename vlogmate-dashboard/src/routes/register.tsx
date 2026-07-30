import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { registerUser, verifyUserOtp } from "@/lib/api/auth";
import { StatusModal } from "@/components/ui/StatusModal"; // Update the path if your folder structure is different

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();

  // Step 1 State: Registration Details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");

  // Step 2 State: OTP Verification
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [otp, setOtp] = useState("");

  // Error & Loading States
  const [error, setError] = useState(""); // General top-level errors
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}); // Inline red text errors
  const [isLoading, setIsLoading] = useState(false);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setFieldErrors({});

    // Manual Frontend Validation before sending to Laravel
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = "The name field is required.";
    if (!email.trim()) newErrors.email = "The email field is required.";
    if (!password) newErrors.password = "The password field is required.";
    if (password !== passwordConfirmation)
      newErrors.passwordConfirmation = "Passwords do not match.";
    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setIsLoading(false);
      return;
    }

    try {
      await registerUser(name, email, password, passwordConfirmation);
      setShowOtpForm(true);
    } catch (err: any) {
      // If Laravel sends back 422 validation errors (like "Email already taken")
      if (err.errors) {
        const formattedErrors: Record<string, string> = {};
        for (const key in err.errors) {
          formattedErrors[key] = err.errors[key][0]; // Grab the first error message for that field
        }
        setFieldErrors(formattedErrors);
      } else {
        setError(err.message || "Registration failed.");
      }
    } finally {
      setIsLoading(false);
    }
  };
  const [modal, setModal] = useState<{ open: boolean; type: "success" | "error" }>({
    open: false,
    type: "success",
  });
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // 1. Verify the code with Laravel (ONLY CALL THIS ONCE)
      const data = await verifyUserOtp(email, otp);

      // 2. Save the token to your browser
      localStorage.setItem("token", data.token);

      // 3. Show Success Modal
      setModal({ open: true, type: "success" });

      // NOTE: Do not navigate here!
      // The navigation should happen when the user clicks "Continue" in the modal.
    } catch (err: unknown) {
      // 4. Show Error Modal
      setModal({ open: true, type: "error" });

      const message = err instanceof Error ? err.message : "Invalid or expired OTP";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md p-8 bg-card rounded-2xl border border-border shadow-sm">
        <StatusModal
          isOpen={modal.open}
          type={modal.type}
          // This will navigate to login ONLY when they click the button in the success modal
          onClose={() => {
            setModal({ ...modal, open: false });
            if (modal.type === "success") {
              navigate({ to: "/login" });
            }
          }}
        />
        {error && (
          <div className="mb-6 p-3 bg-destructive/10 text-destructive text-sm font-semibold rounded text-center">
            {error}
          </div>
        )}

        {!showOtpForm ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-in fade-in">
            <h2 className="text-3xl font-bold text-center mb-6">Create Account</h2>

            {/* NAME FIELD */}
            <div>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFieldErrors({ ...fieldErrors, name: "" });
                }}
                className={`w-full p-3 bg-background border rounded-lg focus:ring-2 focus:ring-primary outline-none ${fieldErrors.name ? "border-destructive" : "border-border"}`}
              />
              {fieldErrors.name && (
                <p className="text-destructive text-sm mt-1">{fieldErrors.name}</p>
              )}
            </div>

            {/* EMAIL FIELD */}
            <div>
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors({ ...fieldErrors, email: "" });
                }}
                className={`w-full p-3 bg-background border rounded-lg focus:ring-2 focus:ring-primary outline-none ${fieldErrors.email ? "border-destructive" : "border-border"}`}
              />
              {fieldErrors.email && (
                <p className="text-destructive text-sm mt-1">{fieldErrors.email}</p>
              )}
            </div>

            {/* PASSWORD FIELD */}
            <div>
              <input
                type="password"
                placeholder="Password (Min 8 chars, symbols)"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors({ ...fieldErrors, password: "" });
                }}
                className={`w-full p-3 bg-background border rounded-lg focus:ring-2 focus:ring-primary outline-none ${fieldErrors.password ? "border-destructive" : "border-border"}`}
              />
              {fieldErrors.password && (
                <p className="text-destructive text-sm mt-1">{fieldErrors.password}</p>
              )}
            </div>

            {/* CONFIRM PASSWORD FIELD */}
            <div>
              <input
                type="password"
                placeholder="Confirm Password"
                value={passwordConfirmation}
                onChange={(e) => {
                  setPasswordConfirmation(e.target.value);
                  setFieldErrors({ ...fieldErrors, passwordConfirmation: "" });
                }}
                className={`w-full p-3 bg-background border rounded-lg focus:ring-2 focus:ring-primary outline-none ${fieldErrors.passwordConfirmation ? "border-destructive" : "border-border"}`}
              />
              {fieldErrors.passwordConfirmation && (
                <p className="text-destructive text-sm mt-1">{fieldErrors.passwordConfirmation}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary text-primary-foreground p-3 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 mt-2"
            >
              {isLoading ? "Sending Code..." : "Register"}
            </button>

            <p className="text-center text-sm text-muted-foreground mt-4">
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-bold">
                Log in
              </Link>
            </p>
          </form>
        ) : (
          /* --- OTP FORM REMAINS THE SAME --- */
          <form
            onSubmit={handleOtpSubmit}
            className="space-y-6 text-center animate-in fade-in slide-in-from-right-8"
          >
            <h2 className="text-3xl font-bold">Check your email!</h2>
            <p className="text-sm text-muted-foreground">
              We sent a 6-digit verification code to <br />
              <span className="font-bold text-foreground">{email}</span>
            </p>

            <input
              type="text"
              placeholder="000000"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full p-4 bg-background border border-border rounded-lg text-center text-3xl tracking-[0.5em] font-mono focus:ring-2 focus:ring-primary outline-none"
              required
            />

            <button
              type="submit"
              disabled={isLoading || otp.length < 6}
              className="w-full bg-primary text-primary-foreground p-3 rounded-lg font-bold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isLoading ? "Verifying..." : "Verify"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
