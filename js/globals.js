// Global Variables and Helpers


        // المتغيرات العامة
        let currentUser = null;
        let currentAssociation = null;
        let associations = JSON.parse(localStorage.getItem('associations') || '[]');
        let members = JSON.parse(localStorage.getItem('members') || '[]');
        let users = JSON.parse(localStorage.getItem('users') || '[]');
        let collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
        let terms = localStorage.getItem('terms') || getDefaultTerms();
        let currentFilter = 'all';

        // دالة فتح نافذة التسجيل الفردي للجمعيات

        // دالة فتح نافذة الاستيراد الجماعي للجمعيات

        // تهيئة التطبيق

        function addRippleEffect(button, event) {
            const ripple = button.querySelector('.btn-ripple');
            if (ripple) {
                const rect = button.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = event.clientX - rect.left - size / 2;
                const y = event.clientY - rect.top - size / 2;

                ripple.style.width = ripple.style.height = size + 'px';
                ripple.style.left = x + 'px';
                ripple.style.top = y + 'px';
                ripple.style.transform = 'scale(0)';
                ripple.style.animation = 'ripple 0.6s linear';

                setTimeout(() => {
                    ripple.style.animation = '';
                }, 600);
            }
        }

        function addFooterToSection(sectionId) {
            const section = document.getElementById(sectionId);
            if (!section) return;
            
            // إزالة الفوتر السابق إن وجد
            const existingFooter = section.querySelector('.app-footer');
            if (existingFooter) {
                existingFooter.remove();
            }
            
            // إنشاء الفوتر الجديد
            const footer = document.createElement('div');
            footer.className = 'app-footer';
            footer.style.cssText = `
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                text-align: center;
                padding: 8px 15px;
                background: #0b3535;
                color: rgba(255,255,255,.85);
                border-top: 1px solid rgba(255,255,255,.1);
                font-family: 'Tajawal', sans-serif;
                font-size: 11px;
                line-height: 1.3;
                z-index: 1000;
                box-shadow: 0 -2px 10px rgba(0,0,0,.05);
            `;
            
            footer.innerHTML = `
                <span style="font-weight: bold;">تطبيق معاونة وجمعية الزواج النسخة الاولى</span>
                <span style="margin: 0 15px; opacity: 0.9;">|</span>
                <span style="opacity: 0.9;">اعداد وتصميم: الأستاذ / ناصر مسعود آل مستنير</span>
                <span style="margin: 0 15px; opacity: 0.9;">|</span>
                <span style="opacity: 0.8;">📱 0505723776 | ✉️ yam287@gmail.com</span>
            `;
            
            // إضافة الفوتر في نهاية القسم
            section.appendChild(footer);
        }

        function updateTitle(sectionId) {
            const titles = {
                'home': 'تطبيق جمعية الزواج - الرئيسية',
                'associations': 'تطبيق جمعية الزواج - إدارة الجمعيات',
                'register': 'تطبيق جمعية الزواج - المعونات',
                'members': 'تطبيق جمعية الزواج - قائمة الأعضاء',
                'collection': 'تطبيق جمعية الزواج - التحصيل المالي',
                'reports': 'تطبيق جمعية الزواج - الكشوفات والتقارير',
                'terms': 'تطبيق جمعية الزواج - القوانين',
                'users': 'تطبيق جمعية الزواج - إدارة المستخدمين',
                'idGenerator': 'تطبيق جمعية الزواج - أرقام السجل المدني',
                'backup': 'تطبيق جمعية الزواج - النسخ الاحتياطية'
            };

            const associationName = currentAssociation ? ` - ${currentAssociation.name}` : '';
            document.getElementById('pageTitle').textContent = (titles[sectionId] || 'تطبيق جمعية الزواج') + associationName;
        }

        function getSaudiBanks() {
            return [
                'البنك الأهلي السعودي',
                'بنك الراجحي',
                'بنك الرياض',
                'البنك السعودي للاستثمار (SAIB)',
                'البنك السعودي الفرنسي',
                'البنك العربي الوطني',
                'بنك ساب (SABB)',
                'بنك الجزيرة',
                'بنك البلاد',
                'البنك الأول',
                'بنك الإنماء',
                'مصرف الإنماء',
                'البنك السعودي البريطاني (ساب سابقاً)',
                'بنك الخليج الدولي',
                'مصرف الراجحي',
                'بنك الاستثمار العربي السعودي',
                'البنك التجاري الكويتي - السعودية'
            ].sort();
        }

        function openModal(modalId) {
            console.log('openModal called with modalId:', modalId);
            const modal = document.getElementById(modalId);
            if (modal) {
                console.log('Modal found, opening:', modalId);
                modal.style.display = 'block';
            } else {
                console.error('Modal not found:', modalId);
            }
        }

        function closeModal(modalId) {
            document.getElementById(modalId).style.display = 'none';

            // إعادة تعيين نموذج المستخدم عند الإغلاق
            if (modalId === 'addUserModal') {
                const form = document.getElementById('userForm');
                form.reset();
                form.removeAttribute('data-edit-id');
                document.querySelector('#addUserModal h3').textContent = 'إضافة مستخدم جديد';
            }
            
            // إعادة تعيين نموذج الجمعية/المعونة عند الإغلاق
            if (modalId === 'addAssociationModal') {
                const form = document.getElementById('associationForm');
                if (form) {
                    form.reset();
                    // إعادة تعيين القيم المخفية
                    document.getElementById('assocId').value = '';
                    document.getElementById('assocType').value = 'association';
                    // إعادة تعيين العنوان والنص
                    document.getElementById('associationModalTitle').textContent = 'إضافة جمعية جديدة';
                    document.getElementById('saveButtonText').textContent = 'حفظ الجمعية';
                    // إظهار حقل المبلغ
                    document.getElementById('amountGroup').style.display = 'block';
                    document.getElementById('assocAmount').required = true;
                }
            }
        }

        function showAlert(message, type) {
            // استخدام نظام Toast المودرن
            if(typeof window.showToast === 'function'){
                window.showToast(message, type === 'error' ? 'error' : type, 4500);
                return;
            }
            // Fallback للنظام القديم
            const alert = document.createElement('div');
            alert.className = `alert alert-${type}`;
            alert.textContent = message;

            const content = document.querySelector('.content');
            const activeSection = document.querySelector('.section.active');
            if(content && activeSection) content.insertBefore(alert, activeSection);

            setTimeout(() => {
                alert.remove();
            }, 5000);
        }

        function getDefaultTerms() {
            return `
                <div style="text-align: center; margin-bottom: 30px;">
                    <h2 style="color: #2c3e50; font-size: 28px; margin-bottom: 10px; text-shadow: 1px 1px 2px rgba(0,0,0,0.1);">تطبيق معاونة وجمعية الزواج</h2>
                    <div style="background: var(--brand-grad); color: white; padding: 15px; border-radius: 10px; margin: 20px 0; box-shadow: 0 4px 15px var(--shadow-sm);">
                        <h3 style="margin: 0; font-size: 20px;">بسم الله الرحمن الرحيم</h3>
                        <p style="margin: 10px 0 0 0; font-size: 16px;">الحمد لله، والصلاة والسلام على رسول الله، أما بعد:</p>
                    </div>
                </div>

                <div style="background: #f8f9fa; padding: 25px; border-radius: 12px; margin-bottom: 25px; border-right: 5px solid #3498db;">
                    <p style="font-size: 18px; line-height: 1.8; color: #2c3e50; text-align: justify;">انطلاقًا من مبدأ <strong style="color: #e74c3c;">التكافل الاجتماعي</strong>، وتعزيزًا لقيم <strong style="color: #27ae60;">التعاون والمساندة</strong> بين أبناء قبيلة آل مستنير، فقد تم إقرار نظام جمعية الزواج وفقًا للبنود التالية:</p>
                </div>

                <div style="display: grid; gap: 20px;">
                    <!-- المادة الأولى -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #e74c3c;">
                        <h3 style="color: #e74c3c; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-coins" style="margin-left: 10px;"></i>المادة (1): آلية المساهمة</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #e6f3ff; border-radius: 6px; border-right: 3px solid #1e40af;">• يتم جمع مبلغ <strong style="color: #1e3a8a; font-weight: bold;">(1000 ريال)</strong> من كل عضو عند وجود زواج مؤكد لأحد المشتركين في الجمعية.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #eaf2f8; border-radius: 6px; border-right: 3px solid #3498db;">• لا تُجمع المبالغ بشكل شهري، بل تُطلب <strong style="color: #2980b9;">حسب الحاجة</strong>، وبشرط وجود موعد زواج رسمي.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #fdf2e9; border-radius: 6px; border-right: 3px solid #e67e22;">• في حال وُجد أكثر من حالتي زواج خلال شهر واحد، يتم ترحيل <strong style="color: #d35400;">الزواج الثالث</strong> إلى الشهر التالي.</li>
                        </ul>
                    </div>

                    <!-- المادة الثانية -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #27ae60;">
                        <h3 style="color: #27ae60; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-check-circle" style="margin-left: 10px;"></i>المادة (2): شروط الاستحقاق</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #e8f5e8; border-radius: 6px; border-right: 3px solid #27ae60;">• يُصرف الدعم فقط عند تحديد <strong style="color: #27ae60;">موعد الزواج رسميًا</strong>.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #93c5fd; border-radius: 6px; border-right: 3px solid #1e40af;">• لا يحق للعضو الاستفادة في حال تم <strong style="color: #dc2626; font-weight: bold;">تأجيل الزواج</strong> أو لم يُحدد موعده بشكل رسمي.</li>
                        </ul>
                    </div>

                    <!-- المادة الثالثة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #8e44ad;">
                        <h3 style="color: #8e44ad; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-exclamation-triangle" style="margin-left: 10px;"></i>المادة (3): الالتزام المالي</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #f4e6ff; border-radius: 6px; border-right: 3px solid #8e44ad;">• المساهمة المالية <strong style="color: #8e44ad;">إلزامية</strong> على جميع الأعضاء دون استثناء.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #ffe6e6; border-radius: 6px; border-right: 3px solid #e74c3c;">• لا يُقبل الامتناع عن الدفع لأي سبب، بما في ذلك <strong style="color: #c0392b;">الخلافات الشخصية</strong> أو الآراء الخاصة.</li>
                        </ul>
                    </div>

                    <!-- المادة الرابعة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #1e40af;">
                        <h3 style="color: #1e40af; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-shield-alt" style="margin-left: 10px;"></i>المادة (4): الاستقلالية</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #e6f3ff; border-radius: 6px; border-right: 3px solid #1e40af;">• الجمعية كيان <strong style="color: #1e3a8a; font-weight: bold;">مستقل ماليًا وإداريًا</strong>.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #fff5f5; border-radius: 6px; border-right: 3px solid #e74c3c;">• تُمنع إدخال أي <strong style="color: #c0392b;">مشاكل قبلية أو شخصية</strong> في شؤون الجمعية.</li>
                        </ul>
                    </div>

                    <!-- المادة الخامسة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #34495e;">
                        <h3 style="color: #34495e; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-heart-broken" style="margin-left: 10px;"></i>المادة (5): حالات الوفاة</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #f8f9fa; border-radius: 6px; border-right: 3px solid #6c757d;">• في حال وفاة أحد الأعضاء، تُحصى جميع مبالغ مساهماته السابقة.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #e8f5e8; border-radius: 6px; border-right: 3px solid #28a745;">• تُسلَّم تلك المبالغ إلى <strong style="color: #155724;">ورثته الشرعيين</strong> أو من ينوب عنهم رسميًا.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #d1ecf1; border-radius: 6px; border-right: 3px solid #17a2b8;">• يُعفى الورثة من أي التزامات مستقبلية تجاه الجمعية.</li>
                        </ul>
                    </div>

                    <!-- المادة السادسة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #17a2b8;">
                        <h3 style="color: #17a2b8; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-users-cog" style="margin-left: 10px;"></i>المادة (6): اللجنة المشرفة</h3>
                        <p style="margin-bottom: 15px; color: #495057; font-weight: bold;">تُشكّل لجنة من أبناء القبيلة تتولى المهام التالية:</p>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 8px; padding: 8px; background: #e3f2fd; border-radius: 6px; border-right: 3px solid #2196f3;">• تنسيق مواعيد الزواج</li>
                            <li style="margin-bottom: 8px; padding: 8px; background: #f3e5f5; border-radius: 6px; border-right: 3px solid #9c27b0;">• الإعلان عن بدء الجمعية عند وجود مناسبة زواج</li>
                            <li style="margin-bottom: 8px; padding: 8px; background: #e8f5e8; border-radius: 6px; border-right: 3px solid #4caf50;">• جمع المساهمات من الأعضاء</li>
                            <li style="margin-bottom: 8px; padding: 8px; background: #fff3e0; border-radius: 6px; border-right: 3px solid #ff9800;">• تسليم المبلغ للمستفيد</li>
                            <li style="margin-bottom: 8px; padding: 8px; background: #fce4ec; border-radius: 6px; border-right: 3px solid #e91e63;">• حفظ السجلات والتوثيقات اللازمة</li>
                            <li style="margin-bottom: 8px; padding: 8px; background: #f1f8e9; border-radius: 6px; border-right: 3px solid #8bc34a;">• حل الخلافات المرتبطة بالجمعية</li>
                        </ul>
                    </div>

                    <!-- المادة السابعة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #dc3545;">
                        <h3 style="color: #dc3545; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-ban" style="margin-left: 10px;"></i>المادة (7): ضوابط الاتفاقات</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #f8d7da; border-radius: 6px; border-right: 3px solid #dc3545;">• يمنع إبرام أي <strong style="color: #721c24;">اتفاق خاص</strong> بين العضو والمستفيد خارج إطار اللجنة.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #d4edda; border-radius: 6px; border-right: 3px solid #28a745;">• جميع العمليات (جمع وتسليم) تتم عبر <strong style="color: #155724;">اللجنة المشرفة فقط</strong>.</li>
                        </ul>
                    </div>

                    <!-- المادة الثامنة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #6f42c1;">
                        <h3 style="color: #6f42c1; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-handshake" style="margin-left: 10px;"></i>المادة (8): آلية التسليم</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #f8f4ff; border-radius: 6px; border-right: 3px solid #6f42c1;">• يُسلَّم المبلغ المستحق بالتزامن مع <strong style="color: #6f42c1;">معونة القبيلة المعتادة</strong>.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #e7f3ff; border-radius: 6px; border-right: 3px solid #007bff;">• لا يُشترط إقامة <strong style="color: #0056b3;">زامل خاص</strong> للمستفيد.</li>
                        </ul>
                    </div>

                    <!-- المادة التاسعة -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); border-right: 4px solid #20c997;">
                        <h3 style="color: #20c997; margin-bottom: 15px; font-size: 20px;"><i class="fas fa-gavel" style="margin-left: 10px;"></i>المادة (9): الأحكام الختامية</h3>
                        <ul style="list-style: none; padding: 0;">
                            <li style="margin-bottom: 12px; padding: 10px; background: #d1f2eb; border-radius: 6px; border-right: 3px solid #20c997;">• يبدأ العمل بهذا النظام اعتبارًا من <strong style="color: #0c5460;">تاريخ توقيعه من قِبل الأعضاء</strong>.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #e6f3ff; border-radius: 6px; border-right: 3px solid #1e40af;">• يُعد توقيع العضو إقرارًا بـ<strong style="color: #1e3a8a; font-weight: bold;">الالتزام الكامل</strong> بكافة بنود الاتفاقية.</li>
                            <li style="margin-bottom: 12px; padding: 10px; background: #e2e3e5; border-radius: 6px; border-right: 3px solid #6c757d;">• يُمكن تعديل هذه البنود بموافقة <strong style="color: #495057;">أغلبية الأعضاء</strong>.</li>
                        </ul>
                    </div>
                </div>


            `;
        }