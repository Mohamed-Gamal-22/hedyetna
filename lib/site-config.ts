export const siteConfig = {
  brandName: "هديتنا",
  logoPath: "/images/hadeyetna-logo.png",
  priceOriginal: 319,
  priceDiscounted: 319,
  currency: "جنيه",
  deliveryFee: 25,
  showDeliveryOnPage: true,
  deliveryAreas: ["القاهرة", "الجيزة", "6 أكتوبر", "الشيخ زايد"],
  countdown: {
    mode: "per-visitor" as "per-visitor" | "fixed",
    durationHours: 24,
    fixedEndDate: "2027-03-01T23:59:59+02:00",
    onExpire: "restore-original-price" as "restore-original-price" | "keep",
  },
  galleryImages: [
    ...Array.from({ length: 8 }, (_, index) => ({ src: `/images/slider/gift-${index + 1}.jpeg`, alt: `صورة منتجات هديتنا ${index + 1}` })),
  ],
};

export const products = [
  { name: "سجادة صلاة", description: "لسجدة ووقت هادي في يومك.", image: "/images/items/prayer-mat.svg" },
  { name: "سبحة", description: "للذكر والتسبيح في رمضان.", image: "/images/items/tasbih.svg" },
  { name: "مصحف", description: "رفيق للتلاوة والتدبر في رمضان.", image: "/images/items/quran.svg" },
  { name: "مسك", description: "رائحة جميلة تضيف لمسة من الانتعاش.", image: "/images/items/incense.svg" },
  { name: "فانوس رمضان", description: "زينة رمضانية تنوّر أجواء البيت.", image: "/images/items/incense-burner.svg" },
];
