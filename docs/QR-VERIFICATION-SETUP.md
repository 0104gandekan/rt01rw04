# QR Pengesahan Surat RT 01 RW 04

Fitur ini menambahkan QR unik pada PDF surat resmi dan surat peminjaman aset. QR membuka `verify.html?id=...`, yang membaca satu dokumen `suratVerifikasi/{id}` dari Firestore. PDF juga diberi sidik digital SHA-256; warga dapat mengunggah PDF di halaman verifikasi untuk mencocokkan hash.

## Komponen yang diubah

- `apps-script/PdfService.gs`: menambahkan QR ke PDF dan menghitung SHA-256 dari byte PDF final.
- `docs/js/v6-api.js`: membuat ID verifikasi acak, membuat catatan verifikasi setelah PDF berhasil dibuat, dan menyimpan referensi verifikasi pada surat.
- `docs/verify.html`: halaman verifikasi publik dan pemeriksaan SHA-256.
- `firebase/firestore.rules`: mengizinkan pembacaan dokumen verifikasi berdasarkan ID saja; daftar seluruh koleksi ditolak.

## Status deployment yang sudah diperiksa

- Build/deployment GitHub Pages untuk commit fitur QR terakhir berstatus **success** pada 13 Desember 2026. Halaman yang diterbitkan: https://0104gandekan.github.io/rt01rw04/verify.html
- Build GitHub Pages tidak menerapkan Firestore Rules dan tidak memperbarui Google Apps Script. Dua hal tersebut masih harus dilakukan pada akun Firebase dan Apps Script pemilik project.

## Langkah aktivasi wajib

1. **Terapkan Firestore Rules** dari `firebase/firestore.rules` ke Firebase project `rt01-rw04-gandekan` melalui Firebase Console: https://console.firebase.google.com/project/rt01-rw04-gandekan/firestore/rules . Buka file [firestore.rules](../firebase/firestore.rules), salin seluruh isinya ke tab Rules, lalu klik Publish. Tanpa aturan ini, halaman verifikasi tidak dapat membaca dokumen QR.
2. **Perbarui Apps Script secara manual.** Buka project Apps Script yang deployment-nya dipakai aplikasi. Salin isi terbaru file [PdfService.gs](../apps-script/PdfService.gs) dari repository ke file `PdfService.gs` di editor Apps Script. Perubahan file di GitHub tidak otomatis memperbarui deployment Apps Script.
3. Simpan project Apps Script, jalankan otorisasi yang diminta untuk Google Docs, Google Drive, dan UrlFetchApp, lalu buat **deployment versi baru** sebagai Web App. Pertahankan URL deployment yang digunakan di `docs/js/firebase-config.js`.
4. GitHub Pages sudah menjalankan build/deployment terakhir dengan status success. Setelah selesai, pastikan halaman https://0104gandekan.github.io/rt01rw04/verify.html terbuka di browser.
5. Uji dengan menerbitkan satu surat percobaan. Pindai QR, pastikan status tampil VALID, lalu unggah PDF yang sama pada bagian pemeriksaan SHA-256. Ubah satu byte/simpan ulang PDF sebagai file berbeda untuk memastikan pemeriksaan menolak file yang hash-nya berubah.

## Catatan keamanan dan status

- Dokumen verifikasi publik hanya menampilkan nomor, jenis, tanggal, pejabat/jabatan, ID verifikasi, dan hash. Data UID pembuat dan ID file Drive tidak dibuka pada halaman publik.
- Aturan Firestore mengizinkan `get` satu dokumen verifikasi tetapi menolak `list` koleksi.
- QR dan SHA-256 membantu memeriksa catatan penerbitan serta integritas file; ini **bukan tanda tangan elektronik tersertifikasi PSrE**.
- QR pada PDF resmi dan PDF peminjaman aset sudah disiapkan. Laporan bulanan belum memakai QR surat.
- Alur peran pejabat terpisah (Ketua RT, Ketua RW, Bendahara, Sekretaris) dan integrasi penyedia PSrE memerlukan tahap konfigurasi/implementasi berikutnya. Jangan menyebut tanda tangan gambar sebagai TTE tersertifikasi.
