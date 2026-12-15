# Pengaturan halaman tindakan email Firebase

Halaman `docs/auth-action.html` menyediakan antarmuka khusus untuk permintaan reset password, penggantian password, verifikasi email, pemulihan email, dan konfirmasi email baru.

## Wajib dilakukan di Firebase Console

1. Buka Firebase Console → Authentication → Templates.
2. Pada template **Email address verification**, atur URL tindakan kustom ke alamat publik `/auth-action.html` pada domain website RT.
3. Lakukan hal yang sama pada template **Password reset**.
4. Jika digunakan, atur template **Email address recovery** dan **Email address change** ke URL yang sama.
5. Pada Authentication → Settings → Authorized domains, pastikan domain website sudah terdaftar.
6. Sesuaikan nama pengirim, subjek, dan isi email pada masing-masing template. Logo/HTML email penuh tidak dapat diatur melalui kode halaman ini; gunakan penyedia email khusus jika menginginkan template HTML bermerek.

## Pengujian sebelum produksi

- Daftarkan akun uji dengan email yang dapat diakses.
- Klik tautan verifikasi dan pastikan halaman menampilkan status berhasil.
- Minta reset password, buka email, lalu buat password baru.
- Uji tautan yang sudah dipakai dan tautan kedaluwarsa.
- Pastikan akun yang emailnya terverifikasi tetapi status Firestore masih MENUNGGU tetap tidak dapat login sampai disetujui pengurus.

## Catatan

URL tindakan kustom harus memakai domain yang sudah diotorisasi Firebase. Jangan menebak alamat GitHub Pages; gunakan domain website yang benar-benar aktif.
