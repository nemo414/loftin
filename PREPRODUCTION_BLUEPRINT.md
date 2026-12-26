# PREPRODUCTION_BLUEPRINT.md — Loftin

> **Status Dokumen:** Blueprint Resmi Menuju Pre-Produksi (Closed Beta & Steam-Ready)  
> **Baseline Codebase:** Branch `main` @ `b42ac0f`  
> **Live Deployment:** `https://loftin-ten.vercel.app`  
> **Repository:** `https://github.com/nemo414/loftin`  
> **Dokumen Terkait:** [PRD.md](./PRD.md) · [DESIGN.md](./DESIGN.md) · [DATA_CONTRACT.md](./DATA_CONTRACT.md) · [3D_ASSET_SPEC.md](./3D_ASSET_SPEC.md) · [PROGRESS.md](./PROGRESS.md)

---

## 0. Audit Posisi Saat Ini (Alpha Prototype → Gap Pre-Produksi)

| Area | Status Sekarang (Alpha) | Gap Kritis Menuju Pre-Produksi |
| :--- | :--- | :--- |
| **Auth & Security** | [useAuthStore.ts](./src/store/useAuthStore.ts) menyimpan password *plaintext* di `localStorage` + `admin123` (*unlimited coins*) ikut ter-bundle di produksi; [App.tsx](./src/App.tsx) memblokir user baru sebelum login. | Hapus *hardcoded admin* dari production bundle; izinkan **Guest Mode langsung masuk**; migrasikan auth + cloud save ke backend (Supabase Auth + RLS) & pisahkan data per `userId`. |
| **Ekonomi & Room Mode** | [useUserStore.ts](./src/store/useUserStore.ts) default di `roomPreset: 'showcase'` (dekorasi penuh & Mochi gratis); `placedItems` masih 1 list global untuk semua kamar di [useRoomStore.ts](./src/store/useRoomStore.ts). | Default user baru ke **Starter Mode** (kamar rapi tapi sederhana, 50 koin awal); simpan `placedItemsByRoom` per kamar agar tata letak Room 1 & Room 2 tidak saling tabrakan; masukkan tema kamar/karakter/dekorasi showcase ke progresi Shop. |
| **3D Lighting & Assets** | [Scene.tsx](./src/components/canvas/Scene.tsx) masih menyalakan 4 `pointLight` Room 1 saat berada di Room 2 (`nyc_apartment`); baru 3/18 item Shop berupa Blender `.glb` + belum ada WebGL context-lost recovery. | Jadikan lighting 100% **per-room config**; upgrade sisa item utama ke Blender Draco `.glb` + baked AO; tambah fallback & pemulihan `webglcontextlost`. |
| **Audio & Retensi** | Procedural ambient noise (Rain/Brown/White/Snow/Petals) via Web Audio API. | Tambah **Lofi Focus Radio / Generative Cozy Chords**, notifikasi selesai sesi (*Web Notifications API*), streak harian, *Study Arc milestones*, & onboarding 30 detik. |
| **Infra, PWA & QA** | Deploy manual lewat Vercel CLI; belum ada CI/CD, PWA offline cache, analytics, atau error tracking. | GitHub Actions CI + branch `staging`/`main`, PWA caching untuk `.glb` & `/draco/`, Sentry + privacy-friendly analytics, serta QA Matrix lintas browser & split-screen. |

---

## 1. Arsitektur Target Pre-Produksi

