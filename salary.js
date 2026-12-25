(()=>{
const y=document.createElement('main');y.style.display='none';y.style.paddingBottom='0';m.before(y);
let seq=0,key='';
async function draw(){
  const mo=document.getElementById('mo'),sel=m.querySelector('select[name=cl]');
  if(!(role=='admin'&&tab=='الرواتب'&&mo&&sel)){seq++;y.style.display='none';return}
  const n=++seq,cid=sel.value,month=mo.value;
  const c=(await db.from('clients').select('*').eq('user_id',cid).single()).data;
  if(!c||n!=seq)return;
  const emps=(await db.from('employees').select('*').eq('client_id',cid).order('code')).data||[];
  const ids=emps.map(e=>e.id),last=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
  const [d,l]=await Promise.all([
    db.from('daily').select('*').in('employee_id',ids).gte('day',month+'-01').lte('day',month+'-'+last),
    db.from('ledger').select('*').in('employee_id',ids).eq('month',month).eq('status','معتمد')]);
  if(n!=seq)return;
  if(d.error||l.error){y.innerHTML='<p>تعذر تحميل البيانات، حاول مرة ثانية.</p>';return}
  const R=v=>Math.round(v/c.step)*c.step,f=v=>Math.round(v).toLocaleString('en-US');
  let total=0;
  const rows=emps.map(e=>{
    const k=d.data.filter(a=>a.employee_id==e.id),L=t=>l.data.filter(a=>a.employee_id==e.id&&a.type==t).reduce((s,a)=>s+a.amount,0);
    const inc=L('حافز'),ded=L('خصم'),adv=L('سلفة');
    if(e.status=='منتهي الخدمة'&&!k.length&&!inc&&!ded&&!adv)return '';
    const days=Math.min(k.filter(a=>a.status!='غائب').length,c.month_days);
    const pay=R(e.salary/c.month_days*days),ot=R(e.salary/c.month_days/c.shift_hours*k.reduce((s,a)=>s+ +a.ot,0)*c.ot_mult);
    const net=pay+ot+inc-ded-adv;total+=net;
    return `<article><b>${esc(e.name)}</b><span>أيام محسوبة: ${days}، أجرها: ${f(pay)}</span><span>إضافي: ${f(ot)}، حوافز: ${f(inc)}</span><span>خصومات: ${f(ded)}، سلف: ${f(adv)}</span><b>المستحق لحد الآن: ${f(net)} د.ع</b></article>`}).join('');
  const open=y.querySelector('details')?.open&&key==cid+month;key=cid+month;
  y.innerHTML=`<section><h3>المستحق لحد الآن (${month}): ${f(total)} د.ع</h3><details ${open?'open':''}><summary>تفاصيل كل موظف</summary>${rows||'<p>لا يوجد موظفون.</p>'}</details></section>`;
  y.style.display='';
}
new MutationObserver(draw).observe(m,{childList:true});
draw();
})();
