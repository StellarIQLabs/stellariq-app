'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button, Input } from '@stellariq/ui';
import { usePreloadWalletKit } from '@/hooks/usePreloadWalletKit';
import { useWallet } from '@/hooks/useWallet';
import {
  MAX_MEMO_BYTES,
  buildDonateTransaction,
  explorerUrl,
  fetchXlmBalance,
  formatAmount,
  fundWithFriendbot,
  memoBytes,
  submitDonation,
  tokenSymbol,
  type Campaign,
  type DonateResult,
  type XlmBalance,
} from '@/lib/donations';
import { StellarWallet } from '@/lib/wallet';
import { isValidAmount, readLastAmount, writeLastAmount } from '@/lib/lastAmount';

const PRESETS = ['10', '25', '100'];

type Phase = 'idle' | 'building' | 'signing' | 'submitting' | 'done';

const PHASE_LABEL: Record<Phase, string> = {
  idle: 'Donate',
  building: 'Preparing…',
  signing: 'Confirm in your wallet…',
  submitting: 'Sending to Stellar…',
  done: 'Donate again',
};

export function DonateForm({
  campaign,
  onDonated,
}: {
  campaign: Campaign;
  onDonated?: (result: DonateResult) => void;
}) {
  const { publicKey, connecting, connect, error: walletError } = useWallet();
  const preload = usePreloadWalletKit();
  const [amount, setAmount] = useState('25');
  const [memo, setMemo] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DonateResult | null>(null);
  const [funding, setFunding] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [balance, setBalance] = useState<XlmBalance | null>(null);

  // Read the remembered amount after mount so server and client render the same first frame (#51).
  useEffect(() => {
    setAmount(readLastAmount());
  }, []);

  useEffect(() => {
    if (!publicKey) {
      setBalance(null);
      return;
    }
    const controller = new AbortController();
    fetchXlmBalance(publicKey, controller.signal)
      .then(setBalance)
      .catch(() => setBalance(null));
    return () => controller.abort();
  }, [publicKey]);

  if (campaign.status !== 'active') {
    return (
      <p className="rounded-xl border border-border bg-surface p-6 text-sm text-muted shadow-card">
        This campaign is no longer accepting donations.
      </p>
    );
  }

  // TODO: amounts assume 7 decimals; read the token's decimals for non-XLM tokens.
  const symbol = tokenSymbol(campaign.token);
  const bytes = memoBytes(memo);
  const memoTooLong = bytes > MAX_MEMO_BYTES;
  const busy = phase === 'building' || phase === 'signing' || phase === 'submitting';
  // Balance is only shown for XLM campaigns, the token the balance is read in.
  const showBalance = balance !== null && symbol === 'XLM';
  const numericAmount = Number(amount);
  const overBalance =
    showBalance && Number.isFinite(numericAmount) && numericAmount > balance.spendable;

  // Native <dialog> traps focus while open and closes on Escape (#50).
  function openConfirm() {
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeConfirm() {
    dialogRef.current?.close();
  }

  function confirmAndDonate() {
    closeConfirm();
    writeLastAmount(amount);
    void donate();
  }

  async function donate() {
    if (!publicKey) return;
    setError(null);
    setResult(null);
    try {
      setPhase('building');
      const { xdr: unsigned, networkPassphrase } = await buildDonateTransaction({
        donor: publicKey,
        campaignId: campaign.id,
        amount,
        memo,
      });
      setPhase('signing');
      const { signedXdr } = await new StellarWallet().signTransaction(unsigned, networkPassphrase);
      setPhase('submitting');
      const res = await submitDonation(signedXdr);
      setResult(res);
      setPhase('done');
      onDonated?.(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Donation failed.');
      setPhase('idle');
    }
  }

  async function fund() {
    if (!publicKey) return;
    setFunding(true);
    setError(null);
    try {
      await fundWithFriendbot(publicKey);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Funding failed.');
    } finally {
      setFunding(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-card">
      <div>
        <h2 className="text-2xl font-extrabold">Make a donation</h2>
        <p className="mt-2 text-sm text-muted">
          Funds go straight to the charity wallet in the same transaction. The contract only records
          your receipt. Testnet only.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Preset amounts">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setAmount(p)}
            aria-pressed={amount === p}
            className={`rounded-full border px-3 py-2.5 text-sm font-semibold transition-colors ${
              amount === p
                ? 'border-ink bg-ink text-white'
                : 'border-border text-text hover:border-text'
            }`}
          >
            {p} {symbol}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Amount ({symbol})</span>
        <input
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-12 rounded-lg border border-border bg-background px-4 font-mono text-base focus:border-accent"
        />
        {showBalance && (
          <span className="text-xs text-muted">
            Available: {formatAmount(String(balance.spendable), 'XLM')} after the minimum reserve
          </span>
        )}
        {overBalance && (
          <span className="text-xs text-negative">
            This amount is more than your available XLM.
          </span>
        )}
      </label>
      <Input
        label="Message (optional, public)"
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        placeholder="Good luck with the project!"
        error={
          memoTooLong
            ? `Too long: ${bytes - MAX_MEMO_BYTES} bytes over the ${MAX_MEMO_BYTES} byte limit.`
            : undefined
        }
        hint={
          memoTooLong
            ? undefined
            : `${MAX_MEMO_BYTES - bytes} bytes left. Emoji and accented letters use more than one.`
        }
      />

      {!publicKey ? (
        <div className="flex flex-col gap-2">
          <Button size="lg" loading={connecting} onClick={() => void connect()} {...preload}>
            Connect a wallet to donate
          </Button>
          <p className="text-center text-xs text-muted">
            Freighter, Albedo (no install needed), xBull, Rabet, Hana or LOBSTR. Use Testnet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            disabled={busy || memoTooLong || !isValidAmount(amount)}
            onClick={openConfirm}
          >
            {PHASE_LABEL[phase]}
          </Button>
          <Button variant="ghost" size="sm" loading={funding} onClick={() => void fund()}>
            Get test XLM for this wallet
          </Button>
        </div>
      )}

      {(error ?? walletError) && (
        <p role="alert" className="text-sm text-negative">
          {error ?? walletError}
        </p>
      )}
      {result && (
        <div role="status" className="rounded-lg bg-positive/10 p-4 text-sm text-accent">
          Thank you! Your donation is on-chain.{' '}
          {result.receiptId !== null && (
            <Link href={`/receipts/${result.receiptId}`} className="underline">
              View receipt #{result.receiptId}
            </Link>
          )}{' '}
          <a
            href={explorerUrl('tx', result.hash)}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Transaction
          </a>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-donation-title"
        onCancel={closeConfirm}
        className="w-full max-w-md rounded-xl border border-border bg-surface p-6 text-text shadow-card backdrop:bg-black/40"
      >
        <h3 id="confirm-donation-title" className="text-xl font-extrabold">
          Confirm your donation
        </h3>
        <dl className="mt-4 grid gap-3 text-sm">
          <div>
            <dt className="font-medium text-muted">Campaign</dt>
            <dd>{campaign.title}</dd>
          </div>
          <div>
            <dt className="font-medium text-muted">Amount</dt>
            <dd className="font-mono">
              {amount} {symbol}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-muted">Message</dt>
            <dd>{memo.trim() === '' ? 'None' : memo}</dd>
          </div>
          <div>
            <dt className="font-medium text-muted">Beneficiary</dt>
            <dd className="break-all font-mono">{campaign.beneficiary}</dd>
          </div>
        </dl>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={closeConfirm}>
            Cancel
          </Button>
          <Button onClick={confirmAndDonate} disabled={!isValidAmount(amount)}>
            Confirm and sign
          </Button>
        </div>
      </dialog>
    </div>
  );
}
