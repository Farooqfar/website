"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import Button from "@/components/ui/Button";
import { FormAlert, PasswordField, TextField, errorMessage, fieldErrors, firstError } from "@/components/forms/FormKit";
import { useAuth, useSession } from "@/hooks/useShop";
import { ApiRequestError } from "@/lib/api/client";
import type { LoginInput } from "@/lib/forms/schemas";

// Only paths on this site
const safeNext = (value: string | null) =>
  value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : null;

// Sign-in form for the customer login and the B2B login. Messages from the
// URL: ?verified=1, ?verify=expired, ?reset=1, ?pending=1 and ?next=/path.
// Render inside <Suspense>: it reads the URL.
export default function LoginForm({ portal }: { portal: "retail" | "trade" }) {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session } = useSession();
  const login = useAuth<LoginInput>("/api/auth/login");
  const logout = useAuth<Record<string, never>>("/api/auth/logout");
  const errors = fieldErrors(login.error);
  const next = safeNext(params.get("next"));
  const account = session?.account;
  const forgotHref = portal === "trade" ? "/account/forgot-password?portal=trade" : "/account/forgot-password";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate(
      { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? ""), portal },
      {
        onSuccess: (result) => {
          const pending = result.redirect?.includes("pending=1");
          router.replace(pending ? result.redirect! : (next ?? result.redirect ?? "/account"));
          router.refresh();
        },
      },
    );
  }

  // Signed in already: a pending trade application, or just a shortcut on
  if (account && !login.isPending && !login.isSuccess) {
    const pendingTrade = account.type === "trade" && account.status === "pending";
    const retailAtTrade = portal === "trade" && account.type === "retail";
    const home = account.type === "trade" ? (pendingTrade ? "/products" : "/trade") : "/account";
    if (retailAtTrade) {
      return (
        <div className="grid gap-5">
          <FormAlert tone="info">
            You&apos;re signed in as <strong className="font-semibold">{account.name}</strong> with a customer account. Trade
            prices and terms need a trade account.
          </FormAlert>
          <div className="flex flex-wrap gap-3">
            <Button href="/trade-account" arrow>
              Apply for a trade account
            </Button>
            <Button
              type="button"
              variant="outline"
              loading={logout.isPending}
              onClick={() => logout.mutate({}, { onSuccess: () => router.refresh() })}
            >
              Sign out to switch
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="grid gap-5">
        {params.get("verified") === "1" && <FormAlert tone="success">Thanks, your email is verified.</FormAlert>}
        {pendingTrade ? (
          <FormAlert tone="info">
            <strong className="font-semibold">Your trade application is being reviewed.</strong> We&apos;ll email{" "}
            {account.email} when it&apos;s approved, usually within one working day. Until then you can order at retail
            prices.
          </FormAlert>
        ) : (
          <FormAlert tone="success">
            You&apos;re signed in as <strong className="font-semibold">{account.name}</strong>
            {account.company ? ` (${account.company})` : ""}.
          </FormAlert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button href={home} arrow>
            {pendingTrade ? "Continue shopping" : account.type === "trade" ? "Open the trade portal" : "Go to your account"}
          </Button>
          <Button
            type="button"
            variant="outline"
            loading={logout.isPending}
            onClick={() => logout.mutate({}, { onSuccess: () => router.refresh() })}
          >
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  const notTrade = login.error instanceof ApiRequestError && login.error.code === "not_trade";

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {params.get("verified") === "1" && <FormAlert tone="success">Your email is verified. Sign in to continue.</FormAlert>}
      {params.get("verify") === "expired" && (
        <FormAlert>That verification link has expired or was already used. Sign in and we&apos;ll send a new one.</FormAlert>
      )}
      {params.get("reset") === "1" && <FormAlert tone="success">Your password is changed. Sign in with the new one.</FormAlert>}
      {params.get("pending") === "1" && portal === "trade" && (
        <FormAlert tone="info">
          Your trade application is still being reviewed. We&apos;ll email you as soon as it&apos;s approved.
        </FormAlert>
      )}

      {login.isError && !Object.keys(errors).length && (
        <FormAlert>
          {errorMessage(login.error)}
          {notTrade && (
            <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <Link href="/account/login" className="font-semibold underline underline-offset-2">
                Customer login
              </Link>
              <Link href="/trade-account" className="font-semibold underline underline-offset-2">
                Apply for a trade account
              </Link>
            </span>
          )}
        </FormAlert>
      )}

      <TextField
        label={portal === "trade" ? "Work email" : "Email"}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={firstError(errors, "email")}
      />
      <div>
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          error={firstError(errors, "password")}
        />
        <div className="mt-2 flex justify-end">
          <Link href={forgotHref} className="link-draw text-[13px] font-medium text-navy">
            Forgot your password?
          </Link>
        </div>
      </div>

      <Button type="submit" arrow loading={login.isPending || login.isSuccess} className="w-full">
        {portal === "trade" ? "Sign in to the trade portal" : "Sign in"}
      </Button>
    </form>
  );
}
