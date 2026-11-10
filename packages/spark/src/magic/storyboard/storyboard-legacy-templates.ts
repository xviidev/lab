import type { StoryboardFrame } from "@evetry/core/storyboard";

export interface StoryboardTemplate {
  id: string;
  label: string;
  description: string;
  frames: Array<Omit<StoryboardFrame, "id" | "startSource">>;
}

export const LEGACY_STORYBOARD_TEMPLATES: StoryboardTemplate[] = [
  {
    id: "fashion-walk",
    label: "OOTD / Fashion Walk",
    description: "Full look → Sudut samping → Detail bahan → Pose akhir",
    frames: [
      {
        title: "Full Look",
        visual:
          "Tampilkan keseluruhan outfit dari kepala hingga kaki, komposisi vertikal dengan space di sekitar subjek. Model berdiri tegak, tangan di sisi tubuh.",
        motion: "",
        motionPreset: "dolly-in",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera telah mendekat, outfit mengisi frame lebih besar. Detail bahan dan siluet keseluruhan tampak jelas. Model tetap di posisi yang sama.",
      },
      {
        title: "Sudut 3/4 & Putar Badan",
        visual:
          "Model berdiri menghadap kamera, outfit dan siluet pakaian terlihat jelas.",
        motion:
          "Model berputar perlahan 45 derajat memperlihatkan tampak samping pakaian.",
        motionPreset: "orbit",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model tampak dari sudut 3/4 samping, siluet dan drape pakaian terlihat natural.",
      },
      {
        title: "Detail Bahan",
        visual:
          "Shot medium outfit, kamera fokus pada area bahan utama pakaian.",
        motion: "",
        motionPreset: "rack-focus",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Close-up tajam pada tekstur bahan, jahitan, atau motif yang terlihat di foto sumber produk. Latar blur halus.",
      },
      {
        title: "Pose Akhir",
        visual:
          "Pose berdiri natural menghadap kamera. Seluruh outfit terlihat, space kosong di sekitar subjek.",
        motion: "",
        motionPreset: "static-micro",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model dalam pose rileks akhir: satu tangan di saku atau menyentuh rambut. Seluruh outfit terlihat bersih, pandangan ke kamera.",
      },
    ],
  },
  {
    id: "product-feature",
    label: "Product Feature",
    description: "Hero shot → Detail fungsional → Studio endframe",
    frames: [
      {
        title: "Hero Shot",
        visual:
          "Tampilan utuh produk dengan komposisi yang jelas dan pencahayaan merata. Produk berada di tengah frame.",
        motion: "",
        motionPreset: "dolly-in",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera lebih dekat, produk mengisi sebagian besar frame. Proporsi dan warna produk terlihat jelas tanpa gangguan latar.",
      },
      {
        title: "Detail Fungsional",
        visual:
          "Shot medium produk, kamera diarahkan ke area detail fungsional utama.",
        motion: "",
        motionPreset: "rack-focus",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Close-up tajam pada detail fungsional yang terlihat di foto sumber: ritsleting, kancing, saku, atau logo. Latar blur.",
      },
      {
        title: "Studio Endframe",
        visual:
          "Kembali ke tampilan utuh produk dengan komposisi simetris. Sisakan ruang kosong di sisi frame.",
        motion: "",
        motionPreset: "static-micro",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Produk stabil di tengah frame dengan ambient motion sangat halus — bayangan tipis atau refleksi lembut. Komposisi simetris dan bersih.",
      },
    ],
  },
  {
    id: "pants-studio",
    label: "Celana · Studio Waist-Down",
    description:
      "Hero pinggang bawah → Detail samping → Bahan close-up → Pose akhir studio",
    frames: [
      {
        title: "Hero Pinggang Bawah",
        visual:
          "Shot dari pinggang ke bawah, model berdiri tegak menghadap kamera di studio dengan backdrop netral. Celana terlihat penuh dari pinggang hingga ujung kaki. Komposisi terpusat, tangan model di sisi tubuh atau memegang ujung saku dengan santai. Tidak ada pergerakan kaki.",
        motion: "",
        motionPreset: "dolly-in",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera telah mendekat, celana mengisi frame dari pinggang hingga lutut. Detail pinggang, jahitan, dan bahan depan celana terlihat lebih jelas. Komposisi terpusat, postur model tidak berubah.",
      },
      {
        title: "Sudut 3/4 Samping",
        visual:
          "Shot pinggang ke bawah dari sudut 3/4 samping kanan. Model berdiri statis, memperlihatkan siluet potongan celana, jahitan samping, dan tekstur bahan dari perspektif miring.",
        motion: "",
        motionPreset: "orbit",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera telah bergerak ke sudut 3/4 samping penuh. Jahitan samping celana, lekuk potongan, dan drape kain tampak dari perspektif miring yang memperlihatkan volume celana.",
      },
      {
        title: "Pegang Bahan · Detail Jauh",
        visual:
          "Shot medium, model dari pinggang ke lutut. Tangan model memegang sebagian bahan celana dengan lembut, memperlihatkan drape dan jatuhnya kain secara alami. Kamera sedikit lebih jauh untuk memperlihatkan keseluruhan gerakan bahan.",
        motion: "",
        motionPreset: "static-micro",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Tangan masih memegang bahan, kain sedikit terangkat memperlihatkan drape alami dan tekstur permukaan. Jatuhnya kain terlihat jelas. Kamera statis, cahaya merata.",
      },
      {
        title: "Close-up Tekstur Bahan",
        visual:
          "Shot medium paha dari jauh, kamera diarahkan ke area bahan utama celana.",
        motion: "",
        motionPreset: "rack-focus",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Close-up ekstrem pada permukaan kain celana: tekstur serat, pola tenunan, atau finishing bahan yang terlihat di foto produk. Latar blur, hanya permukaan kain yang tampak tajam.",
      },
      {
        title: "Pose Akhir Studio",
        visual:
          "Kembali ke shot penuh pinggang ke bawah, model berdiri statis menghadap kamera. Backdrop studio netral. Celana tampil bersih dengan cahaya merata. Space kosong di sisi frame.",
        motion: "",
        motionPreset: "static-micro",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model dalam pose diam final, satu tangan di sisi tubuh dan satu di saku. Celana tampil bersih dan rapi, backdrop studio putih netral, cahaya merata dari kedua sisi.",
      },
    ],
  },
  {
    id: "glow-up",
    label: "Glow Up · Ugly → Keren",
    description: "Joget berantakan → Transisi → OOTD elegan anggun",
    frames: [
      {
        title: "Joget Berantakan",
        visual:
          "Model berpakaian awur-awuran: baju lusuh tidak sesuai ukuran, rambut berantakan, ekspresi konyol atau muka lecek. Berjoget tidak beraturan dengan gerakan random yang tidak elegan — tangan mengayun asal, kepala geleng-geleng, pose tubuh tidak tegak. Pencahayaan flat atau sedikit kurang rapi. Suasana 'before' yang humoris.",
        motion:
          "Jerky, uncoordinated dance movements: arms swinging randomly, head bobbing, shuffling feet, exaggerated silly facial expressions. Camera slightly handheld-feel. Chaotic energy throughout the clip.",
        motionPreset: "",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Puncak gerakan joget: model dalam pose berantakan paling konyol — tangan terentang asal, badan miring, ekspresi wajah lebay. Ini adalah momen paling 'ugly' sebelum transisi.",
      },
      {
        title: "Transisi Glow Up",
        visual:
          "Momen pergantian: model dalam posisi awal berantakan dan berjoget.",
        motion: "",
        motionPreset: "pan-reveal",
        seconds: 3,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model kini tampil sempurna: OOTD lengkap rapi dan stylish, rambut tertata, ekspresi percaya diri dan elegan. Pose berdiri anggun menghadap kamera. Studio dengan pencahayaan bersih dan backdrop netral. Transformasi total dari berantakan ke keren.",
      },
      {
        title: "OOTD Elegan · Full Look",
        visual:
          "Full body shot model dengan outfit lengkap yang stylish dan rapi. Berdiri tegak dengan pose percaya diri menghadap kamera, pencahayaan studio soft dan merata. Outfit terlihat dari kepala hingga kaki, siluet bersih.",
        motion:
          "Model bergerak dengan gerakan anggun dan elegan: slow pivot 45 derajat, tangan menyentuh kerah atau ujung jaket dengan lembut, angin ringan pada rambut. Gerakan graceful dan controlled, penuh kepercayaan diri.",
        motionPreset: "orbit",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model tampak dari sudut 3/4 samping setelah pivot. Siluet dan potongan outfit terlihat dari perspektif miring yang menonjolkan fit pakaian. Pose tetap anggun dan elegan.",
      },
      {
        title: "Pose Akhir Elegan",
        visual:
          "Model berdiri dengan pose power stance yang anggun: satu tangan di pinggul atau menyentuh rambut, pandangan ke kamera dengan ekspresi confident. Outfit terlihat sempurna, pencahayaan studio menonjolkan detail pakaian. Space kosong di sisi frame.",
        motion: "",
        motionPreset: "static-micro",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Model dalam pose final yang kuat dan elegant: berdiri tegak, kontak mata langsung ke kamera dengan senyum percaya diri. Outfit tampil sempurna, rambut tertata, detail pakaian terlihat jelas. Frame bersih dengan space di sisi kiri.",
      },
    ],
  },
  {
    id: "reveal",
    label: "Unboxing / Reveal",
    description: "Teaser → Reveal produk → Styling pemakaian",
    frames: [
      {
        title: "Teaser",
        visual:
          "Sebagian produk terlihat dari sudut miring. Menciptakan rasa penasaran sebelum reveal.",
        motion: "",
        motionPreset: "pan-reveal",
        seconds: 4,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera telah bergeser, hampir seluruh produk terlihat namun satu sisi masih terpotong frame. Rasa penasaran memuncak sesaat sebelum reveal penuh.",
      },
      {
        title: "Reveal",
        visual:
          "Produk ditampilkan secara penuh dari jarak dekat. Semua detail terlihat jelas dengan pencahayaan merata.",
        motion: "",
        motionPreset: "dolly-out",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Kamera telah mundur, produk terlihat utuh dengan ruang kosong di sekitarnya. Latar dan konteks lingkungan tampak, produk berada di tengah frame.",
      },
      {
        title: "Pemakaian",
        visual:
          "Produk dipakai atau digunakan secara natural. Tampilkan estetika dalam konteks nyata.",
        motion: "",
        motionPreset: "orbit",
        seconds: 6,
        focusProductId: null,
        keyframeMode: "start_end",
        endVisual:
          "Sudut pandang telah bergeser 30 derajat. Produk terlihat dari sudut samping saat dipakai, memperlihatkan dimensi, fit, dan estetika pemakaian dari perspektif berbeda.",
      },
    ],
  },
  {
    id: "hold-cover-multi-style",
    label: "Pegang Pakaian · 4 Gaya",
    description: "Pegang pakaian → Tutup lensa",
    frames: [
      {
        title: "Hold the Hero Garment",
        visual: "HOLD INTRO: The same referenced person stands centered facing the fixed camera, holding the first selected hero garment by its shoulders in front of their torso. Show its referenced front, collar and hem clearly. Hands stay away from identifying details. The hero garment is held, not worn or duplicated. Wear plain neutral unbranded base clothes. Preserve identity, grooming, background and lighting from the MASTER PHOTO.",
        motion: "Present the garment steadily with a tiny natural hand adjustment. Keep its referenced front visible; no turning, stretching or clothing transformation.",
        endVisual: "Hold the same garment clearly in front of the torso on the same mark.",
        seconds: 4,
        motionPreset: "",
        focusProductId: null,
        keyframeMode: "start_only",
      },
      {
        title: "Cover the Lens",
        visual: "HOLD INTRO TRANSITION: The same person in the same neutral base clothes holds the same first selected hero garment in one hand by its shoulder, referenced front visible. The other hand is already raised, open palm facing the lens. Match the previous shot's centered mark, fixed camera, background and light. The garment is held, not worn or duplicated.",
        motion: "Keep the garment supported while moving the visible open palm toward the fixed camera until it fully covers the lens. Keep anatomy and base clothes unchanged; no clothing morph. Join the separately generated first styled look after full lens coverage in the video editor.",
        endVisual: "The palm fully covers the lens; person, garment and scenery are hidden. This is the cut point to the separately generated worn look.",
        seconds: 4,
        motionPreset: "",
        focusProductId: null,
        keyframeMode: "start_end",
      },
    ],
  },
];

