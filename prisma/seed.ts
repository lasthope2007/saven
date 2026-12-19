import "dotenv/config";
import { db } from "../lib/db";
import { slots, profiles, type Specs } from "../lib/rules";
const names: Specs = {
  phone: "گوشی موبایل",
  laptop: "لپ‌تاپ",
  earbuds: "هندزفری",
  parts: "قطعات کامپیوتر",
  ...slots,
  tablet: "تبلت",
  watch: "ساعت هوشمند",
  tv: "تلویزیون",
  gaming: "لوازم بازی",
  network: "شبکه",
  console: "کنسول بازی",
  camera: "دوربین",
  mic: "میکروفون",
  accessories: "لوازم جانبی",
};
const fields: Specs = {
  screen: "نمایشگر",
  storage: "حافظه داخلی",
  ram: "رم",
  chip: "پردازنده",
  weight: "وزن",
  battery: "شارژدهی",
  anc: "حذف نویز",
  panel: "نوع پنل",
  refresh: "نرخ نوسازی",
  socket: "سوکت",
  chipsets: "چیپست‌ها",
  cores: "هسته",
  watts: "توان (وات)",
  length: "طول (میلی‌متر)",
  vram: "حافظه گرافیکی",
  forms: "فرم‌های قابل نصب",
  clearance: "فضای کارت (میلی‌متر)",
  chipset: "چیپست",
  memory: "نسل حافظه",
  maxRam: "حداکثر رم (GB)",
  form: "فرم",
  interfaces: "اتصالات",
  capacity: "ظرفیت (GB)",
  interface: "اتصال",
  sockets: "سوکت‌ها",
  usage: "کاربری",
};
const [game, code, , design, general] = profiles;
const rows: [string, string, string, string, number, Specs][] = [
  [
    "laptop",
    "Apple",
    "MacBook Air M3",
    "سبک برای رفت‌وآمد و برنامه‌نویسی",
    999,
    {
      screen: "13.6″",
      ram: "16 GB",
      storage: "256 GB",
      chip: "M3",
      weight: "1.24 kg",
      usage: code + "," + general,
    },
  ],
  [
    "phone",
    "Apple",
    "iPhone 14 Pro",
    "نمایشگر روان برای عکاسی و کار روزمره",
    829,
    {
      screen: "6.1″",
      storage: "128 GB",
      chip: "A16 Bionic",
      refresh: "120 Hz",
      usage: general + "," + design,
    },
  ],
  [
    "earbuds",
    "Apple",
    "AirPods Pro 2",
    "حذف نویز برای رفت‌وآمد روزانه",
    189,
    { anc: "دارد", usage: general },
  ],
  [
    "monitor",
    "Samsung",
    "Odyssey G5",
    "تصویر عریض برای بازی",
    299,
    { screen: "34″", panel: "VA", refresh: "165 Hz", usage: game },
  ],
  [
    "headphones",
    "Sony",
    "WH-1000XM5",
    "هدفون دورگوشی با حذف نویز",
    279,
    { anc: "دارد", usage: general },
  ],
  [
    "cpu",
    "AMD",
    "Ryzen 5 7600",
    "پردازنده شش هسته‌ای",
    189,
    {
      socket: "AM5",
      chipsets: "B650,X670",
      cores: "6",
      watts: "65",
      usage: game + "," + code,
    },
  ],
  [
    "gpu",
    "MSI",
    "RTX 4060 Ventus 2X",
    "کارت دو فن برای سیستم بازی",
    299,
    { length: "199", watts: "115", vram: "8 GB", usage: game },
  ],
  [
    "case",
    "NZXT",
    "H5 Flow",
    "کیس با پنل شیشه‌ای",
    99,
    { forms: "ATX,mATX", clearance: "365", usage: game },
  ],
  [
    "phone",
    "Samsung",
    "Galaxy S24",
    "گوشی جمع‌وجور برای استفاده روزمره",
    699,
    { screen: "6.2″", storage: "256 GB", refresh: "120 Hz", usage: general },
  ],
  [
    "laptop",
    "Lenovo",
    "IdeaPad Slim 3",
    "فضای ذخیره‌سازی بیشتر برای درس و کار",
    529,
    {
      screen: "15.6″",
      ram: "16 GB",
      storage: "512 GB",
      usage: code + "," + general,
    },
  ],
  [
    "board",
    "MSI",
    "B650 Gaming Plus",
    "مادربرد پلتفرم AM5",
    159,
    {
      socket: "AM5",
      chipset: "B650",
      memory: "DDR5",
      maxRam: "128",
      form: "ATX",
      interfaces: "M.2,SATA",
      usage: game,
    },
  ],
  [
    "ram",
    "Corsair",
    "Vengeance DDR5",
    "کیت حافظه دو کاناله",
    99,
    { memory: "DDR5", capacity: "32", usage: game + "," + code },
  ],
  [
    "ssd",
    "Samsung",
    "990 Pro",
    "حافظه پرسرعت داخلی",
    119,
    { interface: "M.2", capacity: "1000", usage: game },
  ],
  [
    "psu",
    "Corsair",
    "RM650",
    "منبع تغذیه ماژولار",
    99,
    { watts: "650", usage: game },
  ],
  [
    "cooler",
    "DeepCool",
    "AK400",
    "خنک‌کننده بادی",
    35,
    { sockets: "AM5,LGA1700", usage: game },
  ],
  [
    "cpu",
    "Intel",
    "Core i5-12400",
    "پردازنده شش هسته‌ای",
    148,
    {
      socket: "LGA1700",
      chipsets: "B660,B760",
      cores: "6",
      watts: "65",
      usage: code,
    },
  ],
];
const slug = (i: number) =>
  rows[i][2].toLowerCase().replace(/[^a-z0-9]+/g, "-");
