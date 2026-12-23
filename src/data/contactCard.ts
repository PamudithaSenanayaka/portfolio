export interface PhoneEntry {
  label: string;
  value: string;
  tel: string;
  type: "CELL" | "WORK";
}

export interface SocialEntry {
  label: string;
  handle: string;
  url: string;
  key: "linkedin" | "github" | "instagram" | "facebook" | "whatsapp";
}

export const CONTACT_CARD = {
  firstName: "Pamuditha",
  lastName: "Senanayaka",
  fullName: "Pamuditha Senanayaka",
  role: "Full Stack Developer · Digital Solutions Architect",
  organization: "Mr.SIGMA Group of Companies",
  tagline: "From APIs to events, fueled by passion and horsepower.",
  email: "pamudithasenanayaka@gmail.com",
  avatarUrl: "/card-avatar.jpg",
  vcfAvatarUrl: "/card-avatar-vcf.jpg",
  phones: [
    {
      label: "UK Mobile",
      value: "+44 794 7830390",
      tel: "+447947830390",
      type: "CELL",
    },
    {
      label: "LK Mobile / WhatsApp",
      value: "+94 72 644 2538",
      tel: "+94726442538",
      type: "WORK",
    },
  ] satisfies PhoneEntry[],
  socials: [
    {
      label: "WhatsApp",
      handle: "+94 72 644 2538",
      url: "https://wa.me/94726442538",
      key: "whatsapp",
    },
    {
      label: "LinkedIn",
      handle: "pamudithagss",
      url: "https://www.linkedin.com/in/pamudithagss/",
      key: "linkedin",
    },
    {
      label: "GitHub",
      handle: "PamudithaGa",
      url: "https://github.com/PamudithaGa",
      key: "github",
    },
    {
      label: "Instagram",
      handle: "@pamu_senanayaka",
      url: "https://www.instagram.com/pamu_senanayaka/",
      key: "instagram",
    },
    {
      label: "Facebook",
      handle: "pamuditha.gangana",
      url: "https://www.facebook.com/pamuditha.gangana/",
      key: "facebook",
    },
  ] satisfies SocialEntry[],
};

export function getPublicBaseUrl(): string {
  const configured = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "";
}

export function getCardShareUrl(): string {
  const base = getPublicBaseUrl();
  return base ? `${base}/?card=1` : "/?card=1";
}
