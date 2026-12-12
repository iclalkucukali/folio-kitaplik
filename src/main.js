const KEY='folio-simple-v1', $=id=>document.getElementById(id);
const state={books:[],view:'shelf',month:new Date().getMonth(),year:new Date().getFullYear(),editing:null,searchTimer:null,photos:{}};
try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&Array.isArray(d.books))state.books=d.books}catch{}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const save=()=>localStorage.setItem(KEY,JSON.stringify({books:state.books}));
const statusText={want:'Okunacak',reading:'Okuyorum',read:'Okudum'};
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2200)}
function cover(b){return (b.photos?.cover||b.cover)?'<img src="'+esc(b.photos?.cover||b.cover)+'" alt="'+esc(b.title)+' kapağı">':'<div class="placeholder" style="--tone:'+esc(b.tone||'#ded8c8')+'"><b>'+esc(b.title)+'</b><small>'+esc(b.author||'')+'</small></div>'}
function renderStats(){$('total').textContent=state.books.length;$('finished').textContent=state.books.filter(b=>b.status==='read').length;$('pages').textContent=state.books.filter(b=>b.status==='read').reduce((n,b)=>n+(+b.pages||0),0).toLocaleString('tr-TR');$('shelfCount').textContent=state.books.length+' KİTAP'}
function renderShelf(){
 const books=[...state.books].sort((a,b)=>(a.shelf??0)-(b.shelf??0)||(a.shelfOrder??0)-(b.shelfOrder??0));
 const shelfCount=Math.max(5,...books.map(b=>(b.shelf??0)+1));
 const shelves=Array.from({length:shelfCount},(_,i)=>books.filter(b=>(b.shelf??0)===i));
 $('shelves').innerHTML='<div class="white-bookcase"><div class="case-crown"><span>LILAC · KİTAPLIĞIM</span><small>'+books.length+' KİTAP</small></div><div class="case-interior">'+shelves.map((row,i)=>'<div class="case-shelf" data-level="'+i+'"><div class="shelf-books">'+row.map(b=>'<button class="book '+(b.orientation||'upright')+'" style="--cover-ratio:'+(b.coverRatio||.67)+'" data-open3d="'+b.id+'" data-drag-book="'+b.id+'" title="'+esc(b.title)+'"><span class="book-cover">'+cover(b)+'</span><span class="book-side"></span><span class="drag-grip">⠿</span></button>').join('')+'</div><div class="shelf-board"></div></div>').join('')}</div><div class="case-plinth"></div></div><p class="shelf-hint">Kitapları basılı tutup istediğin rafa sürükleyebilirsin.</p>';
 $('empty').hidden=state.books.length>0
}
let movingBook=null,dragMoved=false,dragStart=null;
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('[data-drag-book]');if(!el||e.button>0)return;
 movingBook=el;dragMoved=false;dragStart={x:e.clientX,y:e.clientY,id:el.dataset.dragBook};
},{passive:true});
document.addEventListener('pointermove',e=>{
 if(!movingBook||!dragStart)return;
 if(!dragMoved&&Math.hypot(e.clientX-dragStart.x,e.clientY-dragStart.y)<8)return;
 dragMoved=true;movingBook.classList.add('is-dragging');
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.case-shelf');
 document.querySelectorAll('.case-shelf.drop-target').forEach(x=>x.classList.remove('drop-target'));
 if(target)target.classList.add('drop-target');
},{passive:true});
document.addEventListener('pointerup',e=>{
 if(!movingBook||!dragStart)return;
 const el=movingBook,id=dragStart.id;movingBook=null;
 if(dragMoved){
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.case-shelf');
  const book=state.books.find(x=>x.id===id);
  if(target&&book){
   const level=Number(target.dataset.level),siblings=state.books.filter(x=>x.id!==id&&(x.shelf??0)===level).sort((a,b)=>(a.shelfOrder??0)-(b.shelfOrder??0));
   const row=target.querySelector('.shelf-books'),children=[...row.querySelectorAll('[data-drag-book]')].filter(x=>x.dataset.dragBook!==id);
   let index=children.findIndex(x=>e.clientX<x.getBoundingClientRect().left+x.getBoundingClientRect().width/2);if(index<0)index=children.length;
   siblings.splice(index,0,book);siblings.forEach((x,i)=>{x.shelf=level;x.shelfOrder=i});
   save();renderShelf();
  }
  document.querySelectorAll('.case-shelf.drop-target').forEach(x=>x.classList.remove('drop-target'));
  window.__lilacSkipBookClick=id;setTimeout(()=>{window.__lilacSkipBookClick=null},350);
 }
 el.classList.remove('is-dragging');dragStart=null;dragMoved=false;
});