async function run() {
  if (
    process.env.ALLOW_LOCAL_SEED !== "yes" ||
    !["localhost", "127.0.0.1"].includes(
      new URL(process.env.DATABASE_URL!).hostname,
    )
  )
    throw Error("Local demo only");
  await db.$transaction(
    async (tx) => {
      if (
        (await tx.category.count()) ||
        (await tx.product.count()) ||
        (await tx.exchangeRate.count())
      )
        throw Error("Use an empty local database");
      for (const [key, name] of Object.entries(names)) {
        const keys = new Set(
          rows.filter((r) => r[0] === key).flatMap((r) => Object.keys(r[5])),
        );
        await tx.category.create({
          data: {
            slug: key,
            name,
            parentId: [
              "cpu",
              "gpu",
              "board",
              "ram",
              "ssd",
              "hdd",
              "case",
              "psu",
              "cooler",
            ].includes(key)
              ? "parts"
              : null,
            fields: Object.fromEntries([...keys].map((k) => [k, fields[k]])),
          },
        });
      }
      await tx.setting.create({ data: { key: "demo", value: "yes" } });
      await tx.exchangeRate.create({
        data: {
          amount: 85000,
          event: { create: { action: "DEMO", target: "local" } },
        },
      });
      for (const [
        i,
        [categoryId, brand, model, summary, usd, specs],
      ] of rows.entries()) {
        const b = await tx.brand.upsert({
          where: { name: brand },
          create: { name: brand },
          update: {},
        });
        await tx.product.create({
          data: {
            slug: slug(i),
            name: brand + " " + model,
            model,
            brandId: b.id,
            categoryId,
            summary,
            images: ["/" + (i === 15 ? 5 : i) + ".webp"],
            usd,
            specs,
            demo: true,
            status: "PUBLISHED",
          },
        });
      }
      for (const i of [4, 3, 2, 1, 0])
        await tx.pick.create({
          data: {
            productId: slug(i),
            status: "PUBLISHED",
            title: [
              "بهترین ارزش خرید",
              "پیشنهاد ویژه",
              "انتخاب سردبیر",
              "پیشنهاد بازی",
              "انتخاب روز",
            ][i],
            reason: rows[i][3],
            audience: rows[i][5].usage,
            budget: "تا " + (rows[i][4] + 20) + " دلار",
            limits: [
              "فضای ذخیره‌سازی محدود",
              "حافظه داخلی غیرقابل ارتقا",
              "طراحی داخل گوش",
              "نیاز به میز عریض",
              "ابعاد بزرگ برای سفر",
            ][i],
            alternatives:
              i === 0
                ? rows[9][2]
                : i === 1
                  ? rows[8][2]
                  : "جایگزین هم‌رده ثبت نشده",
          },
        });
      await tx.selection.create({
        data: {
          kind: "BUILD",
          status: "PUBLISHED",
          title: "سیستم بازی میان‌رده",
          notes:
            "ترکیب شش هسته و ۳۲ گیگابایت رم برای بازی و کار هم‌زمان. برای پروژه‌های سنگین‌تر محدودیت حافظه گرافیکی را در نظر بگیرید.",
          profile: game,
          items: {
            create: [5, 10, 11, 6, 12, 13, 7, 14].map((i, position) => ({
              position,
              productId: slug(i),
            })),
          },
        },
      });
      await tx.article.create({
        data: {
          title: "پیش از انتخاب لپ‌تاپ چه چیزهایی را مقایسه کنیم؟",
          category: "راهنمای خرید",
          slug: "laptop-guide",
          status: "PUBLISHED",
          image: "/0.webp",
          tags: ["لپ‌تاپ"],
          products: { connect: [0, 9].map((i) => ({ slug: slug(i) })) },
          body: "## از برنامه‌های روزانه شروع کنید\n\nبرنامه‌هایی را که هم‌زمان باز می‌کنید بنویسید. پیش از انتخاب، حافظه مورد نیاز هر برنامه و امکان ارتقای رم را بررسی کنید.\n\n## وزن یا فضای بیشتر؟\n\nاگر هر روز لپ‌تاپ را حمل می‌کنید، وزن شارژر را هم حساب کنید. برای آرشیو عکس و ویدیو، هزینه یک حافظه جانبی را به بودجه اضافه کنید.",
        },
      });
    },
    { timeout: 30000 },
  );
}
run().finally(() => db.$disconnect());
