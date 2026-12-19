export type FitStyle =
  | "Press-Body"
  | "Boxy"
  | "Oversized"
  | "Relaxed"
  | "Baggy"
  | "Structured"
  | "Chunky";

/**
 * Full-canvas (896x1200) pixel-locked on-model Try-On layer spec for SOLANO Women.
 * Extracted directly from same-pose edits of female-base.jpg so every garment
 * drapes, hugs (press-body), or puddles naturally on the model's real body.
 */
export interface TryOnFit {
  layerUrl: string;
  zIndex: number;
  fitStyle: FitStyle;
}

export interface ProductSeed {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  gender: "women";
  category: "tops" | "bottoms" | "footwear";
  priceIdr: number;
  colorName: string;
  colorHex: string;
  fabricSpec: string;
  fitNote: string;
  imageUrl: string;
  tryonLayerUrl: string;
  tryonFit: {
    female: TryOnFit;
  };
  sizes: Record<string, number>;
  featured: boolean;
}

/**
 * SOLANO Women — Drop 01 Acubi / Y2K Streetwear (10 complete 100% on-model SKUs, zero bags)
 * - Atasan (Tops): 4 items (Press-Body Off-Shoulder, Espresso Baby Tee, Cinched Pinstripe Shirt, Cropped Zip Hoodie)
 * - Bawahan (Bottoms): 3 items (Dirty-Wash Flare Jeans, Washed Charcoal Cargo, Cream Parachute Cargo)
 * - Sepatu (Footwear): 3 items (Metallic Silver Runner, Chunky Platform Loafers, Suede Platform Mule)
 * => 4 x 3 x 3 = 36 seamless pixel-locked on-model Try-On combinations!
 */
