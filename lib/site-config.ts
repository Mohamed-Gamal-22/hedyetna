export const siteConfig = {
  brandName: "هديتنا",
  logoPath: "/images/hadeyetna-logo.png",
  priceOriginal: 0,
  priceDiscounted: 0,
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
  galleryImages: [],
};

export const products: { name: string; description: string; image: string }[] = [];
