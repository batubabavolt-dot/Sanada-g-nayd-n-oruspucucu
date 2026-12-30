# Sanada Günaydın Orspcucu

Node.js + Express + SQLite ile çalışan link kısaltma ve gizlilik dostu tıklanma analizi.

## Yerel kurulum
1. Node.js 20+ kur.
2. Bu klasörde terminal aç.
3. `npm install`
4. `.env.example` dosyasını `.env` olarak kopyala ve `ADMIN_PASSWORD` değerini güçlü, rastgele bir parola ile değiştir.
5. Terminalde `ADMIN_PASSWORD=senin-parolan BASE_URL=http://localhost:3000 npm start` çalıştır (Windows PowerShell: `$env:ADMIN_PASSWORD="parolan"; $env:BASE_URL="http://localhost:3000"; npm start`).
6. Tarayıcıda `http://localhost:3000` aç. Parolayı panelde gir.

## Gerçek internete yayınlama
Node.js uygulaması çalıştırabilen bir hosting/VPS gerekir. Hosting panelinde `ADMIN_PASSWORD`, `BASE_URL` ve kalıcı disk/volume ayarla. `BASE_URL` sitenin HTTPS alan adı olmalı. SQLite dosyasının kalıcı depolamada tutulduğunu doğrula. HTTPS kullanmadan gerçek ziyaretçilere açma.

## Gizlilik
IP adresi uygulama tarafından kaydedilmez. Ziyaret zamanı, cihaz sınıfı ve yönlendiren alan adı tutulur. Trafik sağlayıcısı/hosting erişim logları ayrıca IP tutabilir; hosting ayarlarını kontrol et. Kullanıcılarına takip linklerinin analiz amacıyla kullanıldığını açıkça bildir.
