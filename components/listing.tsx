import type { Listing } from "@prisma/client";
import { personal } from "@/lib/actions";
import Image from "next/image";
export function ListingForm({ item }: { item?: Listing }) {
  return (
    <form action={personal} className="fields">
      <input type="hidden" name="id" value={item?.id || ""} />
      <label>
        عنوان سیستم
        <input
          name="title"
          defaultValue={item?.title}
          minLength={2}
          maxLength={120}
          required
        />
      </label>
      <label>
        شهر
        <input
          name="city"
          defaultValue={item?.city}
          minLength={2}
          maxLength={120}
          required
        />
      </label>
      <label>
        قطعات و مشخصات
        <textarea
          name="parts"
          defaultValue={item?.parts}
          maxLength={3000}
          minLength={2}
          required
        />
      </label>
      <label>
        توضیحات
        <textarea
          name="description"
          defaultValue={item?.description}
          maxLength={4000}
          minLength={2}
          required
        />
      </label>
      <label>
        قیمت پیشنهادی (تومان)
        <input
          type="number"
          min="1"
          name="price"
          defaultValue={item?.price?.toString()}
        />
      </label>
      <label>
        پیوند تماس عمومی (HTTPS)
        <input
          dir="ltr"
          type="url"
          pattern="https://.*"
          name="contact"
          defaultValue={item?.contact}
          required
        />
      </label>
      <label>
        تا ۴ تصویر با مجموع حجم ۳ مگابایت
        <input
          type="file"
          multiple
          name="file"
          accept="image/png,image/webp,image/jpeg"
        />
      </label>
      {item?.images.map((url, i) => (
        <label key={url}>
          <Image
            unoptimized
            alt={"تصویر " + (i + 1)}
            src={url}
            width={120}
            height={90}
          />
          <input type="checkbox" name="removeImage" value={url} /> حذف تصویر
        </label>
      ))}
      <div>
        <p>
          پس از تأیید، این اطلاعات عمومی می‌شوند. فقط نام شهر را بنویسید.
          مسئولیت معاملات خارج از ساون با طرفین است.
        </p>
        <button className="primary" name="action" value="listing">
          ارسال برای بررسی
        </button>
      </div>
    </form>
  );
}
