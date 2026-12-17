# RSKK Simulator

**Simulasi Edukasi Rawat Jalan 3D Interaktif** untuk **RSUD Kesehatan Kerja Provinsi Jawa Barat**.

> **Catatan:** Aplikasi ini adalah **Simulasi Edukasi — bukan pendaftaran sungguhan**. Seluruh data, nomor antrean (`SIM-012`), denah ruangan, dan alur merupakan contoh konseptual dan berjalan 100% di sisi frontend tanpa backend atau integrasi SIMRS/BPJS produksi.

---

## Fitur Utama

- **Diorama 3D Isometrik Ringan (Procedural Three.js + TresJS):** Miniatur 1 lantai bergaya *clay-rounded* dengan sudut dinding melengkung, pintu kaca geser otomatis, garis panduan lantai melengkung, serta 12+ area utama (Teras Pintu Masuk, Mesin APM, Loket Pendaftaran, Ruang Tunggu, Ruang Asesmen Awal, Poli Dokter, Laboratorium, Radiologi, Kasir, Instalasi Farmasi, Koridor, dan Pintu Keluar).
- **Pemilihan Alur Bebas (BPJS & Umum):**
  - **BPJS:** Kontrol (APM), Rujukan (APM), APM Perlu Bantuan → Loket, dan BPJS Baru → Loket.
  - **Umum:** Pasien Baru, Pasien Lama, dan simulasi Berkas Belum Lengkap (berhenti pada bantuan petugas loket).
  - **Layanan Opsional:** Laboratorium (pemeriksaan di kursi lab), Radiologi (pemindaian di meja gantry scanner), Kasir, Farmasi, urutan Kasir ↔ Farmasi yang dapat dikonfigurasi, hasil penunjang menyusul, serta informasi layanan di luar scope rawat jalan.
- **Narasi Audio MP3 per Peran & Bubble Multi-Peran:** Suara Bahasa Indonesia tersinkronisasi dengan chat bubble tepat di atas kepala karakter yang berbicara (Pasien, Petugas Loket, Perawat, Dokter, Petugas Lab, Radiografer, Petugas Kasir, dan Apoteker Farmasi).
- **Auto-Jalan 1-per-1 & Kontrol Penuh:** Otomatis memandu langkah demi langkah setelah klik **Mulai Perjalanan 3D**, tetap mendukung **Lanjut / Kembali / Jeda**, bar tahapan bernomor di bawah, orbit/zoom (dengan kunci zoom pengguna di mobile), tombol **Reset View**, **Reduced Motion**, dan **Mode Teks** fallback bila WebGL tidak tersedia.

---

## Tech Stack

- **Frontend:** Vue 3 + TypeScript + Vite
- **3D & Animasi:** Three.js + TresJS (`@tresjs/core`) + GSAP
- **UI:** Tailwind CSS v4 + `lucide-vue-next`
- **Testing:** Vitest

---

## Menjalankan Secara Lokal

Prasyarat: **Node.js ≥ 20** dan **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Jalankan development server
npm run dev

# 3. Jalankan typecheck & unit test
npm run typecheck
npm test

# 4. Build produksi statis (output ke folder dist/)
npm run build
npm run preview
```

---

## Struktur Proyek

```text
public/
  logo-rskk.png             # Logo & favicon RSKK
  audio/                    # File suara MP3 dummy per peran (Bahasa Indonesia)
src/
  App.vue                   # Layout full-bleed, top bar, editorial story card & audio sync
  components/
    HospitalScene.vue       # Wrapper TresCanvas, bubble overlay, Reset View
    SceneStage.vue          # Kamera orthographic, lighting, OrbitControls, zoom lock
    FlowPickerOverlay.vue   # Pilihan alur awal (BPJS/Umum + layanan)
    BottomStageBar.vue      # Bar tahapan bernomor (01–06)
    DialogueBubble.vue      # Chat bubble HTML terproyeksi per peran
    APMOverlay.vue          # Modal simulasi mesin APM dummy
    ClinicalChoiceOverlay.vue # Modal pilihan skenario penunjang & penyelesaian
    TextFallbackView.vue    # Mode panduan teks aksesibel (fallback WebGL)
  composables/
    useJourney.ts           # State skenario, branching, autoplay, & navigasi
    useSceneMotion.ts       # Single active GSAP timeline, jalur kurva, gestur, Lab & Radiologi
    useNarration.ts         # Pemutar audio MP3 per peran & bel lembut Web Audio API
  data/
    layout.ts               # Koordinat 13 anchor, rute koridor, & preset kamera
    journeys.ts             # Definisi skenario BPJS/Umum & builder langkah dinamis
  three/
    materials.ts            # Palet RSKK, material bersama, & tekstur layar/signage
    character.ts            # Factory karakter humanoid clay-rounded (pasien & 7 peran petugas)
    props.ts                # Properti 3D prosedural (APM, loket, scanner, kursi lab, dinding rounded, pita lantai)
    rooms.ts                # Perakitan diorama rumah sakit & pintu geser otomatis
  tests/
    journey.spec.ts         # Unit test alur, branching, koridor, & regresi
```

---

## Shortcut Keyboard

| Tombol | Fungsi |
|---|---|
| `→` | Langkah berikutnya |
| `←` | Langkah sebelumnya |
| `M` | Aktifkan / matikan audio |
| `R` | Reset simulasi |