function renderCollection(){const q=$('filter').value.toLocaleLowerCase('tr-TR');const books=state.books.filter(b=>(b.title+' '+b.author).toLocaleLowerCase('tr-TR').includes(q));$('collection').innerHTML=books.length?books.map(b=>'<button class="item" data-edit="'+b.id+'"><div class="item-cover">'+cover(b)+'</div><strong>'+esc(b.title)+'</strong><small>'+esc(b.author||'Yazar belirtilmedi')+'</small><em>'+statusText[b.status]+' · '+(b.pages||'—')+' sayfa</em></button>').join(''):'<div class="empty-small">Henüz kitap yok. İlk kitabını ekleyerek başlayabilirsin.</div>'}
function renderCalendar(){const first=new Date(state.year,state.month,1),last=new Date(state.year,state.month+1,0);$('month').textContent=new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric'}).format(first);let h=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(d=>'<div class="weekday">'+d+'</div>').join('');const offset=(first.getDay()+6)%7;for(let i=0;i<offset;i++)h+='<div class="day muted"></div>';for(let n=1;n<=last.getDate();n++){const key=state.year+'-'+String(state.month+1).padStart(2,'0')+'-'+String(n).padStart(2,'0');const books=state.books.filter(b=>(b.start&&b.end&&key>=b.start&&key<=b.end)||b.start===key||b.end===key);h+='<div class="day '+(key===today()?'today':'')+'"><span class="day-num">'+n+'</span>'+books.slice(0,2).map(b=>'<button class="event '+(b.end===key?'finish':'')+'" data-edit="'+b.id+'" title="'+esc(b.title)+'">'+esc(b.title)+'</button>').join('')+'</div>'}for(let i=offset+last.getDate();i<42;i++)h+='<div class="day muted"></div>';$('calendar').innerHTML=h}
function render(){renderStats();renderShelf();if(state.view==='calendar')renderCalendar();if(state.view==='collection')renderCollection()}
function view(v){state.view=v;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.view===v));document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===v+'View'));$('heading').textContent=v==='shelf'?'Kitaplığım':v==='calendar'?'Okuma takvimi':'Kitaplarım';$('subheading').textContent=v==='shelf'?'Kitaplarını ekle, rafında kapaklarıyla gör.':v==='calendar'?'Başladığın ve bitirdiğin günleri takip et.':'Koleksiyonundaki bütün kitaplar.';render()}
function openBook(b){state.editing=b?.id||null;state.photos={...(b?.photos||{})};state.coverRatio=b?.coverRatio||.67;renderPhotoTiles();$('modalTitle').textContent=b?'Kitabı düzenle':'Yeni kitap';$('title').value=b?.title||'';$('author').value=b?.author||'';$('totalPages').value=b?.pages||'';$('height').value=b?.height||'';$('start').value=b?.start||'';$('end').value=b?.end||'';$('current').value=b?.current||'';$('status').value=b?.status||'want';$('orientation').value=b?.orientation||'upright';$('coverUrl').value=b?.cover||'';$('notes').value=b?.notes||'';$('delete').hidden=!b;$('results').hidden=true;preview();$('modal').hidden=false}
function close(){ $('modal').hidden=true;state.editing=null}
function preview(){const url=$('coverUrl').value.trim();$('preview').innerHTML=url?'<img src="'+esc(url)+'" alt="Kapak önizlemesi">':'<span>Kapak önizlemesi</span>'}
function saveBook(){const title=$('title').value.trim();if(!title){toast('Kitap adını yazmalısın.');return}const pages=Number($('totalPages').value)||0;const b={id:state.editing||crypto.randomUUID(),photos:{...state.photos},title,author:$('author').value.trim(),pages,height:Number($('height').value)||null,start:$('start').value,end:$('end').value,current:Math.min(Number($('current').value)||0,pages||Infinity),status:$('status').value,orientation:$('orientation').value,coverRatio:state.coverRatio||.67,cover:$('coverUrl').value.trim(),notes:$('notes').value.trim(),added:state.books.find(x=>x.id===state.editing)?.added||today()};if(b.status==='read'&&!b.end)b.end=today();if(state.editing)state.books=state.books.map(x=>x.id===state.editing?b:x);else state.books.push(b);save();close();render();toast('Kitabın kitaplığa eklendi.')}
function deleteBook(){if(!state.editing)return;state.books=state.books.filter(b=>b.id!==state.editing);save();close();render();toast('Kitap kaldırıldı.')}
async function search(q){
 $('results').hidden=false;$('results').innerHTML='<div class="result">Türkçe kitaplar ve çeviri baskılar aranıyor…</div>';
 try{
  const ol=(url)=>fetch(url).then(r=>{if(!r.ok)throw Error('Open Library');return r.json()}).catch(()=>({docs:[]}));
  const gb=(url)=>fetch(url).then(r=>{if(!r.ok)throw Error('Google Books');return r.json()}).catch(()=>({items:[]}));
  const term=encodeURIComponent(q);
  const [turkish,all,google]=await Promise.all([
   ol('https://openlibrary.org/search.json?q='+term+'&language=tur&limit=12&fields=title,author_name,cover_i,number_of_pages_median,first_publish_year,edition_count,key,language'),
   ol('https://openlibrary.org/search.json?title='+term+'&limit=12&fields=title,author_name,cover_i,number_of_pages_median,first_publish_year,edition_count,key,language'),
   gb('https://www.googleapis.com/books/v1/volumes?q=intitle:'+term+'&langRestrict=tr&maxResults=12&printType=books')
  ]);
  const items=[],seen=new Set();
  (turkish.docs||[]).forEach(b=>{const k=(b.title||'').toLocaleLowerCase('tr')+'|'+(b.author_name||[]).join(',').toLocaleLowerCase('tr');if(!seen.has(k)){seen.add(k);items.push({title:b.title,author_name:b.author_name||[],cover_i:b.cover_i,number_of_pages_median:b.number_of_pages_median,source:'Open Library',language:'Türkçe'})}});
  (google.items||[]).forEach(v=>{const x=v.volumeInfo||{},k=(x.title||'').toLocaleLowerCase('tr')+'|'+(x.authors||[]).join(',').toLocaleLowerCase('tr');if(!x.title||seen.has(k))return;seen.add(k);items.push({title:x.title,author_name:x.authors||[],cover_url:x.imageLinks?.thumbnail?.replace('http:','https:'),number_of_pages_median:x.pageCount,source:'Google Books',language:'Türkçe'})});
  (all.docs||[]).forEach(b=>{const langs=b.language||[];if(!langs.includes('tur'))return;const k=(b.title||'').toLocaleLowerCase('tr')+'|'+(b.author_name||[]).join(',').toLocaleLowerCase('tr');if(!seen.has(k)){seen.add(k);items.push({title:b.title,author_name:b.author_name||[],cover_i:b.cover_i,number_of_pages_median:b.number_of_pages_median,source:'Open Library',language:'Türkçe'})}});
  const docs=items.slice(0,24);
  $('results').innerHTML=docs.length?docs.map((b,i)=>'<button class="result" data-result="'+i+'">'+(b.cover_url?'<img src="'+esc(b.cover_url)+'">':b.cover_i?'<img src="https://covers.openlibrary.org/b/id/'+b.cover_i+'-S.jpg">':'<span class="result-placeholder">📖</span>')+'<span>'+esc(b.title)+'<small>'+esc((b.author_name||[]).slice(0,2).join(', '))+' · '+esc(b.source)+'</small></span></button>').join(''):'<div class="result">Bu başlık için Türkçe kayıt bulunamadı. Farklı yazımla ara veya bilgileri kendin ekle.</div>';
  $('results').dataset.docs=JSON.stringify(docs);
 }catch{$('results').innerHTML='<div class="result">Arama yapılamadı. İnternet bağlantını kontrol et veya bilgileri elle gir.</div>'}
}
$('addBook').onclick=()=>openBook();$('firstAdd').onclick=()=>openBook();$('close').onclick=close;$('cancel').onclick=close;$('save').onclick=saveBook;$('delete').onclick=deleteBook;$('coverUrl').oninput=preview;
$('title').addEventListener('input',()=>{clearTimeout(state.searchTimer);const q=$('title').value.trim();if(q.length>2)state.searchTimer=setTimeout(()=>search(q),450);else $('results').hidden=true});
$('results').onclick=e=>{const btn=e.target.closest('[data-result]');if(!btn)return;const b=JSON.parse($('results').dataset.docs||'[]')[+btn.dataset.result];if(!b)return;$('title').value=b.title||'';$('author').value=(b.author_name||[]).slice(0,2).join(', ');if(b.number_of_pages_median)$('totalPages').value=b.number_of_pages_median;if(b.cover_url)$('coverUrl').value=b.cover_url;else if(b.cover_i)$('coverUrl').value='https://covers.openlibrary.org/b/id/'+b.cover_i+'-L.jpg';preview();$('results').hidden=true};
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>view(b.dataset.view));$('filter').oninput=renderCollection;
$('prev').onclick=()=>{state.month--;if(state.month<0){state.month=11;state.year--}renderCalendar()};$('next').onclick=()=>{state.month++;if(state.month>11){state.month=0;state.year++}renderCalendar()};
document.addEventListener('click',e=>{const v=e.target.closest('[data-open3d]');if(v){if(window.__lilacSkipBookClick===v.dataset.open3d)return;const book=state.books.find(x=>x.id===v.dataset.open3d);if(book)show3DBook(book);return}const b=e.target.closest('[data-edit]');if(b){const book=state.books.find(x=>x.id===b.dataset.edit);if(book)openBook(book)}});$('modal').onclick=e=>{if(e.target===$('modal'))close()};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;}); 