// Migrate only exact stock text. Keep user-authored composition text intact.
const templateBackgroundText: Array<[string, string]> = [
  [" Latar blur halus.", ""],
  [" Latar blur.", ""],
  [
    " Latar blur, hanya permukaan kain yang tampak tajam.",
    " Detail permukaan kain tampak tajam.",
  ],
  ["di studio dengan backdrop netral", "di lokasi foto utama"],
  [" Backdrop studio netral.", ""],
  [", backdrop studio putih netral, cahaya merata dari kedua sisi", ""],
  [" Studio dengan pencahayaan bersih dan backdrop netral.", ""],
  [" Pencahayaan flat atau sedikit kurang rapi.", ""],
  [", pencahayaan studio soft dan merata", ""],
  [", pencahayaan studio menonjolkan detail pakaian", ""],
  [" dengan pencahayaan merata", ""],
  [" dengan cahaya merata", ""],
  [", cahaya merata", ""],
  [" dan pencahayaan merata", ""],
  [" — bayangan tipis atau refleksi lembut", ""],
  ["Studio Endframe", "Pose Penutup"],
  ["Studio endframe", "Pose penutup"],
  ["Pose Akhir Studio", "Pose Akhir"],
];
export function neutralTemplateText(text: string): string {
  return templateBackgroundText.reduce(
    (value, [before, after]) => value.replaceAll(before, after),
    text,
  );
}

