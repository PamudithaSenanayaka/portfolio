import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import forge from "node-forge";
import JSZip from "jszip";

function getRequestOrigin(req) {
  const configured = process.env.PUBLIC_SITE_URL || process.env.VITE_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return host ? `${proto}://${host}` : "";
}

function parseCertificateAndKey() {
  const p12Base64 = process.env.APPLE_PASS_CERT_P12_BASE64;
  const p12Password = process.env.APPLE_PASS_CERT_PASSWORD || "";
  const certPem = process.env.APPLE_PASS_CERT_PEM;
  const keyPem = process.env.APPLE_PASS_KEY_PEM;

  if (p12Base64) {
    const p12Der = forge.util.decode64(p12Base64.trim());
    const p12Asn1 = forge.asn1.fromDer(p12Der);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, p12Password);

    const certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[
      forge.pki.oids.certBag
    ];
    const keyBags =
      p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[
        forge.pki.oids.pkcs8ShroudedKeyBag
      ] || p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag];

    const passCert = certBags?.[0]?.cert;
    const passKey = keyBags?.[0]?.key;
    if (!passCert || !passKey) {
      throw new Error("Could not extract certificate/key from APPLE_PASS_CERT_P12_BASE64");
    }
    return { passCert, passKey };
  }

  if (certPem && keyPem) {
    const normalizedCert = certPem.replace(/\\n/g, "\n");
    const normalizedKey = keyPem.replace(/\\n/g, "\n");
    return {
      passCert: forge.pki.certificateFromPem(normalizedCert),
      passKey: forge.pki.privateKeyFromPem(normalizedKey),
    };
  }

  return null;
}

function parseWwdrCertificate() {
  const raw = process.env.APPLE_WWDR_CERT_PEM;
  if (!raw) return null;
  const normalized = raw.replace(/\\n/g, "\n").trim();
  if (normalized.includes("BEGIN CERTIFICATE")) {
    return forge.pki.certificateFromPem(normalized);
  }
  const der = forge.util.decode64(normalized);
  return forge.pki.certificateFromAsn1(forge.asn1.fromDer(der));
}

