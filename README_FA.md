# سرور آنلاین زاگرس سیتی

این پروژه یک سرور WebSocket آزمایشی برای اتاق مشترک با ظرفیت حداکثر ۳۰ اتصال هم‌زمان است.

## استقرار در Render
- New → Web Service
- مخزن GitHub همین پروژه را انتخاب کنید.
- Runtime: Node
- Build Command: `npm install`
- Start Command: `npm start`
- در پلن رایگان، سرور ممکن است در زمان بی‌فعالیتی متوقف شود.

پس از Deploy، آدرس HTTPS سرویس را به WSS تبدیل کنید:
`https://your-service.onrender.com` → `wss://your-service.onrender.com`

بررسی سلامت:
`https://your-service.onrender.com/health`

## پیام‌های WebSocket
کلاینت پس از اتصال:
```json
{"type":"join","name":"نام بازیکن","avatar":"default"}
```
ارسال موقعیت:
```json
{"type":"move","x":1,"y":0,"z":2,"rotation":0.5}
```
پیام‌های دریافتی: `welcome`, `joined`, `playerJoined`, `playerUpdated`,
`playerMoved`, `playerLeft`, `count`, `full`.

## مهم
این سرور فقط حضور و موقعیت بازیکنان را همگام می‌کند؛ هنوز سیستم حساب کاربری،
ذخیره‌سازی ابری، ضدتقلب، چت و اعتبارسنجی اقتصاد بازی ندارد. اطلاعات سکه و
خریدها را از کلاینت به‌عنوان داده معتبر قبول نکنید. برای استفاده عمومی باید
احراز هویت و اعتبارسنجی سمت سرور اضافه شود.
