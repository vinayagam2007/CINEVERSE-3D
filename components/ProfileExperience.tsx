"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Save,
  ShieldAlert,
  Trash2,
  UserRound,
} from "lucide-react";
import { RewardsCard } from "@/components/RewardsCard";
import type { PublicUser } from "@/lib/types";
import type { RewardsSummary } from "@/lib/rewards";
import { isValidPhone } from "@/lib/utils";

export function ProfileExperience({
  user,
  rewards,
}: {
  user: PublicUser;
  rewards: RewardsSummary;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirm: "",
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const [deletePassword, setDeletePassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null);
  const [sessionBusy, setSessionBusy] = useState(false);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (profileBusy) return;
    if (profile.name.trim().length < 2) {
      setProfileMessage({ ok: false, text: "Enter your full name." });
      return;
    }
    if (!isValidPhone(profile.phone)) {
      setProfileMessage({ ok: false, text: "Enter a valid mobile number." });
      return;
    }
    setProfileBusy(true);
    setProfileMessage(null);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setProfileMessage({
          ok: false,
          text: data.error ?? "Could not save your profile.",
        });
        return;
      }
      setProfileMessage({ ok: true, text: "Profile updated." });
      router.refresh();
    } catch {
      setProfileMessage({ ok: false, text: "Network error. Try again." });
    } finally {
      setProfileBusy(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (passwordBusy) return;
    if (passwords.newPassword.length < 8) {
      setPasswordMessage({
        ok: false,
        text: "The new password must be at least 8 characters.",
      });
      return;
    }
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordMessage({ ok: false, text: "The new passwords do not match." });
      return;
    }
    setPasswordBusy(true);
    setPasswordMessage(null);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setPasswordMessage({
          ok: false,
          text: data.error ?? "Could not change your password.",
        });
        return;
      }
      setPasswords({ currentPassword: "", newPassword: "", confirm: "" });
      setPasswordMessage({
        ok: true,
        text: "Password changed. Other devices have been signed out.",
      });
    } catch {
      setPasswordMessage({ ok: false, text: "Network error. Try again." });
    } finally {
      setPasswordBusy(false);
    }
  }

  async function signOutEverywhere() {
    if (sessionBusy) return;
    setSessionBusy(true);
    try {
      await fetch("/api/auth/logout-all", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  async function deleteAccount(event: React.FormEvent) {
    event.preventDefault();
    if (deleteBusy) return;
    if (confirmDelete.trim().toUpperCase() !== "DELETE") {
      setDeleteMessage('Type DELETE to confirm.');
      return;
    }
    setDeleteBusy(true);
    setDeleteMessage(null);
    try {
      const response = await fetch("/api/auth/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setDeleteMessage(data.error ?? "Could not delete your account.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setDeleteMessage("Network error. Try again.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="container-x py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Your account</p>
        <h1 className="mt-2 font-display text-4xl font-black tracking-tight sm:text-5xl">
          Profile &amp; security.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Update the details used to prefill checkout, change your password, or
          close your CINEVERSE account.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <form
          onSubmit={saveProfile}
          className="rounded-2xl border border-white/10 bg-panel/60 p-5"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <UserRound size={16} className="text-gold" /> Account details
          </h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="profile-name">
                Full name
              </label>
              <input
                id="profile-name"
                className="input"
                value={profile.name}
                onChange={(event) =>
                  setProfile({ ...profile, name: event.target.value })
                }
                autoComplete="name"
              />
            </div>
            <div>
              <label className="label" htmlFor="profile-email">
                Email (sign-in address)
              </label>
              <input
                id="profile-email"
                className="input opacity-60"
                value={user.email}
                readOnly
                disabled
              />
              <p className="mt-1 text-[9px] text-white/30">
                Email changes are not supported in the demo.
              </p>
            </div>
            <div>
              <label className="label" htmlFor="profile-phone">
                Mobile
              </label>
              <input
                id="profile-phone"
                className="input"
                value={profile.phone}
                onChange={(event) =>
                  setProfile({ ...profile, phone: event.target.value })
                }
                autoComplete="tel"
              />
            </div>
          </div>
          {profileMessage ? (
            <p
              role="status"
              className={`mt-3 text-[10px] font-semibold ${
                profileMessage.ok ? "text-emerald-300" : "text-ember"
              }`}
            >
              {profileMessage.text}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={profileBusy}
            className="btn-primary mt-4 px-5 py-2.5 text-[11px]"
          >
            {profileBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Save changes
          </button>
        </form>

        <RewardsCard rewards={rewards} />

        <form
          onSubmit={changePassword}
          className="rounded-2xl border border-white/10 bg-panel/60 p-5"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <KeyRound size={16} className="text-gold" /> Change password
          </h2>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="current-password">
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                className="input"
                value={passwords.currentPassword}
                onChange={(event) =>
                  setPasswords({
                    ...passwords,
                    currentPassword: event.target.value,
                  })
                }
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className="label" htmlFor="new-password">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                className="input"
                value={passwords.newPassword}
                onChange={(event) =>
                  setPasswords({ ...passwords, newPassword: event.target.value })
                }
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="label" htmlFor="confirm-password">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                className="input"
                value={passwords.confirm}
                onChange={(event) =>
                  setPasswords({ ...passwords, confirm: event.target.value })
                }
                autoComplete="new-password"
              />
            </div>
          </div>
          {passwordMessage ? (
            <p
              role="status"
              className={`mt-3 text-[10px] font-semibold ${
                passwordMessage.ok ? "text-emerald-300" : "text-ember"
              }`}
            >
              {passwordMessage.text}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={passwordBusy}
            className="btn-primary mt-4 px-5 py-2.5 text-[11px]"
          >
            {passwordBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}
            Update password
          </button>
        </form>

        <div className="rounded-2xl border border-white/10 bg-panel/60 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <LogOut size={16} className="text-gold" /> Sessions
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-mist">
            Signed in on another device you no longer trust? End every session,
            including this one.
          </p>
          <button
            type="button"
            onClick={signOutEverywhere}
            disabled={sessionBusy}
            className="btn-ghost mt-4 px-5 py-2.5 text-[11px]"
          >
            {sessionBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <LogOut size={14} />
            )}
            Sign out everywhere
          </button>
        </div>

        <form
          onSubmit={deleteAccount}
          className="rounded-2xl border border-ember/25 bg-ember/[0.04] p-5"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
            <ShieldAlert size={16} className="text-ember" /> Delete account
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-mist">
            This permanently removes your account, sessions, holds and bookings.
            It cannot be undone.
          </p>
          <div className="mt-4 space-y-3">
            <div>
              <label className="label" htmlFor="delete-password">
                Password
              </label>
              <input
                id="delete-password"
                type="password"
                className="input"
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className="label" htmlFor="delete-confirm">
                Type DELETE to confirm
              </label>
              <input
                id="delete-confirm"
                className="input"
                value={confirmDelete}
                onChange={(event) => setConfirmDelete(event.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
          {deleteMessage ? (
            <p className="mt-3 text-[10px] font-semibold text-ember">
              {deleteMessage}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={deleteBusy}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-ember/40 bg-ember/15 px-5 py-2.5 text-[11px] font-bold text-ember transition hover:bg-ember/25 disabled:opacity-50"
          >
            {deleteBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
            Delete my account
          </button>
        </form>
      </div>
    </section>
  );
}
