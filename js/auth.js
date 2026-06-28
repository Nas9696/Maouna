// Authentication Module

        function checkActiveSession() {
            const savedUser = localStorage.getItem('currentUser');
            const savedAssociation = localStorage.getItem('currentAssociation');
            const savedSection = localStorage.getItem('currentSection');

            if (savedUser) {
                try {
                    const parsedUser = JSON.parse(savedUser);
                    
                    // تحديث البيانات أولاً
                    users = JSON.parse(localStorage.getItem('users') || '[]');
                    associations = JSON.parse(localStorage.getItem('associations') || '[]');
                    members = JSON.parse(localStorage.getItem('members') || '[]');
                    
                    // التحقق من وجود المستخدم في قاعدة البيانات
                    const userExists = users.find(u => 
                        (u.id === parsedUser.id) || 
                        (u.civilId === parsedUser.civilId && parsedUser.civilId !== '')
                    );
                    
                    if (!userExists) {
                        console.log('المستخدم المحفوظ لم يعد موجوداً في قاعدة البيانات');
                        clearSession();
                        return false;
                    }
                    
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
                    
                    if (savedAssociation) {
                        try {
                            currentAssociation = JSON.parse(savedAssociation);
                        } catch (e) {
                            console.error('خطأ في تحميل بيانات الجمعية:', e);
                            currentAssociation = associations[0] || null;
                        }
                    }

                    // إخفاء شاشة الدخول وإظهار التطبيق
                    if (typeof window.setScreen === 'function') {
                        window.setScreen(false, false, true);
                    } else if (typeof window.showAppScreen === 'function') {
                        window.showAppScreen();
                    } else {
                        const portalScreen = document.getElementById('portalScreen');
                        if (portalScreen) portalScreen.style.setProperty('display', 'none', 'important');
                        document.getElementById('loginScreen').style.setProperty('display', 'none', 'important');
                        document.getElementById('mainApp').style.setProperty('display', 'block', 'important');
                    }
                    document.getElementById('userWelcome').innerHTML = `<i class="fas fa-user"></i> مرحباً ${currentUser.name}`;

                    // إنشاء القائمة حسب الصلاحيات
                    setTimeout(() => {
                        buildNavigationMenu();
                    }, 100);

                    // تحديث الإحصائيات
                    updateStats();

                    // الانتقال للقسم المحفوظ
                    if (savedSection) {
                        setTimeout(() => {
                            showSection(savedSection);
                        }, 200);
                    } else {
                        updateTitle('home');
                    }

                    console.log('تم استعادة الجلسة بنجاح للمستخدم:', currentUser.name);
                    return true;
                } catch (error) {
                    console.error('خطأ في استعادة الجلسة:', error);
                    clearSession();
                }
            }
            return false;
        }

        function clearSession() {
            localStorage.removeItem('currentUser');
            localStorage.removeItem('currentAssociation');
            localStorage.removeItem('currentSection');
            currentUser = null;
            currentAssociation = null;
        }

        function login() {
            // فحص ما إذا كان المستخدم عضو ولم يوافق على الاتفاقية
            if (currentUser.role === 'member' && !hasAgreedToTerms(currentUser.id)) {
                // إظهار نافذة الاتفاقية
                showMemberAgreement(currentUser.id);
                return;
            }
            
            // إكمال عملية تسجيل الدخول
            completeLogin();
        }

        function logout() {
            if(typeof window.showModernConfirm === 'function'){
                window.showModernConfirm({
                    title:'تسجيل الخروج',
                    message:'هل أنت متأكد من تسجيل الخروج من التطبيق؟',
                    icon:'👋',
                    confirmText:'نعم، خروج',
                    cancelText:'إلغاء',
                    confirmClass:'btn-danger',
                    onConfirm: performLogout
                });
            } else if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
                performLogout();
            }
        }

        function performLogout() {
            currentUser = null;
            currentAssociation = null;

            // مسح الحالة المحفوظة
            localStorage.removeItem('currentUser');
            localStorage.removeItem('currentAssociation');
            localStorage.removeItem('currentSection');

            if (typeof window.setScreen === 'function') {
                window.setScreen(true, false, false);
            } else if (typeof window.showPortalScreen === 'function') {
                window.showPortalScreen();
            } else {
                const portalScreen = document.getElementById('portalScreen');
                if (portalScreen) portalScreen.style.setProperty('display', 'grid', 'important');
                document.getElementById('loginScreen').style.setProperty('display', 'none', 'important');
                document.getElementById('mainApp').style.setProperty('display', 'none', 'important');
            }
            document.getElementById('loginId').value = '';
            showSection('home');
        }

        function goToRegister(mode) {
            const registerNavButton = document.querySelector('.nav-btn[onclick="showSection(\'register\')"]');
            if (registerNavButton) {
                registerNavButton.click();
            } else {
                showSection('register');
            }
            showRegistrationMode(mode);
        }

        function createMemberAccount(member) {
            // إنشاء حساب للعضو إذا لم يكن موجوداً
            const existingUser = users.find(u => u.civilId === member.civilId);
            
            if (!existingUser && member.civilId) {
                const newUser = {
                    id: member.id,
                    name: member.name,
                    role: 'member',
                    phone: member.phone,
                    civilId: member.civilId,
                    createdAt: new Date().toISOString(),
                    lastLogin: null,
                    memberData: {
                        associationId: member.associationId,
                        amount: member.amount,
                        maritalStatus: member.maritalStatus,
                        weddingDate: member.weddingDate,
                        bankName: member.bankName,
                        accountNumber: member.accountNumber
                    }
                };
                
                users.push(newUser);
                saveUsersToDatabase();
                console.log('تم إنشاء حساب جديد للعضو:', member.name);
                return newUser;
            }
            
            return existingUser;
        }

        function updateMemberAccount(member) {
            // تحديث بيانات حساب العضو
            const userIndex = users.findIndex(u => u.civilId === member.civilId);
            
            if (userIndex !== -1) {
                users[userIndex].name = member.name;
                users[userIndex].phone = member.phone;
                users[userIndex].memberData = {
                    associationId: member.associationId,
                    amount: member.amount,
                    maritalStatus: member.maritalStatus,
                    weddingDate: member.weddingDate,
                    bankName: member.bankName,
                    accountNumber: member.accountNumber
                };
                
                saveUsersToDatabase();
                console.log('تم تحديث بيانات حساب العضو:', member.name);
            }
        }
