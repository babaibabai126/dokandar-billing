# দোকানদার ভাণ্ডার / Dokandar Bhandar

Bangla + English billing software for small shops — with GST & Non-GST bills, payment modes, and inventory management. Mobile-first design.

ছোট দোকানের জন্য বাংলা + English বিলিং সফটওয়্যার — জিএসটি ও সাধারণ বিল, পেমেন্ট মাধ্যম এবং ইনভেন্টরি (স্টক) ব্যবস্থাপনা সহ। মোবাইল-ফার্স্ট ডিজাইন।

## Features / ফিচার

- **Dual language** — বাংলা by default, English switchable; bills print in the chosen language (shop name & item names shown in both languages) / বাংলা ডিফল্ট, চাইলে English — বিল দুই ভাষাতেই প্রিন্ট হয়
- **GST bill** with CGST + SGST split and rate-wise tax summary; **Non-GST bill** mode / জিএসটি বিল (CGST+SGST বিভাজন) ও সাধারণ বিল
- **Price with or without GST** — setting to treat entered price as GST-inclusive / দাম জিএসটি-সহ বা ছাড়া — দুটোই সেটিংসে বদলানো যায়
- **Payment methods**: Cash (নগদ), UPI, Card, Bank, Due (বাকি) with partial payment tracking / আংশিক জমাসহ বাকির হিসাব
- **Inventory**: products in Bangla + English, units, GST rate, stock alerts; stock auto-deducts on sale and returns on bill cancel / স্টক অটো কমবে, বিল বাতিল হলে ফেরত যোগ হবে
- **PIN login** with 30-day session — browser back button never logs you out / ব্যাক বাটন চাপলে আর বার বার লগআউট হবে না
- **Printable 80mm receipt** / ৮০ মিমি থার্মাল রিসিপ্ট প্রিন্ট
- Dashboard: today/month sales, dues, payment split, low stock / আজকের ও মাসের বিক্রি, বাকি, কম স্টক
- Bill history with search, type filter, pagination / বিল তালিকা, সার্চ ও ফিল্টার
- Draft bill survives page refresh / পেজ রিফ্রেশ হলেও খসড়া বিল থাকবে

## Tech / টেকনোলজি

Next.js 16 (App Router) • React 19 • Tailwind CSS 4 • Prisma + SQLite • TypeScript

## Run locally / চালান

```bash
npm install
npx prisma db push     # create the SQLite database / ডাটাবেস তৈরি
npm run dev            # http://localhost:3000
```

Default PIN / ডিফল্ট পিন: **1234** (change in Settings / সেটিংস থেকে বদলান)

Production / প্রোডাকশন:

```bash
npm run build && npm start
```

The database file lives at `prisma/dev.db` (git-ignored). Back it up to keep your bills safe.
`prisma/dev.db` ফাইলেই সব ডেটা থাকে — নিয়মিত ব্যাকআপ নিন।

## Project structure / প্রজেক্ট স্ট্রাকচার

```
app/(main)/        → dashboard, new bill, bills, inventory, settings (auth-guarded)
app/login/         → PIN keypad login
app/api/           → auth, products, bills, settings, stats
components/        → LangProvider (bn/en), Receipt, icons
lib/               → i18n dictionary, GST math, auth sessions, seed data
prisma/            → schema (Product, Bill, BillItem, Session, Setting)
```
