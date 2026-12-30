import crypto from "node:crypto";

/**
 * Flutterwave helpers — dedicated bank-transfer accounts (dynamic virtual
 * accounts / Pay with Bank Transfer), server-side verification and webhook
 * signature checks.
 *
 * Checkout calls POST /v3/virtual-account-numbers with `is_permanent: false`
 * and the plan amount; Flutterwave returns a one-time account number, bank
 * name and expiry. If the account has not enabled Virtual Accounts, we fall
 * back to POST /v3/charges?type=bank_transfer (PWBT), which also mints a
 * one-time account for the transaction. Both are keyed by our `tx_ref` and
 * both report completion through a signed `charge.completed` webhook.
 */

export function flwConfigured(): boolean {
  return Boolean(process.env.FLW_SECRET_KEY);
}

/**
 * Webhook authenticity: the verif-hash header must equal the secret hash
 * configured in Dashboard → Settings → Webhooks, compared constant-time.
 */
export function verifyFlwHash(header: string | null, secretHash: string | undefined): boolean {
  if (!header || !secretHash) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secretHash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Calls the Flutterwave REST API with the secret key. */
export async function flutterwave<T = unknown>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown } = {}
): Promise<{ ok: boolean; status: number; data: T & { status?: string; message?: string } }> {
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) throw Object.assign(new Error("Flutterwave keys not configured"), { code: "not_configured" });

  /* FLUTTERWAVE_API_BASE is an optional server-side override for local tests
     (point it at a mock server); production stays on api.flutterwave.com. */
  const apiBase = (process.env.FLUTTERWAVE_API_BASE || "https://api.flutterwave.com/v3").replace(/\/+$/, "");
  const res = await fetch(`${apiBase}${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let data: T & { status?: string; message?: string };
  try {
    data = JSON.parse(text) as T & { status?: string; message?: string };
  } catch {
    data = { message: text.slice(0, 300) } as T & { status?: string; message?: string };
  }
  return { ok: res.ok, status: res.status, data };
}

function errorText(data: { message?: unknown } | null | undefined, fallback: string): string {
  const msg = typeof data?.message === "string" ? data.message.trim() : "";
  return msg ? msg.slice(0, 240) : fallback;
}

export type BankTransferAccount = {
  account_number: string;
  bank_name: string;
  note: string | null;
  provider_reference: string | null;
  /** Provider expiry string, when returned. Callers should also track the requested lifetime. */
  expires_at: string | null;
  mode: "virtual_account" | "bank_transfer_charge";
};

export type CreateBankTransferAccountInput = {
  txRef: string;
  amount: number;
  email: string;
  firstname?: string;
  lastname?: string;
  phone?: string;
  narration?: string;
  expiresSeconds?: number;
};

export type CreateBankTransferAccountResult =
  | { ok: true; account: BankTransferAccount }
  | { ok: false; httpStatus: number; message: string };

/**
 * Creates a one-time account number for exactly `amount` NGN. Primary path is
 * Flutterwave's dynamic Virtual Account API; fallback is the PWBT charge
 * endpoint, which produces the same kind of one-time account and webhook.
 */
export async function createBankTransferAccount(
  input: CreateBankTransferAccountInput
): Promise<CreateBankTransferAccountResult> {
  const expiresSeconds = Math.max(60, Math.min(input.expiresSeconds ?? 3600, 5_270_401));
  const narration = input.narration?.trim().slice(0, 100) || "Past Graph Premium";

  let primaryError = "Virtual account request failed";
  let primaryStatus = 502;

  try {
    const va = await flutterwave<{
      data?: {
        account_number?: string;
        bank_name?: string;
        note?: string;
        flw_ref?: string;
        order_ref?: string;
        expiry_date?: string;
      };
    }>("/virtual-account-numbers", {
      method: "POST",
      body: {
        email: input.email,
        amount: input.amount,
        currency: "NGN",
        tx_ref: input.txRef,
        is_permanent: false,
        ...(input.firstname ? { firstname: input.firstname.slice(0, 60) } : {}),
        ...(input.lastname ? { lastname: input.lastname.slice(0, 60) } : {}),
        ...(input.phone ? { phonenumber: input.phone.slice(0, 30) } : {}),
        narration,
        expires: String(expiresSeconds),
      },
    });

    const details = va.data?.data;
    if (va.ok && va.data?.status === "success" && details?.account_number && details?.bank_name) {
      return {
        ok: true,
        account: {
          account_number: String(details.account_number),
          bank_name: String(details.bank_name),
          note: typeof details.note === "string" ? details.note : null,
          provider_reference: details.flw_ref ?? details.order_ref ?? null,
          expires_at: typeof details.expiry_date === "string" ? details.expiry_date : null,
          mode: "virtual_account",
        },
      };
    }
    primaryStatus = va.status >= 400 ? va.status : 502;
    primaryError = errorText(va.data, primaryError);

    /* 401 is an invalid/unavailable key — the fallback would fail identically. */
    if (va.status === 401) return { ok: false, httpStatus: 401, message: primaryError };
  } catch {
    primaryError = "Could not reach Flutterwave (virtual account)";
  }

  /* Fallback: Pay with Bank Transfer (one-time account, same tx_ref + webhook). */
  try {
    const fullname = [input.firstname, input.lastname].filter(Boolean).join(" ").trim();
    const pw = await flutterwave<{
      meta?: {
        authorization?: {
          transfer_account?: string;
          transfer_bank?: string;
          transfer_note?: string;
          transfer_reference?: string;
          account_expiration?: string;
        };
      };
    }>("/charges?type=bank_transfer", {
      method: "POST",
      body: {
        tx_ref: input.txRef,
        amount: input.amount,
        currency: "NGN",
        email: input.email,
        ...(fullname ? { fullname: fullname.slice(0, 100) } : {}),
        ...(input.phone ? { phone_number: input.phone.slice(0, 30) } : {}),
        narration,
        is_permanent: false,
      },
    });

    const auth = pw.data?.meta?.authorization;
    if (pw.ok && pw.data?.status === "success" && auth?.transfer_account && auth?.transfer_bank) {
      return {
        ok: true,
        account: {
          account_number: String(auth.transfer_account),
          bank_name: String(auth.transfer_bank),
          note: typeof auth.transfer_note === "string" ? auth.transfer_note : null,
          provider_reference: auth.transfer_reference ?? null,
          expires_at: typeof auth.account_expiration === "string" ? auth.account_expiration : null,
          mode: "bank_transfer_charge",
        },
      };
    }

    const fallbackError = errorText(pw.data, primaryError);
    return {
      ok: false,
      httpStatus: pw.status >= 400 ? pw.status : primaryStatus,
      message: fallbackError,
    };
  } catch {
    return { ok: false, httpStatus: primaryStatus, message: primaryError };
  }
}

export type FlutterwaveTransaction = {
  id?: number | string;
  tx_ref?: string;
  flw_ref?: string;
  amount?: number | string;
  charged_amount?: number | string;
  currency?: string;
  status?: string;
  payment_type?: string;
  processor_response?: string;
  narration?: string;
  customer?: { email?: string };
};

export type VerifyTransactionResult =
  | { ok: true; transaction: FlutterwaveTransaction }
  | { ok: false; httpStatus: number; message?: string; notFound?: boolean };

/**
 * Verifies a transaction with Flutterwave itself. Prefer verify_by_reference
 * (our tx_ref, documented as the reference verification endpoint), then fall
 * back to the transaction ID from the webhook payload. Amount/currency/status
 * returned here are authoritative — callers must not trust the webhook body.
 */
export async function verifyFlutterwaveTransaction(input: {
  reference: string;
  id?: string | number | null;
}): Promise<VerifyTransactionResult> {
  const paths: string[] = [`/transactions/verify_by_reference?tx_ref=${encodeURIComponent(input.reference)}`];
  const idText = input.id == null ? "" : String(input.id).trim();
  if (/^\d+$/.test(idText)) paths.push(`/transactions/${idText}/verify`);

  let last: { httpStatus: number; message?: string; notFound?: boolean } = { httpStatus: 502 };

  for (const path of paths) {
    try {
      const res = await flutterwave<{ data?: FlutterwaveTransaction }>(path);
      const tx = res.data?.data;
      if (res.ok && tx && typeof tx === "object") {
        if (tx.tx_ref && tx.tx_ref !== input.reference) {
          last = { httpStatus: 409, message: "reference_mismatch", notFound: false };
          continue;
        }
        return { ok: true, transaction: tx };
      }
      const message = errorText(res.data, "");
      if (res.status === 401) {
        return { ok: false, httpStatus: 401, message: message || "Flutterwave authorization failed" };
      }
      last = {
        httpStatus: res.status || 502,
        message: message || undefined,
        notFound: res.status === 404 || /no transaction|not found|does not exist/i.test(message),
      };
    } catch {
      last = { httpStatus: 502, message: "network_error" };
    }
  }

  return { ok: false, ...last };
}