```mermaid
flowchart LR
  subgraph Client["Loftin Client SPA (Vite 8 + React 19 + R3F)"]
    UI["Cozy HUD + Onboarding + Beta Feedback"]
    Scene3D["3D Engine (Adaptive FPS + Per-Room Lighting + WebGL Recovery)"]
    Stores["Zustand Stores (Scoped per User/Guest)"]
    Sync["Offline Sync Queue (src/services/storage.ts)"]
    SW["Service Worker / PWA Cache (.glb & /draco)"]
  end

  subgraph Edge["Edge & Asset Delivery"]
    Vercel["Vercel / Cloudflare Pages (Staging & Pre-Prod)"]
    CDN["Static CDN (.glb Draco + Textures)"]
  end

  subgraph Backend["Backend (Supabase - Free Tier)"]
    Auth["Supabase Auth (Email + Google + Anonymous/Guest Upgrade)"]
    DB["PostgreSQL + RLS (profiles, room_layouts, sessions, tasks, inventory)"]
    RPC["Server RPC (complete_study_session, buy_item, item_of_month)"]
  end

  subgraph Quality["CI/CD & Observability"]
    GHA["GitHub Actions (tsc, vitest, build, bundle budget)"]
    Mon["Sentry (WebGL/JS Errors) + Plausible/Vercel Analytics"]
  end

  UI --> Stores
  Scene3D --> Stores
  Stores --> Sync
  Sync <-->|"Online Sync + Retry"| DB
  Sync <-->|"Validated Economy"| RPC
  Auth --> Sync
  SW <--> CDN
  GHA --> Vercel
  Client --> Mon
```

---

## 2. Adaptasi Unsur Viral *Warung Life Simulator* (NeoPaw Studio) untuk Loftin

*Warung Life Simulator* (NeoPaw Studio) menjadi viral karena berhasil menggabungkan simulasi kasual dengan **jiwa (*soul*) yang dekat dengan keseharian**: kisah emosional perjuangan Pak Misran membiayai kuliah anaknya (Agus) di kampung Cianjur, progresi nyata **10 level warung** (dari warung bambu sederhana menjadi minimarket modern), mekanik **belanja stok via HP & menunggu kurir**, kehangatan **lokalitas budaya Indonesia**, maskot kucing **Neo**, serta dunia kampung yang terasa hidup (*day-night cycle*, hujan, aktivitas warga).

Loftin adalah *study companion* — bukan game arcade manajemen. Karena itu, kita hanya mengadaptasi unsur yang **memperkuat ikatan emosional & motivasi belajar** tanpa mengganggu fokus.

### 2.1. Lima Unsur yang Diadaptasi (Soul Tinggi, Distraksi Nol)

1. **Emotional Journey / Chapter Milestones (*"Personal Arc"*)**
   - *Inspirasi:* Kisah perjuangan Pak Misran mengantar Agus kuliah sampai lulus.
   - *Adaptasi di Loftin:* Saat onboarding atau di profil, user memilih **Study Arc** personal (misalnya: *Pejuang UTBK / Skripsi*, *Midnight Builder*, atau *Cozy Reader*). Setiap milestone total jam fokus (**5 jam, 20 jam, 50 jam, 100 jam**) membuka **Polaroid / Postcard kenangan** bergambar perkembangan kamar & karakter lengkap dengan catatan singkat — bisa dipajang di dinding kamar atau disimpan di *Study Journal*.
2. **Tiered Room Evolution (Level 1 → Level 5, *Zero-to-Hero*)**
   - *Inspirasi:* Evolusi 10 level warung bambu pinggir jalan menjadi toko modern yang megah.
   - *Adaptasi di Loftin:* Menyatu dengan **Starter Mode**. User memulai dari **Lv. 1 Starter Loft / Kamar Kos Sederhana** lalu naik level seiring akumulasi jam fokus & jumlah item yang dimiliki: upgrade struktur lantai, ukuran & detail jendela, pencahayaan ambient hangat, hingga **Lv. 5 Dream Studio / Penthouse Loft** — memberi rasa progres visual yang jauh lebih memuaskan dibanding sekadar beli satu per satu prop.
3. **Tactile "Delivery Parcel" Unboxing**
   - *Inspirasi:* Belanja stok lewat HP dan menunggu kurir datang sebelum membuka warung.
   - *Adaptasi di Loftin:* Saat user membeli item dari Shop (baik furnitur maupun dekorasi), item bisa hadir lebih dulu sebagai **kardus paket mini bertanda pita** di sudut lantai dekat pintu/meja. Pada fase **Break** (atau setelah selesai 1 sesi belajar), user bisa klik paket tersebut untuk animasi unboxing singkat sebelum menempatkannya di *Edit Room*. Ini membuat reward koin terasa nyata dan taktil tanpa menghambat sesi fokus.
