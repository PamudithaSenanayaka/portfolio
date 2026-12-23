import crypto from "node:crypto";

function base64UrlEncode(input) {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function getRequestOrigin(req) {
  const configured = process.env.PUBLIC_SITE_URL || process.env.VITE_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return host ? `${proto}://${host}` : "";
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID;
  const serviceEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_WALLET_PRIVATE_KEY;
  const classSuffix = process.env.GOOGLE_WALLET_CLASS_SUFFIX || "digital_business_card_v1";

  const missing = [];
  if (!issuerId) missing.push("GOOGLE_WALLET_ISSUER_ID");
  if (!serviceEmail) missing.push("GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL");
  if (!rawPrivateKey) missing.push("GOOGLE_WALLET_PRIVATE_KEY");

  if (missing.length > 0) {
    return res.status(503).json({
      error: "GOOGLE_WALLET_NOT_CONFIGURED",
      missing,
      message:
        "Google Wallet issuer credentials are not configured yet. Add GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL, and GOOGLE_WALLET_PRIVATE_KEY in your deployment environment variables.",
    });
  }

  try {
    const origin = getRequestOrigin(req);
    const cardUrl = origin ? `${origin}/?card=1` : "https://wa.me/94726442538";
    const avatarUrl = origin ? `${origin}/card-avatar.jpg` : undefined;
    const logoUrl = origin ? `${origin}/wallet-logo.png` : undefined;

    const classId = `${issuerId}.${classSuffix}`;
    const objectId = `${issuerId}.pamuditha_senanayaka_card`;

    const genericObject = {
      id: objectId,
      classId,
      genericType: "GENERIC_TYPE_UNSPECIFIED",
      hexBackgroundColor: "#09090b",
      cardTitle: {
        defaultValue: { language: "en-US", value: "Mr.SIGMA · Digital Card" },
      },
      header: {
        defaultValue: { language: "en-US", value: "Pamuditha Senanayaka" },
      },
      subheader: {
        defaultValue: {
          language: "en-US",
          value: "Full Stack Developer & Digital Solutions Architect",
        },
      },
      ...(logoUrl
        ? {
            logo: {
              sourceUri: { uri: logoUrl },
              contentDescription: {
                defaultValue: { language: "en-US", value: "Pamuditha Logo" },
              },
            },
          }
        : {}),
      ...(avatarUrl
        ? {
            heroImage: {
              sourceUri: { uri: avatarUrl },
              contentDescription: {
                defaultValue: { language: "en-US", value: "Pamuditha Senanayaka" },
              },
            },
          }
        : {}),
      textModulesData: [
        { id: "phone_uk", header: "UK Mobile", body: "+44 794 7830390" },
        { id: "phone_lk", header: "LK Mobile", body: "+94 72 644 2538" },
        { id: "email", header: "Email", body: "pamudithasenanayaka@gmail.com" },
        {
          id: "tagline",
          header: "Tagline",
          body: "From APIs to events, fueled by passion and horsepower.",
        },
      ],
      linksModuleData: {
        uris: [
          {
            uri: cardUrl,
            description: "Open Digital Card",
            id: "digital_card",
          },
          {
            uri: "https://www.linkedin.com/in/pamudithagss/",
            description: "LinkedIn",
            id: "linkedin",
          },
          {
            uri: "https://github.com/PamudithaGa",
            description: "GitHub",
            id: "github",
          },
        ],
      },
      barcode: {
        type: "QR_CODE",
        value: cardUrl,
        alternateText: "Scan to open Digital Card",
      },
    };

    const header = { alg: "RS256", typ: "JWT" };
    const claims = {
      iss: serviceEmail,
      aud: "google",
      typ: "savetowallet",
      iat: Math.floor(Date.now() / 1000),
      ...(origin ? { origins: [origin] } : {}),
      payload: {
        genericObjects: [genericObject],
      },
    };

    const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
      JSON.stringify(claims),
    )}`;
    const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(signingInput);
    signer.end();
    const signature = base64UrlEncode(signer.sign(privateKey));
    const token = `${signingInput}.${signature}`;
    const saveUrl = `https://pay.google.com/gp/v/save/${token}`;

    if (req.query?.redirect === "1") {
      res.writeHead(302, { Location: saveUrl });
      return res.end();
    }

    return res.status(200).json({ saveUrl });
  } catch (error) {
    console.error("Google Wallet signing error:", error);
    return res.status(500).json({
      error: "GOOGLE_WALLET_SIGN_FAILED",
      message: "Failed to sign Google Wallet pass JWT.",
    });
  }
}