const photoKinds=['cover','spine','edge','back','top','bottom'];
function renderPhotoTiles(){photoKinds.forEach(k=>{const data=state.photos[k],thumb=$('thumb-'+k),status=$('scan-state-'+k);if(!thumb)return;thumb.innerHTML=data?'<img src="'+data+'" alt="">':'＋';status.textContent=data?'✓ Eklendi':'Fotoğraf ekle';thumb.closest('.scan-tile')?.classList.toggle('done',!!data)});if(state.photos.cover)$('preview').innerHTML='<img src="'+state.photos.cover+'" alt="Kapak önizlemesi">'}
function compressPhoto(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>{const img=new Image();img.onload=()=>{const scale=Math.min(1,1000/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.7))};img.onerror=reject;img.src=reader.result};reader.readAsDataURL(file)})}
let editSource=null,editFace='cover',editFromCamera=false,editCorners=[[80,80],[920,80],[920,920],[80,920]],editImage=null;
function drawEditCorners(){
 $('photoEditPoly').setAttribute('points',editCorners.map(p=>p.join(',')).join(' '));
 $('photoEditHandles').innerHTML=editCorners.map((p,i)=>'<circle class="photo-edit-handle" data-corner="'+i+'" cx="'+p[0]+'" cy="'+p[1]+'" r="38"></circle>').join('');
}
function openPhotoEditor(src,face,fromCamera=false){
 editSource=src;editFace=face;editFromCamera=fromCamera;editCorners=[[80,80],[920,80],[920,920],[80,920]];
 editImage=new Image();editImage.onload=()=>{ $('photoEditImage').src=src;drawEditCorners();$('photoEditor').hidden=false };editImage.src=src;
}
$('photoEditorClose').addEventListener('click',()=>{$('photoEditor').hidden=true;editSource=null});
$('photoEditReset').addEventListener('click',()=>{editCorners=[[80,80],[920,80],[920,920],[80,920]];drawEditCorners()});
function autoDetectBookCorners(){
 if(!editImage?.naturalWidth)return;
 const btn=$('photoEditAuto');btn.disabled=true;btn.textContent='Köşeler aranıyor…';
 requestAnimationFrame(()=>{
  try{
   const maxSide=320,scale=Math.min(1,maxSide/Math.max(editImage.naturalWidth,editImage.naturalHeight));
   const w=Math.max(1,Math.round(editImage.naturalWidth*scale)),h=Math.max(1,Math.round(editImage.naturalHeight*scale));
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(editImage,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
   for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const k=(y*w+x)*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2],lum=.299*r+.587*g+.114*b,sat=Math.max(r,g,b)-Math.min(r,g,b);
    if(lum<142||(sat>75&&lum<190))mask[y*w+x]=1;
   }
   let best=null,bestScore=0;
   for(let p=0;p<mask.length;p++){
    if(!mask[p]||seen[p])continue;
    let head=0,tail=0,minX=w,minY=h,maxX=0,maxY=0,count=0;queue[tail++]=p;seen[p]=1;
    while(head<tail){
     const q=queue[head++],x=q%w,y=(q/w)|0;count++;
     if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;
     const ns=[q-1,q+1,q-w,q+w];
     for(let z=0;z<4;z++){const n=ns[z];if(n>=0&&n<mask.length&&!seen[n]&&mask[n]){seen[n]=1;queue[tail++]=n}}
    }
    const bw=maxX-minX+1,bh=maxY-minY+1,area=bw*bh,ratio=bw/bh;
    if(area<w*h*.025||area>w*h*.82||ratio<.38||ratio>1.05)continue;
    const fill=count/area,centerPenalty=Math.abs((minX+maxX)/2-w/2)/w+Math.abs((minY+maxY)/2-h/2)/h;
    const score=area*fill*(1-centerPenalty*.45);
    if(score>bestScore){bestScore=score;best={minX,minY,maxX,maxY}}
   }
   if(!best)throw new Error('not-found');
   const px=(best.maxX-best.minX)*.012,py=(best.maxY-best.minY)*.012;
   editCorners=[[best.minX+px,best.minY+py],[best.maxX-px,best.minY+py],[best.maxX-px,best.maxY-py],[best.minX+px,best.maxY-py]].map(([x,y])=>[x/w*1000,y/h*1000]);
   drawEditCorners();toast('Kitap alanı bulundu. Köşeleri kontrol edip gerekirse elle düzelt.');
  }catch(err){toast('Kitap otomatik bulunamadı. Fotoğrafı daha yakından çek veya köşeleri elle yerleştir.')}
  finally{btn.disabled=false;btn.textContent='✦ Köşeleri otomatik bul'}
 });
}
$('photoEditAuto').addEventListener('click',autoDetectBookCorners);