4. **Cultural Relatability — Tema "Kamar Kos Hujan" (Cozy Indo Pack) & Break-Time Rituals**
   - *Inspirasi:* Lokalitas Indonesia yang hangat dan sangat *relate* dengan pelajar/pekerja (kopi/teh, hujan sore, kipas angin, keseharian sederhana, suasana musiman seperti Ramadan).
   - *Adaptasi di Loftin:* Rencanakan tema kamar ke-3 pasca-NYC: **Kamar Kos Hujan (Cozy Indo Pack)** — kipas angin meja, dispenser/galon mini, kalender dinding, cangkir teh/kopi hangat, jendela berembun hujan tropis, dan aksen lampu kuning hangat (plus event dekorasi musiman opsional seperti *Ramadan Night* & *Winter Holiday*). Di luar itu, tambahkan **Break-Time Rituals** singkat khusus fase `break`: seduh kopi di *Coffee Station* (uap mengepul), atau kasih snack/elus **Mochi & Kuro**.
5. **Living World Outside the Window (Micro-Events Pasif)**
   - *Inspirasi:* Dunia kampung yang terasa hidup (pergantian siang-malam, hujan, aktivitas tetangga, maskot kucing Neo).
   - *Adaptasi di Loftin:* Saat user sedang fokus, jendela dan ruangan tetap "bernapas" secara pasif: **lampu jendela bangunan tetangga** di fasad luar (`NYC_StreetFacade` / tema mendatang) menyala & padam perlahan mengikuti jam lokal, pet (**Mochi / Kuro**) secara cerdas **berpindah tidur ke `Bouclé Cat Bed`** bila item tersebut sudah terpasang di kamar, dan pengingat halus untuk peregangan/minum air muncul **hanya saat fase Break dimulai**.

### 2.2. Guardrail Anti-Distraksi — Yang TIDAK Diadaptasi

Untuk menjaga identitas Loftin sebagai *focus sanctuary* (sesuai [PRD.md](./PRD.md) & [DESIGN.md](./DESIGN.md)), unsur-unsur berikut **secara eksplisit ditolak**:

- **Tidak ada minigame klik aktif** (mancing, antar pesanan kurir, melayani pembeli) yang menyedot perhatian belajar.
- **Tidak ada *patience bar* atau *stamina* yang menghukum** (user tidak boleh "pingsan" atau kehilangan progres jika tidak membuka aplikasi beberapa hari).
- **Tidak ada buku utang / manajemen kas rumit** — ekonomi tetap sederhana (`1 koin / 2 menit fokus`, anti-spam `>= 10 menit`).
- **Tidak ada bencana mendadak** (mati listrik, banjir, layar gelap paksa) yang memutus konsentrasi saat `isLockingIn === true`.
- **Aturan Emas:** Seluruh elemen *slice-of-life* wajib bersifat **pasif/atmosferik** selama `isLockingIn === true`, dan interaksi manis (*unboxing*, *break ritual*, *petting*) diarahkan ke fase `idle` / `break`.

### 2.3. Pemetaan Adaptasi ke Track & Data Model (`DATA_CONTRACT.md`)

| Unsur Adaptasi | Masuk ke Track | Field / Skema Baru untuk `DATA_CONTRACT.md` |
| :--- | :---: | :--- |
| **Emotional Journey (*Study Arc*)** | Track 1 (data) & Track 3 (UI/Journal) | `studyArc: 'exam' \| 'builder' \| 'reader' \| 'custom'`, `unlockedChapters: string[]` |
| **Tiered Room Evolution (Lv. 1–5)** | Track 1 (progression) & Track 2 (3D tier visuals) | `roomLevel: 1 \| 2 \| 3 \| 4 \| 5` (diturunkan dari jam fokus & milestone) |
| **Tactile "Delivery Parcel" Unboxing** | Track 1 (queue) & Track 2 (3D box prop) | `pendingDeliveries: Array<{ itemId: string; orderedAt: number; unlockAfterSession?: boolean }>` |
| **Kamar Kos Hujan & Break Rituals** | Track 2 (Blender GLB) & Track 3 (Break UX) | `RoomThemeId` baru: `'indo_kos_rain'`; status ritual opsional per fase `break` |
| **Living World Micro-Events** | Track 2 (3D behavior) | Per-room facade window emissive schedule & deteksi slot `furn_cat_bed` untuk AI pet pasif |
| **Tata Letak Per-Kamar** | Track 1 (migrasi store) | `placedItemsByRoom: Record<RoomThemeId, PlacedItem[]>` |

