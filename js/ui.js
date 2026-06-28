// UI & Events Initialization Module

        async function initializeApp() {
            // تهيئة نظام قاعدة البيانات الجديد
            await initializeDatabaseSystem();
            
            // تحميل باقي البيانات من localStorage
            associations = JSON.parse(localStorage.getItem('associations') || '[]');
            members = JSON.parse(localStorage.getItem('members') || '[]');
            collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            try {
                terms = JSON.parse(localStorage.getItem('terms') || '[]');
            } catch (e) {
                terms = localStorage.getItem('terms') || '[]';
            }
            
            // حذف البيانات الافتراضية إذا كانت موجودة
            associations = associations.filter(assoc => assoc.name !== 'جمعية الزواج الرئيسية');
            users = users.filter(user => user.id !== 'admin');
            
            // حفظ البيانات المحدثة
            localStorage.setItem('associations', JSON.stringify(associations));
            localStorage.setItem('users', JSON.stringify(users));
            
            console.log('تم تحميل البيانات:', {
                users: users.length,
                associations: associations.length,
                members: members.length
            });
            
            // لا يوجد مستخدمين افتراضيين - المستخدم ينشئ الحسابات بنفسه

            // إذا لم تكن هناك جلسة نشطة، عرض الإحصائيات الافتراضية
            if (!currentUser) {
                updateStats();
                updateTitle('home');
            }

            // لا توجد جمعيات افتراضية - المستخدم ينشئ الجمعيات بنفسه
            
            // تعيين الجمعية الحالية إذا لم تكن محددة
            if (!currentAssociation && associations.length > 0) {
                currentAssociation = associations[0];
                if (currentUser) {
                    localStorage.setItem('currentAssociation', JSON.stringify(currentAssociation));
                }
            }

            // تحديد تاريخ اليوم في حقل التحصيل
            const collectionDateField = document.getElementById('collectionDate');
            if (collectionDateField) {
                collectionDateField.value = new Date().toISOString().split('T')[0];
            }

            // تحديث حقل المبلغ حسب الجمعية الحالية
            updateMemberAmountField();
        }

        function showSection(sectionId) {
            // التحقق من الصلاحيات
            // الأقسام المتاحة للجميع
            const publicSections = ['home', 'terms'];

            const sectionPermissions = {
                'home': 'view_all',
                'myProfile': 'view_own_details',
                'associations': 'manage_associations',
                'register': 'add_member',
                'members': 'view_all',
                'collection': 'manage_collections',
                'reports': 'view_reports',
                'terms': 'view_all',
                'users': 'manage_users',
                'idGenerator': 'manage_users',
                'backup': 'manage_users'
            };

            // التحقق من الصلاحيات
            if (!publicSections.includes(sectionId)) {
                const requiredPermission = sectionPermissions[sectionId];
                if (requiredPermission && !hasPermission(requiredPermission)) {
                    // للأعضاء، السماح بالوصول لقسم البيانات الشخصية
                    if (sectionId === 'myProfile' && currentUser && currentUser.role === 'member') {
                        // السماح بالوصول
                    } else {
                        showAlert('ليس لديك صلاحية للوصول لهذا القسم', 'error');
                        return;
                    }
                }
            }

            // إخفاء جميع الأقسام
            document.querySelectorAll('.section').forEach(section => {
                section.classList.remove('active');
            });

            // إزالة الفئة النشطة من جميع الأزرار
            document.querySelectorAll('.nav-btn').forEach(btn => {
                btn.classList.remove('active');
            });

            // عرض القسم المحدد
            document.getElementById(sectionId).classList.add('active');

            // تفعيل الزر المحدد
            if (typeof event !== 'undefined' && event && event.type === 'click' && event.target && event.target.classList) {
                event.target.classList.add('active');
            } else {
                // البحث عن الزر المناسب وتفعيله
                const targetButton = document.querySelector(`[onclick="showSection('${sectionId}')"]`);
                if (targetButton) {
                    targetButton.classList.add('active');
                }
            }

            // تحديث العنوان
            updateTitle(sectionId);

            // حفظ القسم الحالي
            if (currentUser) {
                localStorage.setItem('currentSection', sectionId);
            }

            // تحديث المحتوى حسب القسم
            switch(sectionId) {
                case 'home':
                    updateStats();
                    break;
                case 'myProfile':
                    displayMemberProfile();
                    break;
                case 'associations':
                    displayAssociations();
                    break;
                case 'members':
                    displayMembers();
                    updateMemberListActions(); // تحديث أزرار إضافة الأعضاء
                    break;
                case 'register':
                    displayCooperations();
                    break;
                case 'collection':
                    updateCollectionSection();
                    break;
                case 'reports':
                    updateReportsSection();
                    break;
                case 'terms':
                    loadCustomTerms();
                    break;
                case 'users':
                    displayUsers();
                    break;
                case 'idGenerator':
                    displayIds();
                    break;
                case 'backup':
                displayBackupHistory();
                break;
        }
        
        // إضافة الفوتر للقسم الحالي
        addFooterToSection(sectionId);
    }

        window.addEventListener('load', async function() {
            await initializeApp();
            const hasActiveSession = checkActiveSession();

            // جعل الدوال متاحة عالمياً
            window.moveCollectionMember = moveCollectionMember;
            window.toggleMemberLock = toggleMemberLock;
            window.showMemberNotes = showMemberNotes;
            window.clearCollectionData = clearCollectionData;
            window.updateCollectionData = updateCollectionData;
        });

        // حفظ الحالة عند إغلاق الصفحة
        window.addEventListener('beforeunload', function() {
            if (currentUser) {
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                if (currentAssociation) {
                    localStorage.setItem('currentAssociation', JSON.stringify(currentAssociation));
                }
                const activeSection = document.querySelector('.section.active');
                if (activeSection) {
                    localStorage.setItem('currentSection', activeSection.id);
                }
            }
        });

        // فحص الجلسة النشطة

        // مسح الجلسة


        // وظائف تسجيل الدخول
        document.getElementById('loginForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const loginId = document.getElementById('loginId').value.trim();

            // إضافة مؤثر الريبل للزر
            const button = e.target.querySelector('button[type="submit"]');
            addRippleEffect(button, e);

            if (loginId === 'admin') {
                let adminUser = users.find(u => u.id === 'admin');
                
                // التحقق من وجود المدير وتكامل بياناته
                if (!adminUser || typeof adminUser.role === 'undefined') {
                    // إذا لم يكن موجوداً أو بياناته غير مكتملة، يتم إنشاؤه أو تحديثه
                    const adminData = {
                        id: 'admin',
                        name: 'المدير العام',
                        role: 'admin',
                        phone: '',
                        civilId: 'admin',
                        createdAt: adminUser ? adminUser.createdAt : new Date().toISOString(),
                        lastLogin: new Date().toISOString()
                    };

                    if (adminUser) {
                        // تحديث المستخدم الموجود
                        Object.assign(adminUser, adminData);
                    } else {
                        // إضافة مستخدم جديد
                        adminUser = adminData;
                        users.push(adminUser);
                    }
                    saveUsers();
                } else {
                    // تحديث تاريخ آخر دخول
                    adminUser.lastLogin = new Date().toISOString();
                    saveUsers();
                }

                currentUser = adminUser;
                login();
            } else {
                // تحديث قائمة المستخدمين والأعضاء قبل البحث
                // تحميل البيانات من النظام الجديد
                await initializeDatabaseSystem();
                users = JSON.parse(localStorage.getItem('users') || '[]');
                members = JSON.parse(localStorage.getItem('members') || '[]');
                console.log('البحث عن المستخدم برقم السجل المدني:', loginId);
                console.log('عدد المستخدمين المتاحين:', users.length);
                console.log('عدد الأعضاء المتاحين:', members.length);
                
                // البحث عن المستخدم برقم السجل المدني
                let user = users.find(u => u.civilId === loginId);
                console.log('نتيجة البحث في المستخدمين:', user ? 'تم العثور على المستخدم' : 'لم يتم العثور على المستخدم');
                
                // إذا لم يتم العثور على المستخدم، البحث في الأعضاء وإنشاء مستخدم جديد
                if (!user) {
                    const member = members.find(m => m.civilId === loginId);
                    console.log('البحث في الأعضاء:', member ? 'تم العثور على العضو' : 'لم يتم العثور على العضو');
                    
                    if (member) {
                        // إنشاء مستخدم جديد من بيانات العضو باستخدام النظام الجديد
                        user = createMemberAccount(member);
                        console.log('تم إنشاء مستخدم جديد من بيانات العضو');
                    }
                }
                
                if (user) {
                    currentUser = user;
                    user.lastLogin = new Date().toISOString();
                    saveUsers();
                    console.log('تم تسجيل الدخول بنجاح للمستخدم:', user.name);
                    login();
                } else {
                    console.log('فشل في العثور على المستخدم. البيانات المتاحة:');
                    console.log('- عدد المستخدمين:', users.length);
                    console.log('- عدد الأعضاء:', members.length);
                    console.log('- أرقام السجل المدني للمستخدمين:', users.map(u => u.civilId));
                    console.log('- أرقام السجل المدني للأعضاء:', members.filter(m => m.civilId).map(m => m.civilId));
                    
                    // محاولة أخيرة للبحث في الأعضاء بدون تمييز الأحرف
                    const memberByName = members.find(m => m.name && m.name.toLowerCase().includes(loginId.toLowerCase()));
                    if (memberByName) {
                        showAlert(`تم العثور على عضو بالاسم "${memberByName.name}" ولكن لا يوجد له رقم سجل مدني. يرجى التواصل مع المدير لتوليد رقم سجل مدني.`, 'warning');
                    } else {
                        showAlert('رقم السجل المدني غير صحيح أو غير مسجل. يرجى التأكد من الرقم أو التواصل مع المدير.', 'error');
                    }
                }
            }
        });

        // وظيفة إضافة مؤثر الريبل



        // وظائف التنقل


        // إضافة الفوتر لجميع الأقسام

        // تحديث عنوان الصفحة

        // وظائف الحفظ





        // وظائف قاعدة البيانات الجديدة










        // وظائف الإحصائيات
        
        // تم حذف دالة updateGeneralStatistics

        // وظائف الأعضاء
        // تم حذف الكود المعطل الذي كان يحاول الوصول إلى عنصر غير موجود (memberForm)



        // دالة تحديث حالة الزواج تلقائياً

        // دالة تحديث حالة الزواج في الساعة 10 مساءً

        // تشغيل فحص تحديث حالة الزواج كل دقيقة
        setInterval(checkAndUpdateMaritalStatusAt10PM, 60000); // كل 60 ثانية



        // وظائف البنوك السعودية

        // وظائف تحديث بيانات الأعضاء في المعاونات






        // دالة تطبيق البيانات الجماعية

        // دالة التعبئة التلقائية لعمود المبلغ فقط





        // وظيفة تحديث الإحصائيات فقط للمعاونات

        // وظائف ترتيب الأعضاء


        // وظائف البحث المحسنة
        let searchTimeout;


        // وظائف التحصيل المالي الجديدة
        let currentCollectionMember = null;






        // دوال إدارة بيانات التحصيل الجديدة


        // دالة تحديث الإحصائيات مباشرة



        // دالة للحصول على عدد المحصلين

        // دالة للتحقق من حالة استلام العريس

        // دالة للحصول على المبلغ المستلم من مسؤولي الجمعية (من كشف التحصيل الحالي)

        // دالة للحصول على إجمالي المبلغ المحصل للعضو المستفيد (استلم العريس)



        // دالة للحصول على عدد الملاحظات في التحصيل (من كشف التحصيل الحالي)

        // دالة للحصول على أسماء مسؤولي الجمعية المستلمين (من كشف التحصيل الحالي)

        // دالة إنشاء خيارات المستلم
        // تم حذف الدالة المكررة لحل مشكلة تكرار العريس والمسؤول

        // دالة إقفال/إلغاء إقفال التحصيل (للمدير العام فقط)

        // دوال إدارة أعضاء التحصيل


        // دالة للحصول على ملاحظات التحصيل


        // وظائف النوافذ المنبثقة






        // إغلاق النوافذ عند النقر خارجها
        window.onclick = function(event) {
            if (event.target.classList.contains('modal')) {
                event.target.style.display = 'none';
            }
        }

        // وظائف التسجيل

        // وظائف الاستيراد الجماعي


        let bulkMembersPreview = [];






        // وظائف الجمعيات
        document.getElementById('associationForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const editId = document.getElementById('assocId').value;
            const type = document.getElementById('assocType').value;

            const associationData = {
                name: document.getElementById('assocName').value,
                description: document.getElementById('assocDescription').value,
                date: document.getElementById('assocDate').value,
                type: type,
                amount: type === 'association' ? parseFloat(document.getElementById('assocAmount').value) || 0 : null,
                president: document.getElementById('assocPresident').value,
                secretary: document.getElementById('assocSecretary').value,
                treasurer: document.getElementById('assocTreasurer').value
            };

            if (editId) {
                // تعديل موجود
                const index = associations.findIndex(a => a.id === editId);
                if (index !== -1) {
                    associations[index] = { ...associations[index], ...associationData };

                    // إذا كانت الجمعية المعدلة هي الحالية، نحدث currentAssociation
                    if (currentAssociation && currentAssociation.id === editId) {
                        currentAssociation = associations[index];
                        localStorage.setItem('currentAssociation', JSON.stringify(currentAssociation));
                    }

                    showAlert(`تم تعديل ${type === 'association' ? 'الجمعية' : 'المعاونة'} بنجاح!`, 'success');
                }
            } else {
                // إضافة جديد
                const association = {
                    id: Date.now().toString(),
                    ...associationData,
                    status: 'نشطة',
                    createdAt: new Date().toISOString()
                };

                associations.push(association);
                showAlert(`تم إضافة ${type === 'association' ? 'الجمعية' : 'المعاونة'} بنجاح!`, 'success');
            }

            saveAssociations();

            // إعادة تعيين النموذج بشكل كامل
            this.reset();
            document.getElementById('assocId').value = '';
            document.getElementById('assocType').value = 'association';
            
            // إغلاق النافذة
            closeModal('addAssociationModal');

            // تحديث العرض والأقسام
            displayAssociations();
            
            // تحديث قسم المعاونات إذا كان نشطاً
            if (document.getElementById('register').classList.contains('active')) {
                displayCooperations();
            }

            // تحديث جميع الأقسام إذا تم تعديل الجمعية الحالية
            if (editId && currentAssociation && currentAssociation.id === editId) {
                updateAllSections();
                // تحديث قوائم المستلمين في كشف التحصيل المالي
                updateReceiverDropdowns();
            }
        });




        // دالة تحديث جميع الأقسام عند تعديل الجمعية الحالية

        // دوال التعبئة الجماعية في رأس الجدول




        // وظائف التعديل المبسط

        // معالج نموذج التعديل
        document.getElementById('editMemberForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const memberId = document.getElementById('editMemberId').value;
            const member = members.find(m => m.id.toString() === memberId.toString());

            if (member) {
                // تحديث البيانات
                member.name = document.getElementById('editMemberName').value;
                member.phone = document.getElementById('editMemberPhone').value;
                member.generalNotes = document.getElementById('editMemberGeneralNotes').value;

                // حفظ التغييرات
                saveMembers();

                // إغلاق النافذة
                closeModal('editMemberModal');

                // تحديث لون الصف والبيانات المعروضة
                updateRowColor(memberId, member);
                updateMemberDisplayData(memberId, member);

                showAlert('تم تحديث بيانات العضو بنجاح!', 'success');
            }
        });

        // وظائف تسجيل أعضاء المعاونة
        document.getElementById('cooperationMemberForm').addEventListener('submit', function(e) {
            e.preventDefault();

            if (!currentAssociation || currentAssociation.type !== 'cooperation') {
                showAlert('يجب اختيار معاونة أولاً', 'error');
                return;
            }

            const name = document.getElementById('cooperationMemberName').value.trim();
            if (!name) {
                showAlert('يجب إدخال اسم العضو', 'error');
                return;
            }

            // إنشاء عضو جديد
            const member = {
                id: Date.now().toString(),
                associationId: currentAssociation.id,
                name: name,
                phone: '', // فارغ للمعاونات
                gender: '', // يحدده المستخدم
                status: '', // فارغ للمعاونات
                city: '', // فارغ للمعاونات
                maritalStatus: '', // فارغ للمعاونات
                paymentStatus: 'لم يستلم',
                amount: 0, // صفر للمعاونات
                notes: '',
                registrationDate: new Date().toLocaleDateString('ar-SA'),
                civilId: null,
                transferType: '',
                bank: '',
                receiver: '',
                order: members.filter(m => m.associationId === currentAssociation.id).length
            };

            members.push(member);
            saveMembers();

            // إغلاق النافذة وتنظيف النموذج
            closeModal('addCooperationMemberModal');
            document.getElementById('cooperationMemberName').value = '';

            // تحديث العرض
            displayMembers();
            updateStats();

            showAlert('تم تسجيل العضو بنجاح!', 'success');
        });

        // دالة تحديث قوائم المستلمين في كشف التحصيل المالي

        // وظائف الاستيراد الجماعي للمعاونة
        let cooperationBulkPreview = [];


        // وظيفة التحليل الذكي للبيانات

        // تحليل الأعمدة وتحديد نوعها

        // وظائف التعرف على نوع العمود




        // دالة مرنة للتعرف على أسماء البنوك الجزئية وتحويلها للاسم الكامل


        // معلومات الأعمدة المكتشفة



        // وظائف تفاصيل العضو
        let currentMemberDetails = null;






        // دالة لحساب ما دفعه العضو للمتزوجين

        // دالة لحساب ما استلمه العضو من الآخرين




        // دالة مزامنة بيانات الأعضاء مع المستخدمين

        // وظائف توليد أرقام السجل المدني



        // وظائف النسخ الاحتياطية



        // وظائف مساعدة


        // وظائف الكشوفات والتقارير المحدثة



        // وظائف توليد التقارير للمعاونات


        // وظائف توليد التقارير للجمعيات


        // دالة عرض قائمة اختيار الأعضاء لتقرير الزواج

        // دالة طباعة التقرير الفردي

        // دالة إنشاء تقرير فردي للعضو


        // التقرير الشامل المطور - يشمل جميع الجمعيات والمعلومات

        // وظيفة الطباعة

        // تهيئة البحث في الأعضاء
        document.addEventListener('DOMContentLoaded', function() {
            // تهيئة التطبيق أولاً
            initializeApp();
            
            // محاولة استعادة الجلسة
            const savedUser = localStorage.getItem('currentUser');
            const savedAssociation = localStorage.getItem('currentAssociation');
            const savedSection = localStorage.getItem('currentSection');
            
            if (savedUser) {
                try {
                    const parsedUser = JSON.parse(savedUser);
                    
                    // التحقق من وجود المستخدم في قاعدة البيانات
                    const userExists = users.find(u => 
                        (u.id === parsedUser.id) || 
                        (u.civilId === parsedUser.civilId && parsedUser.civilId !== '')
                    );
                    
                    if (userExists) {
                        // تحديث بيانات المستخدم الحالي
                        currentUser = userExists;
                        currentUser.lastLogin = new Date().toISOString();
                        
                        // تحديث آخر دخول في قاعدة البيانات
                        const userIndex = users.findIndex(u => u.id === currentUser.id);
                        if (userIndex !== -1) {
                            users[userIndex].lastLogin = currentUser.lastLogin;
                            saveUsers();
                        }
                        
                        // حفظ المستخدم المحدث
                        localStorage.setItem('currentUser', JSON.stringify(currentUser));
                        
                        // استعادة الجمعية المحفوظة
                        if (savedAssociation) {
                            try {
                                currentAssociation = JSON.parse(savedAssociation);
                            } catch (e) {
                                console.error('خطأ في تحميل بيانات الجمعية:', e);
                                currentAssociation = associations[0] || null;
                            }
                        }
                        
                        // إكمال تسجيل الدخول
                        completeLogin();
                        
                        // الانتقال للقسم المحفوظ
                        if (savedSection) {
                            setTimeout(() => {
                                showSection(savedSection);
                            }, 200);
                        }
                        
                        console.log('تم استعادة الجلسة بنجاح للمستخدم:', currentUser.name);
                    } else {
                        // مسح الجلسة إذا كان المستخدم غير موجود
                        clearSession();
                        console.log('المستخدم المحفوظ غير صالح، تم مسح الجلسة');
                    }
                } catch (e) {
                    console.error('خطأ في تحميل بيانات المستخدم:', e);
                    clearSession();
                }
            }

            // مسح القوانين المخصصة القديمة وتحميل الجديدة
            localStorage.removeItem('customTerms');
            loadCustomTerms();

            // مسح أرقام الهواتف الموجودة
            clearAllPhoneNumbers();

            // مزامنة بيانات الأعضاء مع المستخدمين
            syncMembersWithUsers();

            // التأكد من عرض الشاشة المناسبة
            if (!currentUser) {
                console.log('لا يوجد مستخدم، إظهار شاشة تسجيل الدخول');
                if (typeof window.showPortalScreen === 'function') {
                    window.showPortalScreen();
                } else {
                    const portalScreen = document.getElementById('portalScreen');
                    if (portalScreen) portalScreen.style.display = 'grid';
                    document.getElementById('loginScreen').style.display = 'none';
                    document.getElementById('mainApp').style.display = 'none';
                }
            }

            const memberSearch = document.getElementById('memberSearch');
            if (memberSearch) {
                // إزالة المستمعين السابقين لتجنب التكرار
                memberSearch.removeEventListener('input', memberSearchHandler);
                memberSearch.addEventListener('input', memberSearchHandler);
            }
        });

        // وظائف القوانين


        // معالج نموذج تعديل القوانين
        document.getElementById('termsForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const newTerms = document.getElementById('termsEditor').value;
            document.getElementById('termsContent').innerHTML = newTerms;

            // حفظ القوانين في التخزين المحلي
            localStorage.setItem('customTerms', newTerms);

            closeModal('editTermsModal');
            showAlert('تم حفظ التعديلات بنجاح!', 'success');
        });

        // تحميل القوانين المخصصة عند بدء التطبيق

        // وظائف إدارة المستخدمين







        // معالج نموذج إضافة/تعديل المستخدم
        document.getElementById('userForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const editId = this.getAttribute('data-edit-id');
            const name = document.getElementById('userName').value.trim();
            const role = document.getElementById('userRole').value;
            const phone = document.getElementById('userPhone').value.trim();

            if (!name || !role) {
                showAlert('يرجى ملء جميع الحقول المطلوبة', 'error');
                return;
            }

            if (editId) {
                // تعديل مستخدم موجود
                const userIndex = users.findIndex(u => u.id === editId);
                if (userIndex !== -1) {
                    users[userIndex] = {
                        ...users[userIndex],
                        name: name,
                        role: role,
                        phone: phone
                    };
                    showAlert('تم تعديل المستخدم بنجاح!', 'success');
                }
            } else {
                // إضافة مستخدم جديد
                const civilId = generateCivilId();
                const newUser = {
                    id: Date.now().toString(),
                    name: name,
                    role: role,
                    phone: phone,
                    civilId: civilId,
                    createdAt: new Date().toISOString(),
                    lastLogin: null
                };

                users.push(newUser);
                showAlert(`تم إضافة المستخدم بنجاح!\nرقم السجل المدني: ${civilId}`, 'success');
            }

            saveUsers();
            displayUsers();

            // إعادة تعيين النموذج
            this.reset();
            this.removeAttribute('data-edit-id');
            document.querySelector('#addUserModal h3').textContent = 'إضافة مستخدم جديد';
            closeModal('addUserModal');
        });


        // دالة مسح أرقام الهواتف

        // نظام الصلاحيات المتكامل


        // دالة للتحقق من أن العضو يصل لبياناته فقط

        // دالة إنشاء القائمة حسب الصلاحيات

        // دالة حساب ما دفعه العضو للآخرين المتزوجين
        
        // دالة حساب عدد الأعضاء غير المتزوجين

        // دالة عرض البيانات الشخصية للعضو

        // دالة لسحب بيانات الزواج من جدول التحصيل أو بيانات العضو

        // وظيفة إعادة التطبيق للحالة المصنعية



        // معالجة نموذج التسجيل الفردي المباشر
        document.getElementById('directSingleMemberForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const name = document.getElementById('directMemberName').value.trim();
            const phone = document.getElementById('directMemberPhone').value.trim();
            const status = document.getElementById('directMemberStatus').value;
            const city = document.getElementById('directMemberCity').value.trim();
            
            if (!name) {
                showAlert('يرجى إدخال اسم العضو', 'error');
                return;
            }
            
            // إنشاء عضو جديد
            const newMember = {
                id: Date.now().toString(),
                name: name,
                phone: phone,
                status: status,
                city: city,
                associationId: currentAssociation.id,
                joinDate: new Date().toISOString().split('T')[0],
                isActive: true,
                personalInfo: {
                    civilId: '',
                    birthDate: '',
                    nationality: '',
                    address: '',
                    email: ''
                },
                bankInfo: {
                    accountNumber: '',
                    bankName: '',
                    iban: ''
                },
                marriageInfo: {
                    spouseName: '',
                    marriageDate: '',
                    children: []
                }
            };
            
            // إضافة العضو إلى القائمة
            members.push(newMember);
            saveMembers();
            
            // إغلاق النافذة وتحديث القائمة
            closeModal('directSingleRegistrationModal');
            document.getElementById('directSingleMemberForm').reset();
            displayMembers();
            
            showAlert('تم إضافة العضو بنجاح!', 'success');
        });

        // معالجة البيانات الجماعية المباشرة

        // دالة عرض المعونات فقط

        // عرض معاينة الأعضاء الجماعية

        // حفظ الأعضاء الجماعية

        // وظائف إدارة الاتفاقية للأعضاء

        // التحكم في تفعيل زر الموافقة
        document.addEventListener('DOMContentLoaded', function() {
            const checkbox = document.getElementById('agreementCheckbox');
            const confirmBtn = document.getElementById('confirmAgreementBtn');
            
            if (checkbox && confirmBtn) {
                checkbox.addEventListener('change', function() {
                    confirmBtn.disabled = !this.checked;
                });
            }
        });

        // تأكيد الموافقة على الاتفاقية
        
        // إكمال عملية تسجيل الدخول بعد الموافقة على الاتفاقية

        // فحص ما إذا كان العضو قد وافق على الاتفاقية

        // دالة طباعة كشف الأرقام


    
