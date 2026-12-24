(()=>{
const x=document.createElement('main');x.id='x';x.style.display='none';m.after(x);
const MINE=['الأتعاب','الحضور والإجازات','حسابي'];
TABS.admin.push(...MINE);TABS.client.push('حسابي');
const base=go;
go=function(){
  if(!MINE.includes(tab)){x.style.display='none';m.style.display='';return base()}
  nv.innerHTML=TABS[role].map(t=>`<button class="${t==tab?'on':''}">${t}</button>`).join('');
  nv.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.textContent;go()});
  nv.style.display='flex';m.style.display='none';m.innerHTML='';x.style.display='';draw();
};
addEventListener('hashchange',()=>{x.style.display='none';m.style.display=''});
db.auth.onAuthStateChange(e=>{if(e=='SIGNED_OUT'){x.style.display='none';x.innerHTML='';m.style.display=''}});
let cid,day=new Date().toLocaleDateString('en-CA');
const $=i=>document.getElementById(i),n=v=>Math.round(v||0).toLocaleString('en-US')+' د.ع';
const sec=(t,b)=>`<section><h3>${t}</h3>${b}</section>`;
const opt=(a,v)=>a.map(([k,l])=>`<option value="${k}" ${k==v?'selected':''}>${esc(l)}</option>`).join('');
const list=a=>opt(a.map(k=>[k,k]));
async function ok(q){const {error}=await q;if(error)alert('خطأ: '+error.message);else draw()}
function form(id,fn){const f=$(id);if(f)f.onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(f)))}}
async function draw(){
  if(tab=='حسابي'){
    x.innerHTML=sec('تغيير كلمة المرور',`<form id="pw"><input name="a" type="password" minlength="8" placeholder="الجديدة (8 أحرف على الأقل)" required><input name="b" type="password" placeholder="أعدها" required><button>حفظ</button></form><button id="bye">خروج</button>`);
    form('pw',async d=>{if(d.a!=d.b)return alert('الكلمتان غير متطابقتين');const {error}=await db.auth.updateUser({password:d.a});alert(error?'خطأ: '+error.message:'تم تغيير كلمة المرور');if(!error)draw()});
    $('bye').onclick=()=>db.auth.signOut();return}
  const at=tab,cl=(await db.from('clients').select('*').order('name')).data||[];
  const c=cl.find(k=>k.user_id==cid)||cl[0];
  if(!c){x.innerHTML='<p>لا يوجد عملاء.</p>';return}
  cid=c.user_id;
  const pick=`<section><select id="pc">${opt(cl.map(k=>[k.user_id,k.name]),cid)}</select></section>`;
  if(at=='الأتعاب'){
    const r=await db.from('fees').select('*').order('created_at',{ascending:false});
    if(tab!=at)return;
    if(r.error){x.innerHTML='<p>شغّل ملف extra.sql أولاً.</p>';return}
    const mine=r.data.filter(f=>f.client_id==cid),due=a=>a.filter(f=>!f.paid).reduce((s,f)=>s+f.amount,0);
    x.innerHTML=pick+sec('فاتورة توظيف جديدة',`<form id="fee"><input name="candidate" placeholder="اسم المرشح" required><input name="amount" type="number" min="1" placeholder="الأتعاب" required><label>الضمان لغاية<input name="guarantee_until" type="date"></label><button>إضافة</button></form>`)
    +sec('الفواتير',`<p><b>المطلوب من هذا العميل: ${n(due(mine))} — من كل العملاء: ${n(due(r.data))}</b></p>`+mine.map(f=>`<article><b>${esc(f.candidate)}: ${n(f.amount)}</b><span>${f.paid?'✅ مدفوعة':'⏳ غير مدفوعة'} ${f.guarantee_until?'، الضمان لغاية '+f.guarantee_until:''}</span><button data-paid="${f.id}">${f.paid?'إرجاع لغير مدفوعة':'تم الدفع'}</button><button data-pr="${f.id}">طباعة</button></article>`).join(''));
    form('fee',d=>ok(db.from('fees').insert({...d,guarantee_until:d.guarantee_until||null,client_id:cid})));
    x.querySelectorAll('[data-paid]').forEach(b=>b.onclick=()=>ok(db.from('fees').update({paid:!mine.find(f=>f.id==b.dataset.paid).paid}).eq('id',b.dataset.paid)));
    x.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{const f=mine.find(k=>k.id==b.dataset.pr);$('pr').innerHTML=`<h2>أثر للموارد البشرية وحلول التوظيف — ATHAR</h2><h3>فاتورة أتعاب توظيف</h3><p>العميل: ${esc(c.name)}<br>المرشح: ${esc(f.candidate)}<br>المبلغ: ${n(f.amount)}<br>التاريخ: ${f.created_at.slice(0,10)}<br>الضمان لغاية: ${f.guarantee_until||'—'}<br>الحالة: ${f.paid?'مدفوعة':'غير مدفوعة'}</p><p>التوقيع: ________</p>`;print()});
  }else{
    const emps=(await db.from('employees').select('*').eq('client_id',cid).neq('status','منتهي الخدمة').order('code')).data||[];
    const ids=emps.map(e=>e.id),month=day.slice(0,7),end=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
    const [d,l]=await Promise.all([db.from('daily').select('*').in('employee_id',ids).gte('day',month+'-01').lte('day',month+'-'+end),db.from('leaves').select('*').in('employee_id',ids).gte('start',day.slice(0,4)+'-01-01').lte('start',day.slice(0,4)+'-12-31')]);
    if(tab!=at)return;
    if(d.error||l.error){x.innerHTML='<p>شغّل ملف extra.sql أولاً.</p>';return}
    x.innerHTML=pick+sec('الحضور اليومي',`<input id="dy" type="date" value="${day}">`+emps.map(e=>{const k=d.data.find(y=>y.employee_id==e.id&&y.day==day)||{};return`<article data-e="${e.id}"><b>${esc(e.name)}</b><select class="s"><option value="">— لم يسجل —</option>${opt(['حاضر','غائب','إجازة'].map(v=>[v,v]),k.status)}</select><label>الحضور<input class="i" type="time" value="${k.time_in||''}"></label><label>الانصراف<input class="o" type="time" value="${k.time_out||''}"></label><label>ساعات إضافية<input class="t" type="number" min="0" max="24" step="0.5" value="${k.ot||0}"></label></article>`}).join('')+'<button id="sv">حفظ اليوم</button><button id="mv">ترحيل الشهر إلى الرواتب</button>')
    +sec('الإجازات',`<form id="lv"><select name="employee_id">${opt(emps.map(e=>[e.id,e.name]))}</select><select name="type">${list(['اعتيادية','مرضية','بدون راتب'])}</select><label>من تاريخ<input name="start" type="date" required></label><input name="days" type="number" min="0.5" step="0.5" placeholder="عدد الأيام" required><button>تسجيل</button></form>`+emps.map(e=>{const used=l.data.filter(y=>y.employee_id==e.id&&y.type=='اعتيادية').reduce((s,y)=>s+ +y.days,0);return`<p>${esc(e.name)}: المتبقي ${e.leave_quota-used} من ${e.leave_quota} يوم</p>`}).join(''));
    $('dy').onchange=e=>{if(e.target.value){day=e.target.value;draw()}};
    $('sv').onclick=()=>{const rows=[...x.querySelectorAll('[data-e]')].map(a=>{const q=s=>a.querySelector(s).value;return{employee_id:a.dataset.e,day,status:q('.s'),time_in:q('.i')||null,time_out:q('.o')||null,ot:+q('.t')||0}}).filter(y=>y.status);if(rows.length)ok(db.from('daily').upsert(rows))};
    $('mv').onclick=()=>{const rows=emps.map(e=>{const k=d.data.filter(y=>y.employee_id==e.id);return k.length&&{employee_id:e.id,month,days:Math.max(0,c.month_days-k.filter(y=>y.status=='غائب').length),ot:k.reduce((s,y)=>s+ +y.ot,0)}}).filter(Boolean);
      if(rows.length&&confirm('ترحيل '+month+'؟ سيستبدل الدوام الشهري. الأيام غير المسجلة تحسب حضوراً.'))ok(db.from('attendance').upsert(rows))};
    form('lv',v=>ok(db.from('leaves').insert(v)));
  }
  $('pc').onchange=e=>{cid=e.target.value;draw()};
}
if(role)go();
})();