---

## 3. Roadmap 6 Track Menuju Pre-Produksi

### Track 1 — Produk, Ekonomi, Starter Mode & Isolasi Data *(Fondasi Wajib)*
Tujuan: Memastikan pengalaman user baru sesuai visi komersial (*mulai dari kamar starter → belajar → dapat koin → bangun kamar impian*).

1. **Starter vs Showcase Mode (Production Default)**
   - Ubah default `roomPreset` di [useUserStore.ts](./src/store/useUserStore.ts) menjadi `'starter'` pada build produksi (`50` koin awal, `ownedItemIds: []`, `activePetId: null`).
   - Pindahkan item showcase (rak dekorasi, lampu jamur, tema **NYC Winter Apartment**, karakter **Peter**, pet **Mochi & Kuro**, dll.) ke katalog progresi Shop ([src/data/catalog.ts](./src/data/catalog.ts) & [src/data/rooms.ts](./src/data/rooms.ts)) dengan harga seimbang berdasarkan rumus `1 koin / 2 menit fokus`.
   - Sediakan **Preview Room / Try-On** singkat di Shop/Wardrobe agar user termotivasi membeli tanpa langsung memilikinya gratis.
2. **Tata Letak Per-Kamar (`placedItemsByRoom`)**
   - Refactor [useRoomStore.ts](./src/store/useRoomStore.ts) dan [DATA_CONTRACT.md](./DATA_CONTRACT.md) dari `placedItems: PlacedItem[]` menjadi `placedItemsByRoom: Record<RoomThemeId, PlacedItem[]>` (dengan *storage migration* v1 → v2 agar save lama tidak hilang).
   - Pisahkan juga `RESERVED_MAIN_CELLS` & `NO_BLOCK_ZONE` per kamar di [gridUtils.ts](./src/lib/gridUtils.ts) karena posisi meja/kursi Warm Walnut Studio (`-X`) berbeda dengan NYC Winter Apartment (`-Z`).
3. **Guest-First Flow + Scoped Storage**
   - Hapus paksaan `<AuthModal>` di [App.tsx](./src/App.tsx) saat pertama kali buka web. User langsung masuk ke kamar sebagai **Guest**, data tersimpan lokal, dan baru diminta login saat ingin **Cloud Sync / Ganti Perangkat**.
   - Kunci fitur *Admin Unlimited Coins* di [useAuthStore.ts](./src/store/useAuthStore.ts) hanya aktif di `import.meta.env.DEV` (atau via role server di Track 4), dan hilangkan password plaintext dari client bundle.
4. **Onboarding Ringan (< 30 Detik) & Fondasi Progresi**
   - 3 tooltip singkat non-intrusif untuk kunjungan pertama: *(1) Pilih metode belajarmu (dan Study Arc opsional)*, *(2) Klik Start Lock In untuk mulai fokus & kumpulkan koin*, *(3) Gunakan koin di Shop untuk menghias & menaikkan level kamarmu*.
   - Siapkan struktur data awal untuk **Room Evolution Lv. 1–5**, **Study Arc Milestones** (`5j / 20j / 50j / 100j`), dan antrean **`pendingDeliveries`** (bisa memakai toggle *instant vs parcel unboxing* saat testing).

**Exit Criteria Track 1:** User baru langsung bisa belajar dalam 1 klik tanpa login, saldo awal 50 koin, dekorasi Room 1 & Room 2 terpisah bersih, tidak ada kredensial admin di bundle produksi, semua unit test (`vitest`) termasuk migrasi storage v1→v2 lulus.

