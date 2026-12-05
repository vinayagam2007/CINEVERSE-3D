import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const OUT = "public/icons";
await mkdir(OUT, { recursive: true });

const glyph = `
  <g transform="translate(256 266) scale(0.92) translate(-256 -256)">
    <rect x="132" y="228" width="248" height="148" rx="24" fill="#08080f"/>
    <g transform="rotate(-7 256 196)">
      <rect x="132" y="164" width="248" height="64" rx="18" fill="#08080f"/>
      <path d="M164 164h38l-24 64h-38z" fill="#f8c45a"/>
      <path d="M234 164h38l-24 64h-38z" fill="#f8c45a"/>
      <path d="M304 164h38l-24 64h-38z" fill="#f8c45a"/>
    </g>
    <path d="M228 278l58 27-58 27z" fill="#f8c45a"/>
  </g>
`;

function icon(body, { maskable = false } = {}) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffd36a"/>
        <stop offset="0.45" stop-color="#f6b73c"/>
        <stop offset="1" stop-color="#ff5a3c"/>
      </linearGradient>
    </defs>
    ${
      maskable
        ? `<rect width="512" height="512" fill="url(#g)"/>`
        : `<rect width="512" height="512" rx="116" fill="#07070d"/>
           <rect x="26" y="26" width="460" height="460" rx="98" fill="url(#g)"/>`
    }
    ${body}
  </svg>`;
}

const rounded = icon(glyph);
const maskable = icon(glyph, { maskable: true });

await sharp(Buffer.from(rounded)).resize(192, 192).png().toFile(`${OUT}/icon-192.png`);
await sharp(Buffer.from(rounded)).resize(512, 512).png().toFile(`${OUT}/icon-512.png`);
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile(`${OUT}/maskable-512.png`);
await sharp(Buffer.from(rounded)).resize(180, 180).png().toFile(`${OUT}/apple-touch-icon.png`);

// Browsers still probe /favicon.ico, so provide a real PNG-backed ICO.
const png = await sharp(Buffer.from(rounded)).resize(256, 256).png().toBuffer();
const header = Buffer.from([0, 0, 1, 0, 1, 0]);
const entry = Buffer.alloc(16);
entry.writeUInt8(0, 0); // width: 0 means 256px
entry.writeUInt8(0, 1); // height: 0 means 256px
entry.writeUInt8(0, 2); // colour count
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // colour planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png.length, 8); // image size
entry.writeUInt32LE(22, 12); // image offset
await writeFile(
  "app/favicon.ico",
  Buffer.concat([header, entry, png]),
);

console.log("icons written to", OUT, "and app/favicon.ico");