export const INITIAL_PRODUCTS: ProductSeed[] = [
  // ======================= ATASAN (4 SKUs) =======================
  {
    id: "prod-top-01",
    slug: "sol-top-01",
    name: "SOLANO Off-Shoulder Ribbed Acubi Top",
    subtitle: "Asymmetric Press-Body Knit — Warm Bone",
    description:
      "Atasan rajut halus bergaya Acubi dengan potongan kerah off-shoulder asimetris dan kelim bawah melengkung. Siluet press-body yang memeluk kontur bahu, pinggang, dan lengan secara alami.",
    gender: "women",
    category: "tops",
    priceIdr: 389000,
    colorName: "Warm Bone",
    colorHex: "#EAE5DB",
    fabricSpec: "Fine Stretch Modal Rib Knit 230 GSM",
    fitNote: "Press-body contoured fit — jatuh rapat mengikuti lekuk badan",
    imageUrl: "/images/products/sol-top-01.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-top-01.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-top-01.png", zIndex: 30, fitStyle: "Press-Body" },
    },
    sizes: { XS: 8, S: 15, M: 14, L: 7 },
    featured: true,
  },
  {
    id: "prod-top-02",
    slug: "sol-top-02",
    name: "SOLANO Espresso Graphic Baby Tee",
    subtitle: "Cropped Y2K Stretch Cotton — Dark Chocolate",
    description:
      "Baby tee press-body warna cokelat espresso pekat dengan grafis crest Y2K bergaya vintage di dada. Potongan cropped pas di pinggang untuk kontras maksimal bersama celana cargo baggy.",
    gender: "women",
    category: "tops",
    priceIdr: 319000,
    colorName: "Dark Espresso",
    colorHex: "#3C2921",
    fabricSpec: "95% Combed Cotton / 5% Spandex 240 GSM",
    fitNote: "Press-body cropped fit — menempel rapi di torso & lengan cap",
    imageUrl: "/images/products/sol-top-02.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-top-02.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-top-02.png", zIndex: 30, fitStyle: "Press-Body" },
    },
    sizes: { XS: 10, S: 18, M: 16, L: 8 },
    featured: true,
  },
  {
    id: "prod-top-03",
    slug: "sol-top-03",
    name: "SOLANO Cinched Pinstripe Street Shirt",
    subtitle: "Tailored Press-Body Poplin — Slate Stripe",
    description:
      "Kemeja garis vertikal bergaya Seoul street dengan dart pinggang ramping (cinched waist) dan kancing depan penuh. Memberikan siluet atas yang tajam untuk diimbangi wide-leg jeans.",
    gender: "women",
    category: "tops",
    priceIdr: 469000,
    colorName: "Slate Pinstripe",
    colorHex: "#6D737C",
    fabricSpec: "Crisp Stretch Cotton Poplin",
    fitNote: "Press-body tailored waist — ramping di torso dengan lengan panjang rapi",
    imageUrl: "/images/products/sol-top-03.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-top-03.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-top-03.png", zIndex: 30, fitStyle: "Press-Body" },
    },
    sizes: { XS: 7, S: 13, M: 12, L: 6 },
    featured: true,
  },
  {
    id: "prod-top-04",
    slug: "sol-top-04",
    name: "SOLANO Charcoal Cropped Zip Hoodie",
    subtitle: "460 GSM Pigment Fleece + Inner Tank",
    description:
      "Zip-up hoodie boxy cropped warna charcoal faded yang distyling terbuka di atas inner rib putih. Bahu jatuh dan lengan penuh menghadirkan nuansa Acubi kasual yang effortless.",
    gender: "women",
    category: "tops",
    priceIdr: 689000,
    colorName: "Faded Charcoal",
    colorHex: "#36383D",
    fabricSpec: "100% Pigment-Dyed Heavy Fleece 460 GSM",
    fitNote: "Boxy cropped fit — jatuh tepat di garis pinggang atas",
    imageUrl: "/images/products/sol-top-04.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-top-04.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-top-04.png", zIndex: 30, fitStyle: "Boxy" },
    },
    sizes: { XS: 6, S: 14, M: 13, L: 7 },
    featured: true,
  },

  // ======================= BAWAHAN (3 SKUs) =======================
  {
    id: "prod-btm-01",
    slug: "sol-btm-01",
    name: "SOLANO Dirty-Wash Wide Flare Jeans",
    subtitle: "13oz Y2K Sand-Whiskered Denim",
    description:
      "Denim wide-flare high-waist dengan efek tint dirty-wash bernuansa pasir hangat di bagian paha. Memberikan siluet kaki jenjang saat dipadukan dengan atasan press-body maupun cropped hoodie.",
    gender: "women",
    category: "bottoms",
    priceIdr: 789000,
    colorName: "Dirty Indigo Sand",
    colorHex: "#5B656F",
    fabricSpec: "13oz Vintage Tint 100% Cotton Denim",
    fitNote: "High-waist baggy flare — jatuhan penuh hingga punggung sepatu",
    imageUrl: "/images/products/sol-btm-01.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-btm-01.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-btm-01.png", zIndex: 20, fitStyle: "Baggy" },
    },
    sizes: { XS: 7, S: 14, M: 13, L: 6 },
    featured: true,
  },
  {
    id: "prod-btm-02",
    slug: "sol-btm-02",
    name: "SOLANO Washed Charcoal Parachute Cargo",
    subtitle: "Ultra-Baggy Multi-Pocket Twill",
    description:
      "Celana kargo parasut super baggy warna abu arang pudar dengan kantong lipat bervolume di kedua sisi paha dan kelim lebar yang jatuh menumpuk keren di atas sneakers.",
    gender: "women",
    category: "bottoms",
    priceIdr: 679000,
    colorName: "Washed Charcoal",
    colorHex: "#2F3136",
    fabricSpec: "11oz Washed Cotton-Nylon Parachute Twill",
    fitNote: "Ultra-baggy wide leg — siluet longgar khas Y2K streetwear",
    imageUrl: "/images/products/sol-btm-02.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-btm-02.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-btm-02.png", zIndex: 20, fitStyle: "Baggy" },
    },
    sizes: { XS: 8, S: 16, M: 14, L: 7 },
    featured: true,
  },
  {
    id: "prod-btm-03",
    slug: "sol-btm-03",
    name: "SOLANO Cream Wide Parachute Cargo",
    subtitle: "Relaxed Utility Cargo — Warm Ecru",
    description:
      "Versi warna warm cream ecru dari kargo lebar SOLANO dengan kantong utilitas besar. Memberi kontras terang yang bersih saat dipadukan dengan baby tee cokelat atau hoodie charcoal.",
    gender: "women",
    category: "bottoms",
    priceIdr: 669000,
    colorName: "Warm Cream Ecru",
    colorHex: "#E6DFD1",
    fabricSpec: "Water-Repellent Crinkle Cotton-Nylon",
    fitNote: "Baggy puddle-hem drape — ringan dan nyaman dipakai seharian",
    imageUrl: "/images/products/sol-btm-03.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-btm-03.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-btm-03.png", zIndex: 20, fitStyle: "Baggy" },
    },
    sizes: { XS: 6, S: 13, M: 12, L: 6 },
    featured: true,
  },

  // ======================= SEPATU (3 SKUs) =======================
  {
    id: "prod-shs-01",
    slug: "sol-shs-01",
    name: "SOLANO Metallic Silver Mesh Runner",
    subtitle: "Y2K Tech Runner — Silver / White",
    description:
      "Sneakers runner retro-tech berbahan open mesh putih dengan panel perak metalik dan sol chunky empuk. Sepatu andalan yang menahan kelim celana baggy dengan proporsi ideal.",
    gender: "women",
    category: "footwear",
    priceIdr: 1199000,
    colorName: "Metallic Silver / White",
    colorHex: "#D8DADF",
    fabricSpec: "Breathable Mesh + Metallic Synthetic Overlays + EVA Sole",
    fitNote: "Chunky runner profile — true to size EU 36–41",
    imageUrl: "/images/products/sol-shs-01.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-shs-01.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-shs-01.png", zIndex: 10, fitStyle: "Chunky" },
    },
    sizes: { "36": 5, "37": 8, "38": 10, "39": 9, "40": 7, "41": 4 },
    featured: true,
  },
  {
    id: "prod-shs-02",
    slug: "sol-shs-02",
    name: "SOLANO Chunky Platform Black Loafers",
    subtitle: "Lug-Sole Matte Leather Street Derby",
    description:
      "Sepatu platform loafer/derby kulit matte hitam ber-sol lug tebal bergaya Seoul grunge. Menambah tinggi ~4 cm dan langsung mengunci tampilan dengan wide denim maupun parachute cargo.",
    gender: "women",
    category: "footwear",
    priceIdr: 1299000,
    colorName: "Matte Black",
    colorHex: "#161618",
    fabricSpec: "Full-Grain Matte Leather + Heavy Rubber Lug Sole",
    fitNote: "Structured chunky platform — true to size EU 36–41",
    imageUrl: "/images/products/sol-shs-02.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-shs-02.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-shs-02.png", zIndex: 10, fitStyle: "Structured" },
    },
    sizes: { "36": 4, "37": 7, "38": 9, "39": 9, "40": 6, "41": 4 },
    featured: true,
  },
  {
    id: "prod-shs-03",
    slug: "sol-shs-03",
    name: "SOLANO Suede Platform Mule",
    subtitle: "Cozy Acubi Slip-On Clog — Warm Taupe",
    description:
      "Mule suede ujung bulat ber-sol platform berwarna taupe hangat khas gaya Acubi kasual. Super ringan dan tampak manis menyembul dari balik celana cargo maupun wide flare jeans.",
    gender: "women",
    category: "footwear",
    priceIdr: 899000,
    colorName: "Warm Taupe Suede",
    colorHex: "#9C8D7E",
    fabricSpec: "Soft Split Suede + Lightweight EVA Platform",
    fitNote: "Relaxed slip-on platform — true to size EU 36–41",
    imageUrl: "/images/products/sol-shs-03.jpg",
    tryonLayerUrl: "/images/tryon/layers/female/sol-shs-03.png",
    tryonFit: {
      female: { layerUrl: "/images/tryon/layers/female/sol-shs-03.png", zIndex: 10, fitStyle: "Relaxed" },
    },
    sizes: { "36": 6, "37": 9, "38": 10, "39": 8, "40": 6, "41": 4 },
    featured: true,
  },
];
