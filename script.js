const $ = (id) => document.getElementById(id);
const form = $("form");
const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const escapeXml = (s) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Ilustrasi kerudung segi empat: warna + motif + inisial
let artId = 0;
function art({ warna, motif, inisial = "" }) {
  const id = "p" + artId++;
  const base = WARNA[warna];
  const gelap = ["Navy", "Hitam", "Mocha", "Terracotta"].includes(warna);
  const ink = gelap ? "#f6efe4" : "#6d4c41";

  const patterns = {
    polos: "",
    titik: `<circle cx="10" cy="10" r="3" fill="${ink}"/><circle cx="30" cy="30" r="3" fill="${ink}"/>`,
    garis: `<path d="M0 10H40M0 16H40" stroke="${ink}" stroke-width="2" fill="none"/>`,
    ombak: `<path d="M0 20q10-12 20 0t20 0" stroke="${ink}" stroke-width="2" fill="none"/>`,
    bunga: `<g transform="translate(20 20)" fill="${ink}">${[0, 72, 144, 216, 288]
      .map((r) => `<ellipse cy="-7" rx="3.5" ry="6" transform="rotate(${r})"/>`)
      .join("")}<circle r="3" fill="${base}"/></g>`,
  };

  return `<svg viewBox="0 0 300 300" role="img" aria-label="Kerudung ${warna} motif ${motif}">
    <defs>
      <pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse">${patterns[motif]}</pattern>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".25"/>
        <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".18"/>
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="${base}"/>
    <rect width="300" height="300" fill="url(#${id})" opacity=".55"/>
    <rect x="16" y="16" width="268" height="268" fill="none" stroke="${ink}" stroke-width="1.5" opacity=".6"/>
    <path d="M300 0V300H0Z" fill="#000" opacity=".06"/>
    <rect width="300" height="300" fill="url(#${id}s)"/>
    ${inisial ? `<text x="252" y="262" text-anchor="end" font-family="Cormorant Garamond, serif" font-style="italic" font-size="44" fill="${ink}">${escapeXml(inisial)}</text>` : ""}
  </svg>`;
}

const gambar = (d) => `<img src="${d.foto}" alt="Desain ${d.nama}" loading="lazy">`;

// ===== Galeri =====
function renderGrid(kategori = "Semua") {
  $("grid").innerHTML = DESAIN.map((d, i) => ({ d, i }))
    .filter(({ d }) => kategori === "Semua" || d.kategori === kategori)
    .map(({ d, i }) => `
      <article class="card">
        <div class="thumb">${gambar(d)}</div>
        <div class="card-body">
          <div><h3>${d.nama}</h3><p>${d.kategori}</p></div>
          <button type="button" data-pick="${i}">Pesan ini</button>
        </div>
      </article>`)
    .join("");
}

const kategori = ["Semua", ...new Set(DESAIN.map((d) => d.kategori))];
$("filters").innerHTML = kategori
  .map((k, i) => `<button type="button" aria-pressed="${i === 0}">${k}</button>`)
  .join("");

$("filters").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  [...$("filters").children].forEach((b) => b.setAttribute("aria-pressed", b === btn));
  renderGrid(btn.textContent);
});

$("grid").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-pick]");
  if (!btn) return;
  pilihDesain(btn.dataset.pick);
  $("pesan").scrollIntoView({ behavior: "smooth" });
});

// ===== Form =====
$("desain").innerHTML =
  `<option value="">Rancang sendiri</option>` +
  DESAIN.map((d, i) => `<option value="${i}">${d.nama}</option>`).join("");

$("bahan").innerHTML = Object.entries(BAHAN)
  .map(([nama, harga]) => `<option value="${nama}">${nama} · ${rupiah(harga)}</option>`)
  .join("");

$("swatches").innerHTML = Object.entries(WARNA)
  .map(([nama, hex], i) => `
    <label class="swatch" title="${nama}">
      <input type="radio" name="warna" value="${nama}" ${i === 0 ? "checked" : ""}>
      <span style="background:${hex}"></span>
      <span class="sr-only">${nama}</span>
    </label>`)
  .join("");

function pilihDesain(index) {
  $("desain").value = index;
  update();
}

const desainDipilih = () => DESAIN[$("desain").value];

const jumlah = () => Math.max(1, parseInt($("jumlah").value, 10) || 1);
const total = () => BAHAN[$("bahan").value] * jumlah();

function update() {
  const d = desainDipilih();
  const warna = form.warna.value;
  const motif = $("motif").value;
  const inisial = $("inisial").value.trim().toUpperCase();
  // Desain dari galeri sudah punya warna dan motif sendiri
  $("custom").hidden = $("custom").disabled = Boolean(d);
  $("previewArt").innerHTML = d ? gambar(d) : art({ warna, motif, inisial });
  $("previewText").textContent = [d ? d.nama : `${warna} · motif ${motif}`, $("bahan").value, d && inisial && `inisial ${inisial}`]
    .filter(Boolean)
    .join(" · ");
  $("total").textContent = rupiah(total());
}

$("desain").addEventListener("change", (e) => pilihDesain(e.target.value));
form.addEventListener("input", (e) => {
  if (e.target.id !== "desain") update();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const acuan = desainDipilih()?.nama || "Rancang sendiri";
  const pesan = [
    "Halo Sehelai, saya mau pesan kerudung custom.",
    "",
    `Desain acuan: ${acuan}`,
    `Bahan: ${f.get("bahan")}`,
    `Ukuran: ${f.get("ukuran")}`,
    ...(desainDipilih() ? [] : [`Warna: ${f.get("warna")}`, `Motif: ${f.get("motif")}`]),
    `Inisial: ${f.get("inisial").trim().toUpperCase() || "-"}`,
    `Catatan: ${f.get("catatan").trim() || "-"}`,
    `Jumlah: ${jumlah()}`,
    `Perkiraan harga: ${rupiah(total())}`,
    "",
    `Nama: ${f.get("nama")}`,
    `Alamat: ${f.get("alamat")}`,
  ].join("\n");

  if (WHATSAPP) {
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pesan)}`, "_blank", "noopener");
  }
  $("resultInfo").textContent = WHATSAPP
    ? "Kalau WhatsApp tidak terbuka, salin pesan ini dan kirim manual."
    : "Nomor WhatsApp toko belum diatur. Salin pesan ini dan kirim manual.";
  $("resultText").value = pesan;
  $("result").hidden = false;
});

$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("resultText").value);
    $("copy").textContent = "Tersalin ✓";
  } catch {
    $("resultText").select();
    $("copy").textContent = "Tekan Ctrl/Cmd + C";
  }
});

$("heroArt").innerHTML = ["Taman Liar", "Pampas Hangat"]
  .map((nama) => gambar(DESAIN.find((d) => d.nama === nama)))
  .join("");

renderGrid();
update();
