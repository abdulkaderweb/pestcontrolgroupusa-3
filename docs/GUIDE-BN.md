# সাইট চালানোর ছোট গাইড

## ১. ফর্মের ইমেইল বদলানো
ফাইল: `php/form-emails.php` (শুধু এই একটাই)।
- `pages`: পেজ ধরে। `'/massachusetts/*'` লিখলে ওই স্টেটের সব পেজ
- `forms`: ফর্মের নাম ধরে (যেমন `contact`)
- `default`: উপরের কোনোটা না মিললে এখানে যাবে
- একাধিক ইমেইল: `['one@example.com', 'two@example.com']`

ফর্মের জন্য **MySQL বা phpMyAdmin লাগে না**। শুধু PHP আর একটা চালু মেইলবক্স লাগে।

## ২. নতুন পেজ যোগ করা
1. ছবি `images-src/` ফোল্ডারে রাখুন। প্রথমবার `npm install`, তারপর `npm run images`
2. `content/images.json` ফাইলে ছবিটার `alt` লিখুন
3. `content/pages/_templates/` থেকে `state`, `city` বা `service` ফাইল কপি করে `content/pages/` এর ভেতরে রাখুন
4. title, description, H1 আর লেখা ওই জায়গার জন্য আলাদা করে লিখুন
5. `npm run build` চালান

Schema, canonical, sitemap আর Service Areas পেজের লিংক নিজে থেকেই তৈরি হয়।
একই title, ভাঙা লিংক, alt ছাড়া ছবি বা প্রায় কপি করা শহরের পেজ থাকলে বিল্ড থেমে যায় এবং কোন ফাইলে সমস্যা সেটা বলে।
অসম্পূর্ণ পেজে `"draft": true` দিন, তাহলে সেটা প্রকাশ হবে না।

## ৩. ফোন নম্বর, মেনু, ফুটার, সোশ্যাল লিংক
ফাইল: `content/site.json`

## ৪. GitHub প্রিভিউ
`main` ব্রাঞ্চে push করলেই প্রিভিউ আপডেট হয়। প্রথমবার GitHub-এ: **Settings → Pages → Source: GitHub Actions**।
- প্রিভিউতে noindex দেওয়া আছে, যাতে Google এটা না দেখায়
- GitHub Pages-এ PHP চলে না, তাই প্রিভিউ থেকে ফর্মের ইমেইল যায় না

## ৫. হোস্টিং (Hostinger) যুক্ত করা
**আগে বর্তমান WordPress সাইটের পুরো ব্যাকআপ নিন।** প্রথমে একটা টেস্ট সাবডোমেইনে করে দেখুন।
1. GitHub: **Settings → Secrets and variables → Actions → Variables** এ `LIVE` নামে ভ্যারিয়েবল দিন, মান `1`। পরের push থেকে `deploy` নামে একটা ব্রাঞ্চ তৈরি হবে
2. Hostinger hPanel-এর **Git** অংশে রিপোজিটরি আর `deploy` ব্রাঞ্চ দিন। ফোল্ডার খালি থাকতে হবে
3. সেখানকার **Auto deployment** এর webhook লিংকটা GitHub-এর **Settings → Webhooks** এ বসান
4. `docs/pcg-mail-secrets.example.php` ফাইলটা File Manager দিয়ে `public_html` এর **এক ফোল্ডার উপরে** `pcg-mail-secrets.php` নামে রাখুন, আর নিজে মেইলবক্সের পাসওয়ার্ড বসান। এই ফাইল কখনো GitHub-এ দেবেন না
5. ফর্ম থেকে একটা টেস্ট মেসেজ পাঠান। ইমেইল ব্যর্থ হলে মেসেজটা ওই একই জায়গার `form-backup` ফোল্ডারে জমা থাকে

এরপর `main` এ push করলেই লাইভ সাইট আপডেট হবে।
