// ==========================================
// FILE: scripts/add-seller-details-and-pdf.mjs
// PURPOSE: Run once: stores more about seller applicants, and puts the event picture and sponsors on PDF tickets.
// ==========================================
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const files = new Map();
const read = (f) => files.get(f) ?? readFileSync(f, "utf8").replace(/\r\n/g, "\n");
// Nothing is written until every edit has found its place.
function swap(file, from, to) {
  const text = read(file);
  if (!text.includes(from)) throw new Error(`Could not find the expected code in ${file}. Nothing was changed.`);
  files.set(file, text.replace(from, () => to));
}

const M = "backend/src/modules/";
const schema = "backend/prisma/schema.prisma";
if (read(schema).includes("  registrationNumber ")) {
  console.log("Already added. Nothing to do.");
  process.exit(0);
}

// ---- seller applicant details ----
swap(schema, "  businessPhone String?\n", "  businessPhone String?\n  country       String?\n  city          String?\n  website       String?\n  registrationNumber String?\n  about         String?\n");
swap(
  M + "sellers/sellers.schema.ts",
  "    .optional(),\n});\n\nexport const sellerOrdersQuerySchema",
  `    .optional(),
  country: z.string().trim().min(2).max(60).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  website: z.string().trim().max(200).url().startsWith("https://").optional(),
  registrationNumber: z.string().trim().max(50).optional(),
  about: z.string().trim().max(1000).optional(),
});

export const sellerOrdersQuerySchema`
);
swap(
  M + "sellers/sellers.service.ts",
  "          businessPhone: input.businessPhone,\n",
  "          businessPhone: input.businessPhone,\n          country: input.country,\n          city: input.city,\n          website: input.website,\n          registrationNumber: input.registrationNumber,\n          about: input.about,\n"
);
const review = M + "sellers/review.routes.ts";
swap(review, "        kraPin: true,\n", "        kraPin: true,\n        country: true,\n        city: true,\n        website: true,\n        registrationNumber: true,\n        about: true,\n");
swap(review, "        kraPin: seller.kraPin,\n", "        kraPin: seller.kraPin,\n        country: seller.country,\n        city: seller.city,\n        website: seller.website,\n        registrationNumber: seller.registrationNumber,\n        about: seller.about,\n");

// ---- PDF tickets ----
const pdf = M + "orders/ticketPdf.ts";
swap(pdf, "  orderReference: string;\n}\n", "  orderReference: string;\n  banner?: Buffer | null;\n  sponsors?: string[];\n}\n");
swap(
  pdf,
  "  // ---- event ----\n  let y = 126;\n",
  `  // ---- event picture ----
  if (ticket.banner) {
    doc.save().rect(0, 92, PAGE.width, 110).clip();
    doc.image(ticket.banner, 0, 92, { cover: [PAGE.width, 110], align: "center", valign: "center" });
    doc.restore();
  }

  // ---- event ----
  let y = ticket.banner ? 222 : 126;
`
);
swap(pdf, "const qrSize = 220;", "const qrSize = ticket.banner ? 170 : 220;");
swap(
  pdf,
  "  // ---- rules ----\n",
  `  if (ticket.sponsors?.length) {
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLOR.goldDark).text(safe(\`Sponsored by \${ticket.sponsors.join(", ")}\`), MARGIN, PAGE.height - 82, {
      width: CONTENT_WIDTH,
      align: "center",
      height: 12,
      ellipsis: true,
    });
  }

  // ---- rules ----
`
);
const service = M + "orders/ticketPdf.service.ts";
swap(
  service,
  "event: { select: { title: true, startsAt: true, endsAt: true, venue: true, city: true } },",
  "event: { select: { title: true, startsAt: true, endsAt: true, venue: true, city: true, bannerUrl: true, sponsors: { select: { name: true }, take: 6 } } },"
);
swap(
  service,
  "function toPdfData(",
  `// Only pictures on our own image host are fetched, so a pasted link can't make the server call anywhere else.
async function loadBanner(url: string | null): Promise<Buffer | null> {
  if (!url?.startsWith("https://res.cloudinary.com/")) return null;
  try {
    const res = await fetch(url.replace("/upload/", "/upload/f_jpg,w_1200/"), { signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!res.ok) return null;
    const data = Buffer.from(await res.arrayBuffer());
    return data[0] === 0xff && data[1] === 0xd8 && data.length <= 2 * 1024 * 1024 ? data : null;
  } catch {
    return null; // the ticket is still valid without its picture
  }
}

// Each event's picture is fetched once, however many tickets are in the PDF.
async function withBanners(tickets: TicketRow[]): Promise<TicketPdfData[]> {
  const cache = new Map<string, Promise<Buffer | null>>();
  return Promise.all(
    tickets.map(async (ticket) => {
      const url = ticket.event.bannerUrl ?? "";
      if (!cache.has(url)) cache.set(url, loadBanner(url));
      return { ...toPdfData(ticket), banner: await cache.get(url), sponsors: ticket.event.sponsors.map((s) => s.name) };
    })
  );
}

function toPdfData(`
);
swap(service, "renderTicketsPdf([toPdfData(ticket)])", "renderTicketsPdf(await withBanners([ticket]))");
swap(service, "renderTicketsPdf(tickets.map(toPdfData))", "renderTicketsPdf(await withBanners(tickets))");

for (const [file, text] of files) writeFileSync(file, text);
const folder = "backend/prisma/migrations/20270101140000_seller_details";
mkdirSync(folder, { recursive: true });
writeFileSync(
  `${folder}/migration.sql`,
  'ALTER TABLE "SellerProfile"\n  ADD COLUMN "country" TEXT,\n  ADD COLUMN "city" TEXT,\n  ADD COLUMN "website" TEXT,\n  ADD COLUMN "registrationNumber" TEXT,\n  ADD COLUMN "about" TEXT;\n'
);
console.log(`Updated ${files.size} files and wrote the migration.`);
// ==========================================
// END OF FILE: scripts/add-seller-details-and-pdf.mjs
// ==========================================