---

### Track 2 — Polish 3D, Pencahayaan & Asset Pipeline
Tujuan: Menyamakan kualitas visual antara semua kamar, karakter, dan item Shop tanpa melanggar budget performa.

1. **Per-Room Lighting Architecture**
   - Refactor `AtmosphereLights` di [Scene.tsx](./src/components/canvas/Scene.tsx) agar posisi, warna, dan intensitas `pointLight` dibaca dari `ROOM_THEMES[activeRoomId].lights` di [src/data/rooms.ts](./src/data/rooms.ts) (menghilangkan hotspot lampu Room 1 yang bocor ke Room 2).
2. **Standarisasi Asset Blender `.glb` (Batch Upgrade)**
   - Prioritaskan konversi prop Shop berprofil besar dari procedural ke Blender Draco `.glb` (`<= 800 tris` main, `<= 300 tris` props, tekstur `256–512px` JPEG + baked AO):
     - Batch 1 (Hero Furniture): `furn_bed_mod`, `furn_shelf`, `furn_chair_ergo`, `furn_plant_lg`, `furn_stool`.
     - Batch 2 (Hero Props & Pet): `pet_shiba` (`loftin_pet_shiba.glb`), `prop_monitor_uw`, `prop_lamp`, `wall_guitar`.
   - Polish `loftin_room_nyc.glb` lebih lanjut: ganti kasur & kursi kerja dengan model sculpted/organik, turunkan normal bump tembok, dan jaga ukuran total tetap `< 2.0 MB`.
   - **Konsep Kamar ke-3 (Cozy Indo Pack):** Siapkan rancangan Blender untuk tema **Kamar Kos Hujan** (`indo_kos_rain`) lengkap dengan detail hangat khas lokal (kipas meja, galon/dispenser mini, kalender dinding, hujan tropis di luar jendela).
   - **Animasi Karakter Lengkap:** Pastikan state `Idle_Stand`, `Walk` (atau transisi halus duduk/berdiri), `Sit_Focus`, `Sit_Break`, dan `Celebrate` konsisten di Yuki & Peter.
3. **Elemen Hidup & Unboxing 3D**
   - Buat prop Blender ringan **Delivery Parcel** (`loftin_parcel.glb`, kardus bertali pita) untuk item yang baru dibeli di Shop sebelum di-unbox di fase `idle`/`break`.
   - Tambahkan logika **lampu jendela bangunan tetangga** di fasad luar yang berubah lembut berdasarkan `timeOfDay` dan **Pet-to-Cat-Bed AI pasif** (Mochi/Kuro otomatis berpindah tidur ke `furn_cat_bed` jika terpasang).
4. **Resiliensi WebGL & UX Edit Room**
   - Tambahkan listener `webglcontextlost` & `webglcontextrestored` pada `<Canvas>` di [Scene.tsx](./src/components/canvas/Scene.tsx) agar jika GPU sleep/reset, layar menampilkan banner pemulihan elegan (bukan canvas hitam permanen).
   - Tambahkan **3D Translucent Ghost Mesh** saat hover grid di Edit Room (menggantikan kotak hijau flat saja) + tombol cepat **Unplace / Remove** di kartu Shop item yang sudah terpasang.
   - Uji & pastikan **Initial Load Budget**: base bundle + room aktif + karakter aktif `<= 3.5 MB` (di bawah batas `5 MB` di [3D_ASSET_SPEC.md](./3D_ASSET_SPEC.md)).

**Exit Criteria Track 2:** Tidak ada kebocoran cahaya antar kamar, semua hero furniture & kedua pet berstandar Blender Draco `.glb`, micro-events pasif (lampu tetangga & cat bed) aktif, GPU context-lost ter-handle mulus, FPS stabil `60` (Idle/Edit) dan `28` (Lock In/Battery Saver).

---

### Track 3 — Pengalaman Belajar, Audio & Retensi
Tujuan: Membuat Loftin bukan sekadar "kamar 3D bagus", tapi *study tool* yang bikin user balik tiap hari.

