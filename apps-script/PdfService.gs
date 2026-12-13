function generateLetterPdf_(p,actor){
  requireAdmin_(actor);
  const x=p.letter||{},c=p.config||{},v=p.verification||{};
  if(!v.id||!v.verifyUrl)throw new Error('Data QR pengesahan surat tidak lengkap.');
  const name=safeFileName_((x.jenis||'Surat')+'-'+(x.nama||'Warga')+'-'+Date.now()+'.pdf');
  const file=createPdfDoc_(name,'Surat',function(body){
    appendHeader_(body,c);
    body.appendParagraph(String(x.jenis||'SURAT KETERANGAN').toUpperCase()).setHeading(DocumentApp.ParagraphHeading.HEADING2).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    if(x.nomor)body.appendParagraph('Nomor: '+x.nomor).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    body.appendParagraph('');
    appendIdentity_(body,x);
    if(x.perihal)body.appendParagraph('Perihal: '+x.perihal).setBold(true);
    body.appendParagraph(String(x.isi||x.keperluan||'')).setLineSpacing(1.35);
    appendLetterSignatures_(body,c,x);
    appendVerificationBlock_(body,v);
  });
  return {ok:true,file:file};
}
function generateLoanPdf_(p,actor){
  requireAdmin_(actor);const x=p.loan||{},c=p.config||{},items=loanItems_(x),name=safeFileName_('Pernyataan-Peminjaman-'+(x.Nama||'Warga')+'-'+Date.now()+'.pdf');
  return {ok:true,file:createPdfDoc_(name,'Surat',function(body){
    appendHeader_(body,c);
    body.appendParagraph('SURAT PERNYATAAN PEMINJAMAN ASET').setBold(true).setFontSize(13).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    body.appendParagraph('Nomor: '+(x.NomorSurat||x.ID||'-')).setFontSize(9).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    body.appendParagraph('Saya yang bertanda tangan di bawah ini:');
    const ident=body.appendTable();[['Nama Peminjam',x.Nama],['Alamat',x.Alamat],['No. HP / WhatsApp',x.NoHP],['Periode',(x.TanggalMulai||'')+' s.d. '+(x.TanggalSelesai||'')+(x.LamaHari?' ('+x.LamaHari+' hari)':'')],['Keperluan',x.Keperluan]].forEach(r=>{const row=ident.appendTableRow();row.appendTableCell(r[0]);row.appendTableCell(': '+(r[1]||'-'))});
    body.appendParagraph('Dengan ini menyatakan meminjam aset milik '+(c.RT_NAME||'RT 01 RW 04')+' dengan rincian sebagai berikut:').setLineSpacing(1.25);
    const t=body.appendTable();const h=t.appendTableRow();['No','Nama Aset','Qty','Tarif/Hari','Biaya Sewa','Deposit'].forEach(v=>h.appendTableCell(v));items.forEach((it,i)=>{const row=t.appendTableRow();row.appendTableCell(String(i+1));row.appendTableCell(String(it.AssetNama||'-'));row.appendTableCell(String(it.Jumlah||0));row.appendTableCell(rupiah_(it.TarifHarian||0));row.appendTableCell(rupiah_(it.BiayaSewa||0));row.appendTableCell(rupiah_(it.DepositTotal!=null?it.DepositTotal:(Number(it.Deposit||0)*Number(it.Jumlah||0))))});
    body.appendParagraph('Total biaya sewa: '+rupiah_(x.BiayaSewa||0)+'    |    Total deposit: '+rupiah_(x.Deposit||0)+'    |    Total estimasi: '+rupiah_(x.TotalTagihan||0)).setBold(true).setFontSize(9).setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
    body.appendParagraph('Saya bersedia dan bertanggung jawab untuk:').setBold(true);const list=['Menjaga seluruh aset dengan baik selama masa peminjaman.','Menggunakan aset sesuai fungsi dan keperluan yang disampaikan.','Tidak memindahtangankan sebagian atau seluruh aset tanpa persetujuan pengurus.','Mengembalikan seluruh aset tepat waktu dalam kondisi baik, lengkap, dan sesuai jumlah yang dipinjam.','Bertanggung jawab atas kerusakan atau kehilangan setiap aset sesuai ketentuan Pengurus RT.'];list.forEach((v,i)=>body.appendListItem(v).setGlyphType(DocumentApp.GlyphType.NUMBER));
    body.appendParagraph('Pernyataan ini dibuat dengan sadar dan tanpa paksaan untuk dipatuhi sebagaimana mestinya.').setLineSpacing(1.35);
    body.appendParagraph((c.LETTER_CITY||'Pegandekan')+', '+Utilities.formatDate(new Date(),Session.getScriptTimeZone()||'Asia/Jakarta','dd MMMM yyyy')).setFontSize(9).setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
    appendThreeSignsWithImages_(body,[{title:'Peminjam Aset',name:x.Nama||'Peminjam',fileId:x.TandaTanganPeminjamFileId,url:x.TandaTanganPeminjamUrl},{title:'Bendahara',name:c.BENDAHARA||'Bendahara',fileId:c.SIGN_BENDAHARA_FILE_ID,url:c.SIGN_BENDAHARA_URL},{title:'Ketua '+(c.RT_NAME||'RT 01 RW 04'),name:c.KETUA_RT||'Ketua RT',fileId:c.SIGN_KETUA_FILE_ID,url:c.SIGN_KETUA_URL}]);
    appendVerificationBlock_(body,p.verification||{});
    if(c.LETTER_FOOTER)body.appendParagraph(String(c.LETTER_FOOTER)).setFontSize(7).setForegroundColor('#777777').setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  })}
}
function generateReportPdf_(p,actor){
  requireReportApprover_(actor);
  const r=p.report||{},c=p.config||{},type=String(r.type||'FINANCE').toUpperCase(),title=type==='FINANCE'?(c.REPORT_FINANCE_TITLE||'LAPORAN KEUANGAN BULANAN'):(c.REPORT_INVENTORY_TITLE||'LAPORAN INVENTARIS BULANAN'),name=safeFileName_(title+'-'+(r.period||'')+'.pdf'),stages=type==='FINANCE'?['BENDAHARA','KETUA_RT']:['SEKRETARIS','KETUA_RW','KETUA_RT'],approvals=p.approvals||[];
  const signerLabels={BENDAHARA:'Bendahara',SEKRETARIS:'Sekretaris',KETUA_RW:'Ketua RW',KETUA_RT:'Ketua RT - Verifikasi Terakhir'};
  const signers=stages.map(role=>{const a=approvals.find(x=>String(x.role||'').toUpperCase()===role)||{};return {title:signerLabels[role],name:a.name||'Menunggu persetujuan',fileId:a.signatureFileId||'',url:a.signatureUrl||''}});
  return {ok:true,file:createPdfDoc_(name,'Laporan',function(body){
    appendHeader_(body,c);body.appendParagraph(title).setHeading(DocumentApp.ParagraphHeading.HEADING2).setAlignment(DocumentApp.HorizontalAlignment.CENTER);body.appendParagraph('Periode: '+(r.periodLabel||r.period||'-')).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    const s=r.summary||{};body.appendParagraph(Object.keys(s).map(k=>k+': '+formatReportValue_(s[k])).join(' | ')).setBold(true);
    const rows=r.rows||[];if(rows.length){const keys=Object.keys(rows[0]).filter(k=>!['updatedAt','createdAt','updatedBy'].includes(k)).slice(0,8),t=body.appendTable(),h=t.appendTableRow();keys.forEach(k=>h.appendTableCell(k));rows.forEach(x=>{const tr=t.appendTableRow();keys.forEach(k=>tr.appendTableCell(String(x[k]??'')))})}
    body.appendParagraph('STATUS DOKUMEN: '+String(p.status||'DRAFT')).setBold(true).setFontSize(9);if(p.nextApprover)body.appendParagraph('Menunggu persetujuan: '+(signerLabels[p.nextApprover]||p.nextApprover)).setFontSize(8);
    if(signers.length===2)appendTwoSignsWithImages_(body,signers);else appendThreeSignsWithImages_(body,signers);
    appendVerificationBlock_(body,p.verification||{});if(c.LETTER_FOOTER)body.appendParagraph(String(c.LETTER_FOOTER)).setFontSize(7).setForegroundColor('#777777').setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  })};
}
function createPdfDoc_(fileName,category,build){
  const doc=DocumentApp.create(fileName.replace(/\.pdf$/i,'')),body=doc.getBody();
  build(body);doc.saveAndClose();
  const src=DriveApp.getFileById(doc.getId()),blob=src.getAs(MimeType.PDF).setName(fileName);
  const sha256=sha256Hex_(blob.getBytes()),root=ensureRootFolder_(),cat=ensureChildFolder_(root,category),d=new Date();
  const year=ensureChildFolder_(cat,String(d.getFullYear())),month=ensureChildFolder_(year,String(d.getMonth()+1).padStart(2,'0')),pdf=month.createFile(blob);
  src.setTrashed(true);
  const info=fileInfo_(pdf,false);info.sha256=sha256;return info;
}
function appendHeader_(body,c){
  const t=body.appendTable(),row=t.appendTableRow(),left=row.appendTableCell(),mid=row.appendTableCell(),right=row.appendTableCell();t.setBorderWidth(0);
  const logo=imageBlob_(c.LETTER_LOGO_FILE_ID,c.LETTER_LOGO_URL);if(logo){try{left.appendImage(logo).setWidth(58).setHeight(58)}catch(e){}}
  mid.appendParagraph(c.LETTER_ORG_NAME||'PENGURUS RT 01 RW 04').setBold(true).setFontSize(14).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  mid.appendParagraph(c.LETTER_ORG_SUBTITLE||'DUSUN II DESA PEGANDEKAN').setBold(true).setFontSize(10).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  mid.appendParagraph(c.LETTER_ADDRESS||'Kecamatan Kemangkon, Kabupaten Purbalingga').setFontSize(8).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  if(c.PHONE)mid.appendParagraph('Kontak: '+c.PHONE).setFontSize(8).setAlignment(DocumentApp.HorizontalAlignment.CENTER);right.appendParagraph('');body.appendHorizontalRule();body.appendHorizontalRule();
}
function loanItems_(x){if(Array.isArray(x.Items)&&x.Items.length)return x.Items;try{const a=JSON.parse(x.ItemsJson||'[]');if(Array.isArray(a)&&a.length)return a}catch(e){}return x.AssetNama?[{AssetID:x.AssetID||'',AssetNama:x.AssetNama,Jumlah:Number(x.Jumlah||1),TarifHarian:Number(x.TarifHarian||0),Deposit:Number(x.DepositPerUnit||0),BiayaSewa:Number(x.BiayaSewa||0),DepositTotal:Number(x.Deposit||0)}]:[]}
function rupiah_(v){return 'Rp '+Number(v||0).toLocaleString('id-ID')}
function driveIdFromUrl_(url){const s=String(url||''),m=s.match(/\/d\/([a-zA-Z0-9_-]{15,})/)||s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);return m?m[1]:''}
function imageBlob_(fileId,url){const id=fileId||driveIdFromUrl_(url);if(id){try{return DriveApp.getFileById(id).getBlob()}catch(e){}}if(url){try{const r=UrlFetchApp.fetch(url,{muteHttpExceptions:true,followRedirects:true});if(r.getResponseCode()<400)return r.getBlob()}catch(e){}}return null}
function appendThreeSignsWithImages_(body,sigs){const t=body.appendTable(),r1=t.appendTableRow(),r2=t.appendTableRow(),r3=t.appendTableRow();t.setBorderWidth(0);sigs.forEach(s=>{r1.appendTableCell(String(s.title||''));const cell=r2.appendTableCell();const blob=imageBlob_(s.fileId,s.url);if(blob){try{cell.appendImage(blob).setWidth(95).setHeight(52)}catch(e){cell.appendParagraph('\n\n')}}else cell.appendParagraph('\n\n');r3.appendTableCell(String(s.name||''))})}

