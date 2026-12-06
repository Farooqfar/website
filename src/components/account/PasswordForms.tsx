"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { FormAlert, PasswordField, TextField, errorMessage, fieldErrors, firstError } from "@/components/forms/FormKit";
import { useApiMutation } from "@/hooks/useShop";

// "Forgot your password?" and "Choose a new password". Both read the URL
// (?portal=trade, ?token=…), so render them inside <Suspense>.

export function ForgotPasswordForm() {
  const params = useSearchParams();
  const portal = params.get("portal") === "trade" ? "trade" : "retail";
  const [email, setEmail] = useState("");
  const send = useApiMutation<{ email: string; portal: string }, { ok: true; devLink?: string }>("POST", "/api/auth/forgot");
  const errors = fieldErrors(send.error);
  const loginHref = portal === "trade" ? "/trade/login" : "/account/login";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send.mutate({ email, portal });
  }

  if (send.isSuccess) {
    return (
      <div className="animate-[search-pop_0.4s_ease-out] border border-[#cfd9e8] bg-[#f6f8fb] p-7">
        <span className="grid size-12 place-items-center rounded-full bg-navy text-white">
          <Icon name="mail" size={22} />
        </span>
        <h2 className="mt-5 text-xl/7 font-normal text-navy">Check your email</h2>
        <p className="mt-2 text-sm/6 text-body">
          If there&apos;s an account for <strong className="font-semibold text-navy">{email}</strong>, we&apos;ve sent a link
          to choose a new password. It works once, for an hour.
        </p>
        {send.data.devLink && (
          <p className="mt-4 border-t border-[#cfd9e8] pt-4 text-xs/5 text-muted">
            Development only: email isn&apos;t connected yet.{" "}
            <a href={send.data.devLink} className="font-semibold text-navy underline underline-offset-2">
              Open the reset link
            </a>
          </p>
        )}
        <Link href={loginHref} className="link-draw mt-6 inline-flex text-sm font-semibold text-navy">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {send.isError && !Object.keys(errors).length && <FormAlert>{errorMessage(send.error)}</FormAlert>}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={firstError(errors, "email")}
      />
      <Button type="submit" arrow loading={send.isPending} className="w-full">
        Send the reset link
      </Button>
      <Link href={loginHref} className="link-draw justify-self-center text-[13px] font-medium text-navy">
        Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const portal = params.get("portal") === "trade" ? "trade" : "retail";
  const [mismatch, setMismatch] = useState(false);
  const reset = useApiMutation<{ token: string; password: string }, { ok: true; portal: "retail" | "trade" }>(
    "POST",
    "/api/auth/reset",
  );
  const errors = fieldErrors(reset.error);
  const forgotHref = portal === "trade" ? "/account/forgot-password?portal=trade" : "/account/forgot-password";

  if (!token) {
    return (
      <FormAlert>
        This page needs the link from your email.{" "}
        <Link href={forgotHref} className="font-semibold underline underline-offset-2">
          Ask for a new link
        </Link>
      </FormAlert>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    reset.mutate(
      { token, password },
      {
        onSuccess: (result) =>
          router.replace(result.portal === "trade" ? "/trade/login?reset=1" : "/account/login?reset=1"),
      },
    );
  }

  const expired = reset.error && "code" in reset.error && reset.error.code === "link_expired";

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {reset.isError && !Object.keys(errors).length && (
        <FormAlert>
          {errorMessage(reset.error)}
          {expired && (
            <>
              {" "}
              <Link href={forgotHref} className="font-semibold underline underline-offset-2">
                Ask for a new link
              </Link>
            </>
          )}
        </FormAlert>
      )}
      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        required
        hint="10 characters or more, with letters and at least one number"
        error={firstError(errors, "password")}
      />
      <PasswordField
        label="Repeat the new password"
        name="confirm"
        autoComplete="new-password"
        required
        error={mismatch ? "The two passwords don't match" : undefined}
      />
      <Button type="submit" arrow loading={reset.isPending || reset.isSuccess} className="w-full">
        Save the new password
      </Button>
    </form>
  );
}
