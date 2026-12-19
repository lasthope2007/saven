import type { Listing } from "@prisma/client";
import { personal } from "@/lib/actions";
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
        تصویر تا ۳ مگابایت
        <input
          type="file"
          name="file"
          accept="image/png,image/webp,image/jpeg"
        />
      </label>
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