export const LEGACY_MULTI_STYLE_LOOKS = [
  {
    id: "transform-multi-style",
    index: 1,
    visual: "AFTER LOOK — FIRST STYLING & GLOW UP: Head-to-toe transformation view standing on the EXACT SAME centered mark. The glasses are off, hair is neatly styled and groomed, and the model stands in a fresh, radiant look with a confident posture. Wearing the approved hero product from the MASTER PHOTO seamlessly coordinated with a stylish matching outfit pairing that complements the product. Keep the camera fixed and the model centered on the exact same standing mark. Preserve the person's identity, face, body proportions and exact product details from the reference photos.",
  },
  {
    id: "transform-multi-style",
    index: 2,
    visual: "AFTER LOOK — SECOND STYLING: Head-to-toe view standing on the EXACT SAME centered mark as before. The same person wears the EXACT SAME approved hero product as in the previous shot, but switched into a second distinct complementary outfit pairing (swapping the secondary garments to an alternative casual style, color, or vibe) to showcase the product's versatility. Hair remains neat. Confident stance on mark presenting how the same hero product adapts to this second look. Keep the hero product's construction, fit and color identical, on the same standing mark.",
  },
  {
    id: "transform-multi-style",
    index: 3,
    visual: "AFTER LOOK — THIRD STYLING: Head-to-toe view standing on the EXACT SAME centered mark. The same person wears the EXACT SAME approved hero product, now switched into a third distinct outfit combination (an elevated, layered, or smart-casual pairing with different secondary garments and color tones). Hair remains neat and styled. Relaxed, fashionable stance emphasizing how naturally the hero product fits a third aesthetic. Keep all details, fit, and color of the hero product intact on the same standing mark.",
  },
  {
    id: "transform-multi-style",
    index: 4,
    visual: "AFTER LOOK — FOURTH STYLING & CLOSING: Head-to-toe view standing on the EXACT SAME centered mark. The same person wears the EXACT SAME approved hero product, styled in a fourth versatile combination (a modern statement pairing with complementary footwear and secondary pieces). The model poses confidently with a welcoming smile on mark, highlighting the product's ultimate styling range. Preserve the hero product's authentic details, proportions, and color exactly on the same standing mark.",
  },
  {
    id: "hold-cover-multi-style",
    index: 2,
    title: "Mix & Match 1 · Casual",
    visual: "WORN HERO LOOK 1: Head-to-toe view of the same person wearing the exact same first selected hero garment from the hold intro, paired with relaxed casual neutral secondary pieces. Preserve the hero garment's exact SKU, color, pattern, construction, fit and coverage; never replace, duplicate or hide it. Only generic unbranded secondary clothes and footwear may change, respecting the person's established coverage. Keep identity, grooming, standing mark, fixed camera, environment and lighting identical to the MASTER PHOTO. This is a separately generated outfit shot, not an on-camera transformation.",
  },
  {
    id: "hold-cover-multi-style",
    index: 3,
    title: "Mix & Match 2 · Smart Casual",
    visual: "WORN HERO LOOK 2: Head-to-toe view of the same person wearing the exact same first selected hero garment from the hold intro, paired with polished tailored secondary pieces. Preserve the hero garment's exact SKU, color, pattern, construction, fit and coverage; never replace, duplicate or hide it. Only generic unbranded secondary clothes and footwear may change, respecting the person's established coverage. Keep identity, grooming, standing mark, fixed camera, environment and lighting identical to the MASTER PHOTO. This is a separately generated outfit shot, not an on-camera transformation.",
  },
  {
    id: "hold-cover-multi-style",
    index: 4,
    title: "Mix & Match 3 · Streetwear",
    visual: "WORN HERO LOOK 3: Head-to-toe view of the same person wearing the exact same first selected hero garment from the hold intro, paired with clean relaxed streetwear secondary pieces. Preserve the hero garment's exact SKU, color, pattern, construction, fit and coverage; never replace, duplicate or hide it. Only generic unbranded secondary clothes and footwear may change, respecting the person's established coverage. Keep identity, grooming, standing mark, fixed camera, environment and lighting identical to the MASTER PHOTO. This is a separately generated outfit shot, not an on-camera transformation.",
  },
  {
    id: "hold-cover-multi-style",
    index: 5,
    title: "Mix & Match 4 · Minimal",
    visual: "WORN HERO LOOK 4: Head-to-toe view of the same person wearing the exact same first selected hero garment from the hold intro, paired with minimal tonal secondary pieces. Preserve the hero garment's exact SKU, color, pattern, construction, fit and coverage; never replace, duplicate or hide it. Only generic unbranded secondary clothes and footwear may change, respecting the person's established coverage. Keep identity, grooming, standing mark, fixed camera, environment and lighting identical to the MASTER PHOTO. This is a separately generated outfit shot, not an on-camera transformation.",
  },
];