1. **Audio Engine Upgrade (`SoundMixer.tsx`)**
   - Tambahkan layer **Cozy Lofi Music** (minimal 2–3 track/stems royalty-free terkompresi `.ogg`/`.mp3` atau *generative Web Audio Rhodes/lo-fi chord loop* yang sangat ringan) di samping ambient noise (Rain, Brown, White, Snow, Petals).
   - Tambahkan **Master Mute / Volume**, preset suasana cepat (*Rainy Night Focus*, *Morning Café*, *Deep Silence*), dan unlock AudioContext otomatis pada klik pertama (*autoplay policy compliance*).
2. **Fitur Study Engine Lanjutan & Personal Arc**
   - **Browser Notification & Tab Badge:** Notifikasi sistem opsional saat fase Focus/Break selesai + tampilkan sisa waktu di judul tab **hanya saat timer berjalan** (mis. `24:12 · Loftin`), lalu kembali bersih menjadi `Loftin` saat idle.
   - **Daily Streak, Weekly Insights & Chapter Polaroids** di `StudyProfileModal.tsx`: kalender aktivitas 7/30 hari, total jam fokus per metode, galeri *Study Arc* milestone (`5j/20j/50j/100j`), dan ekspor catatan refleksi Feynman / Active Recall ke `.md` atau copy-to-clipboard.
   - **Break-Time Rituals (Opsional di Fase Break Saja):** Aksi kecil menenangkan saat istirahat (seduh kopi di *Coffee Station*, elus Mochi/Kuro, pengingat halus minum air/peregangan) tanpa memengaruhi koin secara punitif.
   - **Pomodoro Custom Duration** (mis. 25/5, 50/10, + custom 15–90 menit) tetap menjaga aturan anti-spam `>= 10 menit`.
3. **Split-Screen & Aksesibilitas Polish**
   - Audit menyeluruh viewport sempit (`390px`, `450px`, `520px`, `600px`): pastikan karakter, jendela, dan timer selalu terlihat penuh sesuai [DESIGN.md](./DESIGN.md) Bagian 7.
   - Keyboard navigation lengkap (`Tab`, `Esc`, `1/2/3`, `R`, `Space` opsional) + kontras WCAG AA di mode siang & malam.

**Exit Criteria Track 3:** Sesi belajar 25 menit akurat (drift `< 1 detik` meski tab hidden), refleksi bisa diekspor, *Study Arc* terbuka akurat sesuai jam fokus, audio bebas glitch di Chrome/Safari/Firefox, tampilan `450px` split-screen tidak ada elemen bertumpuk.

---

### Track 4 — Backend, Cloud Sync & Keamanan Ekonomi (Supabase)
Tujuan: Memenuhi syarat [DESIGN.md](./DESIGN.md) Bagian 13 & menyiapkan akun nyata untuk Closed Beta lintas perangkat.

1. **Skema Database PostgreSQL (Supabase + RLS)**
   - `profiles` (`id`, `username`, `display_name`, `role`, `coins`, `active_room_id`, `active_character_id`, `character_style`, `room_preset`, `room_level`, `study_arc`, `settings`, `updated_at`)
   - `user_inventory` (`user_id`, `item_id`, `acquired_at`, `source`)
   - `room_layouts` (`user_id`, `room_id`, `placed_items_json`, `updated_at`)
   - `study_sessions` (`id`, `user_id`, `method`, `duration_minutes`, `completed_full_cycle`, `focus_rating`, `reflection_note`, `coins_earned`, `completed_at`)
   - `tasks` (`id`, `user_id`, `title`, `is_completed`, `created_at`, `completed_at`, `rewarded_at`)
   - `monthly_catalog` (persiapan **Item of the Month** & event musiman berbasis tanggal server).