function appendIdentity_(body,x){const rows=[['Nama Lengkap',x.nama||x.Nama],['Tempat/Tgl Lahir',x.tempatTanggalLahir||x.TempatTanggalLahir],['Jenis Kelamin',x.jenisKelamin||x.JenisKelamin],['Agama',x.agama||x.Agama],['NIK',x.nik||x.NIK],['Alamat',x.alamat||x.Alamat],['Keperluan',x.keperluan||x.Keperluan]].filter(r=>r[1]);if(!rows.length)return;const t=body.appendTable();rows.forEach(r=>{const tr=t.appendTableRow();tr.appendTableCell(r[0]);tr.appendTableCell(': '+r[1])})}
function appendClosing_(body,c,nama){
  body.appendParagraph('Demikian surat ini dibuat untuk dipergunakan sebagaimana mestinya.').setLineSpacing(1.35);
  appendTwoSignsWithImages_(body,[
    {title:'Pemohon / Pihak Terkait',name:nama||'Pemohon'},
    {title:'Ketua RT',name:c.KETUA_RT||'Ketua RT',fileId:c.SIGN_KETUA_FILE_ID,url:c.SIGN_KETUA_URL}
  ]);
}
function appendLetterSignatures_(body,c,x){
  const type=String(x.jenis||'').toLowerCase(),structured=type.startsWith('surat pengantar')||type.startsWith('surat keterangan');
  if(structured){
    appendFourSignsWithImages_(body,[
      {title:'Pemohon',name:x.nama||'Pemohon'},
      {title:'Sekretaris',name:c.SEKRETARIS||'Sekretaris',fileId:c.SIGN_SEKRETARIS_FILE_ID,url:c.SIGN_SEKRETARIS_URL},
      {title:'Ketua RT - Verifikasi Terakhir',name:c.KETUA_RT||'Ketua RT',fileId:c.SIGN_KETUA_FILE_ID,url:c.SIGN_KETUA_URL},
      {title:'Mengetahui, Ketua RW',name:c.KETUA_RW||'Ketua RW'}
    ]);
  }else{
    appendTwoSignsWithImages_(body,[
      {title:'Sekretaris',name:c.SEKRETARIS||'Sekretaris',fileId:c.SIGN_SEKRETARIS_FILE_ID,url:c.SIGN_SEKRETARIS_URL},
      {title:'Ketua RT - Verifikasi Terakhir',name:c.KETUA_RT||'Ketua RT',fileId:c.SIGN_KETUA_FILE_ID,url:c.SIGN_KETUA_URL}
    ]);
  }
}
function appendFourSignsWithImages_(body,sigs){
  const t=body.appendTable();t.setBorderWidth(0);
  for(let pair=0;pair<2;pair++){
    const group=sigs.slice(pair*2,pair*2+2),titleRow=t.appendTableRow(),signRow=t.appendTableRow(),nameRow=t.appendTableRow();
    group.forEach(s=>{
      const title=titleRow.appendTableCell(),sig=signRow.appendTableCell(),name=nameRow.appendTableCell();
      [title,sig,name].forEach(cell=>{cell.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(5).setPaddingRight(5)});
      title.appendParagraph(String(s.title||'')).setFontSize(8).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingBefore(0).setSpacingAfter(0).setLineSpacing(1);
      const blob=imageBlob_(s.fileId,s.url);
      if(blob){try{sig.appendImage(blob).setWidth(58).setHeight(32).getParent().asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER)}catch(e){sig.appendParagraph('').setFontSize(5)}}else sig.appendParagraph('').setFontSize(5);
      name.appendParagraph(String(s.name||'')).setBold(true).setFontSize(8).setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingBefore(0).setSpacingAfter(0).setLineSpacing(1);
    });
  }
}
function appendTwoSignsWithImages_(body,sigs){
  const t=body.appendTable(),r1=t.appendTableRow(),r2=t.appendTableRow(),r3=t.appendTableRow();t.setBorderWidth(0);
  sigs.forEach(s=>{
    const title=r1.appendTableCell(),sig=r2.appendTableCell(),name=r3.appendTableCell();
    [title,sig,name].forEach(cell=>{cell.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(5).setPaddingRight(5)});
    title.appendParagraph(String(s.title||'')).setFontSize(8).setSpacingBefore(0).setSpacingAfter(0);
    const blob=imageBlob_(s.fileId,s.url);
    if(blob){try{sig.appendImage(blob).setWidth(70).setHeight(38)}catch(e){sig.appendParagraph('').setFontSize(5)}}else sig.appendParagraph('').setFontSize(5);
    name.appendParagraph(String(s.name||'')).setFontSize(8).setBold(true).setSpacingBefore(0).setSpacingAfter(0);
  });
}
function appendVerificationBlock_(body,v){
  const id=String(v.id||''),url=String(v.verifyUrl||'');
  if(!id||!/^https:\/\//i.test(url))throw new Error('QR pengesahan harus memiliki ID dan URL HTTPS.');
  const qrUrl='https://quickchart.io/qr?size=180&margin=1&text='+encodeURIComponent(url);
  const response=UrlFetchApp.fetch(qrUrl,{muteHttpExceptions:true,followRedirects:true});
  if(response.getResponseCode()!==200)throw new Error('QR pengesahan gagal dibuat. PDF tidak diterbitkan.');
  const blob=Utilities.newBlob(response.getContent(),'image/png','qr-pengesahan.png');
  body.appendParagraph('PENGESAHAN & VERIFIKASI DOKUMEN').setBold(true).setFontSize(8).setSpacingBefore(2).setSpacingAfter(1);
  const table=body.appendTable(),row=table.appendTableRow(),left=row.appendTableCell(),right=row.appendTableCell();table.setBorderWidth(0);
  [left,right].forEach(cell=>{cell.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(3).setPaddingRight(3)});
  left.appendImage(blob).setWidth(64).setHeight(64);
  right.appendParagraph('Pindai QR untuk memeriksa status dan keaslian surat.').setBold(true).setFontSize(7).setSpacingBefore(0).setSpacingAfter(1);
  right.appendParagraph('ID Verifikasi: '+id).setFontSize(6).setSpacingBefore(0).setSpacingAfter(0);
  right.appendParagraph(url).setFontSize(5).setSpacingBefore(0).setSpacingAfter(0);
  body.appendParagraph('Sidik digital SHA-256 tersedia pada halaman verifikasi.').setFontSize(6).setForegroundColor('#666666').setSpacingBefore(1).setSpacingAfter(0);
}
function sha256Hex_(bytes){
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
}
function appendTwoSigns_(body,a,b){const t=body.appendTable([['Pemohon / Pihak Terkait','Ketua RT'],['\n\n\n'+a,'\n\n\n'+b]]);t.setBorderWidth(0)}
function appendThreeSigns_(body,a,b,c){const t=body.appendTable([['Peminjam Aset','Bendahara','Ketua RT'],['\n\n\n'+a,'\n\n\n'+b,'\n\n\n'+c]]);t.setBorderWidth(0)}
function formatReportValue_(v){if(typeof v==='number')return 'Rp '+v.toLocaleString('id-ID');return String(v??'')}