let dragCorner=-1;
const editLens=$('photoEditLens');
$('photoEditSvg').addEventListener('pointerdown',e=>{const n=e.target.closest('[data-corner]');if(!n)return;dragCorner=Number(n.dataset.corner);e.currentTarget.setPointerCapture(e.pointerId);showCropLens(e.clientX,e.clientY)});
$('photoEditSvg').addEventListener('pointermove',e=>{if(dragCorner<0)return;const r=e.currentTarget.getBoundingClientRect();editCorners[dragCorner]=[Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000)),Math.max(0,Math.min(1000,(e.clientY-r.top)/r.height*1000))];drawEditCorners();showCropLens(e.clientX,e.clientY)});
$('photoEditSvg').addEventListener('pointerup',()=>{dragCorner=-1;editLens.hidden=true});
$('photoEditSvg').addEventListener('pointercancel',()=>{dragCorner=-1;editLens.hidden=true});
function showCropLens(x,y){const r=$('photoEditImage').getBoundingClientRect();const px=Math.max(0,Math.min(1,(x-r.left)/r.width)),py=Math.max(0,Math.min(1,(y-r.top)/r.height));editLens.hidden=false;editLens.style.left=Math.max(8,Math.min(innerWidth-136,x-64))+'px';editLens.style.top=Math.max(8,y-150)+'px';editLens.style.backgroundImage='url('+JSON.stringify(editSource)+')';editLens.style.backgroundSize=(r.width*3)+'px '+(r.height*3)+'px';editLens.style.backgroundPosition=(-px*r.width*3+63)+'px '+(-py*r.height*3+63)+'px'}

