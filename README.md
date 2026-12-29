# Courierwaale website

**Dekhne ke liye:** `Start Website.bat` par double click karein, ya `npm start` chala kar http://localhost:8080 kholein.

**Enquiries:** `/admin/` kholein. Yahan har booking dikhti hai, status badal sakte hain, Excel file download kar sakte hain. Settings me email copy aur naya password set hota hai.

**Address, hours, email, map link, website URL jodna:** `site.config.json` bharein, phir `npm run build`. Khaali fields website par nahi dikhte.

**Text badalna:** `src/pages/` me har page ki file hai. Badalne ke baad `npm run build`. `public/` ko seedha edit na karein.

**Live karna:** PHP 8.1+ wali kisi bhi hosting par `public/` ke andar ki saari files `public_html` me upload karein. `api/_data` folder writable hona chahiye. Update karte waqt server ka `api/_data` folder overwrite na karein, usme enquiries hain.

**Password bhool gaye:** `php -r "require 'public/api/lib.php'; with_file(SETTINGS, function(&$d){ $d['hash'] = password_hash('NAYA-PASSWORD', PASSWORD_DEFAULT); });"`

Credits: "Logistics" animation by Amar nana, LottieFiles (Lottie Simple License). Coastlines: Natural Earth. Three.js, GSAP, Lenis, lottie-web, Sofia Sans.
