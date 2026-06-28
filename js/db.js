// Database Module

        function saveAssociations() {
            localStorage.setItem('associations', JSON.stringify(associations));
        }

        function saveMembers() {
            // استخدام النظام الجديد لحفظ البيانات
            saveMembersToDatabase();
        }

        function saveUsers() {
            // استخدام النظام الجديد لحفظ البيانات
            saveUsersToDatabase();
        }

        function saveCollections() {
            localStorage.setItem('collections', JSON.stringify(collections));
        }

        function saveTerms() {
            localStorage.setItem('terms', terms);
        }

        async function loadUsersFromDatabase() {
            try {
                // محاولة تحميل المستخدمين من ملف قاعدة البيانات
                const response = await fetch('./database/users.json');
                if (response.ok) {
                    const databaseUsers = await response.json();
                    console.log('تم تحميل المستخدمين من قاعدة البيانات:', databaseUsers.length);
                    return databaseUsers;
                }
            } catch (error) {
                console.log('لم يتم العثور على ملف قاعدة البيانات، سيتم استخدام localStorage');
            }
            
            // في حالة عدم وجود ملف قاعدة البيانات، استخدام localStorage
            return JSON.parse(localStorage.getItem('users') || '[]');
        }

        async function loadAdminsFromDatabase() {
            try {
                const response = await fetch('./database/admins.json');
                if (response.ok) {
                    const databaseAdmins = await response.json();
                    console.log('تم تحميل المديرين من قاعدة البيانات:', databaseAdmins.length);
                    return databaseAdmins;
                }
            } catch (error) {
                console.log('لم يتم العثور على ملف المديرين، سيتم إنشاء مدير افتراضي');
            }
            
            // إنشاء مدير افتراضي
            return [{
                id: 'admin',
                name: 'المدير العام',
                role: 'admin',
                phone: '',
                civilId: 'admin',
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                permissions: ['all']
            }];
        }

        function saveUsersToDatabase() {
            // حفظ في localStorage كما هو معتاد
            localStorage.setItem('users', JSON.stringify(users));
            
            // إنشاء رابط تحميل لحفظ البيانات في ملف
            const dataStr = JSON.stringify(users, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            // إنشاء رابط مؤقت للتحميل
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'users_backup.json';
            
            console.log('تم حفظ نسخة احتياطية من بيانات المستخدمين');
        }

        function exportDatabaseToFiles() {
            // تحميل بيانات التحصيل من المفتاح الصحيح
            const associationCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            
            // تصدير جميع البيانات إلى ملفات منفصلة
            const data = {
                users: users,
                admins: users.filter(u => u.role === 'admin'),
                members: members,
                associations: associations,
                collections: associationCollections,
                terms: terms
            };
            
            Object.keys(data).forEach(key => {
                const dataStr = JSON.stringify(data[key], null, 2);
                const dataBlob = new Blob([dataStr], {type: 'application/json'});
                const url = URL.createObjectURL(dataBlob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${key}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            });
            
            showAlert('تم تصدير جميع ملفات قاعدة البيانات بنجاح!', 'success');
        }

        async function loadMembersFromDatabase() {
            try {
                const response = await fetch('./database/members.json');
                if (response.ok) {
                    const databaseMembers = await response.json();
                    console.log('تم تحميل الأعضاء من قاعدة البيانات:', databaseMembers.length);
                    return databaseMembers;
                }
            } catch (error) {
                console.log('لم يتم العثور على ملف الأعضاء، سيتم استخدام البيانات المحلية');
            }
            
            // في حالة عدم وجود الملف، إرجاع البيانات المحلية
            return JSON.parse(localStorage.getItem('members') || '[]');
        }

        function saveMembersToDatabase() {
            // حفظ في localStorage كما هو معتاد
            localStorage.setItem('members', JSON.stringify(members));
            
            // إنشاء رابط تحميل لحفظ البيانات في ملف
            const dataStr = JSON.stringify(members, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            // إنشاء رابط مؤقت للتحميل
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'members_backup.json';
            
            console.log('تم حفظ نسخة احتياطية من بيانات الأعضاء');
        }

        async function initializeDatabaseSystem() {
            try {
                // تحميل المستخدمين والمديرين من قاعدة البيانات
                const databaseUsers = await loadUsersFromDatabase();
                const databaseAdmins = await loadAdminsFromDatabase();
                const databaseMembers = await loadMembersFromDatabase();
                const databaseCollections = await loadCollectionsFromDatabase();
                
                // دمج بيانات المستخدمين
                users = [...databaseUsers, ...databaseAdmins];
                
                // إزالة التكرارات
                users = users.filter((user, index, self) => 
                    index === self.findIndex(u => u.id === user.id)
                );
                
                // تحديث بيانات الأعضاء
                members = databaseMembers;
                
                // تحديث بيانات التحصيل
                if (databaseCollections && databaseCollections.length > 0) {
                    localStorage.setItem('associationCollections', JSON.stringify(databaseCollections));
                    collections = databaseCollections;
                    console.log('تم تحميل بيانات التحصيل من GitHub:', databaseCollections.length);
                }
                
                // إنشاء حسابات للأعضاء الذين لديهم أرقام مدنية ولكن ليس لديهم حسابات
                members.forEach(member => {
                    if (member.civilId && !users.find(u => u.civilId === member.civilId)) {
                        createMemberAccount(member);
                    }
                });
                
                console.log('تم تهيئة نظام قاعدة البيانات بنجاح');
                console.log('إجمالي المستخدمين:', users.length);
                console.log('إجمالي الأعضاء:', members.length);
                
            } catch (error) {
                console.error('خطأ في تهيئة نظام قاعدة البيانات:', error);
                // في حالة الخطأ، استخدام البيانات المحلية
                users = JSON.parse(localStorage.getItem('users') || '[]');
                members = JSON.parse(localStorage.getItem('members') || '[]');
            }
        }