$('photoEditConfirm').addEventListener('click',()=>{
 if(!editImage?.naturalWidth)return;
 const src=editCorners.map(([x,y])=>[x/1000*editImage.naturalWidth,y/1000*editImage.naturalHeight]);
 const tw=Math.hypot(src[1][0]-src[0][0],src[1][1]-src[0][1]),bw=Math.hypot(src[2][0]-src[3][0],src[2][1]-src[3][1]),lh=Math.hypot(src[3][0]-src[0][0],src[3][1]-src[0][1]),rh=Math.hypot(src[2][0]-src[1][0],src[2][1]-src[1][1]);
 const ratio=Math.max(.22,Math.min(2.8,((tw+bw)/2)/((lh+rh)/2)));const W=900,H=Math.round(W/ratio),dst=[[0,0],[W,0],[W,H],[0,H]];
 // Solve projective transform from destination pixels to source quadrilateral.
 const A=[],B=[];for(let i=0;i<4;i++){const [x,y]=dst[i],[u,v]=src[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
 for(let i=0;i<8;i++){let m=i;for(let j=i+1;j<8;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];const q=A[i][i]||1;for(let k=i;k<8;k++)A[i][k]/=q;B[i]/=q;for(let j=0;j<8;j++)if(j!==i){const z=A[j][i];for(let k=i;k<8;k++)A[j][k]-=z*A[i][k];B[j]-=z*B[i]}}
 const [a,b,c,d,e,f,g,h]=B,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d'),out=ctx.createImageData(W,H),tmp=document.createElement('canvas');tmp.width=editImage.naturalWidth;tmp.height=editImage.naturalHeight;const tx=tmp.getContext('2d');tx.drawImage(editImage,0,0);const pixels=tx.getImageData(0,0,tmp.width,tmp.height).data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const den=g*x+h*y+1,sx=(a*x+b*y+c)/den,sy=(d*x+e*y+f)/den,ix=Math.round(sx),iy=Math.round(sy);if(ix>=0&&iy>=0&&ix<tmp.width&&iy<tmp.height){const si=(iy*tmp.width+ix)*4,di=(y*W+x)*4;out.data[di]=pixels[si];out.data[di+1]=pixels[si+1];out.data[di+2]=pixels[si+2];out.data[di+3]=255}}
 ctx.putImageData(out,0,0);state.photos[editFace]=canvas.toDataURL('image/jpeg',.92);if(editFace==='cover')state.coverRatio=W/H;renderPhotoTiles();if(editFace==='cover'){$('coverUrl').value='';preview()}$('photoEditor').hidden=true;toast('Perspektif düzeltilip kırpıldı. Onaylandı.');if(editFromCamera){const order=['cover','spine','edge','back','top','bottom'],next=order.find(k=>!state.photos[k]);if(next)chooseScanFace(next);else closeCoverScanner();editFromCamera=false;}
});
document.querySelectorAll('[data-photo]').forEach(input=>input.addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>openPhotoEditor(reader.result,input.dataset.photo);reader.readAsDataURL(file);e.target.value=''}));
let activeViewerBook=null;
async function show3DBook(book){
 activeViewerBook=book;
 $('bookViewer').hidden=false;$('viewerTitle').textContent=book.title;
 try{
  const THREE=await import('three'),canvas=$('bookCanvas'),stage=$('viewerStage');
  const w=stage.clientWidth,h=stage.clientHeight,scene=new THREE.Scene();scene.background=new THREE.Color('#f7eff6');
  const camera=new THREE.PerspectiveCamera(34,w/h,.1,100);camera.position.set(2.9,1.8,3.8);camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(w,h,false);
  scene.add(new THREE.HemisphereLight(0xffffff,0xb9a3b8,2));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(3,5,4);scene.add(light);
  const group=new THREE.Group();scene.add(group);const photos=book.photos||{},fallback=photos.cover||book.cover||'';
  async function texture(src,color,label){if(!src){const c=document.createElement('canvas');c.width=512;c.height=768;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,512,768);x.fillStyle='#fff8';x.font='bold 38px Georgia';x.textAlign='center';x.fillText(label,256,384);return new THREE.CanvasTexture(c)}return new Promise(resolve=>new THREE.TextureLoader().load(src,t=>{t.colorSpace=THREE.SRGBColorSpace;resolve(t)},undefined,()=>resolve(new THREE.Texture())))}
  const [front,spine,edge,back,top,bottom]=await Promise.all([texture(fallback,'#9675aa',book.title),texture(photos.spine,'#80618f','SIRT'),texture(photos.edge,'#e9dfd1','SAYFALAR'),texture(photos.back,'#bda4bf','ARKA KAPAK'),texture(photos.top,'#eee5d9','ÜST'),texture(photos.bottom,'#eee5d9','ALT')]);
  const mats=[new THREE.MeshStandardMaterial({map:edge}),new THREE.MeshStandardMaterial({map:spine}),new THREE.MeshStandardMaterial({map:top}),new THREE.MeshStandardMaterial({map:bottom}),new THREE.MeshStandardMaterial({map:front}),new THREE.MeshStandardMaterial({map:back})];
  const bookH=2.65,bookW=bookH*Math.max(.35,Math.min(1.15,book.coverRatio||.67));const mesh=new THREE.Mesh(new THREE.BoxGeometry(bookW,bookH,.34),mats);group.add(mesh);group.rotation.y=-.28;
  let dragging=false,px=0,py=0;canvas.onpointerdown=e=>{dragging=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(!dragging)return;group.rotation.y+=(e.clientX-px)*.012;group.rotation.x+=(e.clientY-py)*.008;px=e.clientX;py=e.clientY};canvas.onpointerup=canvas.onpointercancel=()=>dragging=false;
  renderer.setAnimationLoop(()=>{if(!dragging)group.rotation.y+=.0015;renderer.render(scene,camera)});
  $('viewerClose').onclick=()=>{renderer.setAnimationLoop(null);renderer.dispose();$('bookViewer').hidden=true};
 }catch(err){console.error(err);toast('3D görüntü açılamadı. Sayfayı yenileyip tekrar dene.')}
}
$('viewerClose').onclick=()=>$('bookViewer').hidden=true;


