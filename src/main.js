const KEY='folio-reading-v2';
const $=id=>document.getElementById(id);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const dateObj=s=>s?new Date(s+'T12:00:00'):null;
const fmt=(s,opts={day:'numeric',month:'short'})=>s?new Intl.DateTimeFormat('tr-TR',opts).format(dateObj(s)):'—';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={books:[],goal:24,view:'shelf',month:new Date().getMonth(),year:new Date().getFullYear(),editing:null,cover:'', deferred:null};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved){state.books=Array.isArray(saved.books)?saved.books:[];state.goal=saved.goal||24}}catch{}
const save=()=>localStorage.setItem(KEY,JSON.stringify({books:state.books,goal:state.goal}));
const statusName={reading:'Okuyorum',read:'Okudum',want:'Okunacak'};
const yearNow=new Date().getFullYear();
const done=()=>state.books.filter(b=>b.status==='read').length;
const readThisYear=()=>state.books.filter(b=>b.status==='read'&&b.end?.startsWith(String(yearNow)));
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)};
function bookCover(b){return b.cover?'<img src="'+esc(b.cover)+'" alt="'+esc(b.title)+' kapağı">':'<div class="cover-placeholder"><b>'+esc(b.title)+'</b><small>'+esc(b.author||'')+'</small></div>'}
function spine(b,i){const colors=['#315c50','#a64f42','#d1a65a','#344e69','#806b89','#526b75','#b27d4d','#63794e'];const height=Math.max(112,Math.min(184,(Number(b.height)||21)*6.5));const width=Math.max(23,Math.min(45,Number(b.pages||300)/13));return '<button class="book-spine" style="--spine:'+ (b.spine||colors[i%colors.length])+';--book-h:'+height+'px;--book-w:'+width+'px" data-edit="'+b.id+'" title="'+esc(b.title)+'"><span class="spine-title">'+esc(b.title)+'</span><span class="spine-author">'+esc(b.author||'')+'</span></button>'}
function renderSummary(){
 $('totalBooks').textContent=state.books.length;$('readBooks').textContent=done();
 const pages=readThisYear().reduce((n,b)=>n+(Number(b.pages)||0),0);$('yearPages').textContent=pages.toLocaleString('tr-TR');
 const pct=Math.min(100,Math.round(done()/Math.max(1,state.goal)*100));$('goalPercent').textContent=pct+'%';$('goalCaption').textContent=state.goal+' kitap hedefi';
 $('sideGoal').textContent=done()+' / '+state.goal;$('sideProgress').style.width=pct+'%';
}
function renderShelf(){
 const groups={};state.books.forEach(b=>{const y=(b.end||b.start||today()).slice(0,4);(groups[y]??=[]).push(b)});
 const years=Object.keys(groups).sort((a,b)=>b-a);$('shelfCount').textContent=state.books.length+' KİTAP';
 $('emptyShelf').hidden=state.books.length>0;
 $('shelfGroups').innerHTML=years.map(y=>'<div class="year-shelf"><div class="shelf-heading"><h3>'+y+'</h3><span>'+groups[y].length+' kitap</span></div><div class="shelf-books">'+groups[y].map((b,i)=>spine(b,i)).join('')+'<div class="shelf-board"></div></div></div>').join('');
}
function setView(v){
 state.view=v;document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.view===v));
 document.querySelectorAll('.view').forEach(n=>n.classList.toggle('active',n.id==='view-'+v));
 const names={shelf:['Kitaplığım','SENİN RAFIN','Kitap koleksiyonun'],calendar:['Okuma takvimi','OKUMA GÜNLÜĞÜ','Okuma yolculuğun'],collection:['Tüm kitaplar','KOLEKSİYONUN','Kitaplarının tamamı'],years:['Yıllık arşiv','YILLARA GÖRE','Yıllık kitap rafların']};
 $('pageTitle').textContent=names[v][0];$('sectionEyebrow').textContent=names[v][1];$('sectionTitle').textContent=names[v][2];
 $('summary').hidden=v==='calendar';if(v==='calendar')renderCalendar();if(v==='collection')renderCollection();if(v==='years')renderYears();
}
function renderCalendar(){
 const first=new Date(state.year,state.month,1),last=new Date(state.year,state.month+1,0);
 $('monthTitle').textContent=new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric'}).format(first);
 const start=(first.getDay()+6)%7,days=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
 let html=days.map(d=>'<div class="weekday">'+d+'</div>').join('');
 for(let i=0;i<start;i++)html+='<div class="day-cell muted"></div>';
 for(let d=1;d<=last.getDate();d++){
  const key=[state.year,String(state.month+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  const events=state.books.filter(b=>(b.start&&b.end&&key>=b.start&&key<=b.end)||b.start===key||b.end===key);
  html+='<div class="day-cell '+(key===today()?'today':'')+'"><span class="day-number">'+d+'</span>'+events.slice(0,2).map(b=>'<button class="calendar-event '+(b.end===key?'completed':'')+'" data-edit="'+b.id+'" title="'+esc(b.title)+'">'+esc(b.title)+'</button>').join('')+'</div>';
 }
 const cells=start+last.getDate();for(let i=cells;i<42;i++)html+='<div class="day-cell muted"></div>';
 $('calendarGrid').innerHTML=html;
}
function renderCollection(){
 const q=$('bookFilter').value.toLocaleLowerCase('tr-TR'),status=$('statusFilter').value,sort=$('sortBooks').value;
 let books=state.books.filter(b=>(status==='all'||b.status===status)&&((b.title+' '+b.author).toLocaleLowerCase('tr-TR').includes(q)));
 books.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title,'tr'):sort==='date'?(b.end||'').localeCompare(a.end||''):b.createdAt.localeCompare(a.createdAt));
 $('coverGrid').innerHTML=books.length?books.map(b=>'<button class="cover-item" data-edit="'+b.id+'"><div class="cover-art">'+bookCover(b)+'</div><b>'+esc(b.title)+'</b><small>'+esc(b.author||'Yazar belirtilmedi')+'</small><span class="status-pill '+b.status+'">'+statusName[b.status]+'</span></button>').join(''):'<div class="empty-state"><h3>Burada henüz kitap yok</h3><p>Aradığın filtreye uygun kitap bulunamadı.</p></div>';
}
function renderYears(){
 const years=[...new Set(state.books.filter(b=>b.status==='read'&&b.end).map(b=>b.end.slice(0,4)))].sort((a,b)=>b-a);
 $('yearShelves').innerHTML=years.length?years.map(y=>{const bs=state.books.filter(b=>b.status==='read'&&b.end?.startsWith(y));return '<div class="archive-year"><div class="archive-title"><h3>'+y+'</h3><span>'+bs.length+' kitap · '+bs.reduce((n,b)=>n+(+b.pages||0),0).toLocaleString('tr-TR')+' sayfa</span></div><div class="archive-covers">'+bs.map(b=>'<button data-edit="'+b.id+'" class="archive-cover">'+bookCover(b)+'<small>'+esc(b.title)+'</small></button>').join('')+'</div></div>'}).join(''):'<div class="empty-state"><h3>Yıllık rafların burada oluşacak</h3><p>Bir kitabı tamamlandı olarak işaretlediğinde bitirme yılına eklenir.</p></div>';
}
function renderAll(){renderSummary();renderShelf();if(state.view==='calendar')renderCalendar();if(state.view==='collection')renderCollection();if(state.view==='years')renderYears()}
function openModal(book=null){
 state.editing=book?.id||null;state.cover=book?.cover||'';
 $('modalTitle').textContent=book?'Kitabı düzenle':'Kitap ekle';
 $('bookTitle').value=book?.title||'';$('bookAuthor').value=book?.author||'';$('bookPages').value=book?.pages||'';$('bookHeight').value=book?.height||'';
 $('bookStart').value=book?.start||'';$('bookEnd').value=book?.end||'';$('bookCurrent').value=book?.current||'';
 $('bookStatus').value=book?.status||'want';$('bookNotes').value=book?.notes||'';
 $('deleteBook').hidden=!book;$('searchResults').hidden=true;renderCoverPreview();$('modal').hidden=false;document.body.classList.add('modal-open');
}
function closeModal(){$('modal').hidden=true;document.body.classList.remove('modal-open');state.editing=null;state.cover=''}
function renderCoverPreview(){$('coverPreview').innerHTML=state.cover?'<img src="'+esc(state.cover)+'" alt="Kitap kapağı">':'<div class="cover-placeholder">'+esc($('bookTitle').value||'FOLIO')+'</div>'}
function saveBook(){
 const title=$('bookTitle').value.trim();if(!title){toast('Kitap adını yazmalısın.');$('bookTitle').focus();return}
 const start=$('bookStart').value,end=$('bookEnd').value,pages=Number($('bookPages').value)||0,current=Number($('bookCurrent').value)||0;
 const status=$('bookStatus').value;
 const book={id:state.editing||crypto.randomUUID(),title,author:$('bookAuthor').value.trim(),pages,height:Number($('bookHeight').value)||null,current:Math.min(current,pages||current),start,end,status,notes:$('bookNotes').value.trim(),cover:state.cover,createdAt:state.editing?(state.books.find(b=>b.id===state.editing)?.createdAt||new Date().toISOString()):new Date().toISOString()};
 if(status==='read'&&!book.end)book.end=today();
 if(state.editing)state.books=state.books.map(b=>b.id===state.editing?book:b);else state.books.push(book);
 save();closeModal();renderAll();toast('Kitaplığın güncellendi.');
}
function deleteBook(){if(!state.editing)return;state.books=state.books.filter(b=>b.id!==state.editing);save();closeModal();renderAll();toast('Kitap kaldırıldı.')}
let searchTimer=null,searchAbort=null;
async function searchBooks(q){
 if(searchAbort)searchAbort.abort();searchAbort=new AbortController();
 $('searchResults').hidden=false;$('searchResults').innerHTML='<div class="search-loading">Kitaplar aranıyor…</div>';
 try{
  const url='https://openlibrary.org/search.json?title='+encodeURIComponent(q)+'&limit=7&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median';
  const r=await fetch(url,{signal:searchAbort.signal});if(!r.ok)throw Error('search');
  const data=await r.json();const docs=data.docs||[];
  $('searchResults').innerHTML=docs.length?docs.map((d,i)=>'<button type="button" class="result-row" data-result="'+i+'">'+(d.cover_i?'<img src="https://covers.openlibrary.org/b/id/'+d.cover_i+'-S.jpg" alt="">':'<span class="result-no-cover">▤</span>')+'<span><b>'+esc(d.title)+'</b><small>'+esc((d.author_name||[]).slice(0,2).join(', '))+(d.first_publish_year?' · '+d.first_publish_year:'')+'</small></span></button>').join(''):'<div class="search-loading">Sonuç bulunamadı. Bilgileri kendin girebilirsin.</div>';
  $('searchResults').dataset.results=JSON.stringify(docs);
 }catch(e){if(e.name!=='AbortError')$('searchResults').innerHTML='<div class="search-loading">Arama şu anda yapılamıyor. Bilgileri elle girebilirsin.</div>'}
}
function chooseResult(i){
 const docs=JSON.parse($('searchResults').dataset.results||'[]'),d=docs[i];if(!d)return;
 $('bookTitle').value=d.title||'';$('bookAuthor').value=(d.author_name||[]).slice(0,2).join(', ');
 if(d.number_of_pages_median)$('bookPages').value=d.number_of_pages_median;
 state.cover=d.cover_i?'https://covers.openlibrary.org/b/id/'+d.cover_i+'-L.jpg':'';
 renderCoverPreview();$('searchResults').hidden=true;
}
document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$('addBook').onclick=()=>openModal();$('emptyAdd').onclick=()=>openModal();$('searchOpen').onclick=()=>{setView('collection');$('bookFilter').focus()};
$('closeModal').onclick=closeModal;$('cancelModal').onclick=closeModal;$('saveBook').onclick=saveBook;$('deleteBook').onclick=deleteBook;
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))closeModal()});
$('bookTitle').addEventListener('input',()=>{renderCoverPreview();clearTimeout(searchTimer);const q=$('bookTitle').value.trim();if(q.length>=3)searchTimer=setTimeout(()=>searchBooks(q),400);else $('searchResults').hidden=true});
$('searchResults').addEventListener('click',e=>{const b=e.target.closest('[data-result]');if(b)chooseResult(+b.dataset.result)});
$('coverUpload').addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{state.cover=rd.result;renderCoverPreview()};rd.readAsDataURL(f)});
$('bookStatus').addEventListener('change',e=>{if(e.target.value==='read'&&!$('bookEnd').value)$('bookEnd').value=today();if(e.target.value==='reading'&&!$('bookStart').value)$('bookStart').value=today()});
$('bookStart').addEventListener('change',()=>{if(!$('bookEnd').value&&$('bookStatus').value==='want')$('bookStatus').value='reading'});
$('bookEnd').addEventListener('change',()=>{if($('bookEnd').value)$('bookStatus').value='read'});
$('prevMonth').onclick=()=>{state.month--;if(state.month<0){state.month=11;state.year--}renderCalendar()};
$('nextMonth').onclick=()=>{state.month++;if(state.month>11){state.month=0;state.year++}renderCalendar()};
$('todayBtn').onclick=()=>{state.month=new Date().getMonth();state.year=new Date().getFullYear();renderCalendar()};
$('bookFilter').addEventListener('input',renderCollection);$('statusFilter').onchange=renderCollection;$('sortBooks').onchange=renderCollection;
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b){const book=state.books.find(x=>x.id===b.dataset.edit);if(book)openModal(book)}});
$('editGoal').onclick=()=>{const n=prompt('Bu yıl kaç kitap okumak istiyorsun?',state.goal);if(n!==null){state.goal=Math.max(1,Math.min(365,parseInt(n,10)||state.goal));save();renderSummary();toast('Okuma hedefin güncellendi.')}};
$('todayLabel').textContent=new Intl.DateTimeFormat('tr-TR',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toLocaleUpperCase('tr-TR');
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installBtn').hidden=false});
$('installBtn').onclick=async()=>{if(!installPrompt){toast('Tarayıcı menüsünden Ana ekrana ekle seçeneğini kullan.');return}installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('installBtn').hidden=true};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
renderAll();