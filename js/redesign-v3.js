(function(){
  'use strict';

  /* ─────────────────────────────────────────
     التأكد من وجود العناصر الأساسية
     ───────────────────────────────────────── */
  function ensureDialogs(){
    if(!document.querySelector('.mobile-drawer-overlay')){
      const ov=document.createElement('div');
      ov.className='mobile-drawer-overlay';
      document.body.appendChild(ov);
      ov.addEventListener('click',()=>document.body.classList.remove('menu-open'));
    }

    // حاوية Toast
    if(!document.querySelector('.toast-container')){
      const tc=document.createElement('div');
      tc.className='toast-container';
      document.body.appendChild(tc);
    }

    // نافذة التفاصيل (للاستخدام عند الحاجة فقط)
    if(!document.getElementById('redesignDialog')){
      const d=document.createElement('div');
      d.id='redesignDialog';
      d.className='redesign-dialog';
      d.innerHTML=`
        <div class="redesign-dialog-card" role="dialog" aria-modal="true">
          <div class="redesign-dialog-head">
            <h3 id="redesignDialogTitle">التفاصيل</h3>
            <button class="dialog-close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
          </div>
          <div class="redesign-dialog-body" id="redesignDialogBody"></div>
          <div class="redesign-dialog-actions" id="redesignDialogActions"></div>
        </div>`;
      document.body.appendChild(d);
      d.addEventListener('click',e=>{if(e.target===d) closeDialog();});
      d.querySelector('.dialog-close').addEventListener('click',closeDialog);
    }
  }

  function openDialog(title,body,actions=''){
    ensureDialogs();
    document.getElementById('redesignDialogTitle').textContent=title;
    document.getElementById('redesignDialogBody').innerHTML=body;
    document.getElementById('redesignDialogActions').innerHTML=actions;
    document.getElementById('redesignDialog').classList.add('open');
  }

  function closeDialog(){
    const d=document.getElementById('redesignDialog');
    if(d) d.classList.remove('open');
  }

  window.closeRedesignDialog=closeDialog;

  /* ─────────────────────────────────────────
     نظام Toast المودرن
     ───────────────────────────────────────── */
  const toastIcons={
    success:'✅',
    error:'❌',
    warning:'⚠️',
    info:'ℹ️'
  };

  function showToast(message,type='info',duration=4000){
    ensureDialogs();
    const container=document.querySelector('.toast-container');
    const toast=document.createElement('div');
    toast.className=`toast toast-${type}`;
    toast.innerHTML=`
      <span class="toast-icon">${toastIcons[type] || 'ℹ️'}</span>
      <span class="toast-text">${message}</span>
      <button class="toast-close" aria-label="إغلاق"><i class="fas fa-times"></i></button>
    `;
    container.appendChild(toast);

    const closeBtn=toast.querySelector('.toast-close');
    closeBtn.addEventListener('click',()=>removeToast(toast));

    setTimeout(()=>removeToast(toast),duration);
  }

  function removeToast(toast){
    if(!toast.parentElement) return;
    toast.classList.add('removing');
    setTimeout(()=>toast.remove(),300);
  }

  // جعل Toast متاحاً عالمياً
  window.showToast=showToast;

  /* ─────────────────────────────────────────
     نافذة تأكيد الحذف المودرن
     ───────────────────────────────────────── */
  function showModernConfirm(options){
    const {
      title='تأكيد',
      message='هل أنت متأكد؟',
      icon='🗑️',
      confirmText='تأكيد',
      cancelText='إلغاء',
      confirmClass='btn-danger',
      onConfirm=()=>{},
      onCancel=()=>{}
    }=options;

    const overlay=document.createElement('div');
    overlay.className='confirm-overlay';
    overlay.innerHTML=`
      <div class="confirm-card">
        <div class="confirm-icon">${icon}</div>
        <div class="confirm-title">${title}</div>
        <div class="confirm-message">${message}</div>
        <div class="confirm-actions">
          <button class="btn ${confirmClass}" id="confirmYes">${confirmText}</button>
          <button class="btn btn-secondary" id="confirmNo">${cancelText}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#confirmYes').addEventListener('click',()=>{
      overlay.remove();
      onConfirm();
    });
    overlay.querySelector('#confirmNo').addEventListener('click',()=>{
      overlay.remove();
      onCancel();
    });
    overlay.addEventListener('click',e=>{
      if(e.target===overlay){overlay.remove();onCancel();}
    });
  }

  window.showModernConfirm=showModernConfirm;

  /* ─────────────────────────────────────────
     التحكم بالشاشات
     ───────────────────────────────────────── */
  function setScreen(portal,login,app){
    const portalScreen=document.getElementById('portalScreen');
    const loginScreen=document.getElementById('loginScreen');
    const mainApp=document.getElementById('mainApp');
    if(portalScreen) portalScreen.style.setProperty('display', portal ? 'flex' : 'none', 'important');
    if(loginScreen) loginScreen.style.setProperty('display', login ? 'flex' : 'none', 'important');
    if(mainApp) mainApp.style.setProperty('display', app ? 'block' : 'none', 'important');
  }

  window.setScreen = setScreen;
  window.showPortalScreen=function(){
    setScreen(true,false,false);
  };

  window.showLoginScreen=function(){
    setScreen(false,true,false);
    setTimeout(()=>document.getElementById('loginId')?.focus(),50);
  };

  window.showAppScreen=function(){
    setScreen(false,false,true);
  };

  /* ─────────────────────────────────────────
     نافذة اختيار النوع
     ───────────────────────────────────────── */
  function openTypeChooser(){
    openDialog('إضافة جديد',`<div class="type-choice-grid">
      <button class="type-choice" data-type="association"><i class="fas fa-building"></i><strong>جمعية زواج</strong><small>تضاف إلى قسم جمعيات الزواج</small></button>
      <button class="type-choice" data-type="cooperation"><i class="fas fa-handshake"></i><strong>معاونة</strong><small>تضاف إلى قسم المعاونات</small></button>
    </div>`,'');
    document.querySelectorAll('.type-choice').forEach(b=>b.addEventListener('click',()=>{
      closeDialog();
      if(typeof window.showAddAssociationModal==='function') window.showAddAssociationModal(b.dataset.type);
    }));
  }

  /* ─────────────────────────────────────────
     الضغط على البطاقة ← دخول مباشر للأعضاء
     ───────────────────────────────────────── */
  function directCardAction(card){
    const raw=card.getAttribute('onclick') || '';
    const id=(raw.match(/selectAssociation\(['"]([^'"]+)/) || [])[1];
    if(id && typeof window.selectAssociation==='function'){
      window.selectAssociation(id);
    }
  }

  /* ─────────────────────────────────────────
     التهيئة عند تحميل الصفحة
     ───────────────────────────────────────── */
  window.addEventListener('load',()=>{
    ensureDialogs();

    // عرض البوابة إذا لم يكن هناك جلسة
    if(!localStorage.getItem('currentUser') && document.getElementById('portalScreen')){
      window.showPortalScreen();
    }

    // زر الهامبرجر
    const toggle=document.getElementById('mobileMenuToggle');
    if(toggle) toggle.addEventListener('click',()=>document.body.classList.toggle('menu-open'));

    // إغلاق القائمة عند الضغط على عنصر فيها (جوال)
    document.addEventListener('click',e=>{
      if(e.target.closest('#mainNavigation .nav-btn') && innerWidth<=900) document.body.classList.remove('menu-open');
    });

    // زر إضافة جديد
    const add=document.getElementById('addNewMaster');
    if(add) add.addEventListener('click',openTypeChooser);

    // الضغط على بطاقة ← دخول مباشر (بدون نافذة وسيطة)
    document.addEventListener('click',e=>{
      const card=e.target.closest('#homeAssociationsList .association-card, #homeCooperationsList .cooperation-card');
      if(!card) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      directCardAction(card);
    },true);
  });
})();