let scanStream=null,scanTarget='cover';
const scanFaceInfo={
 cover:['Ön kapak','Kitabın ön kapağını dik tutup çerçevenin içine yerleştir.','2/3'],
 spine:['Sırt','Kitabı yan çevir; sırt yazısı tamamen görünsün.','1/3'],
 edge:['Sayfa kenarı','Kapalı kitabın sayfa blok kenarını karşıdan çek.','1/3'],
 back:['Arka kapak','Arka kapağı dik tutup çerçevenin içine yerleştir.','2/3'],
 top:['Üst yüz','Kitabı yatay tutup üst kenarını tara.','3/1'],
 bottom:['Alt yüz','Kitabı yatay tutup alt kenarını tara.','3/1']
};
function chooseScanFace(face){
 scanTarget=face;
 const [title,hint,ratio]=scanFaceInfo[face];
 $('scanFaceTitle').textContent=title;$('scanFaceHint').textContent=hint;
 $('cameraFrame').className='camera-frame face-'+face;
 document.querySelectorAll('[data-scan-face]').forEach(b=>b.classList.toggle('selected',b.dataset.scanFace===face));
 $('captureCover').textContent=title+' tara';
}
async function openCoverScanner(){
 try{
  scanTarget='cover';chooseScanFace('cover');
  const video=$('scanVideo');
  scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  video.srcObject=scanStream;await video.play();$('scanCamera').hidden=false;
 }catch{toast('Kamera açılamadı. Kamera iznini ver veya fotoğrafları galeriden seç.')}
}
function closeCoverScanner(){
 if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}
 $('scanVideo').srcObject=null;$('scanCamera').hidden=true;
}
$('startCoverScan').addEventListener('click',openCoverScanner);
$('scanCameraClose').addEventListener('click',closeCoverScanner);
document.querySelectorAll('[data-scan-face]').forEach(b=>b.addEventListener('click',()=>chooseScanFace(b.dataset.scanFace)));
$('captureCover').addEventListener('click',()=>{
 const v=$('scanVideo');if(!v.videoWidth){toast('Kamera hazır değil.');return}
 const canvas=document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight;
 canvas.getContext('2d').drawImage(v,0,0);
 openPhotoEditor(canvas.toDataURL('image/jpeg',.94),scanTarget,true);
});
$('viewerEdit').addEventListener('click',()=>{
 if(!activeViewerBook)return;
 const b=activeViewerBook;
 $('bookViewer').hidden=true;
 openBook(b);
});
$('viewerDelete').addEventListener('click',()=>{
 if(!activeViewerBook)return;
 if(!confirm('“'+activeViewerBook.title+'” kitabını kitaplığından silmek istiyor musun?'))return;
 state.books=state.books.filter(b=>b.id!==activeViewerBook.id);
 save();$('bookViewer').hidden=true;activeViewerBook=null;render();toast('Kitap kitaplığından silindi.');
});

