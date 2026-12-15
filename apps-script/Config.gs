const V6_VERSION = '6.1.0';
const ROOT_FOLDER_NAME = 'RT01_RW04_DIGITAL';
const PROP = {
  FIREBASE_PROJECT_ID: 'FIREBASE_PROJECT_ID',
  FIREBASE_WEB_API_KEY: 'FIREBASE_WEB_API_KEY',
  ROOT_FOLDER_ID: 'ROOT_FOLDER_ID',
  SPREADSHEET_ID: 'SPREADSHEET_ID',
  FCM_CLIENT_EMAIL: 'FCM_CLIENT_EMAIL',
  FCM_PRIVATE_KEY: 'FCM_PRIVATE_KEY'
};

// Isi dua nilai berikut sekali sebelum menjalankan setupV6(). API key Firebase Web bukan secret,
// tetapi jangan pernah menaruh FCM private key di source code.
const V6_SETUP = {
  FIREBASE_PROJECT_ID: 'PASTE_FIREBASE_PROJECT_ID',
  FIREBASE_WEB_API_KEY: 'PASTE_FIREBASE_WEB_API_KEY',
  ROOT_FOLDER_ID: '1uNxiY7y_cKzEGqsFkuOHXqmWYrq6NIAM',
  SPREADSHEET_ID: '10io88Vu87n2QNKhTLSK7rlBnzYwbXhSJG7tLmu2Ii3s'
};

function setupV6(){
  if(String(V6_SETUP.FIREBASE_PROJECT_ID).indexOf('PASTE_')===0) throw new Error('Isi V6_SETUP.FIREBASE_PROJECT_ID di Config.gs.');
  if(String(V6_SETUP.FIREBASE_WEB_API_KEY).indexOf('PASTE_')===0) throw new Error('Isi V6_SETUP.FIREBASE_WEB_API_KEY di Config.gs.');
  const p=PropertiesService.getScriptProperties();
  p.setProperty(PROP.FIREBASE_PROJECT_ID,String(V6_SETUP.FIREBASE_PROJECT_ID));
  p.setProperty(PROP.FIREBASE_WEB_API_KEY,String(V6_SETUP.FIREBASE_WEB_API_KEY));
  if(String(V6_SETUP.ROOT_FOLDER_ID||'').trim()){
    const folder=DriveApp.getFolderById(String(V6_SETUP.ROOT_FOLDER_ID).trim());
    folder.getName(); // Pastikan folder ID valid dan akun Apps Script memiliki akses.
    p.setProperty(PROP.ROOT_FOLDER_ID,String(V6_SETUP.ROOT_FOLDER_ID).trim());
  }
  const root=ensureRootFolder_();
  ['Pengurus','Ronda','Posyandu','Kegiatan','Aduan','Asset','Dokumen','Surat','Laporan','Signature','Branding','Warga'].forEach(n=>ensureChildFolder_(root,n));
  return {ok:true,version:V6_VERSION,rootFolderId:root.getId(),message:'V6 Google Drive service siap.'};
}

function configureDriveRoot(){
  const id=String(V6_SETUP.ROOT_FOLDER_ID||'').trim();
  if(!id) throw new Error('Isi V6_SETUP.ROOT_FOLDER_ID terlebih dahulu.');
  const root=DriveApp.getFolderById(id);
  const name=root.getName(); // Memastikan folder valid dan dapat diakses akun Apps Script.
  PropertiesService.getScriptProperties().setProperty(PROP.ROOT_FOLDER_ID,id);
  ['Pengurus','Ronda','Posyandu','Kegiatan','Aduan','Asset','Dokumen','Surat','Laporan','Signature','Branding','Warga'].forEach(n=>ensureChildFolder_(root,n));
  return {ok:true,rootFolderId:id,rootFolderName:name,message:'Folder utama Google Drive berhasil dikonfigurasi.'};
}

function configureSpreadsheet(){
  const id=String(V6_SETUP.SPREADSHEET_ID||'').trim();
  if(!id) throw new Error('Isi V6_SETUP.SPREADSHEET_ID terlebih dahulu.');
  const ss=SpreadsheetApp.openById(id);
  const tabs={
    'Data Warga':['UID','Nama','NIK','No KK','Alamat','RT/RW','Status','Tanggal Daftar'],
    'Pengurus':['UID','Nama','Jabatan','No HP','Email','Status'],
    'Kas Masuk':['ID Transaksi','Tanggal','Nama','Kategori','Keterangan','Nominal','Pencatat'],
    'Kas Keluar':['ID Transaksi','Tanggal','Kategori','Keterangan','Nominal','Pencatat'],
    'Iuran Warga':['ID','Periode','Nama Warga','Jenis Iuran','Nominal','Status','Tanggal Bayar'],
    'Laporan Bulanan':['ID Laporan','Jenis','Periode','Status','Dibuat Oleh','Disetujui Oleh','Tanggal','URL PDF'],
    'Inventaris':['ID Aset','Nama Aset','Kategori','Jumlah','Kondisi','Lokasi','Status'],
    'Surat':['ID Surat','Nomor Surat','Jenis','Pemohon','Status','Tanggal','URL PDF'],
    'Aktivitas':['Waktu','Pengguna','Aksi','Modul','Keterangan']
  };
  Object.keys(tabs).forEach(name=>{
    let sh=ss.getSheetByName(name);
    if(!sh) sh=ss.insertSheet(name);
    if(sh.getLastRow()===0){sh.getRange(1,1,1,tabs[name].length).setValues([tabs[name]]);sh.setFrozenRows(1);sh.getRange(1,1,1,tabs[name].length).setFontWeight('bold');}
  });
  // Data demo pengurus hanya dimasukkan bila tab masih berisi header saja.
  // Ini bukan akun login Firebase; UID/email tetap kosong sampai akun autentik dibuat.
  const pengurus=ss.getSheetByName('Pengurus');
  if(pengurus && pengurus.getLastRow()===1){
    const demo=[
      ['', 'Imam Abdillah', 'KETUA_RT', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Mutirah', 'SEKRETARIS', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Narsiti', 'BENDAHARA', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Suwandi', 'BPD', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Sigit Prosetyo', 'KADUS', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Momod', 'MODERATOR', '', '', 'DEMO - BELUM LOGIN'],
      ['', 'Admin Demo', 'ADMIN', '', '', 'DEMO - BELUM LOGIN']
    ];
    pengurus.getRange(2,1,demo.length,demo[0].length).setValues(demo);
  }
  PropertiesService.getScriptProperties().setProperty(PROP.SPREADSHEET_ID,id);
  return {ok:true,spreadsheetId:id,spreadsheetName:ss.getName(),sheets:Object.keys(tabs),message:'Spreadsheet berhasil dihubungkan dan tab database disiapkan.'};
}

function deploymentStatus(){
  const p=PropertiesService.getScriptProperties();
  return {
    ok:true,version:V6_VERSION,
    firebaseProjectConfigured:!!p.getProperty(PROP.FIREBASE_PROJECT_ID),
    firebaseApiKeyConfigured:!!p.getProperty(PROP.FIREBASE_WEB_API_KEY),
    rootFolderConfigured:!!p.getProperty(PROP.ROOT_FOLDER_ID),
    spreadsheetConfigured:!!p.getProperty(PROP.SPREADSHEET_ID),
    fcmConfigured:!!(p.getProperty(PROP.FCM_CLIENT_EMAIL)&&p.getProperty(PROP.FCM_PRIVATE_KEY))
  };
}
