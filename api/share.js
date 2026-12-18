const SUPABASE_URL = "https://jsmigezufutnhqaqmxvr.supabase.co";
const SUPABASE_KEY = "sb_publishable_hTKn_3qMs_Qji3dmyyFOkw_en0NMQM_";

const DEFAULT_IMG = "https://cdn.nekohime.site/file/mgp8gort.jpg";
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KIND = { apk: "Aplikasi APK", audio: "Audio", video: "Video", image: "Gambar", doc: "Dokumen", zip: "Arsip", other: "File" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtSize = (b) => (b < 1048576 ? (b / 1024).toFixed(1) + " KB" : b < 1073741824 ? (b / 1048576).toFixed(1) + " MB" : (b / 1073741824).toFixed(2) + " GB");

module.exports = async (req, res) => {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const base = "https://" + host;
  const html = await (await fetch(base + "/index.html")).text();
  let out = html;

  try {
    const raw = String(req.query.f || "");
    const m = raw.match(UUID);
    const col = m ? "id" : "slug";
    const val = m ? m[0] : raw.toLowerCase();
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/files?select=name,size,cat,icon_url&${col}=eq.${encodeURIComponent(val)}&limit=1`,
      { headers: { apikey: SUPABASE_KEY } }
    );
    const f = (await r.json())[0];

    if (f) {
      const title = esc(f.name);
      const desc = esc(`${KIND[f.cat] || KIND.other} - ${fmtSize(f.size)}. Klik link untuk mengunduh.`);
      const img = f.icon_url || DEFAULT_IMG;
      const size = f.icon_url ? "" : '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">';
      const tags = `<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${esc(img)}">${size}
<meta property="og:url" content="${esc(base + "/?f=" + encodeURIComponent(raw))}">
<meta name="twitter:card" content="${f.icon_url ? "summary" : "summary_large_image"}">`;

      out = html
        .replace(/<meta property="og:(title|description|image|image:width|image:height)"[^>]*>\s*/g, "")
        .replace(/<meta name="twitter:card"[^>]*>\s*/g, "")
        .replace(/<title>[^<]*<\/title>/, `<title>${title} - Lempar.in</title>`)
        .replace("</head>", tags + "\n</head>");
    }
  } catch (e) {}

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(200).send(out);
};
