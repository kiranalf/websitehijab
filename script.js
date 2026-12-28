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

const swatch = (value, nama, background, attr = "") => `
  <label class="swatch" title="${nama}" ${attr}>
    <input type="radio" name="warna" value="${value}">
    <span style="background:${background}"></span>
    <span class="sr-only">${nama}</span>
  </label>`;

$("swatches").innerHTML =
  swatch("", "Sesuai desain", "conic-gradient(#c9938f, #e8dcc8, #9caf94, #b4a3c4, #c9938f)", "data-sesuai") +
  Object.entries(WARNA).map(([nama, hex]) => swatch(nama, nama, hex)).join("");

// Ganti desain acuan = warna dan motif kembali ke bawaan
function pilihDesain(index) {
  $("desain").value = index;
  const adaAcuan = Boolean(desainDipilih());
  document.querySelectorAll("[data-sesuai]").forEach((el) => (el.hidden = el.disabled = !adaAcuan));
  // form.warna.value = "" tidak mencentang apa pun, jadi centang langsung
  form.querySelector(`[name="warna"][value="${adaAcuan ? "" : Object.keys(WARNA)[0]}"]`).checked = true;
  $("motif").value = adaAcuan ? "" : "polos";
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
  const diubah = Boolean(d && (warna || motif));
  const ilustrasi = () => art({ warna: warna || Object.keys(WARNA)[0], motif: motif || "polos", inisial });

  $("warnaNama").textContent = warna || "Sesuai desain";
  $("previewArt").innerHTML = d ? gambar(d) : ilustrasi();
  $("previewUbah").hidden = !diubah;
  $("previewUbahArt").innerHTML = diubah ? ilustrasi() : "";
  $("previewText").textContent = [
    d?.nama,
    warna,
    motif && `motif ${motif}`,
    $("bahan").value,
    d && inisial && `inisial ${inisial}`,
  ].filter(Boolean).join(" · ");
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
    `Warna dasar: ${f.get("warna") || "Sesuai desain"}`,
    `Motif: ${f.get("motif") || "Sesuai desain"}`,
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
pilihDesain("");
