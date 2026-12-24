(()=>{
const add=()=>{
  const old=document.getElementById('ac');
  if(!old||document.getElementById('nc'))return;
  const f=document.createElement('form');f.id='nc';
  f.innerHTML='<b>إنشاء حساب عميل جديد</b><input name="name" placeholder="اسم الشركة" aria-label="اسم الشركة" required maxlength="100"><input name="email" type="email" placeholder="بريد العميل" aria-label="بريد العميل" required><input name="password" type="text" placeholder="كلمة مرور مؤقتة (10 أحرف على الأقل)" aria-label="كلمة المرور" minlength="10" autocomplete="off" required><button>إنشاء الحساب</button>';
  old.before(f);
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;b.textContent='جارٍ الإنشاء...';
    const {data,error}=await db.functions.invoke('create-client',{body:Object.fromEntries(new FormData(f))});
    if(error||data?.error){b.disabled=false;b.textContent='إنشاء الحساب';alert('لم يُنشأ الحساب: '+(data?.error||error.message))}
    else{alert('تم إنشاء الحساب. رابط الدخول: '+location.origin+location.pathname+'#client');go()}};
};
new MutationObserver(add).observe(m,{childList:true,subtree:true});
add();
})();
