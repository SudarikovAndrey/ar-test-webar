import fs from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";

const args = process.argv.slice(2);
const urlFlagIndex = args.findIndex((arg) => arg === "--url");
const inlineUrl = args.find((arg) => arg.startsWith("--url="))?.slice("--url=".length);
const launchUrl = inlineUrl || (urlFlagIndex >= 0 ? args[urlFlagIndex + 1] : undefined);

if (!launchUrl) {
  console.error("Usage: npm run qr -- --url https://your-public-url/");
  process.exit(1);
}

const root = process.cwd();
const assetsDir = path.join(root, "public", "assets");
await fs.mkdir(assetsDir, { recursive: true });

const svg = await QRCode.toString(launchUrl, {
  type: "svg",
  errorCorrectionLevel: "M",
  margin: 2,
  color: {
    dark: "#071017",
    light: "#ffffff",
  },
});

await fs.writeFile(path.join(assetsDir, "launch-qr.svg"), svg);
await fs.writeFile(path.join(assetsDir, "launch-url.txt"), `${launchUrl}\n`);

console.log(`QR updated for ${launchUrl}`);
