import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../Features/Auth/Auth-Context";
import { supabase } from "../Lib/supabaseClient";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8";
const labelClass =
  "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300";
const inputClass =
  "w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-blue-950";
const primaryButtonClass =
  "rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60";

function Profile() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const email = session?.user.email ?? "";
  const discordLinked =
    session?.user.identities?.some((identity) => identity.provider === "discord") ??
    false;

  const [newEmail, setNewEmail] = useState(email);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busyAction, setBusyAction] = useState<
    "email" | "password" | "discord" | "logout" | null
  >(null);
  const [emailMessage, setEmailMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [accountError, setAccountError] = useState("");

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailMessage("");
    setAccountError("");
    setBusyAction("email");

    const { error } = await supabase.auth.updateUser({ email: newEmail });
    setBusyAction(null);

    if (error) {
      setAccountError(error.message);
      return;
    }

    setEmailMessage(
      "Check your inbox to confirm the email address change. Your current email stays active until confirmation.",
    );
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setAccountError("");

    if (newPassword !== confirmPassword) {
      setAccountError("The password entries do not match.");
      return;
    }

    setBusyAction("password");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusyAction(null);

    if (error) {
      setAccountError(error.message);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage("Your password has been updated.");
  }

  async function handleDiscordLink() {
    setAccountError("");
    setBusyAction("discord");

    const { error } = await supabase.auth.linkIdentity({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/profile` },
    });

    if (error) {
      setBusyAction(null);
      setAccountError(error.message);
    }
  }

  async function handleLogout() {
    setAccountError("");
    setBusyAction("logout");

    const { error } = await supabase.auth.signOut();
    setBusyAction(null);

    if (error) {
      setAccountError(error.message);
      return;
    }

    navigate("/login", { replace: true });
  }

  return (
    <main className="mx-auto w-[calc(100%-2rem)] max-w-3xl py-10 sm:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
          Account
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Profile settings
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Manage your account details and sign-in options.
        </p>
      </header>

      {accountError && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {accountError}
        </p>
      )}

      <div className="space-y-5">
        <section className={cardClass} aria-labelledby="account-heading">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300"
            >
              {email.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <h2
                id="account-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Your account
              </h2>
              <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                {email}
              </p>
            </div>
          </div>
        </section>

        <section className={cardClass} aria-labelledby="email-heading">
          <div className="mb-5">
            <h2
              id="email-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Email address
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              A confirmation email will be sent before the change takes effect.
            </p>
          </div>
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label htmlFor="profile-email" className={labelClass}>
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                autoComplete="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                required
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busyAction !== null || newEmail === email}
              className={primaryButtonClass}
            >
              {busyAction === "email" ? "Saving..." : "Update email"}
            </button>
            {emailMessage && (
              <p role="status" className="text-sm text-green-700 dark:text-green-400">
                {emailMessage}
              </p>
            )}
          </form>
        </section>

        <section className={cardClass} aria-labelledby="password-heading">
          <div className="mb-5">
            <h2
              id="password-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Change password
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Choose a new password with at least 8 characters.
            </p>
          </div>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label htmlFor="new-password" className={labelClass}>
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className={labelClass}>
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busyAction !== null}
              className={primaryButtonClass}
            >
              {busyAction === "password" ? "Saving..." : "Update password"}
            </button>
            {passwordMessage && (
              <p role="status" className="text-sm text-green-700 dark:text-green-400">
                {passwordMessage}
              </p>
            )}
          </form>
        </section>

        <section className={cardClass} aria-labelledby="signin-heading">
          <div className="mb-5">
            <h2
              id="signin-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Sign-in methods
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Add another way to sign in to your account.
            </p>
          </div>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                Discord
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {discordLinked ? "Connected to your account" : "Not connected"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDiscordLink}
              disabled={discordLinked || busyAction !== null}
              className={primaryButtonClass}
            >
              {discordLinked
                ? "Connected"
                : busyAction === "discord"
                  ? "Connecting..."
                  : "Connect Discord"}
            </button>
          </div>
        </section>

        <section className={cardClass} aria-labelledby="mfa-heading">
          <div className="mb-5">
            <h2
              id="mfa-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Multi-factor authentication
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Add another layer of security to your account.
            </p>
          </div>
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium text-slate-900 dark:text-slate-100">
                Authenticator app
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Not set up
              </p>
            </div>
            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Coming soon
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm dark:border-red-950 dark:bg-slate-900 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Sign out
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sign out of BookFinds on this device.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={busyAction !== null}
            className="mt-4 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus:outline-none focus:ring-4 focus:ring-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
          >
            {busyAction === "logout" ? "Signing out..." : "Log out"}
          </button>
        </section>
      </div>
    </main>
  );
}

export default Profile;