2. **Server-Side Economy Validation (RPC / Edge Functions)**
   - `rpc_complete_session(...)`: menghitung & menambah koin di server (validasi durasi `>= 10` menit, batas maksimum task bonus 3, anti-duplikat session ID).
   - `rpc_buy_item(item_id)`: cek saldo & kepemilikan secara atomik di server (`SELECT ... FOR UPDATE`), cegah saldo negatif / manipulasi `localStorage`.
3. **Offline-First Sync Adapter (`src/services/storage.ts` + `syncEngine.ts`)**
   - Semua interaksi tetap **instant-local** (zero loading spinner saat klik), lalu antrean sinkronisasi (*sync queue*) mengirim perubahan ke Supabase saat online + strategi *conflict resolution* (timestamp terbaru / merge log sesi).
   - **Guest → Account Migration:** Saat Guest mendaftar/login pertama kali, koin, sesi, *Study Arc*, dan dekorasi lokal otomatis diunggah ke akun barunya.

**Exit Criteria Track 4:** Login Email & Google jalan di Staging, data sinkron antar 2 browser/perangkat, offline 100% tetap bisa belajar & auto-sync saat online kembali, RLS teruji (user A tidak bisa baca/ubah data user B).

---

### Track 5 — PWA, CI/CD, Observability & Hosting Strategy
Tujuan: Infrastruktur siap menerima 100–5.000 pengguna Beta secara stabil & hemat biaya.