render();

// Lilac ambient garden: soft breeze and delicate birdsong.
let gardenCtx=null,gardenNodes=[],gardenBirdTimer=null,gardenOn=false;
function gardenBird(){
 if(!gardenCtx||!gardenOn)return;
 const now=gardenCtx.currentTime,base=0.22+Math.random()*0.18;
 for(let i=0;i<2+Math.floor(Math.random()*3);i++){
  const t=now+i*(0.16+Math.random()*0.12),o=gardenCtx.createOscillator(),g=gardenCtx.createGain();
  o.type='sine';o.frequency.setValueAtTime(1900+Math.random()*900,t);
  o.frequency.exponentialRampToValueAtTime(2600+Math.random()*1500,t+0.09);
  o.frequency.exponentialRampToValueAtTime(1500+Math.random()*900,t+0.22);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.025,t+0.035);
  g.gain.exponentialRampToValueAtTime(0.0001,t+0.24);
  o.connect(g);g.connect(gardenCtx.destination);o.start(t);o.stop(t+0.26);
 }
}
async function toggleGardenSound(){
 const btn=$('gardenSound');
 if(gardenOn){
  gardenOn=false;clearInterval(gardenBirdTimer);
  gardenNodes.forEach(n=>{try{n.stop?n.stop():n.disconnect()}catch{}});
  gardenNodes=[];if(gardenCtx){await gardenCtx.close();gardenCtx=null}
  btn.setAttribute('aria-pressed','false');btn.querySelector('.sound-icon').textContent='♫';return;
 }
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){btn.setAttribute('aria-label','Bu tarayıcı ses desteği sunmuyor');return}
 gardenCtx=new AC();await gardenCtx.resume();gardenOn=true;
 const master=gardenCtx.createGain();master.gain.value=0.0001;master.connect(gardenCtx.destination);
 master.gain.setTargetAtTime(0.48,gardenCtx.currentTime,1.8);gardenNodes.push(master);
 const length=2*gardenCtx.sampleRate,buffer=gardenCtx.createBuffer(1,length,gardenCtx.sampleRate),data=buffer.getChannelData(0);
 let drift=0;for(let i=0;i<length;i++){drift=drift*.995+(Math.random()*2-1)*.005;data[i]=drift*0.8+(Math.random()*2-1)*.2}
 const noise=gardenCtx.createBufferSource();noise.buffer=buffer;noise.loop=true;
 const low=gardenCtx.createBiquadFilter();low.type='lowpass';low.frequency.value=520;
 const wind=gardenCtx.createGain();wind.gain.value=0.12;
 noise.connect(low);low.connect(wind);wind.connect(master);noise.start();gardenNodes.push(noise);
 const lfo=gardenCtx.createOscillator(),lfoGain=gardenCtx.createGain();lfo.frequency.value=.075;lfoGain.gain.value=.045;lfo.connect(lfoGain);lfoGain.connect(wind.gain);lfo.start();gardenNodes.push(lfo);
 btn.setAttribute('aria-pressed','true');btn.querySelector('.sound-icon').textContent='♫';btn.setAttribute('aria-label','Bahçe müziğini kapat');
 gardenBird();gardenBirdTimer=setInterval(gardenBird,3400+Math.random()*1600);
}
$('gardenSound').addEventListener('click',toggleGardenSound);

// Try to resume the garden sound on each visit; mobile browsers may require one tap.
window.addEventListener('load',()=>{toggleGardenSound().catch(()=>{});},{once:true});
// Mobile browsers block audible autoplay; start on the first user gesture if needed.
document.addEventListener('pointerdown',()=>{if(!gardenOn)toggleGardenSound().catch(()=>{});},{once:true});
