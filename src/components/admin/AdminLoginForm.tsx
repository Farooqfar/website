"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, type FormEvent } from "react";
import { FormAlert, PasswordField, TextField, errorMessage, fieldErrors, firstError } from "@/components/forms/FormKit";
import Button from "@/components/ui/Button";
import { useApiMutation } from "@/hooks/useShop";

// Staff sign-in. Separate from customer accounts: a staff email never signs
// in to the shop, and a customer can't sign in here.
export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/admin";
  const login = useApiMutation<{ email: string; password: string }, { redirect: string }>(
    "POST",
    `/api/admin/auth/login?next=${encodeURIComponent(next)}`,
  );
  const errors = fieldErrors(login.error);
  const alertRef = useRef<HTMLDivElement>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate(
      { email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") },
      {
        onSuccess: (r) => router.replace(r.redirect),
        onError: () => requestAnimationFrame(() => alertRef.current?.focus()),
      },
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {login.isError && !Object.keys(errors).length && (
        <div ref={alertRef} tabIndex={-1} className="outline-none">
          <FormAlert>{errorMessage(login.error)}</FormAlert>
        </div>
      )}
      <TextField label="Work email" name="email" type="email" autoComplete="username" required error={firstError(errors, "email")} />
      <PasswordField label="Password" name="password" autoComplete="current-password" required error={firstError(errors, "password")} />
      <Button type="submit" size="md" loading={login.isPending} className="w-full">
        Sign in
      </Button>
    </form>
  );
}

// Invited staff set their first password from the link in their invite
export function AcceptInviteForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const accept = useApiMutation<{ token: string; password: string }, { redirect: string }>("POST", "/api/admin/auth/accept");
  const errors = fieldErrors(accept.error);

  if (!token) return <FormAlert>This page needs the link from your invite email. Ask a super admin to send it again.</FormAlert>;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        accept.mutate({ token, password: String(form.get("password") ?? "") }, { onSuccess: (r) => router.replace(r.redirect) });
      }}
      noValidate
      className="grid gap-5"
    >
      {accept.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(accept.error)}</FormAlert>}
      <PasswordField
        label="Choose a password"
        name="password"
        autoComplete="new-password"
        required
        hint="12 characters or more, with letters and a number"
        error={firstError(errors, "password")}
      />
      <Button type="submit" size="md" loading={accept.isPending} className="w-full">
        Set password and sign in
      </Button>
    </form>
  );
}