function readPublicAsset(fileName) {
  const fullPath = path.join(process.cwd(), "public", fileName);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const passTypeIdentifier = process.env.APPLE_PASS_TYPE_ID;
  const teamIdentifier = process.env.APPLE_TEAM_ID;
  const hasCert =
    Boolean(process.env.APPLE_PASS_CERT_P12_BASE64) ||
    Boolean(process.env.APPLE_PASS_CERT_PEM && process.env.APPLE_PASS_KEY_PEM);
  const hasWwdr = Boolean(process.env.APPLE_WWDR_CERT_PEM);

  const missing = [];
  if (!passTypeIdentifier) missing.push("APPLE_PASS_TYPE_ID");
  if (!teamIdentifier) missing.push("APPLE_TEAM_ID");
  if (!hasCert) {
    missing.push("APPLE_PASS_CERT_P12_BASE64 (or APPLE_PASS_CERT_PEM + APPLE_PASS_KEY_PEM)");
  }
  if (!hasWwdr) missing.push("APPLE_WWDR_CERT_PEM");

  if (missing.length > 0) {
    return res.status(503).json({
      error: "APPLE_WALLET_NOT_CONFIGURED",
      missing,
      message:
        "Apple Wallet Pass Type ID certificate is not configured yet. Add APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_WWDR_CERT_PEM, and your Pass signing certificate in your deployment environment variables.",
    });
  }

  try {
    const creds = parseCertificateAndKey();
    const wwdrCert = parseWwdrCertificate();
    if (!creds || !wwdrCert) {
      return res.status(500).json({ error: "Invalid Apple Wallet certificates" });
    }

    const origin = getRequestOrigin(req);
    const cardUrl = origin ? `${origin}/?card=1` : "https://wa.me/94726442538";

    const passData = {
      formatVersion: 1,
      passTypeIdentifier,
      serialNumber: "pamuditha-senanayaka-card-01",
      teamIdentifier,
      organizationName: "Mr.SIGMA Group of Companies",
      description: "Pamuditha Senanayaka Digital Business Card",
      backgroundColor: "rgb(9, 9, 11)",
      foregroundColor: "rgb(255, 255, 255)",
      labelColor: "rgb(245, 203, 92)",
      logoText: "PAMUDITHA SENANAYAKA",
      generic: {
        primaryFields: [
          {
            key: "name",
            label: "FULL STACK DEVELOPER",
            value: "Pamuditha Senanayaka",
          },
        ],
        secondaryFields: [
          {
            key: "role",
            label: "ROLE",
            value: "Digital Solutions Architect",
          },
          {
            key: "org",
            label: "GROUP",
            value: "Mr.SIGMA",
          },
        ],
        auxiliaryFields: [
          {
            key: "uk",
            label: "UK MOBILE",
            value: "+44 794 7830390",
          },
          {
            key: "lk",
            label: "LK MOBILE",
            value: "+94 72 644 2538",
          },
        ],
        backFields: [
          {
            key: "email",
            label: "EMAIL",
            value: "pamudithasenanayaka@gmail.com",
          },
          {
            key: "tagline",
            label: "TAGLINE",
            value: "From APIs to events, fueled by passion and horsepower.",
          },
          {
            key: "card",
            label: "DIGITAL CARD",
            value: cardUrl,
          },
          {
            key: "linkedin",
            label: "LINKEDIN",
            value: "https://www.linkedin.com/in/pamudithagss/",
          },
          {
            key: "github",
            label: "GITHUB",
            value: "https://github.com/PamudithaGa",
          },
        ],
      },
      barcodes: [
        {
          message: cardUrl,
          format: "PKBarcodeFormatQR",
          messageEncoding: "iso-8859-1",
          altText: "Scan to open Digital Card",
        },
      ],
    };

    const files = {
      "pass.json": Buffer.from(JSON.stringify(passData, null, 2), "utf8"),
    };

    const assetMap = [
      ["icon.png", "wallet-icon.png"],
      ["icon@2x.png", "wallet-icon@2x.png"],
      ["logo.png", "wallet-logo.png"],
      ["thumbnail.png", "wallet-thumbnail.png"],
      ["thumbnail@2x.png", "wallet-thumbnail@2x.png"],
    ];

    for (const [passName, publicName] of assetMap) {
      const buf = readPublicAsset(publicName);
      if (buf) files[passName] = buf;
    }

    const manifest = {};
    for (const [name, buf] of Object.entries(files)) {
      manifest[name] = crypto.createHash("sha1").update(buf).digest("hex");
    }
    const manifestBuffer = Buffer.from(JSON.stringify(manifest, null, 2), "utf8");
    files["manifest.json"] = manifestBuffer;

    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer(manifestBuffer.toString("binary"));
    p7.addCertificate(wwdrCert);
    p7.addCertificate(creds.passCert);
    p7.addSigner({
      key: creds.passKey,
      certificate: creds.passCert,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
        { type: forge.pki.oids.messageDigest },
        { type: forge.pki.oids.signingTime, value: new Date() },
      ],
    });
    p7.sign({ detached: true });
    const signatureDer = Buffer.from(
      forge.asn1.toDer(p7.toAsn1()).getBytes(),
      "binary",
    );
    files["signature"] = signatureDer;

    const zip = new JSZip();
    for (const [name, buf] of Object.entries(files)) {
      zip.file(name, buf);
    }
    const pkpassBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
    });

    res.setHeader("Content-Type", "application/vnd.apple.pkpass");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Pamuditha-Senanayaka.pkpass"',
    );
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(pkpassBuffer);
  } catch (error) {
    console.error("Apple Wallet signing error:", error);
    return res.status(500).json({
      error: "APPLE_WALLET_SIGN_FAILED",
      message: "Failed to build and sign Apple Wallet .pkpass file.",
    });
  }
}