1. **PWA & Caching Aset 3D**
   - Tambahkan `manifest.webmanifest` (ikon Logo #1 `192×192` & `512×512`) + Service Worker caching (`CacheFirst` untuk `/models/*.glb` dan `/draco/*`, `StaleWhileRevalidate` untuk app shell).
   - Dampak: Kunjungan kedua hampir **0 KB download aset 3D** dan bisa di-install sebagai Desktop Web App (PWA) di Chrome/Edge.
2. **CI/CD & Branching Discipline**
   - Setup `.github/workflows/ci.yml`: jalankan `npx tsc -b`, `npx vitest run`, `npm run build`, dan cek batas ukuran `dist/` + `public/models/` di setiap PR.
   - Pisahkan environment: branch `staging` → Vercel Preview + Supabase Staging; branch `main` → Production.
   - **Strategi Bandwidth Aset 3D:** Pertimbangkan deploy production atau mirror aset `/models/` ke **Cloudflare Pages / R2** (bandwidth gratis unlimited) jika traffic Beta mulai tinggi agar tidak terbentur kuota 100 GB/bulan Vercel Hobby.
3. **Monitoring & Beta Feedback Loop**
   - Integrasi **Sentry** (source maps upload, capture JS & WebGL errors, filter noise).
   - Analytics ringan berbasis privasi (Vercel Analytics / Plausible) hanya untuk event kunci: `session_started`, `session_completed`, `method_selected`, `item_bought`, `room_switched`, `arc_milestone_unlocked` (tanpa melacak teks catatan user).
   - Tambahkan tombol **Beta Feedback / Report Bug** ringan di menu akun + halaman statis **Privacy Policy & Credits** (kredit CC0 Poly Haven tetap rapi terdokumentasi).
   - Lengkapi metadata SEO & social sharing di [index.html](./index.html) (`meta description`, `og:title`, `og:image` render cantik kamar Loftin, `twitter:card`).

**Exit Criteria Track 5:** CI hijau otomatis di GitHub, skor Lighthouse PWA/Best Practices/Accessibility `>= 90`, error sengaja di staging langsung muncul di Sentry, share link di WhatsApp/Discord/X menampilkan preview gambar Loftin yang rapi.

---

### Track 6 — QA Matrix & Desktop Wrapper PoC (Persiapan Produksi / Steam)
Tujuan: Validasi menyeluruh sebelum membuka pendaftaran Closed Beta publik, sekaligus membuktikan jalur Steam aman.

1. **Automated Testing Expansion**
   - Unit tests (`vitest`): tambah test untuk `useRoomStore` (per-room layout + migrasi v1→v2), `useUserStore` (starter/showcase + buy guards + delivery queue), `timeOfDay`, dan `liveScreenTextures` state logic.
   - E2E Smoke Tests (**Playwright**): 5 alur kritis — *(1) Guest load & render canvas tanpa console error*, *(2) Start & complete/abort session + Focus Lock*, *(3) Beli item, unbox parcel, & pasang di Edit Room*, *(4) Ganti kamar & karakter*, *(5) Split-screen `450×800` layout check*.
2. **Manual QA Matrix (Pre-Beta Sign-Off)**
   - Browser: Chrome, Edge, Firefox, Safari (WebGL + Web Audio + IndexedDB/localStorage).
   - Perangkat: Laptop low-end/Intel iGPU (uji Battery Saver & suhu/CPU%), layar ultrawide, split-screen `< 600px`, dan mobile viewport.
   - Edge Cases: Tab hidden selama 25 menit (cek akurasi `Date.now()`), `localStorage` penuh/private mode, jaringan putus di tengah sesi.
3. **Tauri Desktop PoC (Opsional di Akhir Pre-Prod)**
   - Karena Rust `cargo` sudah tersedia di mesin lokal, buat branch eksperimen `feat/tauri-poc` membungkus `dist/` menjadi installer desktop `.exe` (`< 20 MB`) untuk memverifikasi *always-on-top mini window*, offline penuh, dan kesiapan integrasi Steamworks di fase produksi.

---

## 4. Urutan Eksekusi yang Disarankan (Prioritas Pre-Produksi)

| Urutan | Fokus | Estimasi Bobot | Status Prasyarat |
| :---: | :--- | :---: | :--- |
| **Tahap A** | **Track 1** (Starter Mode, Per-Room Layout, Guest-First, Hapus Admin Hardcode, Onboarding, Struktur Progresi Arc/Level/Delivery) | Sedang | Bisa langsung dikerjakan sekarang |
| **Tahap B** | **Track 2** (Per-Room Lighting, WebGL Recovery, Upgrade Hero Props `.glb`, Ghost Preview, Parcel Prop & Konsep *Kamar Kos Hujan*) | Sedang–Besar | Bisa paralel dengan Blender MCP |
| **Tahap C** | **Track 3** (Lofi Music/Audio Presets, Streak, Study Arc Polaroids, Break Rituals, Export Refleksi, Split-Screen Audit) | Sedang | Mandiri di frontend |
| **Tahap D** | **Track 5** (CI/CD GitHub Actions, PWA Cache `.glb`, SEO/OG, Sentry, Feedback Widget, Credits CC0) | Kecil–Sedang | Bisa sebelum atau bareng Track 4 |
| **Tahap E** | **Track 4** (Supabase Auth, Cloud Sync, Server-Validated Economy & RLS) | Sedang–Besar | Butuh project Supabase gratis dibuat dulu |
| **Tahap F** | **Track 6** (Playwright E2E, Cross-Browser QA Matrix, Closed Beta Launch + Tauri PoC) | Sedang | Gate akhir sebelum Closed Beta |

---

## 5. Definition of Done — Gate "Siap Masuk Pre-Produksi (Closed Beta)"

- [ ] User baru langsung masuk ke **Starter Mode** tanpa dipaksa login, bisa langsung mulai sesi fokus dalam `< 10` detik.
- [ ] Tidak ada password plaintext maupun akun admin hardcoded di production build.
- [ ] Tata letak & pencahayaan 3D terpisah bersih per kamar (`walnut_studio` & `nyc_apartment`) tanpa glitch visual/clipping.
- [ ] Unsur *slice-of-life* (*Study Arc*, *Room Level 1–5*, *Delivery Parcel*, *living window*, *pet-to-bed*) terasa hangat tanpa mengganggu sesi fokus (`isLockingIn === true`).
- [ ] Akun + Cloud Save + validasi koin berjalan aman di Supabase (dengan fallback offline 100% tetap lancar).
- [ ] PWA caching aktif (kunjungan ke-2 instant load), CI GitHub Actions hijau, dan error tracking (Sentry) terpasang.
- [ ] Seluruh QA Matrix (desktop, split-screen `450px`, tab hidden 25 menit, Battery Saver) lulus tanpa bug P0/P1.
