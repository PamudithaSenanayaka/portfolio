import React, { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Check,
  Download,
  Image as ImageIcon,
  Mail,
  Phone,
  Share2,
  UserPlus,
  Wallet,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { CONTACT_CARD, getCardShareUrl } from "../data/contactCard";
import { downloadCardAsPng, downloadVCard } from "../utils/cardExport";

interface DigitalCardPageProps {
  onBack: () => void;
}

const DigitalCardPage: React.FC<DigitalCardPageProps> = ({ onBack }) => {
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const cardUrl = getCardShareUrl();

  const handleSaveContact = async () => {
    setBusyAction("vcf");
    setFeedback(null);
    try {
      await downloadVCard();
      setFeedback({
        type: "success",
        text: "Contact file (.vcf) downloaded — open it to save directly to your phone contacts.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Could not generate the contact file. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadImage = async () => {
    setBusyAction("png");
    setFeedback(null);
    try {
      const svgEl = qrContainerRef.current?.querySelector("svg") ?? null;
      await downloadCardAsPng(svgEl);
      setFeedback({
        type: "success",
        text: "Digital card image (PNG) downloaded.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Could not export card image. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAppleWallet = async () => {
    setBusyAction("apple");
    setFeedback(null);
    try {
      const res = await fetch("/api/wallet/apple");
      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("pkpass")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Pamuditha-Senanayaka.pkpass";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        setFeedback({
          type: "success",
          text: "Apple Wallet pass (.pkpass) ready.",
        });
        return;
      }

      if (contentType.includes("application/json")) {
        const data = await res.json();
        setFeedback({
          type: "info",
          text:
            data.message ||
            "Apple Wallet serverless endpoint is ready, waiting for Apple Pass Type ID certificates in env.",
        });
      } else {
        setFeedback({
          type: "info",
          text: "Apple Wallet requires the serverless API (/api/wallet/apple) deployed with your Apple Pass Type ID certificate.",
        });
      }
    } catch {
      setFeedback({
        type: "info",
        text: "Apple Wallet endpoint is unavailable in static preview; deploy on Vercel with APPLE_PASS_TYPE_ID credentials.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleGoogleWallet = async () => {
    setBusyAction("google");
    setFeedback(null);
    try {
      const res = await fetch("/api/wallet/google");
      const contentType = res.headers.get("content-type") || "";
      if (res.ok && contentType.includes("application/json")) {
        const data = await res.json();
        if (data.saveUrl) {
          window.open(data.saveUrl, "_blank", "noopener,noreferrer");
          setFeedback({
            type: "success",
            text: "Opening Google Wallet pass...",
          });
          return;
        }
      }

      if (contentType.includes("application/json")) {
        const data = await res.json();
        setFeedback({
          type: "info",
          text:
            data.message ||
            "Google Wallet serverless endpoint is ready, waiting for Google Issuer credentials in env.",
        });
      } else {
        setFeedback({
          type: "info",
          text: "Google Wallet requires the serverless API (/api/wallet/google) deployed with your Google Wallet Issuer credentials.",
        });
      }
    } catch {
      setFeedback({
        type: "info",
        text: "Google Wallet endpoint is unavailable in static preview; deploy on Vercel with GOOGLE_WALLET_ISSUER_ID credentials.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: CONTACT_CARD.fullName,
          text: `${CONTACT_CARD.fullName} — ${CONTACT_CARD.role}`,
          url: cardUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        type: "info",
        text: `Share URL: ${cardUrl}`,
      });
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#09090B] text-white relative overflow-x-hidden flex flex-col items-center justify-center px-4 py-8 sm:py-12 font-roboto">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[520px] bg-indigo-600/20 blur-[140px] rounded-full" />
        <div className="absolute -bottom-32 right-1/4 w-[420px] h-[420px] bg-[#F5CB5C]/10 blur-[140px] rounded-full" />
      </div>

      {/* Top Navigation */}
      <div className="relative z-10 w-full max-w-lg flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} />
          Full Portfolio
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs sm:text-sm text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check size={16} className="text-emerald-400" /> : <Share2 size={16} />}
          {copied ? "Link Copied" : "Share Card"}
        </button>
      </div>

      {/* Main Digital Card */}
      <div className="relative z-10 w-full max-w-lg rounded-[32px] border border-white/15 bg-gradient-to-b from-[#131229]/95 via-[#0c0c16]/95 to-[#09090B]/95 backdrop-blur-xl shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Top Accent Banner */}
        <div className="h-24 bg-gradient-to-r from-[#222052] via-indigo-900/70 to-[#1a1836] relative border-b border-white/10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,203,92,0.22),transparent_60%)]" />
          <div className="absolute top-4 left-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-[#F5CB5C]/30 text-[10px] tracking-[0.25em] uppercase text-[#F5CB5C] font-medium">
              Mr.SIGMA · Digital Card
            </span>
          </div>
        </div>

        {/* Profile Avatar + Identity */}
        <div className="px-6 sm:px-8 pb-8 -mt-14 flex flex-col items-center text-center">
          <div className="p-1 rounded-full bg-gradient-to-tr from-[#F5CB5C] via-indigo-500 to-purple-500 shadow-2xl">
            <img
              src={CONTACT_CARD.avatarUrl}
              alt={CONTACT_CARD.fullName}
              className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-[#09090B]"
            />
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {CONTACT_CARD.fullName}
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-medium text-[#F5CB5C] tracking-wide">
            {CONTACT_CARD.role}
          </p>
          <p className="mt-1 text-xs text-white/50">
            {CONTACT_CARD.organization}
          </p>
          <p className="mt-3 text-xs sm:text-sm text-white/70 italic max-w-sm">
            "{CONTACT_CARD.tagline}"
          </p>

          {/* Primary Actions: Save Contact + Download Card Image */}
          <div className="mt-6 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleSaveContact}
              disabled={busyAction !== null}
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F5CB5C] hover:bg-[#f7d472] text-[#09090B] font-semibold text-sm transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-60 cursor-pointer shadow-lg"
            >
              <UserPlus size={18} />
              {busyAction === "vcf" ? "Saving..." : "Save Contact"}
            </button>

            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={busyAction !== null}
              className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
            >
              <ImageIcon size={18} />
              {busyAction === "png" ? "Exporting..." : "Download Image"}
            </button>
          </div>

          {/* Wallet Actions: Apple Wallet & Google Wallet */}
          <div className="mt-3 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleAppleWallet}
              disabled={busyAction !== null}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-black hover:bg-zinc-900 border border-white/20 text-white font-medium text-xs sm:text-sm transition-all hover:border-white/40 disabled:opacity-60 cursor-pointer"
            >
              <Wallet size={16} className="text-[#F5CB5C]" />
              {busyAction === "apple" ? "Generating..." : "Add to Apple Wallet"}
            </button>

            <button
              type="button"
              onClick={handleGoogleWallet}
              disabled={busyAction !== null}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#18182e] hover:bg-[#222052] border border-indigo-400/30 text-white font-medium text-xs sm:text-sm transition-all hover:border-indigo-400/60 disabled:opacity-60 cursor-pointer"
            >
              <Wallet size={16} className="text-indigo-300" />
              {busyAction === "google" ? "Preparing..." : "Add to Google Wallet"}
            </button>
          </div>

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`mt-4 w-full rounded-2xl px-4 py-3 text-left text-xs leading-relaxed flex items-start gap-2.5 border ${
                feedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                  : feedback.type === "error"
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-200"
                    : "bg-amber-500/10 border-amber-400/30 text-amber-100"
              }`}
            >
              {feedback.type === "success" ? (
                <Download size={15} className="shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Direct Contact Details */}
          <div className="mt-6 w-full space-y-2.5 text-left">
            {CONTACT_CARD.phones.map((phone) => (
              <a
                key={phone.tel}
                href={`tel:${phone.tel}`}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#222052] text-[#F5CB5C] flex items-center justify-center">
                    <Phone size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                      {phone.label}
                    </p>
                    <p className="text-sm font-medium text-white">
                      {phone.value}
                    </p>
                  </div>
                </div>
                <ExternalLink
                  size={15}
                  className="text-white/30 group-hover:text-[#F5CB5C] transition-colors"
                />
              </a>
            ))}

            <a
              href={`mailto:${CONTACT_CARD.email}`}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#222052] text-[#F5CB5C] flex items-center justify-center shrink-0">
                  <Mail size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-white/45">
                    Email
                  </p>
                  <p className="text-sm font-medium text-white truncate">
                    {CONTACT_CARD.email}
                  </p>
                </div>
              </div>
              <ExternalLink
                size={15}
                className="text-white/30 group-hover:text-[#F5CB5C] transition-colors shrink-0 ml-2"
              />
            </a>
          </div>

          {/* Social Links */}
          <div className="mt-5 w-full flex flex-wrap justify-center gap-2">
            {CONTACT_CARD.socials.map((social) => (
              <a
                key={social.key}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-[#F5CB5C] hover:text-[#09090B] border border-white/10 text-xs text-white/80 font-medium transition-colors"
              >
                {social.label}
              </a>
            ))}
          </div>

          {/* Scannable QR Preview (also used by PNG card exporter) */}
          <div className="mt-6 pt-5 border-t border-white/10 w-full flex items-center justify-between gap-4">
            <div className="text-left">
              <p className="text-[10px] uppercase tracking-[0.22em] text-white/40">
                Share via QR
              </p>
              <p className="text-xs text-white/70 mt-1">
                Scan to open this card on any device
              </p>
            </div>
            <div
              ref={qrContainerRef}
              className="bg-white p-2 rounded-xl shadow-inner shrink-0"
            >
              <QRCodeSVG value={cardUrl} size={68} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalCardPage;
