"use client";

import { useActionState, useEffect, useRef } from "react";
import { loginAction, registerAction } from "@/actions/auth";
import { submitClaimAction } from "@/actions/claims";
import { reportItemAction } from "@/actions/items";
import { sendMessageAction } from "@/actions/messages";
import { REPORT_REASONS } from "@/lib/constants";
import { FormMessage, SubmitButton } from "@/components/SubmitButton";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pending="Signing in…">Log in</SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone <span className="font-normal text-slate-400">(optional, shown only to approved matches)</span></label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="confirm">Confirm password</label>
          <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" />
        </div>
      </div>
      <p className="text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pending="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function ClaimForm({ itemId, type, question }: { itemId: number; type: string; question: string | null }) {
  const [state, action] = useActionState(submitClaimAction, undefined);
  const isFound = type === "found";
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="itemId" value={itemId} />
      {isFound && question && (
        <div>
          <label className="label" htmlFor="verificationAnswer">Verification: {question}</label>
          <input id="verificationAnswer" name="verificationAnswer" className="input" required maxLength={500} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="message">
          {isFound ? "Why is this yours? Describe identifying details" : "Where did you find it? Describe the item and how to reach you"}
        </label>
        <textarea id="message" name="message" className="input min-h-24" required minLength={10} maxLength={1000} />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pending="Sending…">
        {isFound ? "Submit claim request" : "I found this item"}
      </SubmitButton>
    </form>
  );
}

export function ReportForm({ itemId }: { itemId: number }) {
  const [state, action] = useActionState(reportItemAction, undefined);
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-slate-500 hover:text-rose-600">🚩 Report this post</summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="itemId" value={itemId} />
        <select name="reason" className="input" required defaultValue="">
          <option value="" disabled>Select a reason</option>
          {REPORT_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <textarea name="details" className="input" maxLength={500} placeholder="Additional details (optional)" />
        <FormMessage state={state} />
        <SubmitButton className="btn-outline btn-sm" pending="Sending…">Send report</SubmitButton>
      </form>
    </details>
  );
}

export function MessageForm({ toUserId, itemId }: { toUserId: number; itemId?: number | null }) {
  const [state, action] = useActionState(sendMessageAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.success) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="toUserId" value={toUserId} />
      {itemId ? <input type="hidden" name="itemId" value={itemId} /> : null}
      <div className="flex gap-2">
        <input name="body" className="input" required maxLength={1000} placeholder="Type a message…" autoComplete="off" />
        <SubmitButton className="btn-primary" pending="…">Send</SubmitButton>
      </div>
      {state?.error && <FormMessage state={state} />}
    </form>
  );
}
