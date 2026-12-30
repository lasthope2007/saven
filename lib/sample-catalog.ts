// Illustrative catalog. Prices are examples in USD, not live offers.
export const sampleProducts = [
  { slug: "macbook-air-m3", name: "MacBook Air M3", category: "laptop", label: "لپ‌تاپ", usd: 999, image: "/0.webp", summary: "لپ‌تاپی سبک برای کار روزمره، برنامه‌نویسی و سفر.", specs: ["نمایشگر ۱۳٫۶ اینچ", "رم ۱۶ گیگابایت", "حافظه ۲۵۶ گیگابایت"] },
  { slug: "iphone-14-pro", name: "iPhone 14 Pro", category: "phone", label: "گوشی موبایل", usd: 829, image: "/1.webp", summary: "گوشی با نمایشگر روان و دوربین مناسب عکاسی روزمره.", specs: ["نمایشگر ۶٫۱ اینچ", "حافظه ۱۲۸ گیگابایت", "تراشه A16 Bionic"] },
  { slug: "airpods-pro-2", name: "AirPods Pro 2", category: "earbuds", label: "هندزفری", usd: 189, image: "/2.webp", summary: "هندزفری بی‌سیم با قابلیت حذف نویز.", specs: ["حذف نویز فعال", "کیف شارژ همراه"] },
  { slug: "odyssey-g5", name: "Samsung Odyssey G5", category: "monitor", label: "مانیتور", usd: 299, image: "/3.webp", summary: "مانیتور عریض برای بازی و کار با چند پنجره.", specs: ["نمایشگر ۳۴ اینچ", "پنل VA", "نرخ نوسازی ۱۶۵ هرتز"] },
  { slug: "sony-wh-1000xm5", name: "Sony WH-1000XM5", category: "headphones", label: "هدفون", usd: 279, image: "/4.webp", summary: "هدفون دورگوشی بی‌سیم برای شنیدن موسیقی و سفر.", specs: ["حذف نویز فعال", "اتصال بی‌سیم"] },
  { slug: "ryzen-5-7600", name: "AMD Ryzen 5 7600", category: "cpu", label: "پردازنده", usd: 189, image: "/5.webp", summary: "پردازنده شش هسته‌ای برای سیستم دسکتاپ.", specs: ["۶ هسته", "سوکت AM5", "توان پایه ۶۵ وات"] },
  { slug: "rtx-4060-ventus", name: "MSI RTX 4060 Ventus 2X", category: "gpu", label: "کارت گرافیک", usd: 299, image: "/6.webp", summary: "کارت گرافیک دو فن برای بازی در وضوح Full HD.", specs: ["حافظه ۸ گیگابایت", "توان حدود ۱۱۵ وات"] },
  { slug: "nzxt-h5-flow", name: "NZXT H5 Flow", category: "case", label: "کیس", usd: 99, image: "/7.webp", summary: "کیس دسکتاپ با پنل جلویی مش برای گردش هوا.", specs: ["پشتیبانی از ATX و mATX", "پنل شیشه‌ای"] },
  { slug: "galaxy-s24", name: "Samsung Galaxy S24", category: "phone", label: "گوشی موبایل", usd: 699, image: "/8.webp", summary: "گوشی جمع‌وجور با نمایشگر AMOLED.", specs: ["نمایشگر ۶٫۲ اینچ", "حافظه ۲۵۶ گیگابایت", "نرخ نوسازی ۱۲۰ هرتز"] },
  { slug: "ideapad-slim-3", name: "Lenovo IdeaPad Slim 3", category: "laptop", label: "لپ‌تاپ", usd: 529, image: "/9.webp", summary: "لپ‌تاپ مناسب درس و کارهای روزانه.", specs: ["نمایشگر ۱۵٫۶ اینچ", "رم ۱۶ گیگابایت", "حافظه ۵۱۲ گیگابایت"] },
  { slug: "corsair-vengeance-ddr5", name: "Corsair Vengeance DDR5", category: "ram", label: "حافظه رم", usd: 99, image: "/11.webp", summary: "کیت حافظه دو کاناله برای دسکتاپ.", specs: ["حافظه ۳۲ گیگابایت", "نسل DDR5"] },
  { slug: "samsung-990-pro", name: "Samsung 990 Pro", category: "ssd", label: "حافظه SSD", usd: 119, image: "/12.webp", summary: "حافظه داخلی سریع برای نصب برنامه و بازی.", specs: ["ظرفیت ۱ ترابایت", "اتصال M.2"] },
] as const;
