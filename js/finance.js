// Finance and Collection Module

        async function loadCollectionsFromDatabase() {
            try {
                const response = await fetch('./database/collections.json');
                if (response.ok) {
                    const databaseCollections = await response.json();
                    console.log('تم تحميل بيانات التحصيل من قاعدة البيانات:', databaseCollections.length);
                    return databaseCollections;
                }
            } catch (error) {
                console.log('لم يتم العثور على ملف التحصيل، سيتم استخدام البيانات المحلية');
            }
            
            // في حالة عدم وجود الملف، إرجاع البيانات المحلية
            return JSON.parse(localStorage.getItem('associationCollections') || '[]');
        }

        function updateStats() {
            // إحصائيات عامة
            const realMembers = members.filter(m => m.type !== 'clan' && m.type !== 'family');
            const totalMembers = realMembers.length;
            const marriedMembers = realMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج').length;
            const scheduledMembers = realMembers.filter(m => m.weddingDate && m.weddingDate.trim() !== '' && m.weddingDate !== 'لم يحدد التاريخ').length;
            const remainingMembers = realMembers.filter(m => m.maritalStatus !== 'متزوج' && m.maritalStatus !== 'تزوج' && (!m.weddingDate || m.weddingDate.trim() === '' || m.weddingDate === 'لم يحدد التاريخ')).length;
            const totalAmount = realMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
            // حساب المبالغ المدفوعة من قسم التحصيل المالي
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const totalPaidAmount = realMembers.reduce((sum, member) => {
                // التحقق من وجود تحصيل مالي فعلي للعضو
                const memberCollections = collections.filter(c => 
                    c.beneficiaryId === member.id &&
                    parseFloat(c.amount) > 0
                );
                
                if (memberCollections.length > 0) {
                    const totalCollected = memberCollections.reduce((total, c) => total + parseFloat(c.amount), 0);
                    // إذا تم تحصيل المبلغ الكامل أو أكثر، فالعضو استلم المبلغ الكامل
                    if (totalCollected >= 44000) {
                        return sum + 44000;
                    } else {
                        // إضافة المبلغ المحصل حتى لو لم يكن كاملاً
                        return sum + totalCollected;
                    }
                }
                
                // التحقق من حالة الدفع المسجلة يدوياً
                if (member.paymentStatus === 'استلم') {
                    return sum + 44000;
                }
                
                return sum;
            }, 0);
            
            const totalUnpaidAmount = realMembers.reduce((sum, member) => {
                // التحقق من وجود تحصيل مالي فعلي للعضو
                const memberCollections = collections.filter(c => 
                    c.beneficiaryId === member.id &&
                    parseFloat(c.amount) > 0
                );
                
                // إذا كان العضو مؤهل للاستلام ولم يتم تحصيل المبلغ الكامل له
                if ((member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') || 
                    (member.maritalStatus === 'تم تحديد الزواج' && member.marriageDate)) {
                    
                    if (memberCollections.length > 0) {
                        const totalCollected = memberCollections.reduce((total, c) => total + parseFloat(c.amount), 0);
                        // إذا لم يتم تحصيل المبلغ الكامل، فهو مستحق للباقي
                        if (totalCollected < 44000) {
                            return sum + (44000 - totalCollected);
                        }
                    } else {
                        // إذا لم يتم تحصيل أي مبلغ وحالة الدفع ليست 'استلم'
                        if (member.paymentStatus !== 'استلم') {
                            return sum + 44000;
                        }
                    }
                }
                
                return sum;
            }, 0);
            
            // إحصائيات الجمعيات والمعاونات
            const totalAssociations = associations.filter(a => a.type !== 'cooperation').length;
            const totalCooperations = associations.filter(a => a.type === 'cooperation').length;
            const activeAssociations = associations.filter(a => a.type !== 'cooperation' && a.status === 'نشطة').length;
            const activeCooperations = associations.filter(a => a.type === 'cooperation' && a.status === 'نشطة').length;

            // حساب إحصائيات الجمعيات
            const associationMembers = members.filter(m => {
                const assoc = associations.find(a => a.id === m.associationId);
                return assoc && assoc.type !== 'cooperation';
            });
            const associationMarriedMembers = associationMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج').length;
            const associationScheduledMembers = associationMembers.filter(m => m.weddingDate && m.weddingDate.trim() !== '' && m.weddingDate !== 'لم يحدد التاريخ').length;
            const associationRemainingMembers = associationMembers.filter(m => m.maritalStatus !== 'متزوج' && m.maritalStatus !== 'تزوج' && (!m.weddingDate || m.weddingDate.trim() === '' || m.weddingDate === 'لم يحدد التاريخ')).length;
            const associationTotalAmount = associationMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
            // حساب المبالغ المدفوعة من قسم التحصيل المالي للجمعيات
                const associationPaidAmount = associationMembers.reduce((sum, member) => {
                    // التحقق من وجود تحصيل مالي فعلي للعضو في جمعيته
                    const memberCollections = collections.filter(c => 
                        c.beneficiaryId === member.id &&
                        c.associationId === member.associationId &&
                        parseFloat(c.amount) > 0
                    );
                    
                    if (memberCollections.length > 0) {
                        const totalCollected = memberCollections.reduce((total, c) => total + parseFloat(c.amount), 0);
                        // إذا تم تحصيل المبلغ الكامل أو أكثر، فالعضو استلم
                        if (totalCollected >= 44000) {
                            return sum + 44000;
                        }
                    }
                    
                    // التحقق من حالة الدفع المسجلة يدوياً
                    if (member.paymentStatus === 'استلم') {
                        return sum + 44000;
                    }
                    
                    return sum;
                }, 0);

            // حساب إحصائيات المعاونات
            const cooperationMembers = realMembers.filter(m => {
                const assoc = associations.find(a => a.id === m.associationId);
                return assoc && assoc.type === 'cooperation';
            });
            const cooperationTotalAmount = cooperationMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
            const cooperationContributors = cooperationMembers.filter(m => m.amount && parseFloat(m.amount) > 0).length;



            // إحصائيات بوابات الرئيسية
            const portalAssociationsList = associations.filter(a => a.type !== 'cooperation');
            const portalMaounatList = associations.filter(a => a.type === 'cooperation' && (!a.name || !a.name.includes('مساعدة')));
            const portalAidsList = associations.filter(a => a.type === 'cooperation' && a.name && a.name.includes('مساعدة'));

            const assocMembersCount = members.filter(m => portalAssociationsList.some(a => a.id === m.associationId)).length;
            const maounatMembersCount = members.filter(m => portalMaounatList.some(a => a.id === m.associationId)).length;
            const aidsMembersCount = members.filter(m => portalAidsList.some(a => a.id === m.associationId)).length;

            const homeStatsGrid = document.getElementById('homeGeneralStatsGrid');
            if (homeStatsGrid) {
                homeStatsGrid.innerHTML = `
                    <div class="portal-widget-card" onclick="showSection('associations')">
                        <div class="portal-widget-icon icon-assoc"><i class="fas fa-building"></i></div>
                        <div class="portal-widget-content">
                            <h3>جمعيات الزواج</h3>
                            <div class="portal-widget-stats">
                                <span><i class="fas fa-hashtag"></i> ${portalAssociationsList.length} جمعية</span>
                                <span><i class="fas fa-users"></i> ${assocMembersCount} عضو</span>
                            </div>
                        </div>
                        <div class="portal-widget-arrow"><i class="fas fa-chevron-left"></i></div>
                    </div>
                    
                    <div class="portal-widget-card" onclick="showSection('register')">
                        <div class="portal-widget-icon icon-coop"><i class="fas fa-handshake"></i></div>
                        <div class="portal-widget-content">
                            <h3>المعاونات</h3>
                            <div class="portal-widget-stats">
                                <span><i class="fas fa-hashtag"></i> ${portalMaounatList.length} معونة</span>
                                <span><i class="fas fa-users"></i> ${maounatMembersCount} مساهم</span>
                            </div>
                        </div>
                        <div class="portal-widget-arrow"><i class="fas fa-chevron-left"></i></div>
                    </div>

                    <div class="portal-widget-card" onclick="showSection('register')">
                        <div class="portal-widget-icon icon-aid"><i class="fas fa-hands-helping"></i></div>
                        <div class="portal-widget-content">
                            <h3>المساعدات</h3>
                            <div class="portal-widget-stats">
                                <span><i class="fas fa-hashtag"></i> ${portalAidsList.length} مساعدة</span>
                                <span><i class="fas fa-users"></i> ${aidsMembersCount} مساهم</span>
                            </div>
                        </div>
                        <div class="portal-widget-arrow"><i class="fas fa-chevron-left"></i></div>
                    </div>
                `;
            }


            // تحديث قائمة الجمعيات في صفحة الجمعيات
            const associationsContainer = document.getElementById('associationsList');
            if (associationsContainer) {
                if (associationsList.length === 0) {
                    associationsContainer.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 20px;">لا توجد جمعيات مسجلة</p>';
                } else {
                    associationsContainer.innerHTML = associationsList.map(association => {
                        const assocMembers = members.filter(m => m.associationId === association.id);
                        const totalAmount = assocMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
                        
                        return `
                        <div class="association-card" onclick="selectAssociation('${association.id}')" style="background: var(--brand-grad); color: white; border-radius: 15px; padding: 20px; margin: 10px; box-shadow: 0 8px 25px var(--shadow-sm); cursor: pointer; transition: transform 0.3s ease;" onmouseover="this.style.transform='translateY(-5px)'" onmouseout="this.style.transform='translateY(0)'">
                            <div class="association-header" style="margin-bottom: 15px; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 10px;">
                                <h4 style="margin: 0; font-size: 1.2rem; font-weight: bold;">${association.name}</h4>
                            </div>
                            <div class="association-details" style="display: grid; grid-template-columns: 1fr; gap: 8px;">
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-users" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${assocMembers.length} عضو</span>
                                </div>
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-calendar" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${association.createdDate || association.date || 'غير محدد'}</span>
                                </div>
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-money-bill-wave" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${totalAmount.toLocaleString()} ريال</span>
                                </div>
                            </div>
                        </div>
                        `;
                    }).join('');
                }
            }

            // تحديث قائمة المعاونات في الصفحة الرئيسية
            const cooperationsList = associations.filter(a => a.type === 'cooperation');


            // تحديث قائمة المعاونات في صفحة المعاونات
            const cooperationsContainer = document.getElementById('cooperationsList');
            if (cooperationsContainer) {
                if (cooperationsList.length === 0) {
                    cooperationsContainer.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 20px;">لا توجد معاونات مسجلة</p>';
                } else {
                    cooperationsContainer.innerHTML = cooperationsList.map(cooperation => {
                        const coopMembers = members.filter(m => m.associationId === cooperation.id);
                        const totalAmount = coopMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
                        
                        return `
                        <div class="cooperation-card" onclick="selectAssociation('${cooperation.id}')" style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; border-radius: 15px; padding: 20px; margin: 10px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); cursor: pointer; transition: transform 0.3s ease;" onmouseover="this.style.transform='translateY(-5px)'" onmouseout="this.style.transform='translateY(0)'">
                            <div class="cooperation-header" style="margin-bottom: 15px; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 10px;">
                                <h4 style="margin: 0; font-size: 1.2rem; font-weight: bold;">${cooperation.name}</h4>
                            </div>
                            <div class="cooperation-details" style="display: grid; grid-template-columns: 1fr; gap: 8px;">
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-handshake" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${coopMembers.length} مساهم</span>
                                </div>
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-calendar" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${cooperation.createdDate || cooperation.date || 'غير محدد'}</span>
                                </div>
                                <div style="display: flex; align-items: center; background: rgba(255,255,255,0.1); padding: 8px; border-radius: 8px;">
                                    <i class="fas fa-donate" style="margin-left: 8px; color: #ffd700;"></i>
                                    <span>${totalAmount.toLocaleString()} ريال</span>
                                </div>
                            </div>
                        </div>
                        `;
                    }).join('');
                }
            }

            // تحديث قائمة الزيجات القادمة (فقط أعضاء الجمعيات وليس المعاونات)
            const upcomingWeddings = members.filter(m => {
                // البحث عن الأعضاء الذين لديهم تاريخ زواج محدد ومن الجمعيات فقط
                const association = associations.find(a => a.id === m.associationId);
                return m.weddingDate && m.weddingDate.trim() !== '' && m.weddingDate !== 'لم يحدد التاريخ' && association && association.type !== 'cooperation';
            });
            const weddingsContainer = document.getElementById('homeUpcomingWeddings');
            if (upcomingWeddings.length === 0) {
                weddingsContainer.innerHTML = '<p style="text-align: center; color: #7f8c8d; padding: 20px;">لا توجد زيجات مجدولة</p>';
            } else {
                weddingsContainer.innerHTML = upcomingWeddings.map(member => {
                    const association = associations.find(a => a.id === member.associationId);
                    
                    // حساب الأيام المتبقية للزواج
                    let daysRemaining = '';
                    if (member.weddingDate) {
                        const weddingDate = new Date(member.weddingDate);
                        const today = new Date();
                        const timeDiff = weddingDate.getTime() - today.getTime();
                        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
                        
                        if (daysDiff > 0) {
                            daysRemaining = `(متبقي ${daysDiff} يوم)`;
                        } else if (daysDiff === 0) {
                            daysRemaining = '(اليوم)';
                        } else {
                            daysRemaining = `(مضى ${Math.abs(daysDiff)} يوم)`;
                        }
                    }
                    
                    return `
                        <div class="wedding-card" style="background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%); color: white; border-radius: 15px; padding: 20px; margin: 10px; box-shadow: 0 8px 25px rgba(0,0,0,0.15); transition: transform 0.3s ease;" onmouseover="this.style.transform='translateY(-5px)'" onmouseout="this.style.transform='translateY(0)'">
                            <div class="wedding-info">
                                <h5 style="margin: 0 0 10px 0; font-size: 1.2rem; font-weight: bold;">${member.name}</h5>
                                <p style="margin: 5px 0; opacity: 0.9;"><i class="fas fa-heart"></i> ${association ? association.name : 'غير محدد'}</p>
                                <p style="margin: 5px 0; opacity: 0.9;"><i class="fas fa-calendar-alt"></i> ${member.weddingDate} ${daysRemaining}</p>
                                <p style="margin: 5px 0; opacity: 0.9;"><i class="fas fa-info-circle"></i> الحالة: ${member.maritalStatus || 'غير محدد'}</p>
                            </div>
                            <div class="wedding-amount" style="text-align: center; margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.2);">
                                <span style="font-size: 1.3rem; font-weight: bold; color: #ffd700;">${(parseFloat(member.amount) || 0).toLocaleString()} ريال</span>
                            </div>
                        </div>
                    `;
                }).join('');
            }
            
            // تم حذف الإحصائيات العامة من الصفحة الرئيسية
        }

        function updateCollectionSection() {
            if (!currentAssociation) {
                document.getElementById('noCollectionAssociationAlert').style.display = 'block';
                document.getElementById('collectionContent').style.display = 'none';
                return;
            }

            document.getElementById('noCollectionAssociationAlert').style.display = 'none';
            document.getElementById('collectionContent').style.display = 'block';

            if (currentAssociation.type === 'cooperation') {
                // للمعاونات - عرض رسالة توضيحية
                document.getElementById('scheduledMembersSection').innerHTML = `
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle"></i>
                        <strong>ملاحظة:</strong> التحصيل المالي متاح للجمعيات فقط. المعاونات لها نظام مساهمات منفصل في قائمة الأعضاء.
                    </div>
                `;
                document.getElementById('collectionTableSection').style.display = 'none';
            } else {
                // للجمعيات - عرض المستفيدون المستحقون
                displayScheduledMembers();
            }
        }

        function displayScheduledMembers() {
            const associationMembers = filterMembersByAssociation();
            // تشمل المستفيدون المستحقون والمتزوجين أو الذين لديهم تحصيل
            const eligibleMembers = associationMembers.filter(m => {
                const marriageData = getMarriageDataFromCollection(m.id);
                return marriageData.maritalStatus === 'تم تحديد الزواج' ||
                       marriageData.maritalStatus === 'متزوج' ||
                       marriageData.maritalStatus === 'تزوج' ||
                       marriageData.hasCollection;
            });

            const container = document.getElementById('scheduledMembersCards');

            if (eligibleMembers.length === 0) {
                container.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i>
                        <strong>لا توجد أعضاء مقرر زواجهم أو متزوجين حالياً</strong><br>
                        يمكنك تحديد موعد الزواج من تفاصيل العضو في قائمة الأعضاء.
                    </div>
                `;
                return;
            }

            let html = '<div class="scheduled-members-grid">';

            eligibleMembers.forEach(member => {
                // سحب البيانات من جدول التحصيل
                const marriageData = getMarriageDataFromCollection(member.id);
                let remainingDays = '';
                let marriageDate = marriageData.marriageDate || '';

                if (marriageDate) {
                    const today = new Date();
                    const weddingDate = new Date(marriageDate);
                    const timeDiff = weddingDate.getTime() - today.getTime();
                    const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24));

                    if (diffDays > 0) {
                        remainingDays = `${diffDays} يوم`;
                    } else if (diffDays === 0) {
                        remainingDays = 'اليوم';
                    } else {
                        remainingDays = 'انتهى';
                    }

                    // تحويل التاريخ للعرض
                    marriageDate = new Date(marriageDate).toLocaleDateString('ar-SA');
                }

                // حساب إجمالي التحصيل للعضو
                const totalCollected = getTotalCollectionForBeneficiary(member.id);
                const fixedAmount = currentAssociation.amount || 0;
                const remaining = fixedAmount - totalCollected;
                const associationMembers = filterMembersByAssociation();

                // تحديد نوع الكارت حسب حالة الزواج والإقفال (من بيانات التحصيل)
                const isMarried = marriageData.maritalStatus === 'متزوج' || marriageData.maritalStatus === 'تزوج';
                const isLocked = member.collectionLocked === true;

                let cardClass, iconClass, statusText;
                if (isLocked) {
                    cardClass = 'locked-member-card';
                    iconClass = 'fas fa-lock';
                    statusText = '(مقفل)';
                } else if (isMarried) {
                    cardClass = 'married-member-card';
                    iconClass = 'fas fa-check-circle';
                    statusText = marriageData.maritalStatus === 'متزوج' ? '(متزوج سابقاً)' : '(تزوج)';
                } else {
                    cardClass = 'scheduled-member-card';
                    iconClass = 'fas fa-heart';
                    statusText = '';
                }

                html += `
                    <div class="${cardClass}" onclick="showMemberCollection('${member.id}')">
                        <div class="member-card-header">
                            <div class="member-card-icon">
                                <i class="${iconClass}"></i>
                            </div>
                            <h4 class="member-card-name">${member.name} ${statusText}</h4>
                        </div>

                        <div class="member-card-details">
                            ${isMarried ? `
                                <div class="member-card-detail">
                                    <i class="fas fa-calendar"></i>
                                    <span>${marriageDate}</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-users"></i>
                                    <span>مبلغ الجمعية: ${(fixedAmount * associationMembers.length).toLocaleString()} ريال</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-hand-holding-usd"
                                       style="color: ${getGroomReceiptAmount(member.id) > 0 ? '#27ae60' : '#e74c3c'}; cursor: help;"
                                       title="استلم العريس: ${getGroomReceiptAmount(member.id).toLocaleString()} ريال"></i>
                                    <span style="color: ${getGroomReceiptAmount(member.id) > 0 ? '#27ae60' : '#e74c3c'};">
                                        ${getGroomReceiptAmount(member.id).toLocaleString()} ريال
                                    </span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-sticky-note"></i>
                                    <span>الملاحظات: ${getCollectionNotesCount(member.id)}</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-user-tie"></i>
                                    <span>مسؤول الجمعية: ${getOfficialReceiverName(member.id)}</span>
                                </div>
                            ` : `
                                <div class="member-card-detail">
                                    <i class="fas fa-calendar"></i>
                                    <span>${marriageDate}</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-clock"></i>
                                    <span>${remainingDays}</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-money-bill"></i>
                                    <span>${fixedAmount.toLocaleString()} ريال</span>
                                </div>
                                <div class="member-card-detail">
                                    <i class="fas fa-check-circle"></i>
                                    <span style="color: ${remaining <= 0 ? '#27ae60' : '#e74c3c'};">
                                        ${remaining <= 0 ? 'مكتمل' : `متبقي: ${remaining.toLocaleString()}`}
                                    </span>
                                </div>
                            `}
                        </div>
                    </div>
                `;
            });

            html += '</div>';
            container.innerHTML = html;
        }

        function showMemberCollection(memberId) {
            const member = members.find(m => m.id === memberId);
            if (!member) return;

            currentCollectionMember = member;

            // إخفاء قسم الكروت وإظهار جدول التحصيل
            document.getElementById('scheduledMembersSection').style.display = 'none';
            document.getElementById('collectionTableSection').style.display = 'block';

            // تحديث عنوان الجدول
            const lockStatus = member.collectionLocked ? ' (مقفل)' : '';
            document.getElementById('collectionMemberName').textContent = `تحصيل مالي للعضو: ${member.name}${lockStatus}`;

            // عرض جدول التحصيل
            displayMemberCollectionTable(memberId);
        }

        function closeCollectionTable() {
            document.getElementById('scheduledMembersSection').style.display = 'block';
            document.getElementById('collectionTableSection').style.display = 'none';
            currentCollectionMember = null;
        }

        function displayMemberCollectionTable(memberId) {
            const container = document.getElementById('memberCollectionTable');
            const associationMembers = filterMembersByAssociation();

            if (associationMembers.length === 0) {
                container.innerHTML = `
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle"></i>
                        <strong>لا توجد أعضاء في هذه الجمعية</strong>
                    </div>
                `;
                return;
            }

            // حساب الإحصائيات
            const totalMembers = associationMembers.length;
            const contributingMembers = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                return collectionData.amount > 0;
            }).length;
            const totalAmount = associationMembers.reduce((sum, m) => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                return sum + (parseFloat(collectionData.amount) || 0);
            }, 0);

            // حساب إحصائيات نوع التحويل
            const cashCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                return collectionData.transferType === 'نقداً' && collectionData.amount > 0;
            }).length;

            const bankTransferCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                return collectionData.transferType === 'تحويل بنكي' && collectionData.amount > 0;
            }).length;

            const waselCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                return collectionData.transferType === 'واصل' && collectionData.amount > 0;
            }).length;

            // حساب إحصائيات البنوك
            const bankStats = {};
            associationMembers.forEach(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                if (collectionData.bank && collectionData.amount > 0) {
                    bankStats[collectionData.bank] = (bankStats[collectionData.bank] || 0) + parseFloat(collectionData.amount);
                }
            });

            // حساب إحصائيات المستلمين
            const receiverStats = {};
            associationMembers.forEach(m => {
                const collectionData = getCollectionDataForMember(m.id, memberId);
                if (collectionData.receiver && collectionData.amount > 0) {
                    receiverStats[collectionData.receiver] = (receiverStats[collectionData.receiver] || 0) + parseFloat(collectionData.amount);
                }
            });

            // عرض الإحصائيات الأساسية
            let statsHtml = `
                <div class="stat-card">
                    <div class="stat-number">${totalMembers}</div>
                    <div class="stat-label">إجمالي الأعضاء</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${contributingMembers}</div>
                    <div class="stat-label">المساهمين</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${totalAmount.toLocaleString()}</div>
                    <div class="stat-label">إجمالي المبالغ (ريال)</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${totalMembers - contributingMembers}</div>
                    <div class="stat-label">لم يساهموا</div>
                </div>
            `;

            // إضافة إحصائيات نوع التحويل
            if (cashCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${cashCount}</div>
                        <div class="stat-label">نقداً</div>
                    </div>
                `;
            }
            if (bankTransferCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${bankTransferCount}</div>
                        <div class="stat-label">تحويل بنكي</div>
                    </div>
                `;
            }
            if (waselCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${waselCount}</div>
                        <div class="stat-label">واصل</div>
                    </div>
                `;
            }

            // إضافة إحصائيات البنوك
            Object.entries(bankStats).forEach(([bank, amount]) => {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${amount.toLocaleString()}</div>
                        <div class="stat-label">${bank}</div>
                    </div>
                `;
            });

            // إضافة إحصائيات المستلمين
            Object.entries(receiverStats).forEach(([receiver, amount]) => {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${amount.toLocaleString()}</div>
                        <div class="stat-label">${receiver}</div>
                    </div>
                `;
            });

            document.getElementById('collectionStats').innerHTML = statsHtml;

            let html = `
                <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr style="background: var(--brand-grad); color: white; height: 50px;">
                            <th style="width: 6%; text-align: center; padding: 8px;">م</th>
                            <th style="width: 20%; text-align: center; padding: 8px;">اسم العضو</th>
                            <th style="width: 12%; padding: 4px; text-align: center;">
                                <div style="margin-bottom: 4px;">المبلغ</div>
                                <input type="number"
                                       id="bulkAmount_${memberId}"
                                       placeholder="تعبئة جماعية"
                                       min="0"
                                       step="0.01"
                                       style="width: 100%; padding: 2px; border: 1px solid rgba(255,255,255,0.3); border-radius: 3px; font-size: 0.7rem; background: rgba(255,255,255,0.1); color: white;"
                                       onchange="applyBulkAmountToBeneficiary('${memberId}', this.value)">
                            </th>
                            <th style="width: 12%; padding: 4px; text-align: center;">
                                <div style="margin-bottom: 4px;">نوع التحويل</div>
                                <select id="bulkTransferType_${memberId}"
                                        style="width: 100%; padding: 2px; border: 1px solid rgba(255,255,255,0.3); border-radius: 3px; font-size: 0.7rem; background: rgba(255,255,255,0.1); color: #333;"
                                        onchange="applyBulkTransferType('${memberId}', this.value)">
                                    <option value="">اختر</option>
                                    <option value="نقداً">نقداً</option>
                                    <option value="تحويل بنكي">تحويل بنكي</option>
                                    <option value="واصل">واصل</option>
                                    <option value="أخرى">أخرى</option>
                                </select>
                            </th>
                            <th style="width: 12%; padding: 4px; text-align: center;">
                                <div style="margin-bottom: 4px;">البنك</div>
                                <select id="bulkBank_${memberId}"
                                        style="width: 100%; padding: 2px; border: 1px solid rgba(255,255,255,0.3); border-radius: 3px; font-size: 0.7rem; background: rgba(255,255,255,0.1); color: #333;"
                                        onchange="applyBulkBank('${memberId}', this.value)">
                                    <option value="">اختر</option>
                                    <option value="الراجحي">الراجحي</option>
                                    <option value="الأهلي">الأهلي</option>
                                    <option value="سامبا">سامبا</option>
                                    <option value="الرياض">الرياض</option>
                                    <option value="البلاد">البلاد</option>
                                    <option value="الإنماء">الإنماء</option>
                                    <option value="الجزيرة">الجزيرة</option>
                                    <option value="العربي">العربي</option>
                                    <option value="الاستثمار">الاستثمار</option>
                                    <option value="فرنسي">فرنسي</option>
                                    <option value="أخرى">أخرى</option>
                                </select>
                            </th>
                            <th style="width: 12%; padding: 4px; text-align: center;">
                                <div style="margin-bottom: 4px;">المستلم</div>
                                <select id="bulkReceiver_${memberId}"
                                        style="width: 100%; padding: 2px; border: 1px solid rgba(255,255,255,0.3); border-radius: 3px; font-size: 0.7rem; background: rgba(255,255,255,0.1); color: #333;"
                                        onchange="applyBulkReceiver('${memberId}', this.value)">
                                    <option value="">اختر</option>
                                    ${currentAssociation ?
                                        [
                                            currentAssociation.president && currentAssociation.president.trim() !== '' ? `<option value="${currentAssociation.president}">${currentAssociation.president}</option>` : '',
                                            currentAssociation.secretary && currentAssociation.secretary.trim() !== '' ? `<option value="${currentAssociation.secretary}">${currentAssociation.secretary}</option>` : '',
                                            currentAssociation.treasurer && currentAssociation.treasurer.trim() !== '' ? `<option value="${currentAssociation.treasurer}">${currentAssociation.treasurer}</option>` : ''
                                        ].filter(option => option !== '').join('') : ''
                                    }
                                    <option value="العريس">العريس</option>
                                    <option value="والد العريس">والد العريس</option>
                                    <option value="آخر">آخر</option>
                                </select>
                            </th>
                            <th style="width: 26%; text-align: center; padding: 8px;">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            // ترتيب الأعضاء: الذين لديهم ملاحظات في الأسفل
            const sortedMembers = [...associationMembers].sort((a, b) => {
                const aCollectionData = getCollectionDataForMember(a.id, memberId);
                const bCollectionData = getCollectionDataForMember(b.id, memberId);

                const aHasNotes = (aCollectionData.notes && aCollectionData.notes.trim() !== '') ||
                                 (a.generalNotes && a.generalNotes.trim() !== '') ||
                                 (a.notes && a.notes.trim() !== '');
                const bHasNotes = (bCollectionData.notes && bCollectionData.notes.trim() !== '') ||
                                 (b.generalNotes && b.generalNotes.trim() !== '') ||
                                 (b.notes && b.notes.trim() !== '');

                if (aHasNotes && !bHasNotes) return 1;  // a للأسفل
                if (!aHasNotes && bHasNotes) return -1; // b للأسفل

                return 0; // نفس الترتيب
            });

            sortedMembers.forEach((member, index) => {
                // الحصول على بيانات التحصيل للعضو من العضو المقرر زواجه
                const collectionData = getCollectionDataForMember(member.id, memberId);

                // تحديد ما إذا كان التحصيل مقفل من قبل المدير
                const beneficiaryMember = members.find(m => m.id === memberId);
                const isLocked = beneficiaryMember && beneficiaryMember.collectionLocked === true;
                const disabledAttr = isLocked ? 'disabled' : '';
                const lockedStyle = isLocked ? 'opacity: 0.6; background-color: #f8f9fa;' : '';

                // تحديد لون الصف
                let rowStyle = '';

                // فحص جميع أنواع الملاحظات
                const collectionNotes = collectionData.notes || '';
                const generalNotes = member.generalNotes || '';
                const memberNotes = member.notes || '';
                const hasAnyNotes = collectionNotes.trim() !== '' || generalNotes.trim() !== '' || memberNotes.trim() !== '';

                if (hasAnyNotes) {
                    rowStyle = 'background-color: #ffe6e6;'; // أحمر للملاحظات
                } else if (collectionData.amount > 0) {
                    rowStyle = 'background-color: #e8f5e8;'; // أخضر للمساهمين
                }

                // تجميع جميع الملاحظات للعرض
                let allNotes = [];
                if (collectionNotes.trim() !== '') allNotes.push(`تحصيل: ${collectionNotes}`);
                if (generalNotes.trim() !== '') allNotes.push(`عامة: ${generalNotes}`);
                if (memberNotes.trim() !== '') allNotes.push(`عضو: ${memberNotes}`);

                html += `
                    <tr id="collectionRow_${member.id}" ${rowStyle ? `style="${rowStyle}"` : ''}>
                        <td style="text-align: center;"><strong>${index + 1}</strong></td>
                        <td style="font-weight: bold;">
                            ${member.name}
                            ${allNotes.length > 0 ? `<br><small style="color: #dc3545; font-style: italic;"><i class="fas fa-sticky-note"></i> ${allNotes.join(' | ')}</small>` : ''}
                        </td>
                        <td style="text-align: center;">
                            <input type="number"
                                   id="amount_${member.id}"
                                   value="${collectionData.amount || ''}"
                                   min="0"
                                   step="0.01"
                                   style="width: 100px; text-align: center; ${lockedStyle}"
                                   ${disabledAttr}
                                   onchange="updateCollectionData('${member.id}', '${memberId}', 'amount', this.value)">
                        </td>
                        <td style="text-align: center;">
                            <select id="transferType_${member.id}"
                                    onchange="updateCollectionData('${member.id}', '${memberId}', 'transferType', this.value)"
                                    style="width: 100%; ${lockedStyle}"
                                    ${disabledAttr}>
                                <option value="">اختر</option>
                                <option value="نقداً" ${collectionData.transferType === 'نقداً' ? 'selected' : ''}>نقداً</option>
                                <option value="تحويل بنكي" ${collectionData.transferType === 'تحويل بنكي' ? 'selected' : ''}>تحويل بنكي</option>
                                <option value="واصل" ${collectionData.transferType === 'واصل' ? 'selected' : ''}>واصل</option>
                            </select>
                        </td>
                        <td style="text-align: center;">
                            <select id="bank_${member.id}"
                                    onchange="updateCollectionData('${member.id}', '${memberId}', 'bank', this.value)"
                                    style="width: 100%; ${lockedStyle}"
                                    ${disabledAttr}>
                                <option value="">اختر البنك</option>
                                <option value="الراجحي" ${collectionData.bank === 'الراجحي' ? 'selected' : ''}>الراجحي</option>
                                <option value="الأهلي" ${collectionData.bank === 'الأهلي' ? 'selected' : ''}>الأهلي</option>
                                <option value="سامبا" ${collectionData.bank === 'سامبا' ? 'selected' : ''}>سامبا</option>
                                <option value="الرياض" ${collectionData.bank === 'الرياض' ? 'selected' : ''}>الرياض</option>
                                <option value="البلاد" ${collectionData.bank === 'البلاد' ? 'selected' : ''}>البلاد</option>
                                <option value="الجزيرة" ${collectionData.bank === 'الجزيرة' ? 'selected' : ''}>الجزيرة</option>
                                <option value="الإنماء" ${collectionData.bank === 'الإنماء' ? 'selected' : ''}>الإنماء</option>
                                <option value="ساب" ${collectionData.bank === 'ساب' ? 'selected' : ''}>ساب</option>
                                <option value="العربي" ${collectionData.bank === 'العربي' ? 'selected' : ''}>العربي</option>
                                <option value="الفرنسي" ${collectionData.bank === 'الفرنسي' ? 'selected' : ''}>الفرنسي</option>
                            </select>
                        </td>
                        <td style="text-align: center;">
                            <select id="receiver_${member.id}"
                                    onchange="updateCollectionData('${member.id}', '${memberId}', 'receiver', this.value)"
                                    style="width: 100%; ${lockedStyle}"
                                    ${disabledAttr}>
                                <option value="">اختر المستلم</option>
                                ${getReceiverOptions(collectionData.receiver)}
                            </select>
                        </td>
                        <td style="text-align: center;">
                            <!-- أزرار التحريك -->
                            <button class="btn btn-secondary action-btn"
                                    onclick="moveCollectionMember('${member.id}', 'up')"
                                    title="تحريك لأعلى"
                                    style="font-size: 12px; padding: 5px 8px; margin: 1px;">
                                <i class="fas fa-arrow-up"></i>
                            </button>
                            <button class="btn btn-secondary action-btn"
                                    onclick="moveCollectionMember('${member.id}', 'down')"
                                    title="تحريك لأسفل"
                                    style="font-size: 12px; padding: 5px 8px; margin: 1px;">
                                <i class="fas fa-arrow-down"></i>
                            </button>

                            <!-- زر الملاحظات -->
                            <button class="btn btn-info action-btn"
                                    onclick="showMemberNotes('${member.id}')"
                                    title="ملاحظات العضو"
                                    style="font-size: 12px; padding: 5px 8px; margin: 1px;">
                                <i class="fas fa-sticky-note"></i>
                            </button>

                            <!-- زر مسح البيانات -->
                            <button class="btn btn-warning action-btn"
                                    onclick="clearCollectionData('${member.id}', '${memberId}')"
                                    title="${isLocked ? 'مقفل من المدير' : 'مسح البيانات'}"
                                    style="font-size: 12px; padding: 5px 8px; margin: 1px; ${lockedStyle}"
                                    ${disabledAttr}>
                                <i class="fas fa-${isLocked ? 'lock' : 'eraser'}"></i>
                            </button>

                            <!-- زر الإقفال (للمدير العام فقط) -->
                            <button class="btn ${member.isLocked ? 'btn-info' : 'btn-secondary'} action-btn"
                                    onclick="toggleMemberLock('${member.id}')"
                                    title="${member.isLocked ? 'إلغاء إقفال العضو (المدير فقط)' : 'إقفال العضو (المدير فقط)'}"
                                    style="font-size: 12px; padding: 5px 8px; margin: 1px;">
                                <i class="fas fa-${member.isLocked ? 'unlock' : 'user-lock'}"></i>
                            </button>
                        </td>
                    </tr>
                `;
            });

            html += `
                    </tbody>
                </table>
                </div>
            `;

            container.innerHTML = html;
        }

        function getCollectionDataForMember(contributorId, beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const collection = collections.find(c =>
                c.contributorId === contributorId &&
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id
            );

            // إرجاع نسخة جديدة من البيانات لتجنب المشاركة
            return collection ? {
                amount: collection.amount || 0,
                transferType: collection.transferType || '',
                bank: collection.bank || '',
                receiver: collection.receiver || '',
                notes: collection.notes || '',
                date: collection.date || new Date().toISOString()
            } : {
                amount: 0,
                transferType: '',
                bank: '',
                receiver: '',
                notes: '',
                date: new Date().toISOString()
            };
        }

        function updateCollectionData(contributorId, beneficiaryId, field, value) {
            // التحقق من أن التحصيل غير مقفل من قبل المدير
            const beneficiaryMember = members.find(m => m.id === beneficiaryId);
            if (beneficiaryMember && beneficiaryMember.collectionLocked === true) {
                showAlert('لا يمكن تعديل بيانات التحصيل - مقفل من قبل المدير العام', 'error');
                return;
            }

            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            let collection = collections.find(c =>
                c.contributorId === contributorId &&
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id
            );

            if (!collection) {
                // إنشاء معرف فريد لضمان عدم التداخل
                const uniqueId = `${contributorId}-${beneficiaryId}-${currentAssociation.id}-${Date.now()}`;
                collection = {
                    id: uniqueId,
                    contributorId: contributorId,
                    beneficiaryId: beneficiaryId,
                    associationId: currentAssociation.id,
                    amount: 0,
                    transferType: '',
                    bank: '',
                    receiver: '',
                    notes: '',
                    createdAt: new Date().toISOString()
                };
                collections.push(collection);
            }

            if (field === 'bank') {
                collection[field] = matchBankName(value);
            } else {
                collection[field] = value;
            }
            collection.updatedAt = new Date().toISOString();

            localStorage.setItem('associationCollections', JSON.stringify(collections));

            // تحديث لون الصف
            const row = document.getElementById(`collectionRow_${contributorId}`);
            if (row) {
                const amount = parseFloat(document.getElementById(`amount_${contributorId}`).value) || 0;
                if (amount > 0) {
                    row.style.backgroundColor = '#e8f5e8';
                } else {
                    row.style.backgroundColor = '';
                }
            }

            // تحديث الإحصائيات مباشرة
            updateCollectionStats(beneficiaryId);

            // تحديث الكروت
            displayScheduledMembers();
        }

        function updateCollectionStats(beneficiaryId) {
            const associationMembers = filterMembersByAssociation();

            // حساب الإحصائيات
            const totalMembers = associationMembers.length;
            const contributingMembers = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                return collectionData.amount > 0;
            }).length;
            const totalAmount = associationMembers.reduce((sum, m) => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                return sum + (parseFloat(collectionData.amount) || 0);
            }, 0);

            // حساب إحصائيات نوع التحويل
            const cashCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                return collectionData.transferType === 'نقداً' && collectionData.amount > 0;
            }).length;

            const bankTransferCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                return collectionData.transferType === 'تحويل بنكي' && collectionData.amount > 0;
            }).length;

            const waselCount = associationMembers.filter(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                return collectionData.transferType === 'واصل' && collectionData.amount > 0;
            }).length;

            // حساب إحصائيات البنوك
            const bankStats = {};
            associationMembers.forEach(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                if (collectionData.bank && collectionData.amount > 0) {
                    bankStats[collectionData.bank] = (bankStats[collectionData.bank] || 0) + parseFloat(collectionData.amount);
                }
            });

            // حساب إحصائيات المستلمين
            const receiverStats = {};
            associationMembers.forEach(m => {
                const collectionData = getCollectionDataForMember(m.id, beneficiaryId);
                if (collectionData.receiver && collectionData.amount > 0) {
                    receiverStats[collectionData.receiver] = (receiverStats[collectionData.receiver] || 0) + parseFloat(collectionData.amount);
                }
            });

            // تحديث عرض الإحصائيات
            let statsHtml = `
                <div class="stat-card">
                    <div class="stat-number">${totalMembers}</div>
                    <div class="stat-label">إجمالي الأعضاء</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${contributingMembers}</div>
                    <div class="stat-label">المساهمين</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${totalAmount.toLocaleString()}</div>
                    <div class="stat-label">إجمالي المبالغ (ريال)</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${totalMembers - contributingMembers}</div>
                    <div class="stat-label">لم يساهموا</div>
                </div>
            `;

            // إضافة إحصائيات نوع التحويل
            if (cashCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${cashCount}</div>
                        <div class="stat-label">نقداً</div>
                    </div>
                `;
            }
            if (bankTransferCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${bankTransferCount}</div>
                        <div class="stat-label">تحويل بنكي</div>
                    </div>
                `;
            }
            if (waselCount > 0) {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${waselCount}</div>
                        <div class="stat-label">واصل</div>
                    </div>
                `;
            }

            // إضافة إحصائيات البنوك
            Object.entries(bankStats).forEach(([bank, amount]) => {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${amount.toLocaleString()}</div>
                        <div class="stat-label">${bank}</div>
                    </div>
                `;
            });

            // إضافة إحصائيات المستلمين
            Object.entries(receiverStats).forEach(([receiver, amount]) => {
                statsHtml += `
                    <div class="stat-card">
                        <div class="stat-number">${amount.toLocaleString()}</div>
                        <div class="stat-label">${receiver}</div>
                    </div>
                `;
            });

            document.getElementById('collectionStats').innerHTML = statsHtml;
        }

        function clearCollectionData(contributorId, beneficiaryId) {
            // التحقق من أن التحصيل غير مقفل من قبل المدير
            const beneficiaryMember = members.find(m => m.id === beneficiaryId);
            if (beneficiaryMember && beneficiaryMember.collectionLocked === true) {
                showAlert('لا يمكن مسح بيانات التحصيل - مقفل من قبل المدير العام', 'error');
                return;
            }

            // التأكد من صحة المعرفات
            if (!contributorId || !beneficiaryId || !currentAssociation) {
                showAlert('خطأ في المعرفات', 'error');
                return;
            }

            const contributorMember = members.find(m => m.id === contributorId);
            const beneficiaryMemberName = members.find(m => m.id === beneficiaryId);

            const confirmMessage = `هل أنت متأكد من مسح بيانات التحصيل؟\nالمساهم: ${contributorMember ? contributorMember.name : 'غير محدد'}\nالمستفيد: ${beneficiaryMemberName ? beneficiaryMemberName.name : 'غير محدد'}`;

            if (!confirm(confirmMessage)) return;

            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');

            // البحث عن السجل المحدد بدقة
            const targetCollection = collections.find(c =>
                c.contributorId === contributorId &&
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id
            );

            if (targetCollection) {
                // إزالة السجل المحدد فقط باستخدام المعرف الفريد
                const updatedCollections = collections.filter(c => c.id !== targetCollection.id);
                localStorage.setItem('associationCollections', JSON.stringify(updatedCollections));

                // تحديث الإحصائيات
                updateCollectionStats(beneficiaryId);

                // إعادة تحميل الجدول
                displayMemberCollectionTable(beneficiaryId);
                showAlert('تم مسح بيانات التحصيل بنجاح', 'success');
            } else {
                showAlert('لم يتم العثور على بيانات للمسح', 'warning');
            }
        }

        function getTotalCollectionForBeneficiary(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const beneficiaryCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id
            );
            return beneficiaryCollections.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);
        }

        function getContributorsCount(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const beneficiaryCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );
            return beneficiaryCollections.length;
        }

        function getGroomReceiptStatus(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const groomCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id &&
                c.receiver === 'العريس' &&
                parseFloat(c.amount) > 0
            );
            return groomCollections.length > 0;
        }

        function getOfficialReceiptAmount(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const officialReceivers = [];

            // جمع أسماء المسؤولين من الجمعية
            if (currentAssociation) {
                if (currentAssociation.president && currentAssociation.president.trim() !== '') {
                    officialReceivers.push(currentAssociation.president);
                }
                if (currentAssociation.secretary && currentAssociation.secretary.trim() !== '') {
                    officialReceivers.push(currentAssociation.secretary);
                }
                if (currentAssociation.treasurer && currentAssociation.treasurer.trim() !== '') {
                    officialReceivers.push(currentAssociation.treasurer);
                }
            }

            let totalOfficialAmount = 0;

            // البحث في جميع بيانات التحصيل للعضو المستفيد
            const officialCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id &&
                officialReceivers.includes(c.receiver) &&
                parseFloat(c.amount) > 0
            );

            officialCollections.forEach(collection => {
                totalOfficialAmount += parseFloat(collection.amount);
            });

            return totalOfficialAmount;
        }

        function getGroomReceiptAmount(beneficiaryId) {
            // استخدام نفس دالة حساب إجمالي التحصيل
            return getTotalCollectionForBeneficiary(beneficiaryId);
        }

        function getCollectionNotesCount(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');

            // البحث في جميع بيانات التحصيل للعضو المستفيد
            const notesCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id &&
                c.notes && c.notes.trim() !== ''
            );

            return notesCollections.length;
        }

        function getOfficialReceiverName(beneficiaryId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const officialReceivers = [];

            // جمع أسماء المسؤولين من الجمعية
            if (currentAssociation) {
                if (currentAssociation.president && currentAssociation.president.trim() !== '') {
                    officialReceivers.push(currentAssociation.president);
                }
                if (currentAssociation.secretary && currentAssociation.secretary.trim() !== '') {
                    officialReceivers.push(currentAssociation.secretary);
                }
                if (currentAssociation.treasurer && currentAssociation.treasurer.trim() !== '') {
                    officialReceivers.push(currentAssociation.treasurer);
                }
            }

            // البحث في كشف التحصيل عن المسؤولين المستلمين
            const foundOfficials = [];
            const officialCollections = collections.filter(c =>
                c.beneficiaryId === beneficiaryId &&
                c.associationId === currentAssociation.id &&
                officialReceivers.includes(c.receiver) &&
                parseFloat(c.amount) > 0
            );

            officialCollections.forEach(collection => {
                if (!foundOfficials.includes(collection.receiver)) {
                    foundOfficials.push(collection.receiver);
                }
            });

            if (foundOfficials.length > 0) {
                return foundOfficials.join(', ');
            }

            return 'لا يوجد';
        }

        function toggleCollectionLock(memberId) {
            // التحقق من صلاحيات المدير العام
            if (!currentUser || currentUser.role !== 'admin') {
                showAlert('هذه العملية متاحة للمدير العام فقط', 'error');
                return;
            }

            const member = members.find(m => m.id === memberId);
            if (!member) {
                showAlert('لم يتم العثور على العضو', 'error');
                return;
            }

            const isCurrentlyLocked = member.collectionLocked === true;
            const action = isCurrentlyLocked ? 'إلغاء إقفال' : 'إقفال';

            if (!confirm(`هل أنت متأكد من ${action} التحصيل المالي للعضو: ${member.name}؟`)) {
                return;
            }

            // تبديل حالة الإقفال
            member.collectionLocked = !isCurrentlyLocked;
            saveMembers();

            // إعادة تحميل الجدول
            displayMemberCollectionTable(memberId);

            const message = isCurrentlyLocked ?
                'تم إلغاء إقفال التحصيل المالي بنجاح' :
                'تم إقفال التحصيل المالي بنجاح';
            showAlert(message, 'success');
        }

        function moveCollectionMember(memberId, direction) {
            try {
                console.log('moveCollectionMember called:', memberId, direction);
                const associationMembers = filterMembersByAssociation();
                const currentIndex = associationMembers.findIndex(m => m.id === memberId);

                if (currentIndex === -1) {
                    console.log('Member not found');
                    showAlert('لم يتم العثور على العضو', 'error');
                    return;
                }

            let targetIndex = currentIndex;
            if (direction === 'up' && currentIndex > 0) {
                targetIndex = currentIndex - 1;
            } else if (direction === 'down' && currentIndex < associationMembers.length - 1) {
                targetIndex = currentIndex + 1;
            } else {
                return; // لا يمكن التحريك
            }

            // تبديل العضوين في المصفوفة الأصلية
            const memberIndex1 = members.findIndex(m => m.id === associationMembers[currentIndex].id);
            const memberIndex2 = members.findIndex(m => m.id === associationMembers[targetIndex].id);

            if (memberIndex1 !== -1 && memberIndex2 !== -1) {
                // تبديل المواضع
                [members[memberIndex1], members[memberIndex2]] = [members[memberIndex2], members[memberIndex1]];
                saveMembers();
                displayMemberCollectionTable(currentCollectionMember.id);
                showAlert('تم تحريك العضو بنجاح', 'success');
            }
            } catch (error) {
                console.error('خطأ في تحريك العضو:', error);
                showAlert('حدث خطأ أثناء تحريك العضو', 'error');
            }
        }

        function showMemberNotes(memberId) {
            const member = members.find(m => m.id === memberId);
            if (!member) {
                showAlert('لم يتم العثور على العضو', 'error');
                return;
            }

            // الحصول على الملاحظات من نظام التحصيل وليس من العضو مباشرة
            const currentNotes = getCollectionNotes(memberId, currentCollectionMember.id);
            const newNotes = prompt(`ملاحظات العضو: ${member.name}\n(في تحصيل ${currentCollectionMember.name})`, currentNotes);

            if (newNotes !== null) {
                // حفظ الملاحظات في نظام التحصيل
                updateCollectionData(memberId, currentCollectionMember.id, 'notes', newNotes);
                showAlert('تم حفظ الملاحظات بنجاح', 'success');

                // تحديث الجدول لإظهار التغييرات
                if (currentCollectionMember) {
                    displayMemberCollectionTable(currentCollectionMember.id);
                }

                // تحديث الكروت أيضاً
                displayScheduledMembers();
            }
        }

        function getCollectionNotes(contributorId, beneficiaryId) {
            const collectionData = getCollectionDataForMember(contributorId, beneficiaryId);
            return collectionData.notes || '';
        }

        function toggleMemberLock(memberId) {
            try {
                console.log('toggleMemberLock called:', memberId);
                console.log('currentUser:', currentUser);

                // التحقق من صلاحيات المدير العام
                if (!currentUser || currentUser.role !== 'admin') {
                    showAlert('هذه العملية متاحة للمدير العام فقط', 'error');
                    return;
                }

                const member = members.find(m => m.id === memberId);
                if (!member) {
                    showAlert('لم يتم العثور على العضو', 'error');
                    return;
                }

                const isCurrentlyLocked = member.isLocked === true;
                const action = isCurrentlyLocked ? 'إلغاء إقفال' : 'إقفال';

                if (!confirm(`هل أنت متأكد من ${action} العضو: ${member.name}؟`)) {
                    return;
                }

                // تبديل حالة الإقفال
                member.isLocked = !isCurrentlyLocked;
                saveMembers();

                // إعادة تحميل الجدول
                displayMemberCollectionTable(currentCollectionMember.id);

                const message = isCurrentlyLocked ?
                    'تم إلغاء إقفال العضو بنجاح' :
                    'تم إقفال العضو بنجاح';
                showAlert(message, 'success');
            } catch (error) {
                console.error('خطأ في إقفال العضو:', error);
                showAlert('حدث خطأ أثناء إقفال العضو', 'error');
            }
        }

        function showAddAssociationModal(type = 'association', editId = null) {
            const modal = document.getElementById('addAssociationModal');
            const title = document.getElementById('associationModalTitle');
            const saveButton = document.getElementById('saveButtonText');
            const amountGroup = document.getElementById('amountGroup');
            const typeInput = document.getElementById('assocType');
            const idInput = document.getElementById('assocId');

            // تعيين النوع
            typeInput.value = type;
            idInput.value = editId || '';

            if (editId) {
                // وضع التعديل
                const item = associations.find(a => a.id === editId);
                if (item) {
                    document.getElementById('assocName').value = item.name;
                    document.getElementById('assocDescription').value = item.description || '';
                    document.getElementById('assocDate').value = item.date || '';
                    document.getElementById('assocAmount').value = item.amount || '';
                    document.getElementById('assocPresident').value = item.president || '';
                    document.getElementById('assocSecretary').value = item.secretary || '';
                    document.getElementById('assocTreasurer').value = item.treasurer || '';
                }
                title.textContent = type === 'association' ? 'تعديل الجمعية' : 'تعديل المعاونة';
                saveButton.textContent = 'حفظ التعديلات';
            } else {
                // وضع الإضافة
                document.getElementById('associationForm').reset();
                // تعيين التاريخ الحالي
                document.getElementById('assocDate').value = new Date().toISOString().split('T')[0];
                title.textContent = type === 'association' ? 'إضافة جمعية جديدة' : 'إضافة معاونة جديدة';
                saveButton.textContent = type === 'association' ? 'حفظ الجمعية' : 'حفظ المعاونة';
            }

            // إظهار/إخفاء حقل المبلغ
            if (type === 'cooperation') {
                amountGroup.style.display = 'none';
                document.getElementById('assocAmount').required = false;
            } else {
                amountGroup.style.display = 'block';
                document.getElementById('assocAmount').required = true;
            }

            modal.style.display = 'block';
        }

        function showPasteModal() {
            document.getElementById('pasteModal').style.display = 'block';
        }

        function showAddUserModal() {
            document.getElementById('addUserModal').style.display = 'block';
        }

        function showModal(modalId) {
            document.getElementById(modalId).style.display = 'block';
        }

        function showRegistrationMode(mode) {
            const singleBtn = document.getElementById('singleRegisterBtn');
            const bulkBtn = document.getElementById('bulkRegisterBtn');
            const singleDiv = document.getElementById('singleRegistration');
            const bulkDiv = document.getElementById('bulkRegistration');

            if (mode === 'single') {
                singleBtn.classList.add('btn-primary');
                singleBtn.classList.remove('btn');
                bulkBtn.classList.add('btn');
                bulkBtn.classList.remove('btn-primary');
                singleDiv.style.display = 'block';
                bulkDiv.style.display = 'none';
            } else {
                bulkBtn.classList.add('btn-primary');
                bulkBtn.classList.remove('btn');
                singleBtn.classList.add('btn');
                singleBtn.classList.remove('btn-primary');
                singleDiv.style.display = 'none';
                bulkDiv.style.display = 'block';
            }
        }

        function importMembersFromFile(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                const content = e.target.result;
                document.getElementById('bulkMembersData').value = content;
                processBulkMembers();
            };
            reader.readAsText(file);
        }

        function processPastedData() {
            const data = document.getElementById('pasteData').value;
            document.getElementById('bulkMembersData').value = data;
            closeModal('pasteModal');
            processBulkMembers();
        }

        function processBulkMembers() {
            const data = document.getElementById('bulkMembersData').value.trim();
            if (!data) {
                showAlert('يرجى إدخال بيانات الأعضاء', 'error');
                return;
            }

            const lines = data.split('\n').filter(line => line.trim());
            bulkMembersPreview = [];
            let processedCount = 0;
            let skippedCount = 0;

            lines.forEach((line, index) => {
                // دعم فواصل متعددة: | أو Tab أو فاصلة أو فاصلة منقوطة
                let parts = [];

                if (line.includes('|')) {
                    parts = line.split('|').map(part => part.trim());
                } else if (line.includes('\t')) {
                    parts = line.split('\t').map(part => part.trim());
                } else if (line.includes(',')) {
                    parts = line.split(',').map(part => part.trim());
                } else if (line.includes(';')) {
                    parts = line.split(';').map(part => part.trim());
                } else {
                    // إذا لم توجد فواصل، نعتبر السطر كله اسم واحد
                    parts = [line.trim()];
                }

                // تنظيف الأجزاء من المسافات الزائدة والقيم الفارغة
                parts = parts.filter(part => part && part.trim()).map(part => part.trim());

                // نحتاج على الأقل اسم واحد
                if (parts.length >= 1 && parts[0]) {
                    let name = parts[0];
                    let phone = '';
                    let gender = 'ذكر';
                    let status = 'أعزب';

                    // محاولة استخراج رقم الهاتف من أي عمود
                    for (let i = 1; i < parts.length; i++) {
                        const part = parts[i];
                        // التحقق إذا كان هذا الجزء يحتوي على أرقام (محتمل أن يكون رقم هاتف)
                        if (/\d{9,}/.test(part.replace(/[\s\-+()]/g, ''))) {
                            phone = part.replace(/[^\d+\-]/g, '');
                            break;
                        }
                    }

                    // إذا لم نجد رقم هاتف، نتركه فارغاً
                    if (!phone) {
                        phone = '';
                    }

                    // محاولة تحديد الجنس من الاسم أو البيانات
                    if (name.includes('فاطمة') || name.includes('عائشة') || name.includes('خديجة') ||
                        name.includes('مريم') || name.includes('زينب') || name.includes('أسماء') ||
                        name.includes('سارة') || name.includes('نورا') || name.includes('ريم') ||
                        name.includes('هند') || name.includes('لينا') || name.includes('دانا') ||
                        parts.some(p => p === 'أنثى' || p === 'انثى' || p === 'female')) {
                        gender = 'أنثى';
                        status = 'عزباء';
                    }

                    // البحث عن الجنس في البيانات
                    for (let i = 1; i < parts.length; i++) {
                        const part = parts[i].toLowerCase();
                        if (part === 'أنثى' || part === 'انثى' || part === 'female' || part === 'f') {
                            gender = 'أنثى';
                            status = 'عزباء';
                            break;
                        } else if (part === 'ذكر' || part === 'male' || part === 'm') {
                            gender = 'ذكر';
                            status = 'أعزب';
                            break;
                        }
                    }

                    // البحث عن الحالة الاجتماعية
                    for (let i = 1; i < parts.length; i++) {
                        const part = parts[i];
                        if (['أعزب', 'عزباء', 'مطلق', 'مطلقة', 'أرمل', 'أرملة'].includes(part)) {
                            status = part;
                            break;
                        }
                    }

                    const member = {
                        name: name,
                        phone: phone,
                        gender: gender,
                        status: status,
                        education: '', // محذوف
                        job: '', // محذوف
                        city: parts.find(p => ['الرياض', 'جدة', 'الدمام', 'مكة', 'المدينة', 'الطائف', 'أبها', 'تبوك', 'حائل', 'القصيم'].includes(p)) || '',
                        maritalStatus: 'لم يتزوج',
                        paymentStatus: 'لم يستلم',
                        amount: currentAssociation && currentAssociation.amount ? parseFloat(currentAssociation.amount) : 0,
                        notes: '', // محذوف
                        lineNumber: index + 1,
                        originalLine: line,
                        columnsCount: parts.length
                    };

                    bulkMembersPreview.push(member);
                    processedCount++;
                } else {
                    skippedCount++;
                    console.log(`تم تخطي السطر ${index + 1}: ${line} - سطر فارغ أو غير صالح`);
                }
            });

            if (bulkMembersPreview.length === 0) {
                showAlert(`لم يتم العثور على بيانات صالحة من ${lines.length} سطر.\n\nيمكنك لصق:\n• أسماء فقط (سطر لكل اسم)\n• اسم | هاتف\n• اسم، هاتف، عمر\n• أي تنسيق آخر`, 'error');
                return;
            }

            let message = `تم معالجة ${processedCount} عضو بنجاح`;
            if (skippedCount > 0) {
                message += `، وتم تخطي ${skippedCount} سطر فارغ`;
            }
            showAlert(message, 'success');

            displayBulkPreview();
        }

        function displayBulkPreview() {
            const container = document.getElementById('bulkPreviewTable');

            // إحصائيات سريعة
            const singleColumn = bulkMembersPreview.filter(m => m.columnsCount === 1).length;
            const multiColumn = bulkMembersPreview.filter(m => m.columnsCount > 1).length;
            const generatedPhones = bulkMembersPreview.filter(m => m.phone.startsWith('05') && m.phone.length === 10).length;

            let html = `
                <div class="alert alert-success">
                    <strong>تم العثور على ${bulkMembersPreview.length} عضو صالح للاستيراد</strong><br>
                    <small>
                        • ${singleColumn} عضو من عمود واحد (اسم فقط)
                        ${multiColumn > 0 ? `• ${multiColumn} عضو من أعمدة متعددة` : ''}
                        ${generatedPhones > 0 ? `• تم توليد ${generatedPhones} رقم هاتف تلقائياً` : ''}
                    </small>
                </div>
                <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>السطر</th>
                            <th>الاسم</th>
                            <th>الهاتف</th>
                            <th>الحالة الاجتماعية</th>
                            <th>المدينة</th>
                            <th>الأعمدة</th>
                            <th>السطر الأصلي</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            bulkMembersPreview.forEach(member => {
                html += `
                    <tr>
                        <td>${member.lineNumber}</td>
                        <td><strong>${member.name}</strong> <small style="color: #7f8c8d;">(${member.gender})</small></td>
                        <td>${member.phone || '<span style="color: #dc3545;">فارغ</span>'}</td>
                        <td>${member.status}</td>
                        <td>${member.city || '-'}</td>
                        <td><span style="background: #e9ecef; padding: 2px 6px; border-radius: 4px; font-size: 0.8rem;">${member.columnsCount}</span></td>
                        <td style="font-size: 0.8rem; color: #7f8c8d; max-width: 200px; overflow: hidden; text-overflow: ellipsis;">${member.originalLine}</td>
                    </tr>
                `;
            });

            html += '</tbody></table></div>';
            container.innerHTML = html;
            document.getElementById('bulkPreview').style.display = 'block';
        }

        function confirmBulkImport() {
            bulkMembersPreview.forEach(memberData => {
                const member = {
                    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                    associationId: currentAssociation.id,
                    name: memberData.name,
                    phone: memberData.phone,
                    gender: memberData.gender,
                    status: memberData.status,
                    education: '', // محذوف
                    job: '', // محذوف
                    city: memberData.city,
                    maritalStatus: memberData.maritalStatus,
                    paymentStatus: '', // يحدده المستخدم
                    amount: memberData.amount,
                    notes: '', // محذوف
                    registrationDate: new Date().toLocaleDateString('ar-SA'),
                    civilId: null,
                    // حقول خاصة بالمعاونات
                    transferType: currentAssociation && currentAssociation.type === 'cooperation' ? 'نقداً' : null,
                    bank: currentAssociation && currentAssociation.type === 'cooperation' ? '' : null,
                    receiver: currentAssociation && currentAssociation.type === 'cooperation' ? '' : null,
                    order: members.filter(m => m.associationId === currentAssociation.id).length + bulkMembersPreview.indexOf(memberData)
                };

                members.push(member);
            });

            saveMembers();
            clearBulkData();
            updateStats();
            displayMembers();
            
            // تحديث قوائم المستلمين لضمان ظهور الأسهم بعد إضافة الأعضاء
            setTimeout(() => {
                updateReceiverDropdowns();
            }, 100);
            
            showAlert(`تم إضافة ${bulkMembersPreview.length} عضو بنجاح!`, 'success');
        }

        function cancelBulkImport() {
            document.getElementById('bulkPreview').style.display = 'none';
            bulkMembersPreview = [];
        }

        function clearBulkData() {
            document.getElementById('bulkMembersData').value = '';
            document.getElementById('pasteData').value = '';
            document.getElementById('bulkPreview').style.display = 'none';
            bulkMembersPreview = [];
        }

        function displayAssociations() {
            const container = document.getElementById('associationsList');

            // تصفية الجمعيات فقط (استبعاد المعاونات)
            const associationsList = associations.filter(a => a.type !== 'cooperation');
            
            // ترتيب الجمعيات من الأحدث للأقدم
            associationsList.sort((a, b) => {
                const timeA = (a.date ? new Date(a.date).getTime() : NaN) || (a.createdAt ? new Date(a.createdAt).getTime() : NaN) || parseInt(a.id) || 0;
                const timeB = (b.date ? new Date(b.date).getTime() : NaN) || (b.createdAt ? new Date(b.createdAt).getTime() : NaN) || parseInt(b.id) || 0;
                return timeB - timeA;
            });

            if (associationsList.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">لا توجد معونات مسجلة</p>';
                return;
            }

            let html = '';

            // عرض الجمعيات فقط
            html += '<h3 style="color: #2c3e50; margin-bottom: 20px;"><i class="fas fa-building"></i> الجمعيات</h3>';
            html += '<div class="stats-grid">';

            associationsList.forEach(association => {
                const isActive = currentAssociation && currentAssociation.id === association.id;
                const memberCount = members.filter(m => m.associationId === association.id).length;
                const totalAmount = memberCount * (association.amount || 0);

                html += `
                    <div class="stat-card" style="border: ${isActive ? '3px solid #3498db' : '1px solid #dee2e6'}; background: ${isActive ? '#f8f9ff' : '#fff'};">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                            <h4 style="margin: 0;">${association.name}</h4>
                            <span style="background: #3498db; color: white; padding: 4px 8px; border-radius: 12px; font-size: 0.8rem;">جمعية</span>
                        </div>
                        <p style="color: #7f8c8d; margin-bottom: 15px;">${association.description || 'لا يوجد وصف'}</p>
                        <div style="margin: 15px 0; text-align: right; line-height: 1.6;">
                            <div><strong>الأعضاء:</strong> ${memberCount}</div>
                            <div><strong>المبلغ للعضو:</strong> ${association.amount ? association.amount.toLocaleString() : '0'} ريال</div>
                            <div><strong>إجمالي المبالغ:</strong> ${totalAmount.toLocaleString()} ريال</div>
                            <div><strong>الرئيس:</strong> ${association.president || 'غير محدد'}</div>
                            <div><strong>أمين السر:</strong> ${association.secretary || 'غير محدد'}</div>
                        </div>
                        <div style="text-align: center; margin-top: 15px;">
                            ${!isActive ? `<button class="btn btn-primary" onclick="selectAssociation('${association.id}')">
                                <i class="fas fa-check"></i> تحديد كحالية
                            </button>` : '<span style="color: #27ae60; font-weight: bold;"><i class="fas fa-check-circle"></i> الحالية</span>'}
                            <button class="btn btn-warning" onclick="showAddAssociationModal('association', '${association.id}')">
                                <i class="fas fa-edit"></i> تعديل
                            </button>
                            <button class="btn btn-danger" onclick="deleteAssociation('${association.id}')">
                                <i class="fas fa-trash"></i> حذف
                            </button>
                        </div>
                    </div>
                `;
            });

            html += '</div>';
            container.innerHTML = html;
        }

        function selectAssociation(associationId) {
            const association = associations.find(a => a.id === associationId);
            if (association) {
                currentAssociation = association;

                // حفظ الجمعية الحالية
                if (currentUser) {
                    localStorage.setItem('currentAssociation', JSON.stringify(currentAssociation));
                }

                saveAssociations();
                displayAssociations();
                if (typeof displayCooperations === 'function') {
                    displayCooperations();
                }
                updateStats();
                
                const activeSection = document.querySelector('.section.active');
                if (activeSection) {
                    updateTitle(activeSection.id);
                }
                
                updateMemberAmountField();
                updateMemberListActions(); // تحديث أزرار إضافة الأعضاء
                updateReportsSection(); // تحديث قسم التقارير عند تغيير الجمعية
                updateReceiverDropdowns(); // تحديث قوائم المستلمين في كشف التحصيل
                
                // الانتقال المباشر لصفحة الأعضاء كما طلب المستخدم
                showSection('members');
            }
        }

        function updateMemberAmountField() {
            // تم تبسيط النموذج - لا حاجة لتحديث الحقول المحذوفة
            console.log('تم تبسيط نموذج التسجيل');
        }

        function updateAllSections() {
            console.log('تحديث جميع الأقسام بعد تعديل الجمعية:', currentAssociation);

            // تحديث العنوان
            updateTitle(document.querySelector('.section.active').id);

            // تحديث الإحصائيات
            updateStats();

            // تحديث قائمة الأعضاء
            if (document.getElementById('members').classList.contains('active')) {
                displayMembers();
            }

            // تحديث قسم التحصيل المالي
            if (document.getElementById('collection').classList.contains('active')) {
                displayScheduledMembers();
            }

            // تحديث قسم التقارير
            if (document.getElementById('reports').classList.contains('active')) {
                updateReportsSection();
            }

            // تحديث حقل المبلغ في تسجيل الأعضاء
            updateMemberAmountField();

            // تحديث معلومات الجمعية في الصفحة الرئيسية
            if (document.getElementById('dashboard').classList.contains('active')) {
                displayAssociations();
            }

            // تحديث أي عناصر أخرى تعتمد على بيانات الجمعية
            const associationNameElements = document.querySelectorAll('.association-name');
            associationNameElements.forEach(element => {
                if (currentAssociation) {
                    element.textContent = currentAssociation.name;
                }
            });

        function showBulkCooperationImportModal() {
            if (!currentAssociation || currentAssociation.type !== 'cooperation') {
                showAlert('يجب اختيار معاونة أولاً', 'error');
                return;
            }
            
            // تهيئة النموذج
            document.getElementById('bulkCooperationNames').value = '';
            
            document.getElementById('bulkCooperationImportModal').style.display = 'block';
        }

            const amountElements = document.querySelectorAll('.association-amount');
            amountElements.forEach(element => {
                if (currentAssociation && currentAssociation.amount) {
                    element.textContent = currentAssociation.amount.toLocaleString() + ' ريال';
                }
            });

            // إعادة تحديث مبالغ الأعضاء إذا تغير المبلغ الثابت للجمعية
            if (currentAssociation && currentAssociation.type === 'association') {
                const associationMembers = members.filter(m => m.associationId === currentAssociation.id);
                let updated = false;
                associationMembers.forEach(member => {
                    if (member.amount !== currentAssociation.amount) {
                        member.amount = currentAssociation.amount;
                        updated = true;
                    }
                });
                if (updated) {
                    saveMembers();
                    console.log('تم تحديث مبالغ الأعضاء حسب المبلغ الثابت الجديد');
                }
            }
        }

        function applyBulkAmountToBeneficiary(beneficiaryId, amount) {
            if (!amount || amount === '') return;

            const associationMembers = filterMembersByAssociation();
            associationMembers.forEach(member => {
                const amountInput = document.getElementById(`amount_${member.id}`);
                if (amountInput && !amountInput.disabled) {
                    amountInput.value = amount;
                    updateCollectionData(member.id, beneficiaryId, 'amount', amount);
                }
            });

            showAlert(`تم تطبيق المبلغ ${parseFloat(amount).toLocaleString()} ريال على جميع الأعضاء`, 'success');
        }

        function applyBulkTransferType(beneficiaryId, transferType) {
            if (!transferType || transferType === '') return;

            const associationMembers = filterMembersByAssociation();
            associationMembers.forEach(member => {
                const transferTypeSelect = document.getElementById(`transferType_${member.id}`);
                if (transferTypeSelect && !transferTypeSelect.disabled) {
                    transferTypeSelect.value = transferType;
                    updateCollectionData(member.id, beneficiaryId, 'transferType', transferType);
                }
            });

            showAlert(`تم تطبيق نوع التحويل "${transferType}" على جميع الأعضاء`, 'success');
        }

        function applyBulkBank(beneficiaryId, bank) {
            if (!bank || bank === '') return;

            const matchedBank = matchBankName(bank);
            const associationMembers = filterMembersByAssociation();
            associationMembers.forEach(member => {
                const bankSelect = document.getElementById(`bank_${member.id}`);
                if (bankSelect && !bankSelect.disabled) {
                    bankSelect.value = matchedBank;
                    updateCollectionData(member.id, beneficiaryId, 'bank', matchedBank);
                }
            });

            showAlert(`تم تطبيق البنك "${bank}" على جميع الأعضاء`, 'success');
        }

        function applyBulkReceiver(beneficiaryId, receiver) {
            if (!receiver || receiver === '') return;

            const associationMembers = filterMembersByAssociation();
            associationMembers.forEach(member => {
                const receiverSelect = document.getElementById(`receiver_${member.id}`);
                if (receiverSelect && !receiverSelect.disabled) {
                    receiverSelect.value = receiver;
                    updateCollectionData(member.id, beneficiaryId, 'receiver', receiver);
                }
            });

            showAlert(`تم تطبيق المستلم "${receiver}" على جميع الأعضاء`, 'success');
        }

        function showEditMemberModal(memberId) {
            const member = members.find(m => m.id.toString() === memberId.toString());
            if (!member) {
                showAlert('لم يتم العثور على العضو', 'error');
                return;
            }

            // ملء البيانات في النموذج
            document.getElementById('editMemberId').value = member.id;
            document.getElementById('editMemberName').value = member.name || '';
            document.getElementById('editMemberPhone').value = member.phone || '';
            document.getElementById('editMemberGeneralNotes').value = member.generalNotes || '';

            // تحديث العنوان
            document.getElementById('editMemberTitle').textContent = `تعديل العضو: ${member.name}`;

            // إظهار النافذة
            document.getElementById('editMemberModal').style.display = 'block';
        }

        function updateReceiverDropdowns() {
            // تحديث قوائم المستلمين في الجدول العادي
            const receiverSelects = document.querySelectorAll('select[id^="receiver_"]');
            receiverSelects.forEach(select => {
                const currentValue = select.value;
                select.innerHTML = '<option value="">اختر المستلم</option>' + getReceiverOptions(currentValue);
            });

            // تحديث قائمة المستلم في التعبئة الجماعية
            const bulkReceiverSelects = document.querySelectorAll('select[id^="bulkReceiver_"]');
            bulkReceiverSelects.forEach(select => {
                const currentValue = select.value;
                let options = '<option value="">اختر</option>';

                // إضافة المسؤولين
                if (currentAssociation) {
                    if (currentAssociation.president && currentAssociation.president.trim() !== '') {
                        const selected = currentValue === currentAssociation.president ? 'selected' : '';
                        options += `<option value="${currentAssociation.president}" ${selected}>${currentAssociation.president}</option>`;
                    }
                    if (currentAssociation.secretary && currentAssociation.secretary.trim() !== '') {
                        const selected = currentValue === currentAssociation.secretary ? 'selected' : '';
                        options += `<option value="${currentAssociation.secretary}" ${selected}>${currentAssociation.secretary}</option>`;
                    }
                    if (currentAssociation.treasurer && currentAssociation.treasurer.trim() !== '') {
                        const selected = currentValue === currentAssociation.treasurer ? 'selected' : '';
                        options += `<option value="${currentAssociation.treasurer}" ${selected}>${currentAssociation.treasurer}</option>`;
                    }
                }

                // إضافة الخيارات الثابتة
                const fixedOptions = ['العريس', 'والد العريس', 'آخر'];
                fixedOptions.forEach(option => {
                    const selected = currentValue === option ? 'selected' : '';
                    options += `<option value="${option}" ${selected}>${option}</option>`;
                });

                select.innerHTML = options;
            });
        }

        function processDirectCooperationImport() {
            const namesText = document.getElementById('bulkCooperationNames').value.trim();
            if (!namesText) {
                showAlert('يجب إدخال الأسماء أولاً', 'error');
                return;
            }

            if (!currentAssociation || currentAssociation.type !== 'cooperation') {
                showAlert('يجب اختيار معاونة أولاً', 'error');
                return;
            }

            const lines = namesText.split('\n').filter(line => line.trim());
            const parsedData = parseSmartImportData(lines);
            const newMembers = parsedData.members;

            if (newMembers.length === 0) {
                showAlert('لم يتم العثور على بيانات صالحة للاستيراد', 'error');
                return;
            }

            const currentMemberCount = members.filter(m => m.associationId === currentAssociation.id).length;
            let importedCount = 0;

            newMembers.forEach((memberData, index) => {
                const member = {
                    id: Date.now().toString() + '_' + index,
                    associationId: currentAssociation.id,
                    name: memberData.name || 'غير محدد',
                    type: memberData.type,
                    phone: '', // فارغ للمعاونات
                    gender: '', // يحدده المستخدم
                    status: '', // فارغ للمعاونات
                    city: '', // فارغ للمعاونات
                    maritalStatus: '', // فارغ للمعاونات
                    paymentStatus: memberData.amount && parseFloat(memberData.amount) > 0 ? 'مساهم' : 'لم يساهم',
                    amount: memberData.amount ? parseFloat(memberData.amount) || 0 : 0,
                    notes: '',
                    registrationDate: new Date().toLocaleDateString('ar-SA'),
                    civilId: null,
                    transferType: memberData.transferType || 'نقداً',
                    bank: memberData.bank || '',
                    receiver: memberData.receiver || '',
                    order: currentMemberCount + index
                };

                members.push(member);
                importedCount++;
            });

            saveMembers();

            // إغلاق النافذة وتنظيف النموذج
            closeModal('bulkCooperationImportModal');
            document.getElementById('bulkCooperationNames').value = '';
            
            // تحديث العرض
            displayMembers();
            updateStats();

            showAlert(`تم استيراد ${importedCount} بنجاح!`, 'success');
        }

        function parseSmartImportData(lines) {
            const members = [];
            let columnInfo = {
                detected: [],
                ignored: []
            };

            lines.forEach((line, index) => {
                const trimmedLine = line.trim();
                if (!trimmedLine) return;

                // تقسيم السطر بناءً على الفواصل المختلفة
                let columns = [];

                // محاولة تقسيم بالتاب أولاً (من Excel)
                if (trimmedLine.includes('\t')) {
                    columns = trimmedLine.split('\t');
                }
                // ثم بالفاصلة
                else if (trimmedLine.includes(',')) {
                    columns = trimmedLine.split(',');
                }
                // ثم بالفاصلة المنقوطة
                else if (trimmedLine.includes(';')) {
                    columns = trimmedLine.split(';');
                }
                // ثم بالمسافات المتعددة
                else if (trimmedLine.includes('  ')) {
                    columns = trimmedLine.split(/\s{2,}/);
                }
                // أخيراً كاسم واحد
                else {
                    columns = [trimmedLine];
                }

                // تنظيف الأعمدة
                columns = columns.map(col => col.trim()).filter(col => col);

                if (columns.length === 0) return;

                // تحليل الأعمدة وتحديد نوعها
                const memberData = analyzeColumns(columns, index);
                if (memberData.name) {
                    members.push(memberData);
                }

                // تحديث معلومات الأعمدة للسطر الأول
                if (index === 0) {
                    columnInfo = getColumnInfo(columns);
                }
            });

            return { members, columnInfo };
        }

        function analyzeColumns(columns, lineIndex) {
            const memberData = {
                lineNumber: lineIndex + 1,
                name: '',
                amount: '',
                transferType: '',
                bank: '',
                receiver: '',
                originalLine: columns.join(' | ')
            };

            // إزالة الأعمدة الرقمية التسلسلية من البداية
            let filteredColumns = [];
            let startIndex = 0;

            // تجاهل الأعمدة الرقمية التسلسلية في البداية فقط
            for (let i = 0; i < columns.length; i++) {
                const cleanColumn = columns[i].trim();
                if (/^\d+$/.test(cleanColumn) && cleanColumn.length <= 4 && i === startIndex) {
                    startIndex++; // تجاهل هذا العمود
                } else {
                    break; // توقف عند أول عمود غير رقمي
                }
            }

            // أخذ الأعمدة المتبقية
            filteredColumns = columns.slice(startIndex);

            // تعيين الأعمدة بالترتيب المحدد
            if (filteredColumns.length >= 1) {
                memberData.name = filteredColumns[0].trim(); // العمود الأول: الاسم
                if (memberData.name.includes('فخذ')) {
                    memberData.type = 'clan';
                } else if (memberData.name.includes('عائلة')) {
                    memberData.type = 'family';
                }
            }
            if (filteredColumns.length >= 2) {
                memberData.amount = filteredColumns[1].trim().replace(/[^\d.]/g, ''); // العمود الثاني: المبلغ
            }
            if (filteredColumns.length >= 3) {
                memberData.transferType = filteredColumns[2].trim(); // العمود الثالث: نوع التحويل
            }
            if (filteredColumns.length >= 4) {
                const bankInput = filteredColumns[3].trim();
                memberData.bank = matchBankName(bankInput); // العمود الرابع: البنك مع التحويل الذكي
            }
            if (filteredColumns.length >= 5) {
                memberData.receiver = filteredColumns[4].trim(); // العمود الخامس: المستلم
            }

            return memberData;
        }

        function isNameColumn(text) {
            // أسماء عربية أو إنجليزية
            return /^[\u0600-\u06FF\s]+$/.test(text) || /^[a-zA-Z\s]+$/.test(text);
        }

        function isAmountColumn(text) {
            // يحتوي على أرقام ومبلغ
            return /\d+/.test(text) && (text.includes('ريال') || text.includes('SR') || /^\d+\.?\d*$/.test(text.replace(/,/g, '')));
        }

        function isTransferTypeColumn(text) {
            const transferTypes = ['نقداً', 'تحويل', 'واصل', 'شيك', 'كاش', 'بنكي'];
            return transferTypes.some(type => text.includes(type));
        }

        function isBankColumn(text) {
            const banks = ['الراجحي', 'الأهلي', 'سامبا', 'الرياض', 'البلاد', 'الجزيرة', 'الإنماء', 'ساب', 'العربي', 'الفرنسي'];
            return banks.some(bank => text.includes(bank)) || text.includes('بنك');
        }

        function matchBankName(partialBankName) {
            if (!partialBankName || typeof partialBankName !== 'string') {
                return partialBankName;
            }

            const input = partialBankName.trim().toLowerCase();
            
            // قاموس مطابقة البنوك - من الاسم الجزئي إلى الاسم الكامل
            const bankMappings = {
                // البنك الأهلي السعودي
                'اهلي': 'البنك الأهلي السعودي',
                'الاهلي': 'البنك الأهلي السعودي',
                'الأهلي': 'البنك الأهلي السعودي',
                'أهلي': 'البنك الأهلي السعودي',
                'البنك الاهلي': 'البنك الأهلي السعودي',
                'البنك الأهلي': 'البنك الأهلي السعودي',
                'بنك اهلي': 'البنك الأهلي السعودي',
                'بنك الاهلي': 'البنك الأهلي السعودي',
                'بنك الأهلي': 'البنك الأهلي السعودي',
                'ncb': 'البنك الأهلي السعودي',
                'alahli': 'البنك الأهلي السعودي',
                
                // بنك الراجحي
                'راجحي': 'بنك الراجحي',
                'الراجحي': 'بنك الراجحي',
                'مصرف راجحي': 'مصرف الراجحي',
                'مصرف الراجحي': 'مصرف الراجحي',
                'بنك راجحي': 'بنك الراجحي',
                'rajhi': 'بنك الراجحي',
                'alrajhi': 'بنك الراجحي',
                
                // بنك الرياض
                'رياض': 'بنك الرياض',
                'الرياض': 'بنك الرياض',
                'بنك رياض': 'بنك الرياض',
                'riyadh': 'بنك الرياض',
                'riyad': 'بنك الرياض',
                
                // بنك ساب
                'ساب': 'بنك ساب (SABB)',
                'sab': 'بنك ساب (SABB)',
                'sabb': 'بنك ساب (SABB)',
                'البنك السعودي البريطاني': 'البنك السعودي البريطاني (ساب سابقاً)',
                
                // بنك الجزيرة
                'جزيرة': 'بنك الجزيرة',
                'الجزيرة': 'بنك الجزيرة',
                'بنك جزيرة': 'بنك الجزيرة',
                'aljazira': 'بنك الجزيرة',
                
                // بنك البلاد
                'بلاد': 'بنك البلاد',
                'البلاد': 'بنك البلاد',
                'بنك بلاد': 'بنك البلاد',
                'albilad': 'بنك البلاد',
                
                // بنك الإنماء
                'انماء': 'بنك الإنماء',
                'الانماء': 'بنك الإنماء',
                'الإنماء': 'بنك الإنماء',
                'إنماء': 'بنك الإنماء',
                'بنك انماء': 'بنك الإنماء',
                'بنك الانماء': 'بنك الإنماء',
                'بنك الإنماء': 'بنك الإنماء',
                'مصرف انماء': 'مصرف الإنماء',
                'مصرف الانماء': 'مصرف الإنماء',
                'مصرف الإنماء': 'مصرف الإنماء',
                'alinma': 'بنك الإنماء',
                
                // البنك العربي الوطني
                'عربي وطني': 'البنك العربي الوطني',
                'العربي الوطني': 'البنك العربي الوطني',
                'البنك العربي': 'البنك العربي الوطني',
                'anb': 'البنك العربي الوطني',
                
                // البنك السعودي الفرنسي
                'فرنسي': 'البنك السعودي الفرنسي',
                'الفرنسي': 'البنك السعودي الفرنسي',
                'السعودي الفرنسي': 'البنك السعودي الفرنسي',
                'banque saudi fransi': 'البنك السعودي الفرنسي',
                'bsf': 'البنك السعودي الفرنسي',
                
                // البنك الأول
                'الاول': 'البنك الأول',
                'الأول': 'البنك الأول',
                'بنك اول': 'البنك الأول',
                'بنك الاول': 'البنك الأول',
                'بنك الأول': 'البنك الأول',
                'alawwal': 'البنك الأول',
                
                // بنك الخليج الدولي
                'خليج دولي': 'بنك الخليج الدولي',
                'الخليج الدولي': 'بنك الخليج الدولي',
                'gib': 'بنك الخليج الدولي',
                
                // البنك السعودي للاستثمار
                'استثمار': 'البنك السعودي للاستثمار (SAIB)',
                'الاستثمار': 'البنك السعودي للاستثمار (SAIB)',
                'السعودي للاستثمار': 'البنك السعودي للاستثمار (SAIB)',
                'saib': 'البنك السعودي للاستثمار (SAIB)',
                
                // البنك التجاري الكويتي
                'تجاري كويتي': 'البنك التجاري الكويتي - السعودية',
                'التجاري الكويتي': 'البنك التجاري الكويتي - السعودية',
                'cbk': 'البنك التجاري الكويتي - السعودية',
                
                // بنك الاستثمار العربي السعودي
                'استثمار عربي': 'بنك الاستثمار العربي السعودي',
                'الاستثمار العربي': 'بنك الاستثمار العربي السعودي',
                'saab': 'بنك الاستثمار العربي السعودي'
            };

            // البحث عن مطابقة مباشرة
            if (bankMappings[input]) {
                return bankMappings[input];
            }

            // البحث عن مطابقة جزئية
            for (const [key, value] of Object.entries(bankMappings)) {
                if (input.includes(key) || key.includes(input)) {
                    return value;
                }
            }

            // إذا لم توجد مطابقة، إرجاع النص الأصلي
            return partialBankName;
        }

        function isReceiverColumn(text) {
            const receivers = ['العريس', 'العروس', 'الوالد', 'الوالدة', 'الأسرة'];
            return receivers.some(receiver => text.includes(receiver));
        }

        function getColumnInfo(columns) {
            const info = {
                detected: [],
                ignored: []
            };

            // تحديد الأعمدة المتجاهلة (الأرقام التسلسلية في البداية)
            let startIndex = 0;
            for (let i = 0; i < columns.length; i++) {
                const cleanColumn = columns[i].trim();
                if (/^\d+$/.test(cleanColumn) && cleanColumn.length <= 4 && i === startIndex) {
                    info.ignored.push(`العمود ${i + 1}: رقم تسلسلي (${cleanColumn}) - تم تجاهله`);
                    startIndex++;
                } else {
                    break;
                }
            }

            // تحديد الأعمدة المكتشفة بالترتيب المحدد
            const filteredColumns = columns.slice(startIndex);
            const columnLabels = ['الاسم', 'المبلغ', 'نوع التحويل', 'البنك', 'المستلم'];

            filteredColumns.forEach((column, index) => {
                const cleanColumn = column.trim();
                const originalIndex = startIndex + index + 1;
                const label = columnLabels[index] || 'بيانات إضافية';

                info.detected.push(`العمود ${originalIndex}: ${label} (${cleanColumn})`);
            });

            return info;
        }



        function showMemberDetails(memberId) {
            // التحقق من الصلاحيات
            if (!canAccessMemberData(memberId)) {
                showAlert('ليس لديك صلاحية للوصول لبيانات هذا العضو', 'error');
                return;
            }

            const member = members.find(m => m.id === memberId);
            if (!member) {
                showAlert('لم يتم العثور على العضو', 'error');
                return;
            }

            currentMemberDetails = member;

            // تحديث عنوان النافذة
            document.getElementById('memberDetailsTitle').textContent = `تفاصيل العضو: ${member.name}`;

            // ملء البيانات الشخصية
            document.getElementById('detailName').value = member.name || '';
            document.getElementById('detailPhone').value = member.phone || '';
            document.getElementById('detailStatus').value = member.status || '';
            document.getElementById('detailCity').value = member.city || '';
            document.getElementById('detailGender').value = member.gender || 'ذكر';

            // ملء البيانات البنكية
            document.getElementById('detailIban').value = member.iban || '';
            document.getElementById('detailAccountNumber').value = member.accountNumber || '';
            document.getElementById('detailBankName').value = member.bankName || '';
            document.getElementById('detailAccountHolder').value = member.accountHolder || member.name || '';

            // ملء بيانات الزواج
            document.getElementById('detailMaritalStatus').value = member.maritalStatus || 'لم يتزوج';
            document.getElementById('detailMarriageDate').value = member.marriageDate || '';

            // ملء قائمة البنوك
            const bankSelect = document.getElementById('detailBankName');
            const banks = getSaudiBanks();
            bankSelect.innerHTML = '<option value="">اختر البنك</option>';
            banks.forEach(bank => {
                bankSelect.innerHTML += `<option value="${bank}">${bank}</option>`;
            });
            bankSelect.value = member.bankName || '';

            // تحديث حقول الزواج
            updateMarriageFields();

            // تحديث الإحصائيات
            updateMemberStatistics();

            // إظهار القسم الأول
            showMemberTab('personalInfo');

            // إظهار النافذة
            document.getElementById('memberDetailsModal').style.display = 'block';
        }

        function showMemberTab(tabName) {
            // إخفاء جميع الأقسام
            document.querySelectorAll('.member-tab-section').forEach(section => {
                section.style.display = 'none';
            });

            // إزالة الفئة النشطة من جميع الأزرار
            document.querySelectorAll('#memberDetailsModal .btn').forEach(btn => {
                btn.classList.remove('btn-primary');
                btn.classList.add('btn');
            });

            // إظهار القسم المحدد
            document.getElementById(tabName + 'Section').style.display = 'block';

            // تفعيل الزر المحدد
            const activeTab = document.getElementById(tabName + 'Tab');
            activeTab.classList.remove('btn');
            activeTab.classList.add('btn-primary');
        }

        function updateMarriageFields() {
            const maritalStatus = document.getElementById('detailMaritalStatus').value;
            const marriageDateGroup = document.getElementById('marriageDateGroup');
            const remainingTimeGroup = document.getElementById('remainingTimeGroup');
            const cancelMarriageGroup = document.getElementById('cancelMarriageGroup');

            if (maritalStatus === 'تم تحديد الزواج') {
                marriageDateGroup.style.display = 'block';
                remainingTimeGroup.style.display = 'block';
                cancelMarriageGroup.style.display = 'block';
                calculateRemainingTime();
            } else if (maritalStatus === 'تزوج') {
                marriageDateGroup.style.display = 'block';
                remainingTimeGroup.style.display = 'none';
                cancelMarriageGroup.style.display = 'none';
            } else {
                marriageDateGroup.style.display = 'none';
                remainingTimeGroup.style.display = 'none';
                cancelMarriageGroup.style.display = 'none';
            }
        }

        function calculateRemainingTime() {
            const marriageDate = document.getElementById('detailMarriageDate').value;
            const remainingTimeDisplay = document.getElementById('remainingTimeDisplay');

            if (!marriageDate) {
                remainingTimeDisplay.innerHTML = 'لم يتم تحديد تاريخ الزواج';
                remainingTimeDisplay.className = '';
                return;
            }

            const today = new Date();
            const weddingDate = new Date(marriageDate);
            const timeDiff = weddingDate.getTime() - today.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

            let message = '';
            let className = '';

            if (daysDiff < 0) {
                message = `تم الزواج منذ ${Math.abs(daysDiff)} يوم`;
                className = 'normal';
            } else if (daysDiff === 0) {
                message = 'اليوم هو يوم الزواج! 🎉';
                className = 'urgent';
            } else if (daysDiff <= 7) {
                message = `باقي ${daysDiff} يوم على الزواج`;
                className = 'urgent';
            } else if (daysDiff <= 30) {
                message = `باقي ${daysDiff} يوم على الزواج`;
                className = 'warning';
            } else {
                const months = Math.floor(daysDiff / 30);
                const remainingDays = daysDiff % 30;
                message = `باقي ${months} شهر و ${remainingDays} يوم على الزواج`;
                className = 'normal';
            }

            remainingTimeDisplay.innerHTML = message;
            remainingTimeDisplay.className = className;
        }

        function cancelMarriageDate() {
            function performCancelMarriage(){
                document.getElementById('detailMaritalStatus').value = 'لم يتزوج';
                document.getElementById('detailMarriageDate').value = '';
                updateMarriageFields();
                showAlert('تم إلغاء موعد الزواج', 'success');
            }
            window.showModernConfirm({
                title:'إلغاء موعد الزواج',
                message:'هل أنت متأكد من إلغاء موعد الزواج؟',
                icon:'📅',
                confirmText:'نعم، إلغاء',
                cancelText:'تراجع',
                confirmClass:'btn-danger',
                onConfirm: performCancelMarriage
            });
        }

        function getTotalPaidByMember(memberId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const memberPayments = collections.filter(c =>
                c.contributorId === memberId &&
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );

            return memberPayments.reduce((sum, payment) => sum + parseFloat(payment.amount), 0);
        }

        function getTotalReceivedByMember(memberId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const memberReceipts = collections.filter(c =>
                c.beneficiaryId === memberId &&
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );

            return memberReceipts.reduce((sum, receipt) => sum + parseFloat(receipt.amount), 0);
        }

        function updateMemberStatistics() {
            if (!currentMemberDetails) return;

            // الحصول على جميع أعضاء الجمعية
            const associationMembers = filterMembersByAssociation();
            const totalMembers = associationMembers.length;
            const amountPerMember = currentAssociation && currentAssociation.amount ? currentAssociation.amount : 1000;

            // 1. المبالغ المدفوعة: ما دفعه هذا العضو للأعضاء المتزوجين
            const paidByMember = getTotalPaidByMember(currentMemberDetails.id);

            // 2. المبالغ المستلمة: ما استلمه هذا العضو من الآخرين (إذا تزوج)
            const receivedByMember = getTotalReceivedByMember(currentMemberDetails.id);

            // 3. المبالغ المتبقية: عدد الأعضاء قيد الانتظار × مبلغ الجمعية
            const unmarriedMembers = associationMembers.filter(m =>
                !m.maritalStatus || m.maritalStatus === 'أعزب' || m.maritalStatus === 'تم تحديد الزواج'
            ).length;
            const remainingAmount = unmarriedMembers * amountPerMember;

            // 4. إجمالي المبالغ المطلوبة: عدد الأعضاء × مبلغ الجمعية
            const totalRequired = totalMembers * amountPerMember;

            // 5. نسبة الدفع: المدفوع من إجمالي المطلوب
            const paymentPercentage = totalRequired > 0 ? Math.round((paidByMember / totalRequired) * 100) : 0;

            // 6. حالة الاستلام
            const hasReceived = currentMemberDetails.maritalStatus === 'متزوج' || currentMemberDetails.maritalStatus === 'تزوج';

            // تحديث العرض
            document.getElementById('paidAmount').textContent = paidByMember.toLocaleString();
            document.getElementById('remainingAmount').textContent = remainingAmount.toLocaleString();
            document.getElementById('totalAmount').textContent = receivedByMember.toLocaleString();
            document.getElementById('paymentPercentage').textContent = paymentPercentage + '%';

            // تحديث حالة الاستلام
            const receiptStatusElement = document.getElementById('receiptStatus');
            const receiptStatusCard = document.getElementById('receiptStatusCard');
            if (hasReceived) {
                receiptStatusElement.textContent = '✅ استلم الجمعية';
                receiptStatusCard.style.background = 'linear-gradient(135deg, #d4edda, #c3e6cb)';
                receiptStatusCard.style.color = '#155724';
            } else {
                receiptStatusElement.textContent = '❌ لم يستلم الجمعية';
                receiptStatusCard.style.background = 'linear-gradient(135deg, #f8d7da, #f5c6cb)';
                receiptStatusCard.style.color = '#721c24';
            }

            // عرض سجل المدفوعات والمقبوضات
            const paymentHistory = document.getElementById('paymentHistory');
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');

            // المدفوعات التي دفعها هذا العضو
            const paidCollections = collections.filter(c =>
                c.contributorId === currentMemberDetails.id &&
                c.associationId === currentAssociation.id
            );

            // المقبوضات التي استلمها هذا العضو
            const receivedCollections = collections.filter(c =>
                c.beneficiaryId === currentMemberDetails.id &&
                c.associationId === currentAssociation.id
            );

            if (paidCollections.length === 0 && receivedCollections.length === 0) {
                paymentHistory.innerHTML = '<p style="text-align: center; color: #7f8c8d;">لا توجد معاملات مالية مسجلة</p>';
            } else {
                let html = `
                    <div style="margin-bottom: 30px;">
                        <h5 style="color: #dc3545; border-bottom: 2px solid #dc3545; padding-bottom: 10px;">
                            <i class="fas fa-arrow-up"></i> المبالغ المدفوعة للمتزوجين (${paidCollections.length})
                        </h5>
                        ${paidCollections.length > 0 ? `
                            <div class="table-responsive">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th>التاريخ</th>
                                        <th>المبلغ</th>
                                        <th>المستفيد</th>
                                        <th>نوع التحويل</th>
                                        <th>البنك</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${paidCollections.map(collection => {
                                        const beneficiary = members.find(m => m.id === collection.beneficiaryId);
                                        return `
                                            <tr>
                                                <td>${new Date(collection.date).toLocaleDateString('ar-SA')}</td>
                                                <td style="color: #dc3545; font-weight: bold;">${parseFloat(collection.amount).toLocaleString()} ريال</td>
                                                <td>${beneficiary ? beneficiary.name : 'غير محدد'}</td>
                                                <td>${collection.transferType || '-'}</td>
                                                <td>${collection.bank || '-'}</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                            </div>
                        ` : '<p style="color: #7f8c8d; text-align: center;">لم يدفع أي مبالغ بعد</p>'}
                    </div>

                    <div>
                        <h5 style="color: #28a745; border-bottom: 2px solid #28a745; padding-bottom: 10px;">
                            <i class="fas fa-arrow-down"></i> المبالغ المستلمة من الأعضاء (${receivedCollections.length})
                        </h5>
                        ${receivedCollections.length > 0 ? `
                            <div class="table-responsive">
                            <table class="table">
                                <thead>
                                    <tr>
                                        <th>التاريخ</th>
                                        <th>المبلغ</th>
                                        <th>المساهم</th>
                                        <th>نوع التحويل</th>
                                        <th>البنك</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${receivedCollections.map(collection => {
                                        const contributor = members.find(m => m.id === collection.contributorId);
                                        return `
                                            <tr>
                                                <td>${new Date(collection.date).toLocaleDateString('ar-SA')}</td>
                                                <td style="color: #28a745; font-weight: bold;">${parseFloat(collection.amount).toLocaleString()} ريال</td>
                                                <td>${contributor ? contributor.name : 'غير محدد'}</td>
                                                <td>${collection.transferType || '-'}</td>
                                                <td>${collection.bank || '-'}</td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                            </div>
                        ` : '<p style="color: #7f8c8d; text-align: center;">لم يستلم أي مبالغ بعد</p>'}
                    </div>
                `;
                paymentHistory.innerHTML = html;
            }
        }

        function saveMemberDetails() {
            if (!currentMemberDetails) return;

            // التحقق من الصلاحيات
            if (!canAccessMemberData(currentMemberDetails.id)) {
                showAlert('ليس لديك صلاحية لتعديل بيانات هذا العضو', 'error');
                return;
            }

            // تحديث البيانات
            currentMemberDetails.name = document.getElementById('detailName').value;
            currentMemberDetails.phone = document.getElementById('detailPhone').value;
            currentMemberDetails.status = document.getElementById('detailStatus').value;
            currentMemberDetails.city = document.getElementById('detailCity').value;
            currentMemberDetails.gender = document.getElementById('detailGender').value;

            // البيانات البنكية
            currentMemberDetails.iban = document.getElementById('detailIban').value;
            currentMemberDetails.accountNumber = document.getElementById('detailAccountNumber').value;
            const bankInput = document.getElementById('detailBankName').value;
            currentMemberDetails.bankName = matchBankName(bankInput);
            currentMemberDetails.accountHolder = document.getElementById('detailAccountHolder').value;

            // بيانات الزواج
            currentMemberDetails.maritalStatus = document.getElementById('detailMaritalStatus').value;
            currentMemberDetails.marriageDate = document.getElementById('detailMarriageDate').value;

            // حفظ التغييرات
            saveMembers();

            // تحديث العرض
            displayMembers();
            updateStats();

            // إغلاق النافذة
            closeModal('memberDetailsModal');

            showAlert('تم حفظ تفاصيل العضو بنجاح!', 'success');
        }

        function syncMembersWithUsers() {
            console.log('بدء مزامنة بيانات الأعضاء مع المستخدمين');
            
            // البحث عن الأعضاء الذين لديهم سجل مدني ولكن ليس لديهم حساب مستخدم
            const membersWithCivilId = members.filter(m => m.civilId);
            let syncCount = 0;
            
            membersWithCivilId.forEach(member => {
                const existingUser = users.find(u => u.civilId === member.civilId || u.id === member.id);
                
                if (!existingUser) {
                    // إنشاء مستخدم جديد للعضو
                    const newUser = {
                        id: member.id,
                        name: member.name,
                        role: 'member',
                        phone: member.phone,
                        civilId: member.civilId,
                        createdAt: new Date().toISOString(),
                        lastLogin: null
                    };
                    
                    users.push(newUser);
                    syncCount++;
                    console.log('تم إنشاء مستخدم جديد للعضو:', member.name);
                } else if (existingUser.civilId !== member.civilId) {
                    // تحديث السجل المدني للمستخدم الموجود
                    existingUser.civilId = member.civilId;
                    existingUser.name = member.name;
                    existingUser.phone = member.phone;
                    syncCount++;
                    console.log('تم تحديث بيانات المستخدم:', member.name);
                }
            });
            
            if (syncCount > 0) {
                saveUsers();
                console.log(`تم مزامنة ${syncCount} مستخدم`);
            } else {
                console.log('جميع البيانات متزامنة بالفعل');
            }
        }

        function generateSaudiId() {
            // توليد رقم سجل مدني سعودي صالح
            const firstDigit = Math.floor(Math.random() * 2) + 1; // 1 أو 2
            let id = firstDigit.toString();

            // إضافة 9 أرقام عشوائية
            for (let i = 0; i < 9; i++) {
                id += Math.floor(Math.random() * 10);
            }

            // حساب رقم التحقق
            let sum = 0;
            for (let i = 0; i < 9; i++) {
                const digit = parseInt(id[i]);
                if (i % 2 === 0) {
                    sum += digit;
                } else {
                    const doubled = digit * 2;
                    sum += doubled > 9 ? doubled - 9 : doubled;
                }
            }

            const checkDigit = (10 - (sum % 10)) % 10;
            id += checkDigit;

            return id;
        }

        function generateAllIds() {
            const membersWithoutIds = filterMembersByAssociation().filter(m => !m.civilId);

            if (membersWithoutIds.length === 0) {
                showAlert('جميع الأعضاء لديهم أرقام سجل مدني بالفعل', 'info');
                return;
            }

            membersWithoutIds.forEach(member => {
                let newId;
                do {
                    newId = generateSaudiId();
                } while (users.some(u => u.civilId === newId) || members.some(m => m.civilId === newId));

                member.civilId = newId;

                // إنشاء أو تحديث حساب العضو باستخدام النظام الجديد
                createMemberAccount(member);
            });

            saveMembers();
            saveUsers();
            displayIds();
            showAlert(`تم توليد ${membersWithoutIds.length} رقم سجل مدني جديد`, 'success');
            console.log('تم توليد أرقام السجل المدني وتحديث قائمة المستخدمين');
        }

        function displayIds() {
            const container = document.getElementById('idsTable');
            const membersWithIds = filterMembersByAssociation().filter(m => m.civilId);

            if (membersWithIds.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">لا توجد أرقام سجل مدني مولدة</p>';
                return;
            }

            let html = `
                <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>رقم السجل المدني</th>
                            <th>رقم الهاتف</th>
                            <th>تاريخ التسجيل</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            membersWithIds.forEach(member => {
                html += `
                    <tr>
                        <td>${member.name}</td>
                        <td><strong>${member.civilId}</strong></td>
                        <td>${member.phone}</td>
                        <td>${member.registrationDate}</td>
                    </tr>
                `;
            });

            html += '</tbody></table></div>';
            container.innerHTML = html;
        }

        function exportAllData() {
            // تحميل بيانات التحصيل من المفتاح الصحيح
            const associationCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            
            const data = {
                associations: associations,
                members: members,
                users: users,
                collections: collections,
                associationCollections: associationCollections,
                terms: terms,
                exportDate: new Date().toISOString(),
                version: '1.0'
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `marriage-association-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);

            // حفظ سجل النسخة الاحتياطية
            const backupRecord = {
                date: new Date().toISOString(),
                size: blob.size,
                itemsCount: {
                    associations: associations.length,
                    members: members.length,
                    users: users.length,
                    collections: collections.length,
                    associationCollections: associationCollections.length
                }
            };

            let backupHistory = JSON.parse(localStorage.getItem('backupHistory') || '[]');
            backupHistory.unshift(backupRecord);
            backupHistory = backupHistory.slice(0, 10); // الاحتفاظ بآخر 10 نسخ
            localStorage.setItem('backupHistory', JSON.stringify(backupHistory));

            showAlert('تم تصدير النسخة الاحتياطية بنجاح!', 'success');
            displayBackupHistory();
        }

        function importAllData(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = JSON.parse(e.target.result);

                    if (data.associations && data.members && data.users) {
                        function performImport(){
                            associations = data.associations || [];
                            members = data.members || [];
                            users = data.users || [];
                            collections = data.collections || [];
                            terms = data.terms || getDefaultTerms();
                            
                            // استيراد بيانات التحصيل من المفتاح الصحيح
                            const associationCollections = data.associationCollections || data.collections || [];
                            localStorage.setItem('associationCollections', JSON.stringify(associationCollections));

                            currentAssociation = associations.length > 0 ? associations[0] : null;

                            saveAssociations();
                            saveMembers();
                            saveUsers();
                            saveCollections();
                            saveTerms();

                            updateStats();
                            showAlert('تم استيراد البيانات بنجاح!', 'success');
                        }
                        window.showModernConfirm({
                            title:'استيراد البيانات',
                            message:'هل أنت متأكد من استيراد البيانات؟ سيتم استبدال جميع البيانات الحالية نهائياً.',
                            icon:'⚠️',
                            confirmText:'نعم، استيراد',
                            cancelText:'إلغاء',
                            confirmClass:'btn-danger',
                            onConfirm: performImport
                        });
                    } else {
                        showAlert('ملف البيانات غير صالح!', 'error');
                    }
                } catch (error) {
                    showAlert('خطأ في قراءة الملف!', 'error');
                }
            };
            reader.readAsText(file);
        }

        function displayBackupHistory() {
            const container = document.getElementById('backupList');
            const history = JSON.parse(localStorage.getItem('backupHistory') || '[]');

            if (history.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">لا توجد نسخ احتياطية سابقة</p>';
                return;
            }

            let html = `
                <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>التاريخ</th>
                            <th>حجم الملف</th>
                            <th>عدد الجمعيات</th>
                            <th>عدد الأعضاء</th>
                            <th>عدد المستخدمين</th>
                            <th>بيانات التحصيل</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            history.forEach(record => {
                html += `
                    <tr>
                        <td>${new Date(record.date).toLocaleString('ar-SA')}</td>
                        <td>${(record.size / 1024).toFixed(2)} KB</td>
                        <td>${record.itemsCount.associations}</td>
                        <td>${record.itemsCount.members}</td>
                        <td>${record.itemsCount.users}</td>
                        <td>${record.itemsCount.associationCollections || 0}</td>
                    </tr>
                `;
            });

            html += '</tbody></table></div>';
            container.innerHTML = html;
        }

        function updateReportsSection() {
            const currentAssociationInfo = document.getElementById('currentAssociationInfo');
            const noAssociationAlert = document.getElementById('noAssociationAlert');
            const reportsContent = document.getElementById('reportsContent');

            if (!currentAssociation) {
                // لا توجد جمعية محددة
                currentAssociationInfo.style.display = 'none';
                noAssociationAlert.style.display = 'block';
                reportsContent.style.display = 'none';
                return;
            }

            // عرض معلومات الجمعية الحالية
            noAssociationAlert.style.display = 'none';
            reportsContent.style.display = 'block';

            const isCooperation = currentAssociation.type === 'cooperation';
            currentAssociationInfo.className = `current-association-info ${isCooperation ? 'cooperation-info' : ''}`;
            currentAssociationInfo.innerHTML = `
                <h3>${isCooperation ? 'المعاونة' : 'الجمعية'}: ${currentAssociation.name}</h3>
                <p>النوع: ${isCooperation ? 'معاونة' : 'جمعية زواج'} |
                   ${isCooperation ? 'مبالغ حرة' : `المبلغ الثابت: ${currentAssociation.amount ? currentAssociation.amount.toLocaleString() : '0'} ريال`}</p>
            `;

            // تحديث الإحصائيات
            updateReportsStats(isCooperation);

            // تحديث أزرار التقارير
            updateReportButtons(isCooperation);
        }

        function updateReportsStats(isCooperation) {
            const associationMembers = filterMembersByAssociation();
            const statsGrid = document.getElementById('reportsStatsGrid');

            if (isCooperation) {
                // إحصائيات المعاونة
                const totalMembers = associationMembers.length;
                const contributors = associationMembers.filter(m => m.amount && parseFloat(m.amount) > 0).length;
                const nonContributors = totalMembers - contributors;
                const totalAmount = associationMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

                statsGrid.innerHTML = `
                    <div class="stat-card">
                        <div class="stat-number">${totalMembers}</div>
                        <div class="stat-label">إجمالي الأعضاء</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${contributors}</div>
                        <div class="stat-label">المساهمون</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${nonContributors}</div>
                        <div class="stat-label">غير المساهمين</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${totalAmount.toLocaleString()}</div>
                        <div class="stat-label">إجمالي المبالغ (ريال)</div>
                    </div>
                `;
            } else {
                // إحصائيات الجمعية
                const totalMembers = associationMembers.length;
                const marriedMembers = associationMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج').length;
                const scheduledMembers = associationMembers.filter(m => m.maritalStatus === 'تم تحديد الزواج').length;
                const singleMembers = associationMembers.filter(m => m.maritalStatus === 'أعزب' || !m.maritalStatus).length;

                // حساب إجمالي التحصيل من النظام الجديد
                const allCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
                const associationCollections = allCollections.filter(c => c.associationId === currentAssociation.id);
                const totalCollected = associationCollections.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

                // حساب عدد المستفيدين (الذين لديهم تحصيل)
                const beneficiaries = [...new Set(associationCollections.map(c => c.beneficiaryId))].length;

                statsGrid.innerHTML = `
                    <div class="stat-card">
                        <div class="stat-number">${totalMembers}</div>
                        <div class="stat-label">إجمالي الأعضاء</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${marriedMembers}</div>
                        <div class="stat-label">المستفيدون</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${scheduledMembers}</div>
                        <div class="stat-label">قيد الاستحقاق</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${singleMembers}</div>
                        <div class="stat-label">لم يتزوجوا</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${beneficiaries}</div>
                        <div class="stat-label">المستفيدون</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">${totalCollected.toLocaleString()}</div>
                        <div class="stat-label">إجمالي المحصل (ريال)</div>
                    </div>
                `;
            }
        }

        function updateReportButtons(isCooperation) {
            const reportButtons = document.getElementById('reportButtons');

            if (isCooperation) {
                // أزرار تقارير المعاونة
                reportButtons.innerHTML = `
                    <button class="btn btn-primary" onclick="generateCooperationMembersReport()">
                        <i class="fas fa-users"></i> كشف أعضاء المعاونة
                    </button>
                    <button class="btn btn-primary" onclick="generateCooperationFinancialReport()">
                        <i class="fas fa-money-bill-wave"></i> التقرير المالي للمعاونة
                    </button>
                    <button class="btn" onclick="printReport()">
                        <i class="fas fa-print"></i> طباعة التقرير
                    </button>
                `;
            } else {
                // أزرار تقارير الجمعية
                reportButtons.innerHTML = `
                    <button class="btn btn-primary" onclick="generateAssociationMembersReport()">
                        <i class="fas fa-users"></i> كشف أعضاء الجمعية
                    </button>
                    <button class="btn btn-primary" onclick="generateAssociationFinancialReport()">
                        <i class="fas fa-money-bill-wave"></i> التقرير المالي
                    </button>
                    <button class="btn btn-primary" onclick="showMarriageReportSelection()">
                        <i class="fas fa-heart"></i> تقرير الزواج
                    </button>
                    <button class="btn btn-success" onclick="generateComprehensiveMarriageReport()">
                        <i class="fas fa-chart-line"></i> التقرير الشامل المطور
                    </button>
                    <button class="btn" onclick="printReport()">
                        <i class="fas fa-print"></i> طباعة التقرير
                    </button>
                `;
            }
        }

        function generateCooperationMembersReport() {
            if (!currentAssociation || currentAssociation.type !== 'cooperation') return;

            const associationMembers = filterMembersByAssociation();
            const reportDate = new Date().toLocaleDateString('ar-SA');

            let html = `
                <table style="width: 100%; font-size: 11px;">
                    <thead>
                        <tr>
                            <th style="width: 5%;">م</th>
                            <th style="width: 25%;">الاسم الكامل</th>
                            <th style="width: 12%;">الهاتف</th>
                            <th style="width: 10%;">المبلغ</th>
                            <th style="width: 15%;">نوع التحويل</th>
                            <th style="width: 13%;">البنك</th>
                            <th style="width: 15%;">المستلم</th>
                            <th style="width: 5%;">الحالة</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            associationMembers.forEach((member, index) => {
                const hasContribution = member.amount && parseFloat(member.amount) > 0;
                const statusIcon = hasContribution ? '✓' : '✗';
                const statusColor = hasContribution ? 'color: #27ae60;' : 'color: #e74c3c;';

                html += `
                    <tr style="font-size: 10px;">
                        <td style="text-align: center; font-weight: bold;">${index + 1}</td>
                        <td style="font-weight: 600;">${member.name}</td>
                        <td style="text-align: center;">${member.phone || '-'}</td>
                        <td style="text-align: center; font-weight: bold;">${hasContribution ? parseFloat(member.amount).toLocaleString() : '-'}</td>
                        <td style="text-align: center;">${member.transferType || 'نقداً'}</td>
                        <td style="text-align: center;">${member.bank || '-'}</td>
                        <td style="text-align: center;">${member.receiver || '-'}</td>
                        <td style="text-align: center; font-weight: bold; ${statusColor}">${statusIcon}</td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function generateCooperationFinancialReport() {
            if (!currentAssociation || currentAssociation.type !== 'cooperation') return;

            const associationMembers = filterMembersByAssociation();
            const contributors = associationMembers.filter(m => m.amount && parseFloat(m.amount) > 0);
            const reportDate = new Date().toLocaleDateString('ar-SA');

            // حساب الإجماليات
            const totalContributors = contributors.length;
            const totalAmount = contributors.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

            // تجميع البيانات حسب المستلم والبنك
            const receiverStats = {};
            const bankStats = {};

            contributors.forEach(member => {
                const receiver = member.receiver || 'غير محدد';
                const amount = parseFloat(member.amount) || 0;

                receiverStats[receiver] = (receiverStats[receiver] || 0) + amount;

                if (member.transferType !== 'نقداً' && member.bank) {
                    bankStats[member.bank] = (bankStats[member.bank] || 0) + amount;
                }
            });

            let html = `
                    <div class="report-section">
                        <h3>ملخص المساهمات</h3>
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>الاسم</th>
                                    <th>المبلغ</th>
                                    <th>نوع التحويل</th>
                                    <th>البنك</th>
                                    <th>المستلم</th>
                                </tr>
                            </thead>
                            <tbody>
            `;

            contributors.forEach(member => {
                html += `
                    <tr>
                        <td>${member.name}</td>
                        <td>${parseFloat(member.amount).toLocaleString()} ريال</td>
                        <td>${member.transferType || 'نقداً'}</td>
                        <td>${member.bank || '-'}</td>
                        <td>${member.receiver || 'غير محدد'}</td>
                    </tr>
                `;
            });

            html += `
                            </tbody>
                        </table>
                    </div>

                    <div class="report-section">
                        <h3>توزيع المبالغ حسب المستلم</h3>
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>المستلم</th>
                                    <th>المبلغ</th>
                                </tr>
                            </thead>
                            <tbody>
            `;

            Object.keys(receiverStats).forEach(receiver => {
                html += `
                    <tr>
                        <td>${receiver}</td>
                        <td>${receiverStats[receiver].toLocaleString()} ريال</td>
                    </tr>
                `;
            });

            html += `
                            </tbody>
                        </table>
                    </div>
            `;

            if (Object.keys(bankStats).length > 0) {
                html += `
                    <div class="report-section">
                        <h3>توزيع المبالغ حسب البنك</h3>
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>البنك</th>
                                    <th>المبلغ</th>
                                </tr>
                            </thead>
                            <tbody>
                `;

                Object.keys(bankStats).forEach(bank => {
                    html += `
                        <tr>
                            <td>${bank}</td>
                            <td>${bankStats[bank].toLocaleString()} ريال</td>
                        </tr>
                    `;
                });

                html += `
                            </tbody>
                        </table>
                    </div>
                `;
            }

            html += `
                </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function generateAssociationMembersReport() {
            if (!currentAssociation || currentAssociation.type === 'cooperation') return;

            const associationMembers = filterMembersByAssociation();

            // حساب الإحصائيات المتزامنة
            const marriedCount = associationMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج').length;
            const scheduledCount = associationMembers.filter(m => m.maritalStatus === 'تم تحديد الزواج').length;
            const singleCount = associationMembers.filter(m => !m.maritalStatus || m.maritalStatus === 'أعزب').length;
            const reportDate = new Date().toLocaleDateString('ar-SA');

            let html = `
                <div class="print-area">

                <table style="width: 100%; font-size: 11px; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    <thead>
                        <tr style="background: var(--brand-grad); color: white;">
                            <th style="width: 4%; padding: 12px; text-align: center; border: 1px solid #ddd;">م</th>
                            <th style="width: 20%; padding: 12px; border: 1px solid #ddd;">الاسم الكامل</th>
                            <th style="width: 12%; padding: 12px; text-align: center; border: 1px solid #ddd;">رقم الجوال</th>
                            <th style="width: 12%; padding: 12px; text-align: center; border: 1px solid #ddd;">رقم الحساب</th>
                            <th style="width: 12%; padding: 12px; text-align: center; border: 1px solid #ddd;">اسم البنك</th>
                            <th style="width: 12%; padding: 12px; text-align: center; border: 1px solid #ddd;">حالة الزواج</th>
                            <th style="width: 10%; padding: 12px; text-align: center; border: 1px solid #ddd;">تاريخ الزواج</th>
                            <th style="width: 10%; padding: 12px; text-align: center; border: 1px solid #ddd;">المتبقي على الزواج</th>
                            <th style="width: 8%; padding: 12px; text-align: center; border: 1px solid #ddd;">المبلغ</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            // ترتيب الأعضاء: المستفيدون أولاً، ثم المقرر زواجهم، ثم الباقي
            const sortedMembers = associationMembers.sort((a, b) => {
                const aStatus = a.maritalStatus || 'أعزب';
                const bStatus = b.maritalStatus || 'أعزب';

                // ترتيب الأولوية: متزوج/تزوج = 1, تم تحديد الزواج = 2, أعزب = 3
                const getStatusPriority = (status) => {
                    if (status === 'متزوج' || status === 'تزوج') return 1;
                    if (status === 'تم تحديد الزواج') return 2;
                    return 3;
                };

                const aPriority = getStatusPriority(aStatus);
                const bPriority = getStatusPriority(bStatus);

                if (aPriority !== bPriority) {
                    return aPriority - bPriority;
                }

                // إذا كانت نفس الحالة، رتب حسب تاريخ الزواج
                if (a.marriageDate && b.marriageDate) {
                    return new Date(a.marriageDate) - new Date(b.marriageDate);
                }

                return 0;
            });

            sortedMembers.forEach((member, index) => {
                const maritalStatusColor = (member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') ? 'color: #27ae60; font-weight: bold;' :
                                         member.maritalStatus === 'تم تحديد الزواج' ? 'color: #1e40af; font-weight: bold;' :
                                         'color: #e74c3c;';

                // حساب تاريخ الزواج والمتبقي
                let marriageDate = '-';
                let remainingTime = '-';

                if (member.marriageDate) {
                    marriageDate = new Date(member.marriageDate).toLocaleDateString('ar-SA');

                    if (member.maritalStatus === 'تم تحديد الزواج') {
                        const today = new Date();
                        const weddingDate = new Date(member.marriageDate);
                        const timeDiff = weddingDate.getTime() - today.getTime();
                        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

                        if (daysDiff > 0) {
                            remainingTime = `${daysDiff} يوم`;
                        } else if (daysDiff === 0) {
                            remainingTime = 'اليوم';
                        } else {
                            remainingTime = `تأخر ${Math.abs(daysDiff)} يوم`;
                        }
                    }
                }

                // تحديد لون الخلفية حسب الحالة
                const rowBgColor = (member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') ? '#e8f5e8' :
                                  member.maritalStatus === 'تم تحديد الزواج' ? '#cce7ff' :
                                  '#f8f9fa';

                // تحديد لون المتبقي على الزواج
                let remainingTimeColor = '#6c757d';
                if (member.maritalStatus === 'تم تحديد الزواج' && member.marriageDate) {
                    const today = new Date();
                    const weddingDate = new Date(member.marriageDate);
                    const daysDiff = Math.ceil((weddingDate.getTime() - today.getTime()) / (1000 * 3600 * 24));

                    if (daysDiff <= 7 && daysDiff > 0) {
                        remainingTimeColor = '#dc3545'; // أحمر للأسبوع الأخير
                    } else if (daysDiff <= 30 && daysDiff > 0) {
                        remainingTimeColor = '#1e40af'; // أزرق للشهر الأخير
                    }
                }

                html += `
                    <tr style="font-size: 11px; background: ${rowBgColor};">
                        <td style="text-align: center; font-weight: bold; padding: 8px; border: 1px solid #ddd;">${index + 1}</td>
                        <td style="font-weight: 600; padding: 8px; border: 1px solid #ddd;">${member.name}</td>
                        <td style="text-align: center; padding: 8px; border: 1px solid #ddd;">${member.phone || '-'}</td>
                        <td style="text-align: center; padding: 8px; border: 1px solid #ddd;">${member.accountNumber || '-'}</td>
                        <td style="text-align: center; padding: 8px; border: 1px solid #ddd;">${member.bankName || '-'}</td>
                        <td style="text-align: center; ${maritalStatusColor} padding: 8px; border: 1px solid #ddd;">${member.maritalStatus || 'أعزب'}</td>
                        <td style="text-align: center; padding: 8px; border: 1px solid #ddd;">${marriageDate}</td>
                        <td style="text-align: center; color: ${remainingTimeColor}; font-weight: bold; padding: 8px; border: 1px solid #ddd;">${remainingTime}</td>
                        <td style="text-align: center; font-weight: bold; padding: 8px; border: 1px solid #ddd;">${member.amount ? member.amount.toLocaleString() : '0'} ريال</td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function generateAssociationFinancialReport() {
            if (!currentAssociation || currentAssociation.type === 'cooperation') return;

            const allCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const associationCollections = allCollections.filter(c => c.associationId === currentAssociation.id);
            const associationMembers = filterMembersByAssociation();
            const reportDate = new Date().toLocaleDateString('ar-SA');

            // تحديد الأعضاء المتزوجين أو الذين قيد الاستحقاق (المؤهلين للتحصيل)
            const marriedMembers = associationMembers.filter(m => {
                const hasMarriageDate = m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج' || m.maritalStatus === 'تم تحديد الزواج';
                const hasCollection = getTotalCollectionForBeneficiary(m.id) > 0;
                return hasMarriageDate || hasCollection;
            });

            // حساب الإحصائيات المالية للأعضاء المتزوجين فقط
            const totalEligibleMembers = marriedMembers.length;
            const fixedAmount = currentAssociation.amount || 0;
            
            // حساب إجمالي المحصل والمطلوب للأعضاء المتزوجين فقط
            let totalCollected = 0;
            let totalExpected = 0;
            let totalBeneficiaries = 0;
            
            marriedMembers.forEach(member => {
                const memberCollected = getTotalCollectionForBeneficiary(member.id);
                if (memberCollected > 0) {
                    totalCollected += memberCollected;
                    totalBeneficiaries++;
                }
                // حساب المطلوب لكل عضو متزوج (عدد الأعضاء الكلي × المبلغ الثابت)
                totalExpected += associationMembers.length * fixedAmount;
            });
            
            const totalRemaining = totalExpected - totalCollected;
            const collectionPercentage = totalExpected > 0 ? ((totalCollected / totalExpected) * 100).toFixed(1) : 0;
            
            // إحصائيات المساهمين (فقط للأعضاء المتزوجين)
            const marriedMemberIds = marriedMembers.map(m => m.id);
            const marriedCollections = associationCollections.filter(c => marriedMemberIds.includes(c.beneficiaryId));
            
            const contributors = [...new Set(marriedCollections.filter(c => parseFloat(c.amount) > 0).map(c => c.contributorId))];
            const totalContributors = contributors.length;
            const nonContributors = associationMembers.length - totalContributors;
            
            // إحصائيات المعاملات (فقط للأعضاء المتزوجين)
            const totalTransactions = marriedCollections.filter(c => parseFloat(c.amount) > 0).length;
            
            // إحصائيات طرق الدفع (فقط للأعضاء المتزوجين)
            const paymentMethods = {};
            marriedCollections.forEach(collection => {
                if (parseFloat(collection.amount) > 0) {
                    const method = collection.transferType || 'نقداً';
                    paymentMethods[method] = (paymentMethods[method] || 0) + parseFloat(collection.amount);
                }
            });

            let html = `
                <div class="print-area">
                    <div style="text-align: center; margin-bottom: 8px;">
                        <h2 style="margin-bottom: 5px; color: #2c3e50; font-size: 1.2rem;">📊 التقرير المالي الإحصائي</h2>
                        <h3 style="margin: 0; color: #34495e; font-size: 1rem;">${currentAssociation.name}</h3>
                    </div>
                    
                    <!-- الإحصائيات الرئيسية -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 8px; margin-bottom: 10px;">
                        <div style="background: linear-gradient(135deg, #3498db, #2980b9); color: white; padding: 8px; border-radius: 6px; text-align: center;">
                            <div style="font-size: 1.3rem; font-weight: bold; margin-bottom: 2px;">${totalEligibleMembers}</div>
                            <div style="font-size: 0.7rem;">الأعضاء المتزوجين</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #27ae60, #229954); color: white; padding: 8px; border-radius: 6px; text-align: center;">
                            <div style="font-size: 1.3rem; font-weight: bold; margin-bottom: 2px;">${totalCollected.toLocaleString()}</div>
                            <div style="font-size: 0.7rem;">إجمالي المحصل (ريال)</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #e74c3c, #c0392b); color: white; padding: 8px; border-radius: 6px; text-align: center;">
                            <div style="font-size: 1.3rem; font-weight: bold; margin-bottom: 2px;">${totalRemaining.toLocaleString()}</div>
                            <div style="font-size: 0.7rem;">إجمالي المتبقي (ريال)</div>
                        </div>
                        <div style="background: linear-gradient(135deg, #1e40af, #1e3a8a); color: white; padding: 8px; border-radius: 6px; text-align: center;">
                            <div style="font-size: 1.3rem; font-weight: bold; margin-bottom: 2px;">${collectionPercentage}%</div>
                            <div style="font-size: 0.7rem;">نسبة التحصيل</div>
                        </div>
                    </div>
                    
                    <!-- إحصائيات تفصيلية -->
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
                        <!-- إحصائيات الأعضاء -->
                        <div style="background: #f8f9fa; padding: 8px; border-radius: 6px; border: 1px solid #dee2e6;">
                            <h4 style="margin-bottom: 6px; color: #495057; text-align: center; font-size: 0.8rem;">📈 إحصائيات الأعضاء</h4>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>المساهمون:</strong> ${totalContributors} عضو</div>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>غير المساهمين:</strong> ${nonContributors} عضو</div>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>المستفيدون:</strong> ${totalBeneficiaries} عضو</div>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>إجمالي الأعضاء:</strong> ${associationMembers.length} عضو</div>
                            <div style="font-size: 0.7rem;"><strong>إجمالي المعاملات:</strong> ${totalTransactions} معاملة</div>
                        </div>
                        
                        <!-- إحصائيات المبالغ -->
                        <div style="background: #f8f9fa; padding: 8px; border-radius: 6px; border: 1px solid #dee2e6;">
                            <h4 style="margin-bottom: 6px; color: #495057; text-align: center; font-size: 0.8rem;">💰 إحصائيات المبالغ</h4>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>المبلغ المطلوب:</strong> ${totalExpected.toLocaleString()} ريال</div>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>المبلغ المحصل:</strong> ${totalCollected.toLocaleString()} ريال</div>
                            <div style="margin-bottom: 3px; font-size: 0.7rem;"><strong>المبلغ المتبقي:</strong> ${totalRemaining.toLocaleString()} ريال</div>
                            <div style="font-size: 0.7rem;"><strong>متوسط المساهمة:</strong> ${totalContributors > 0 ? (totalCollected / totalContributors).toLocaleString() : 0} ريال</div>
                        </div>
                    </div>`;
                    
            // إحصائيات طرق الدفع
            if (Object.keys(paymentMethods).length > 0) {
                html += `
                    <div style="background: #f8f9fa; padding: 8px; border-radius: 6px; border: 1px solid #dee2e6; margin-bottom: 8px;">
                        <h4 style="margin-bottom: 6px; color: #495057; text-align: center; font-size: 0.8rem;">💳 توزيع طرق الدفع</h4>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 6px;">`;
                        
                Object.entries(paymentMethods).forEach(([method, amount]) => {
                    const percentage = ((amount / totalCollected) * 100).toFixed(1);
                    html += `
                        <div style="text-align: center; padding: 6px; background: white; border-radius: 4px;">
                            <div style="font-weight: bold; color: #2c3e50; font-size: 0.7rem;">${method}</div>
                            <div style="color: #27ae60; font-size: 0.65rem;">${amount.toLocaleString()} ريال</div>
                            <div style="color: #7f8c8d; font-size: 0.6rem;">${percentage}%</div>
                        </div>`;
                });
                
                html += `
                        </div>
                    </div>`;
            }
            
            // ملخص الوضع المالي
            html += `
                    <div style="background: linear-gradient(135deg, #ecf0f1, #bdc3c7); padding: 8px; border-radius: 6px; text-align: center; margin-bottom: 8px;">
                        <h4 style="margin-bottom: 4px; color: #2c3e50; font-size: 0.8rem;">📋 ملخص الوضع المالي</h4>
                        <p style="margin-bottom: 3px; font-size: 0.8rem;"><strong>الوضع العام:</strong> 
                            <span style="color: ${collectionPercentage >= 100 ? '#27ae60' : collectionPercentage >= 75 ? '#1e40af' : '#e74c3c'}; font-weight: bold;">
                                ${collectionPercentage >= 100 ? 'مكتمل' : collectionPercentage >= 75 ? 'جيد' : collectionPercentage >= 50 ? 'متوسط' : 'ضعيف'}
                            </span>
                        </p>
                        <p style="margin: 0; color: #7f8c8d; font-size: 0.7rem;">تم تحصيل ${collectionPercentage}% من إجمالي المبلغ المطلوب</p>
                    </div>
                    
                    <!-- فوتر التطبيق -->
                    <div style="border-top: 1px solid #dee2e6; padding: 6px 0; margin-top: 8px; text-align: center; background: #f8f9fa; border-radius: 6px;">
                        <div style="display: flex; justify-content: center; align-items: center; gap: 10px; font-size: 0.7rem; color: #495057;">
                            <div style="display: flex; align-items: center; gap: 3px;">
                                <span style="font-weight: bold;">تطبيق جمعية ومعونة الزواج</span>
                            </div>
                            <div style="border-left: 1px solid #dee2e6; padding-left: 10px; display: flex; align-items: center; gap: 3px;">
                                <span>إعداد وتصميم: الأستاذ / ناصر مسعود آل مستنير</span>
                            </div>
                            <div style="border-left: 1px solid #dee2e6; padding-left: 10px; display: flex; align-items: center; gap: 3px;">
                                <span style="font-size: 0.8rem;">📞</span>
                                <span style="font-weight: bold; color: #007bff;">0505723776</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function showMarriageReportSelection() {
            if (!currentAssociation || currentAssociation.type === 'cooperation') return;

            const associationMembers = filterMembersByAssociation();
            // الأعضاء الذين لديهم تواريخ زواج أو تم تحصيل مبالغ لهم
            const eligibleMembers = associationMembers.filter(m => {
                const hasMarriageDate = m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج' || m.maritalStatus === 'تم تحديد الزواج';
                const hasCollection = getTotalCollectionForBeneficiary(m.id) > 0;
                return hasMarriageDate || hasCollection;
            });

            if (eligibleMembers.length === 0) {
                showAlert('لا توجد أعضاء مؤهلين لتقرير الزواج', 'warning');
                return;
            }

            let html = `
                <div class="print-area">
                    <div style="text-align: center; margin-bottom: 30px;">
                        <h2 style="font-size: 1.5rem; margin-bottom: 10px;">اختيار عضو لتقرير الزواج</h2>
                        <h3 style="font-size: 1.2rem; margin-bottom: 20px;">${currentAssociation.name}</h3>
                    </div>

                    <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px;">
                        <h3 style="font-size: 1.1rem; margin-bottom: 15px; text-align: center;">اختر العضو:</h3>
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 15px;">
            `;

            eligibleMembers.forEach(member => {
                const totalCollected = getTotalCollectionForBeneficiary(member.id);
                const statusColor = (member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') ? '#28a745' : '#1e40af';
                const marriageDate = member.marriageDate ? new Date(member.marriageDate).toLocaleDateString('ar-SA') : '-';

                html += `
                    <div style="background: white; padding: 15px; border-radius: 8px; border: 2px solid ${statusColor}; cursor: pointer; transition: all 0.3s ease;"
                         onclick="generateIndividualMarriageReport('${member.id}')"
                         onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.15)'"
                         onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(0,0,0,0.1)'">
                        <h4 style="margin: 0 0 10px 0; color: ${statusColor}; font-size: 1rem;">${member.name}</h4>
                        <p style="margin: 5px 0; font-size: 0.9rem; color: #6c757d;">الحالة: ${member.maritalStatus || 'أعزب'}</p>
                        <p style="margin: 5px 0; font-size: 0.9rem; color: #6c757d;">التاريخ: ${marriageDate}</p>
                        <p style="margin: 5px 0; font-size: 0.9rem; color: #6c757d;">المحصل: ${totalCollected.toLocaleString()} ريال</p>
                    </div>
                `;
            });

            html += `
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function printIndividualReport() {
            const content = document.getElementById('reportContent').innerHTML;
            if (!content.trim()) {
                showAlert('يرجى إنشاء تقرير أولاً', 'error');
                return;
            }

            const reportType = 'تقرير زواج فردي';
            const associationName = currentAssociation ? currentAssociation.name : '';
            const currentDate = new Date().toLocaleDateString('ar-SA');

            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                    <head>
                        <title>${reportType} - ${associationName}</title>
                        <style>
                            @page {
                                margin: 12mm;
                                size: A4;
                            }

                            body {
                                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                                direction: rtl;
                                text-align: right;
                                margin: 0;
                                padding: 0;
                                background: white;
                                color: #333;
                                line-height: 1.4;
                                font-size: 12px;
                            }

                            .report-header {
                                text-align: center;
                                margin-bottom: 20px;
                                padding: 15px;
                                border-bottom: 2px solid #2c3e50;
                            }

                            .report-title {
                                font-size: 18px;
                                font-weight: bold;
                                color: #2c3e50;
                                margin: 0;
                            }

                            .association-name {
                                font-size: 16px;
                                color: #34495e;
                                margin: 5px 0;
                            }

                            .report-date {
                                font-size: 12px;
                                color: #7f8c8d;
                                margin: 0;
                            }

                            table {
                                width: 100%;
                                border-collapse: collapse;
                                margin: 10px 0;
                                font-size: 11px;
                            }

                            th, td {
                                border: 1px solid #bdc3c7;
                                padding: 6px;
                                text-align: center;
                            }

                            th {
                                background-color: #ecf0f1;
                                font-weight: bold;
                                color: #2c3e50;
                            }

                            .no-print {
                                display: none !important;
                            }

                            @media print {
                                body {
                                    font-size: 11px;
                                }
                                
                                .report-header {
                                    margin-bottom: 15px;
                                    padding: 10px;
                                }
                                
                                .report-title {
                                    font-size: 16px;
                                }
                                
                                .association-name {
                                    font-size: 14px;
                                }
                                
                                .report-date {
                                    font-size: 10px;
                                }
                                
                                th, td {
                                    padding: 4px;
                                    font-size: 10px;
                                }
                            }
                        </style>
                    </head>
                    <body>
                        <div class="report-header">
                            <h1 class="report-title">${reportType}</h1>
                            <h2 class="association-name">${associationName}</h2>
                            <p class="report-date">تاريخ الطباعة: ${currentDate}</p>
                        </div>
                        
                        ${content}
                        
                        <div style="text-align: center; margin-top: 30px; font-size: 10px; color: #7f8c8d; border-top: 1px solid #bdc3c7; padding-top: 10px;">
                            <p>تم إنشاء هذا التقرير بواسطة تطبيق جمعية الزواج</p>
                            <p>المطور: م. وليد الشهري | جوال: 0555571130</p>
                            <p>مهداة لجمعية الزواج بمحافظة تنومة</p>
                        </div>
                    </body>
                </html>
            `);
            
            printWindow.document.close();
            printWindow.print();
        }

        function generateIndividualMarriageReport(memberId) {
            const member = members.find(m => m.id === memberId);
            if (!member) return;

            const reportDate = new Date().toLocaleDateString('ar-SA');
            const allCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const memberCollections = allCollections.filter(c =>
                c.beneficiaryId === memberId &&
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );

            const associationMembers = filterMembersByAssociation();
            const totalCollected = getTotalCollectionForBeneficiary(memberId);
            const fixedAmount = currentAssociation.amount || 0;
            const totalExpected = associationMembers.length * fixedAmount;
            const remaining = totalExpected - totalCollected;
            const marriageDate = member.marriageDate ? new Date(member.marriageDate).toLocaleDateString('ar-SA') : '-';

            // تحديد الأعضاء المساهمين وغير المساهمين
            const contributors = [];
            const nonContributors = [];

            associationMembers.forEach(m => {
                const contribution = memberCollections.find(c => c.contributorId === m.id);
                if (contribution && parseFloat(contribution.amount) > 0) {
                    contributors.push({...m, contribution});
                } else {
                    nonContributors.push(m);
                }
            });

            let html = `
                <div class="print-area">
                    <!-- زر الطباعة العلوي -->
                    <div class="no-print" style="text-align: center; margin-bottom: 15px;">
                        <button class="btn btn-primary" onclick="printIndividualReport()" style="padding: 8px 16px; font-size: 0.85rem; border-radius: 6px;">
                            <i class="fas fa-print"></i> طباعة التقرير الفردي
                        </button>
                    </div>
                    <!-- ترويسة مضغوطة بنفس التصميم المطلوب -->
                    <div style="border: 2px solid #333; border-radius: 12px; padding: 15px; margin-bottom: 20px; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);">
                        <div style="text-align: center; margin-bottom: 12px;">
                            <h2 style="margin: 0; font-size: 1.1rem; color: #2c3e50; font-weight: 600;">${currentAssociation.name} - تقرير زواج (${member.name})</h2>
                        </div>

                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(80px, 1fr)); gap: 8px; text-align: center; font-size: 0.85rem; color: #495057;">
                            <div>
                                <div style="font-weight: bold; color: #6f42c1;">${reportDate}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">تاريخ طباعة التقرير</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #28a745;">${marriageDate}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">تاريخ الزواج</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #6f42c1;">${member.maritalStatus || 'أعزب'}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">الحالة</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #28a745;">${contributors.length}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">ساهموا</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #1e40af;">${nonContributors.length}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">لم يساهموا</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #17a2b8;">${totalCollected.toLocaleString()}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">محصل</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: ${remaining > 0 ? '#dc3545' : '#28a745'};">${remaining.toLocaleString()}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">متبقي</div>
                            </div>
                            <div>
                                <div style="font-weight: bold; color: #007bff;">${totalExpected.toLocaleString()}</div>
                                <div style="font-size: 0.75rem; color: #6c757d;">من ${totalExpected.toLocaleString()}</div>
                            </div>
                        </div>
                    </div>
            `;

            // جدول المساهمين
            html += `
                <div style="margin-bottom: 20px;">
                    <h3 style="margin-bottom: 15px; color: #28a745;">💰 المساهمون (${contributors.length})</h3>
                    <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem; line-height: 1.3; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                        <thead>
                            <tr style="background: linear-gradient(135deg, #28a745, #20c997); color: white;">
                                <th style="border: 1px solid #adb5bd; padding: 6px; text-align: center; width: 4%;">م</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; width: 18%;">اسم العضو</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; text-align: center; width: 8%;">المبلغ</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; text-align: center; width: 12%;">نوع التحويل</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; text-align: center; width: 10%;">البنك</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; text-align: center; width: 12%;">المستلم</th>
                                <th style="border: 1px solid #adb5bd; padding: 6px; width: 36%;">الملاحظات</th>
                            </tr>
                        </thead>
                        <tbody>`;

            // عرض المساهمين
            contributors.forEach((contributor, index) => {
                const collection = contributor.contribution;
                const contributorNotes = collection.notes && collection.notes.trim() !== '' ? collection.notes : '-';

                html += `
                    <tr style="background: linear-gradient(135deg, #d4edda, #c3e6cb);">
                        <td style="border: 1px solid #c3e6cb; padding: 5px; text-align: center; font-weight: bold;">${index + 1}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; font-weight: bold; color: #155724;">${contributor.name}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; color: #28a745; text-align: center; font-weight: bold;">${parseFloat(collection.amount).toLocaleString()}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; text-align: center; color: #495057;">${collection.transferType || '-'}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; text-align: center; color: #495057;">${collection.bank || '-'}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; text-align: center; color: #495057;">${collection.receiver || '-'}</td>
                        <td style="border: 1px solid #c3e6cb; padding: 5px; font-size: 0.75rem; font-style: italic; color: #495057;">${contributorNotes}</td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                </div>
            `;

            // عرض غير المساهمين في إطار منفصل
            if (nonContributors.length > 0) {
                const totalNonContributorsAmount = nonContributors.length * (currentAssociation.amount || 0);
                
                html += `
                    <div style="border: 3px solid #e74c3c; border-radius: 15px; padding: 20px; margin-bottom: 20px; background: linear-gradient(135deg, #fff5f5, #ffe6e6);">
                        <div style="text-align: center; margin-bottom: 15px;">
                            <h3 style="color: #e74c3c; margin-bottom: 10px;">⚠️ الأعضاء غير المساهمين</h3>
                            <div style="background: #e74c3c; color: white; padding: 10px; border-radius: 8px; display: inline-block;">
                                <strong>عدد الأعضاء: ${nonContributors.length}</strong> | 
                                <strong>إجمالي المبلغ المطلوب: ${totalNonContributorsAmount.toLocaleString()} ريال</strong>
                            </div>
                        </div>
                        
                        <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem; background: white; border-radius: 8px; overflow: hidden;">
                            <thead style="background: #e74c3c; color: white;">
                                <tr>
                                    <th style="border: 1px solid #c82333; padding: 8px; text-align: center;">م</th>
                                    <th style="border: 1px solid #c82333; padding: 8px;">الاسم</th>
                                    <th style="border: 1px solid #c82333; padding: 8px; text-align: center;">المبلغ المطلوب</th>
                                    <th style="border: 1px solid #c82333; padding: 8px;">الملاحظات</th>
                                </tr>
                            </thead>
                            <tbody>`;
                            
                nonContributors.forEach((nonContributor, index) => {
                    const allCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
                    const nonContributorCollection = allCollections.find(c => 
                        c.contributorId === nonContributor.id && 
                        c.beneficiaryId === memberId && 
                        c.associationId === currentAssociation.id
                    );
                    const requiredAmount = currentAssociation.amount || 0;
                    const contributorNotes = nonContributorCollection && nonContributorCollection.notes && nonContributorCollection.notes.trim() !== '' ? nonContributorCollection.notes : 'لا توجد ملاحظات';
                    
                    html += `
                        <tr style="background-color: #cce7ff;">
                            <td style="border: 1px solid #93c5fd; padding: 8px; text-align: center; font-weight: bold;">${index + 1}</td>
                            <td style="border: 1px solid #93c5fd; padding: 8px; font-weight: bold; color: #1e3a8a;">${nonContributor.name}</td>
                            <td style="border: 1px solid #93c5fd; padding: 8px; color: #e74c3c; text-align: center; font-weight: bold;">${requiredAmount.toLocaleString()} ريال</td>
                            <td style="border: 1px solid #93c5fd; padding: 8px; font-style: italic; color: #1e3a8a;">${contributorNotes}</td>
                        </tr>
                    `;
                });
                
                html += `
                            </tbody>
                        </table>
                    </div>
                `;
            }

            // ملاحظات العضو المستفيد فقط (إذا وجدت)
            if (member.notes && member.notes.trim() !== '') {
                html += `
                    <div style="background: linear-gradient(135deg, #e3f2fd, #bbdefb); padding: 12px; border-radius: 8px; margin-top: 15px; border: 1px solid #90caf9;">
                        <div style="font-weight: bold; color: #1565c0; margin-bottom: 5px;">ملاحظات العضو المستفيد:</div>
                        <div style="color: #1976d2; font-style: italic;">${member.notes}</div>
                    </div>
                `;
            }

            html += `
                <!-- زر العودة - يظهر فقط على الشاشة وليس في الطباعة -->
                <div class="no-print" style="text-align: center; margin-top: 15px;">
                    <button class="btn btn-secondary" onclick="showMarriageReportSelection()" style="padding: 8px 16px; font-size: 0.85rem; border-radius: 6px;">
                        <i class="fas fa-arrow-right"></i> العودة لقائمة الأعضاء
                    </button>
                </div>
            </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function generateMarriageReport() {
            if (!currentAssociation || currentAssociation.type === 'cooperation') return;

            const associationMembers = filterMembersByAssociation();
            const reportDate = new Date().toLocaleDateString('ar-SA');
            const allCollections = JSON.parse(localStorage.getItem('associationCollections') || '[]');

            // تصنيف الأعضاء حسب حالة الزواج
            const marriedMembers = associationMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج');
            const scheduledMembers = associationMembers.filter(m => m.maritalStatus === 'تم تحديد الزواج');
            const singleMembers = associationMembers.filter(m => m.maritalStatus === 'أعزب' || !m.maritalStatus);

            // حساب المبالغ
            const fixedAmount = currentAssociation.amount || 1000;
            const totalExpected = associationMembers.length * fixedAmount;
            const totalCollected = associationMembers.reduce((sum, member) => {
                return sum + getTotalCollectionForBeneficiary(member.id);
            }, 0);
            const totalRemaining = totalExpected - totalCollected;

            // العثور على العضو المتزوج (إذا كان هناك واحد)
            const marriedMember = marriedMembers.length > 0 ? marriedMembers[0] : null;
            const marriageDate = marriedMember && marriedMember.marriageDate ? 
                new Date(marriedMember.marriageDate).toLocaleDateString('ar-SA') : '-';

            let html = `
                <div class="print-area">
                    <!-- إطار واحد مبسط -->
                    <div style="border: 2px solid #2c3e50; border-radius: 8px; padding: 15px; margin-bottom: 20px; background: #f8f9fa;">
                        <div style="text-align: center; margin-bottom: 10px;">
                            <h2 style="margin: 0; font-size: 1.3rem; color: #2c3e50;">تقرير جمعية الزواج | ${currentAssociation.name}</h2>
                            ${marriedMember ? `<h3 style="margin: 5px 0; font-size: 1.1rem; color: #e74c3c;">زواج: ${marriedMember.name} | تاريخ الزواج: ${marriageDate} | تاريخ التقرير: ${reportDate}</h3>` : `<h3 style="margin: 5px 0; font-size: 1.1rem; color: #6c757d;">تاريخ التقرير: ${reportDate}</h3>`}
                        </div>
                        <hr style="margin: 10px 0; border: 1px solid #dee2e6;">
                        <div style="display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: bold;">
                            <span>عدد الأعضاء: ${associationMembers.length}</span>
                            <span>المبلغ الإجمالي: ${totalExpected.toLocaleString()}</span>
                            <span style="color: #28a745;">المبلغ المحصل: ${totalCollected.toLocaleString()}</span>
                            <span style="color: #dc3545;">المبلغ المتبقي: ${totalRemaining.toLocaleString()}</span>
                        </div>
                    </div>
            `;

            // قسم المتزوجين
            if (marriedMembers.length > 0) {
                html += `
                    <div class="report-section" style="margin-bottom: 20px;">
                        <h3 style="font-size: 1rem; margin-bottom: 10px; color: #28a745;">الأعضاء المستفيدون (${marriedMembers.length})</h3>
                        <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem;">
                            <thead>
                                <tr style="background-color: #f8f9fa;">
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">#</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">الاسم</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">تاريخ الزواج</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">المحصل</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">المتبقي</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">الحالة</th>
                                </tr>
                            </thead>
                            <tbody>`;

                marriedMembers.forEach((member, index) => {
                    const totalCollected = getTotalCollectionForBeneficiary(member.id);
                    const expectedAmount = currentAssociation.amount || 0;
                    const remaining = expectedAmount - totalCollected;
                    const marriageDate = member.marriageDate ? new Date(member.marriageDate).toLocaleDateString('ar-SA') : '';
                    const status = remaining <= 0 ? 'مكتمل' : 'غير مكتمل';
                    const statusColor = remaining <= 0 ? '#28a745' : '#dc3545';

                    html += `
                        <tr>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center;">${index + 1}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; font-weight: bold;">${member.name}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center;">${marriageDate}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: #28a745;">${totalCollected.toLocaleString()}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: ${remaining > 0 ? '#dc3545' : '#28a745'};">${remaining.toLocaleString()}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: ${statusColor}; font-weight: bold;">${status}</td>
                        </tr>
                    `;
                });

                html += `
                            </tbody>
                        </table>
                    </div>`;
            }

            // قسم المقرر زواجهم
            if (scheduledMembers.length > 0) {
                html += `
                    <div class="report-section" style="margin-bottom: 20px;">
                        <h3 style="font-size: 1rem; margin-bottom: 10px; color: #1e40af; font-weight: bold;">المستفيدون المستحقون (${scheduledMembers.length})</h3>
                        <table style="width: 100%; border-collapse: collapse; font-size: 0.8rem;">
                            <thead>
                                <tr style="background-color: #f8f9fa;">
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">#</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">الاسم</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">تاريخ الزواج</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">المحصل</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">المتبقي</th>
                                    <th style="border: 1px solid #dee2e6; padding: 4px; text-align: center;">الحالة</th>
                                </tr>
                            </thead>
                            <tbody>`;

                scheduledMembers.forEach((member, index) => {
                    const totalCollected = getTotalCollectionForBeneficiary(member.id);
                    const expectedAmount = currentAssociation.amount || 0;
                    const remaining = expectedAmount - totalCollected;
                    const marriageDate = member.marriageDate ? new Date(member.marriageDate).toLocaleDateString('ar-SA') : '';
                    
                    let remainingTime = 'غير محدد';
                    if (member.marriageDate) {
                        const today = new Date();
                        const weddingDate = new Date(member.marriageDate);
                        const timeDiff = weddingDate.getTime() - today.getTime();
                        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

                        if (daysDiff < 0) {
                            remainingTime = `تأخر ${Math.abs(daysDiff)} يوم`;
                        } else if (daysDiff === 0) {
                            remainingTime = 'اليوم';
                        } else {
                            remainingTime = `${daysDiff} يوم`;
                        }
                    }

                    html += `
                        <tr>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center;">${index + 1}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; font-weight: bold;">${member.name}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center;">${marriageDate}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: #17a2b8;">${totalCollected.toLocaleString()}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: #dc3545;">${remaining.toLocaleString()}</td>
                            <td style="border: 1px solid #dee2e6; padding: 3px; text-align: center; color: #1e40af; font-weight: bold;">${remainingTime}</td>
                        </tr>
                    `;
                });

                html += `
                            </tbody>
                        </table>
                    </div>`;
            }

            // قسم الأعضاء غير المساهمين
            const nonContributingMembers = associationMembers.filter(member => {
                const totalCollected = getTotalCollectionForBeneficiary(member.id);
                return totalCollected === 0;
            });

            if (nonContributingMembers.length > 0) {
                html += `
                    <div style="margin-bottom: 20px;">
                        <h3 style="font-size: 1rem; margin-bottom: 10px; color: #dc3545;">الأعضاء غير المساهمين (${nonContributingMembers.length})</h3>
                        <div style="background: #cce7ff; border: 1px solid #93c5fd; border-radius: 4px; padding: 10px; font-size: 0.8rem;">
                `;
                
                nonContributingMembers.forEach((member, index) => {
                    html += `<span style="display: inline-block; margin: 2px 5px;">${index + 1}. ${member.name}${member.notes ? ` (${member.notes})` : ''}</span>`;
                });
                
                html += `
                        </div>
                    </div>
                `;
            }

            html += `
                    <!-- الخلاصة النهائية -->
                    <div style="margin-bottom: 20px;">
                        <div style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; padding: 10px; font-size: 0.8rem;">
                            <div style="display: flex; justify-content: space-between; text-align: center;">
                                <span><strong>إجمالي الأعضاء:</strong> ${associationMembers.length}</span>
                                <span style="color: #28a745;"><strong>المستفيدون:</strong> ${marriedMembers.length}</span>
                                <span style="color: #1e40af; font-weight: bold;"><strong>مقرر زواجهم:</strong> ${scheduledMembers.length}</span>
                                <span style="color: #6c757d;"><strong>العزاب:</strong> ${singleMembers.length}</span>
                                <span style="color: #dc3545;"><strong>غير مساهمين:</strong> ${nonContributingMembers.length}</span>
                            </div>
                        </div>
                    </div>

                    <!-- قسم المسؤولين والتوقيعات -->
                    <div style="margin-top: 30px; border-top: 2px solid #dee2e6; padding-top: 20px;">
                        <h3 style="font-size: 1rem; margin-bottom: 15px; text-align: center; color: #2c3e50;">أسماء المسؤولين والتوقيعات</h3>
                        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 30px; margin-top: 20px;">
                            <div style="text-align: center;">
                                <div style="border-bottom: 1px solid #000; margin-bottom: 5px; height: 40px;"></div>
                                <p style="font-size: 0.9rem; margin: 0;"><strong>رئيس الجمعية</strong></p>
                                <p style="font-size: 0.8rem; margin: 0; color: #6c757d;">الاسم والتوقيع</p>
                            </div>
                            <div style="text-align: center;">
                                <div style="border-bottom: 1px solid #000; margin-bottom: 5px; height: 40px;"></div>
                                <p style="font-size: 0.9rem; margin: 0;"><strong>أمين الصندوق</strong></p>
                                <p style="font-size: 0.8rem; margin: 0; color: #6c757d;">الاسم والتوقيع</p>
                            </div>
                            <div style="text-align: center;">
                                <div style="border-bottom: 1px solid #000; margin-bottom: 5px; height: 40px;"></div>
                                <p style="font-size: 0.9rem; margin: 0;"><strong>المراجع</strong></p>
                                <p style="font-size: 0.8rem; margin: 0; color: #6c757d;">الاسم والتوقيع</p>
                            </div>
                        </div>
                        <div style="text-align: center; margin-top: 20px;">
                            <div style="border: 2px solid #2c3e50; border-radius: 4px; padding: 10px; display: inline-block;">
                                <p style="font-size: 0.9rem; margin: 0; font-weight: bold;">ختم الجمعية</p>
                                <div style="width: 80px; height: 80px; margin: 10px auto;"></div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('reportContent').innerHTML = html;
        }

        function generateComprehensiveMarriageReport() {
            try {
                const reportDate = new Date().toLocaleDateString('ar-SA');
                
                // جمع بيانات جميع الجمعيات
                const allAssociations = associations.filter(assoc => assoc.type !== 'cooperation');
                if (allAssociations.length === 0) {
                    showAlert('لا توجد جمعيات زواج لإنشاء التقرير', 'warning');
                    return;
                }

                let html = `<div class="print-area">
                    <!-- رأس التقرير الشامل -->
                    <div style="text-align: center; margin-bottom: 15px; padding: 12px; background: linear-gradient(135deg, #2c3e50, #34495e); color: white; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.2);">
                        <h1 style="margin: 0; font-size: 1.4rem; font-weight: bold;">📊 التقرير الشامل لجميع الجمعيات</h1>
                        <p style="margin: 5px 0 0 0; font-size: 0.9rem; opacity: 0.9;">تاريخ التقرير: ${reportDate}</p>
                    </div>`;

                // إحصائيات عامة
                let totalMembers = 0;
                let totalMarried = 0;
                let totalScheduled = 0;
                let totalCollected = 0;
                let totalExpected = 0;
                let totalAssociations = allAssociations.length;

                // تحليل كل جمعية
                 const associationsData = allAssociations.map(association => {
                     const associationMembers = members.filter(member => member.associationId === association.id);
                    const fixedAmount = association.amount || 1000;
                    
                    const marriedCount = associationMembers.filter(m => m.maritalStatus === 'متزوج' || m.maritalStatus === 'تزوج').length;
                    const scheduledCount = associationMembers.filter(m => m.maritalStatus === 'تم تحديد الزواج').length;
                    const singleCount = associationMembers.filter(m => m.maritalStatus === 'لم يتزوج' || !m.maritalStatus).length;
                    
                    const associationCollected = associationMembers.reduce((sum, member) => {
                        return sum + getTotalCollectionForBeneficiary(member.id);
                    }, 0);
                    
                    const associationExpected = associationMembers.length * fixedAmount;
                    const associationRemaining = associationExpected - associationCollected;
                    
                    // تحديث الإجماليات
                    totalMembers += associationMembers.length;
                    totalMarried += marriedCount;
                    totalScheduled += scheduledCount;
                    totalCollected += associationCollected;
                    totalExpected += associationExpected;
                    
                    return {
                        association,
                        members: associationMembers,
                        marriedCount,
                        scheduledCount,
                        singleCount,
                        fixedAmount,
                        collected: associationCollected,
                        expected: associationExpected,
                        remaining: associationRemaining,
                        officials: association.officials || []
                    };
                });

                const totalRemaining = totalExpected - totalCollected;
                const collectionPercentage = totalExpected > 0 ? ((totalCollected / totalExpected) * 100).toFixed(1) : 0;

                // القسم المالي الشامل
                html += `
                    <!-- القسم المالي الشامل -->
                    <div style="background: linear-gradient(135deg, #e8f5e8, #f0f8f0); border: 2px solid #28a745; border-radius: 10px; padding: 15px; margin-bottom: 20px;">
                        <h2 style="text-align: center; color: #155724; margin: 0 0 15px 0; font-size: 1.2rem;">💰 القسم المالي الشامل</h2>
                        
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-bottom: 15px;">
                            <div style="background: white; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #28a745;">
                                <div style="font-size: 0.8rem; color: #666;">إجمالي الجمعيات</div>
                                <div style="font-size: 1.1rem; font-weight: bold; color: #2c3e50;">${totalAssociations}</div>
                            </div>
                            <div style="background: white; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #007bff;">
                                <div style="font-size: 0.8rem; color: #666;">إجمالي الأعضاء</div>
                                <div style="font-size: 1.1rem; font-weight: bold; color: #007bff;">${totalMembers} عضو</div>
                            </div>
                            <div style="background: white; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #28a745;">
                                <div style="font-size: 0.8rem; color: #666;">المستفيدون</div>
                                <div style="font-size: 1.1rem; font-weight: bold; color: #28a745;">${totalMarried}</div>
                            </div>
                            <div style="background: white; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #1e40af;">
                                <div style="font-size: 0.8rem; color: #666;">مقرر زواجهم</div>
                                <div style="font-size: 1.1rem; font-weight: bold; color: #1e3a8a;">${totalScheduled}</div>
                            </div>
                        </div>
                        
                        <div style="background: #cce7ff; border: 1px solid #93c5fd; border-radius: 8px; padding: 12px; margin-bottom: 10px;">
                            <h3 style="margin: 0 0 10px 0; color: #1e3a8a; font-size: 1rem;">📈 الحسابات المالية التفصيلية</h3>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px; font-size: 0.85rem;">
                                <div><strong>المبلغ المتفق عليه:</strong> 1,000 ريال</div>
                                <div><strong>إجمالي المبلغ المطلوب:</strong> ${totalExpected.toLocaleString()} ريال</div>
                                <div style="color: #28a745;"><strong>إجمالي المحصل:</strong> ${totalCollected.toLocaleString()} ريال</div>
                                <div style="color: #dc3545;"><strong>إجمالي المتبقي:</strong> ${totalRemaining.toLocaleString()} ريال</div>
                                <div style="color: #6f42c1;"><strong>نسبة التحصيل:</strong> ${collectionPercentage}%</div>
                                <div><strong>عدد الأعضاء المحصلين:</strong> ${totalMembers} × 1,000 = ${(totalMembers * 1000).toLocaleString()} ريال</div>
                            </div>
                        </div>
                    </div>`;

                // جدول ملخص الجمعيات
                html += `
                    <!-- ملخص الجمعيات -->
                    <div style="margin-bottom: 20px;">
                        <h2 style="background: #6c757d; color: white; padding: 8px; margin: 0 0 10px 0; border-radius: 6px; font-size: 1.1rem; text-align: center;">📋 ملخص جميع الجمعيات</h2>
                        <table style="width: 100%; border-collapse: collapse; font-size: 0.75rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                            <thead>
                                <tr style="background: #495057; color: white;">
                                    <th style="padding: 6px; border: 1px solid #ddd;">م</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">اسم الجمعية</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">الأعضاء</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">متزوج</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">مقرر</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">أعزب</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">المحصل</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">المتبقي</th>
                                    <th style="padding: 6px; border: 1px solid #ddd;">المسؤولين</th>
                                </tr>
                            </thead>
                            <tbody>`;

                associationsData.forEach((data, index) => {
                    const officialsText = data.officials.length > 0 ? 
                        data.officials.map(o => `${o.position}: ${o.name}`).join(' | ') : 
                        'غير محدد';
                    
                    html += `<tr style="background: ${index % 2 === 0 ? '#f8f9fa' : 'white'};">
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px;">${index + 1}</td>
                        <td style="border: 1px solid #ddd; padding: 4px; font-weight: bold;">${data.association.name}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px;">${data.members.length}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px; color: #28a745; font-weight: bold;">${data.marriedCount}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px; color: #1e40af; font-weight: bold;">${data.scheduledCount}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px; color: #6c757d;">${data.singleCount}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px; color: #28a745; font-weight: bold;">${data.collected.toLocaleString()}</td>
                        <td style="text-align: center; border: 1px solid #ddd; padding: 4px; color: #dc3545; font-weight: bold;">${data.remaining.toLocaleString()}</td>
                        <td style="border: 1px solid #ddd; padding: 4px; font-size: 0.7rem;">${officialsText}</td>
                    </tr>`;
                });

                html += `</tbody></table></div>`;

                // تفاصيل كل جمعية
                associationsData.forEach((data, assocIndex) => {
                    if (data.members.length === 0) return;
                    
                    html += `
                        <!-- تفاصيل ${data.association.name} -->
                        <div style="margin-bottom: 25px; border: 2px solid #007bff; border-radius: 10px; overflow: hidden;">
                            <div style="background: #007bff; color: white; padding: 10px; text-align: center;">
                                <h3 style="margin: 0; font-size: 1rem;">${data.association.name} - التفاصيل الكاملة</h3>
                                <div style="font-size: 0.8rem; margin-top: 5px;">الأعضاء: ${data.members.length} | المحصل: ${data.collected.toLocaleString()} | المتبقي: ${data.remaining.toLocaleString()} ريال</div>
                            </div>
                            
                            <div style="padding: 10px; background: #f8f9fa;">
                                <table style="width: 100%; border-collapse: collapse; font-size: 0.7rem;">
                                    <thead>
                                        <tr style="background: #6c757d; color: white;">
                                            <th style="padding: 4px; border: 1px solid #ddd;">م</th>
                                            <th style="padding: 4px; border: 1px solid #ddd;">الاسم</th>
                                            <th style="padding: 4px; border: 1px solid #ddd;">الحالة الاجتماعية</th>
                                            <th style="padding: 4px; border: 1px solid #ddd;">المحصل</th>
                                            <th style="padding: 4px; border: 1px solid #ddd;">المتبقي</th>
                                            <th style="padding: 4px; border: 1px solid #ddd;">الملاحظات</th>
                                        </tr>
                                    </thead>
                                    <tbody>`;
                    
                    data.members.forEach((member, memberIndex) => {
                        const memberCollected = getTotalCollectionForBeneficiary(member.id);
                        const memberRemaining = Math.max(0, data.fixedAmount - memberCollected);
                        const statusColor = member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج' ? '#28a745' : 
                                          member.maritalStatus === 'تم تحديد الزواج' ? '#1e40af' : '#6c757d';
                        
                        html += `<tr style="background: ${memberIndex % 2 === 0 ? 'white' : '#f8f9fa'};">
                            <td style="text-align: center; border: 1px solid #ddd; padding: 3px;">${memberIndex + 1}</td>
                            <td style="border: 1px solid #ddd; padding: 3px;">${member.name}</td>
                            <td style="text-align: center; border: 1px solid #ddd; padding: 3px; color: ${statusColor}; font-weight: bold;">${member.maritalStatus || 'غير محدد'}</td>
                            <td style="text-align: center; border: 1px solid #ddd; padding: 3px; color: #28a745; font-weight: bold;">${memberCollected.toLocaleString()}</td>
                            <td style="text-align: center; border: 1px solid #ddd; padding: 3px; color: ${memberRemaining > 0 ? '#dc3545' : '#28a745'}; font-weight: bold;">${memberRemaining.toLocaleString()}</td>
                            <td style="border: 1px solid #ddd; padding: 3px; font-size: 0.65rem;">${member.notes || ''}</td>
                        </tr>`;
                    });
                    
                    html += `</tbody></table></div></div>`;
                });

                html += `</div>`;
                document.getElementById('reportContent').innerHTML = html;
            } catch (error) {
                showAlert('حدث خطأ في إنشاء التقرير: ' + error.message, 'error');
            }
        }

        function printReport() {
            const content = document.getElementById('reportContent').innerHTML;
            if (!content.trim()) {
                showAlert('يرجى إنشاء تقرير أولاً', 'error');
                return;
            }

            // تحديد نوع التقرير بناءً على نوع الجمعية/المعاونة
            const reportType = currentAssociation && currentAssociation.type === 'cooperation'
                ? 'تقرير معاونة زواج'
                : 'تقرير جمعية الزواج';

            const associationName = currentAssociation ? currentAssociation.name : '';
            const currentDate = new Date().toLocaleDateString('ar-SA');

            // حساب الإحصائيات
            let statsInfo = '';
            if (currentAssociation) {
                const associationMembers = filterMembersByAssociation();

                if (currentAssociation.type === 'cooperation') {
                    // إحصائيات المعاونة
                    const contributors = associationMembers.filter(m => m.amount && parseFloat(m.amount) > 0);
                    const totalAmount = contributors.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

                    // تحديد نوع التقرير المحدد
                    const reportTitle = content.includes('ملخص المساهمات') ? 'ملخص المساهمات' : 'كشف أعضاء المعاونة';

                    statsInfo = `
                        <div class="report-stats">
                            ${reportTitle} • المساهمين: ${contributors.length} • المبالغ: ${totalAmount.toLocaleString()} ر.س
                        </div>
                    `;
                } else {
                    // إحصائيات الجمعية
                    const marriedCount = associationMembers.filter(m => m.maritalStatus === 'تزوج').length;
                    const scheduledCount = associationMembers.filter(m => m.maritalStatus === 'تم تحديد الزواج').length;
                    const singleCount = associationMembers.filter(m => m.maritalStatus === 'لم يتزوج').length;
                    const fixedAmount = currentAssociation.amount || 0;

                    // تحديد نوع التقرير
                    let reportTitle = 'كشف أعضاء الجمعية';
                    if (content.includes('تقرير الزواج')) reportTitle = 'تقرير الزواج';
                    else if (content.includes('التقرير المالي')) reportTitle = 'التقرير المالي';

                    statsInfo = `
                                <div class="report-stats">
                                    كشف أعضاء الجمعية • الأعضاء: ${associationMembers.length} • متزوجون: ${marriedCount} • مقرر زواجهم: ${scheduledCount} • عزاب: ${singleCount} • المبلغ: ${fixedAmount.toLocaleString()} ر.س
                                </div>
                            `;
                }
            }

            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <html>
                    <head>
                        <title>${reportType} - ${associationName}</title>
                        <style>
                            @page {
                                margin: 12mm;
                                size: A4;
                            }

                            body {
                                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                                direction: rtl;
                                margin: 0;
                                padding: 10px;
                                line-height: 1.3;
                                color: #333;
                                font-size: 11px;
                            }

                            /* رأس التقرير */
                            .report-header {
                                border: 3px solid #2c3e50;
                                border-radius: 10px;
                                padding: 15px;
                                margin-bottom: 20px;
                                background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                                text-align: center;
                            }

                            .report-title {
                                font-size: 18px;
                                font-weight: bold;
                                color: #2c3e50;
                                margin: 0 0 5px 0;
                            }

                            .association-name {
                                font-size: 14px;
                                color: #34495e;
                                margin: 0 0 5px 0;
                                font-weight: 600;
                            }

                            .report-date {
                                font-size: 11px;
                                color: #7f8c8d;
                                margin: 0;
                            }

                            .report-stats {
                                font-size: 10px;
                                color: #2c3e50;
                                margin: 5px 0 0 0;
                                font-weight: 600;
                                border-top: 1px solid #bdc3c7;
                                padding-top: 5px;
                                white-space: nowrap;
                                overflow: hidden;
                                text-overflow: ellipsis;
                                line-height: 1.2;
                            }

                            /* محتوى التقرير */
                            .report-content {
                                margin-bottom: 30px;
                            }

                            table {
                                width: 100%;
                                border-collapse: collapse;
                                margin: 8px 0;
                                font-size: 10px;
                                box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                            }

                            th, td {
                                border: 1px solid #bdc3c7;
                                padding: 3px 5px;
                                text-align: right;
                                vertical-align: middle;
                            }

                            th {
                                background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%);
                                color: white;
                                font-weight: bold;
                                font-size: 9px;
                                text-align: center;
                            }

                            tr:nth-child(even) {
                                background-color: #f8f9fa;
                            }

                            tr:hover {
                                background-color: #e8f4f8;
                            }

                            /* تذييل التقرير */
                            .report-footer {
                                border-top: 2px solid #dee2e6;
                                padding: 10px 12px;
                                background: #f8f9fa;
                                text-align: center;
                                font-size: 10px;
                                font-weight: bold;
                                color: #2c3e50;
                                line-height: 1.3;
                                page-break-inside: avoid;
                                font-family: 'Arial', 'Tahoma', sans-serif;
                                margin-top: 20px; /* إضافة هامش علوي لفصله عن المحتوى */
                            }
                            
                            .content {
                                margin-bottom: 120px;
                                padding-bottom: 50px;
                            }
                            
                            .page-break {
                                page-break-before: always;
                            }

                            .app-title {
                                color: #2c3e50;
                                font-size: 12px;
                                margin-bottom: 5px;
                            }

                            .designer-info {
                                color: #34495e;
                                margin-bottom: 3px;
                            }

                            .phone-number {
                                color: #e74c3c;
                                font-weight: bold;
                            }

                            .dedication {
                                color: #8e44ad;
                                font-style: italic;
                                margin-top: 5px;
                            }

                            /* تحسينات للطباعة */
                            @media print {
                                * {
                                    -webkit-print-color-adjust: exact !important;
                                    color-adjust: exact !important;
                                }
                                
                                body {
                                    margin: 0 !important;
                                    padding: 15px !important;
                                    font-size: 11px !important;
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }

                                .report-header {
                                    border: 2px solid #000 !important;
                                    background: #f5f5f5 !important;
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }

                                .report-footer {
                                    border: 1px solid #000 !important;
                                    background: #f9f9f9 !important;
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }

                                th {
                                    background: #e0e0e0 !important;
                                    color: #000 !important;
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }
                                
                                td {
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }
                                
                                .report-title, .association-name, .report-date, .report-stats {
                                    font-family: 'Arial', 'Tahoma', sans-serif !important;
                                }
                            }
                        </style>
                    </head>
                    <body>
                        <div class="content">
                            <!-- رأس التقرير -->
                            <div class="report-header">
                                <div class="report-title">${associationName}</div>
                                <div class="association-name">${reportType}</div>
                                <div class="report-date">تاريخ التقرير: ${currentDate}</div>
                                ${statsInfo}
                            </div>

                            <!-- محتوى التقرير -->
                            <div class="report-content">
                                ${content}
                            </div>

                            <!-- تذييل التقرير -->
                            <div class="report-footer">
                                <span style="color: #2c3e50;">تطبيق معاونة وجمعية الزواج النسخة الاولى</span>
                                <span style="margin: 0 10px; color: #6c757d;">|</span>
                                <span style="color: #495057;">اعداد وتصميم: الأستاذ / ناصر مسعود آل مستنير</span>
                                <span style="margin: 0 10px; color: #6c757d;">|</span>
                                <span style="color: #e74c3c;">📱 0505723776 | ✉️ yam287@gmail.com</span>
                            </div>
                        </div>
                    </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        }

        function editTerms() {
            const currentTerms = document.getElementById('termsContent').innerHTML;
            document.getElementById('termsEditor').value = currentTerms;
            showModal('editTermsModal');
        }

        function printTerms() {
            const termsContent = document.getElementById('termsContent').innerHTML;
            const printWindow = window.open('', '_blank');

            printWindow.document.write(`
                <!DOCTYPE html>
                <html dir="rtl" lang="ar">
                <head>
                    <meta charset="UTF-8">
                    <title>قوانين وشروط الجمعية</title>
                    <style>
                        @page {
                            size: A4;
                            margin: 15mm;
                        }
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            line-height: 1.4;
                            margin: 0;
                            padding: 0;
                            color: #333;
                            font-size: 12px;
                        }
                        h3 {
                            color: #2c3e50;
                            text-align: center;
                            border-bottom: 1px solid #3498db;
                            padding-bottom: 5px;
                            margin: 10px 0;
                            font-size: 16px;
                        }
                        h4 {
                            color: #34495e;
                            margin: 15px 0 8px 0;
                            font-size: 14px;
                        }
                        ul {
                            margin: 8px 0;
                            padding-right: 20px;
                        }
                        li {
                            margin: 4px 0;
                            padding: 3px;
                            font-size: 11px;
                        }
                        p {
                            margin: 8px 0;
                            text-align: justify;
                            font-size: 11px;
                        }
                        .page-break {
                            page-break-before: always;
                        }
                        .footer {
                            text-align: center;
                            padding: 10px 12px;
                            border-top: 2px solid #dee2e6;
                            background: #f8f9fa;
                            font-size: 10px;
                            color: #2c3e50;
                            line-height: 1.3;
                            font-family: 'Arial', 'Tahoma', sans-serif;
                            margin-top: 20px;
                        }
                        .app-title {
                            font-weight: bold;
                            margin-bottom: 3px;
                        }
                        .designer-info {
                            margin-bottom: 2px;
                        }
                        .phone-number {
                            color: #e74c3c;
                            font-weight: bold;
                        }
                        .content {
                            padding-bottom: 20px;
                        }
                        @media print {
                            .page-break {
                                page-break-before: always;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="content">
                        ${termsContent}
                        <div class="footer">
                            <span style="color: #2c3e50; font-weight: bold;">تطبيق معاونة وجمعية الزواج النسخة الاولى</span>
                            <span style="margin: 0 10px; color: #6c757d;">|</span>
                            <span style="color: #495057;">اعداد وتصميم: الأستاذ / ناصر مسعود آل مستنير</span>
                            <span style="margin: 0 10px; color: #6c757d;">|</span>
                            <span style="color: #e74c3c; font-weight: bold;">📱 0505723776 | ✉️ yam287@gmail.com</span>
                        </div>
                    </div>
                </body>
                </html>
            `);

            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
        }

        function loadCustomTerms() {
            const customTerms = localStorage.getItem('customTerms');
            if (customTerms) {
                document.getElementById('termsContent').innerHTML = customTerms;
            } else {
                // تحميل القوانين الافتراضية الجديدة
                document.getElementById('termsContent').innerHTML = getDefaultTerms();
            }
        }

        function displayUsersStats() {
            const container = document.getElementById('usersStats');

            const totalUsers = users.length;
            const adminCount = users.filter(u => u.role === 'admin').length;
            const supervisorCount = users.filter(u => u.role === 'supervisor').length;
            const memberCount = users.filter(u => u.role === 'member').length;
            const guestCount = users.filter(u => u.role === 'guest').length;
            const activeUsers = users.filter(u => u.lastLogin).length;

            container.innerHTML = `
                <div class="stat-card">
                    <div class="stat-icon" style="background: linear-gradient(135deg, #0b3535, #145050);">
                        <i class="fas fa-users"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${totalUsers}</div>
                        <div class="stat-label">إجمالي المستخدمين</div>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-icon" style="background: linear-gradient(135deg, #dc3545, #c82333);">
                        <i class="fas fa-user-shield"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${adminCount}</div>
                        <div class="stat-label">المديرون</div>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-icon" style="background: linear-gradient(135deg, #fd7e14, #e55a00);">
                        <i class="fas fa-user-tie"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${supervisorCount}</div>
                        <div class="stat-label">المشرفون</div>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-icon" style="background: linear-gradient(135deg, #28a745, #1e7e34);">
                        <i class="fas fa-user"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${memberCount}</div>
                        <div class="stat-label">الأعضاء</div>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-icon" style="background: linear-gradient(135deg, #17a2b8, #138496);">
                        <i class="fas fa-user-check"></i>
                    </div>
                    <div class="stat-content">
                        <div class="stat-number">${activeUsers}</div>
                        <div class="stat-label">نشطون</div>
                    </div>
                </div>
            `;
        }

        function displayUsers() {
            displayUsersStats();
            const container = document.getElementById('usersTable');

            if (users.length === 0) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: #6c757d;">
                        <i class="fas fa-users" style="font-size: 3rem; margin-bottom: 20px;"></i>
                        <h3>لا يوجد مستخدمون</h3>
                        <p>ابدأ بإضافة مستخدم جديد</p>
                    </div>
                `;
                return;
            }

            let html = `
                <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                    <thead>
                        <tr style="background: linear-gradient(135deg, #0b3535, #145050); color: white;">
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">م</th>
                            <th style="padding: 15px; border: 1px solid #ddd;">الاسم</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">الدور</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">رقم الهاتف</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">رقم السجل</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">تاريخ الإنشاء</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">آخر دخول</th>
                            <th style="padding: 15px; text-align: center; border: 1px solid #ddd;">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            users.forEach((user, index) => {
                const roleText = getRoleText(user.role);
                const roleColor = getRoleColor(user.role);
                const createdDate = new Date(user.createdAt).toLocaleDateString('ar-SA');
                const lastLogin = user.lastLogin ? new Date(user.lastLogin).toLocaleDateString('ar-SA') : 'لم يسجل دخول';
                const isCurrentUser = currentUser && currentUser.id === user.id;

                html += `
                    <tr style="background: ${isCurrentUser ? '#e8f5e8' : index % 2 === 0 ? '#f8f9fa' : 'white'}; ${isCurrentUser ? 'border: 2px solid #28a745;' : ''}">
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd; font-weight: bold;">${index + 1}</td>
                        <td style="padding: 12px; border: 1px solid #ddd;">
                            <strong>${user.name}</strong>
                            ${isCurrentUser ? '<span style="color: #28a745; font-size: 0.8rem; margin-right: 5px;">(أنت)</span>' : ''}
                        </td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">
                            <span style="background: ${roleColor}; color: white; padding: 4px 8px; border-radius: 12px; font-size: 0.8rem; font-weight: bold;">
                                ${roleText}
                            </span>
                        </td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${user.phone || '-'}</td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd; font-family: monospace;">${user.civilId}</td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd; font-size: 0.9rem;">${createdDate}</td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd; font-size: 0.9rem;">${lastLogin}</td>
                        <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">
                            ${user.id !== 'admin' ? `
                                <button class="btn btn-warning" onclick="editUser('${user.id}')" title="تعديل" style="padding: 4px 8px; font-size: 0.8rem; margin: 2px;">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-danger" onclick="deleteUser('${user.id}')" title="حذف" style="padding: 4px 8px; font-size: 0.8rem; margin: 2px;">
                                    <i class="fas fa-trash"></i>
                                </button>
                            ` : '<span style="color: #6c757d; font-size: 0.8rem;">مدير النظام</span>'}
                        </td>
                    </tr>
                `;
            });

            html += '</tbody></table>';
            container.innerHTML = html;
        }

        function getRoleText(role) {
            const roles = {
                'admin': 'مدير',
                'supervisor': 'مشرف',
                'member': 'عضو',
                'guest': 'زائر'
            };
            return roles[role] || role;
        }

        function getRoleColor(role) {
            const colors = {
                'admin': '#dc3545',
                'supervisor': '#fd7e14',
                'member': '#28a745',
                'guest': '#6c757d'
            };
            return colors[role] || '#6c757d';
        }

        function editUser(userId) {
            const user = users.find(u => u.id === userId);
            if (!user) {
                showAlert('لم يتم العثور على المستخدم', 'error');
                return;
            }

            // ملء النموذج بالبيانات الحالية
            document.getElementById('userName').value = user.name;
            document.getElementById('userRole').value = user.role;
            document.getElementById('userPhone').value = user.phone || '';

            // تغيير عنوان النافذة
            document.querySelector('#addUserModal h3').textContent = 'تعديل المستخدم';

            // إضافة معرف المستخدم للتعديل
            document.getElementById('userForm').setAttribute('data-edit-id', userId);

            showModal('addUserModal');
        }

        function deleteUser(userId) {
            if (userId === 'admin') {
                showAlert('لا يمكن حذف المدير العام', 'error');
                return;
            }

            if (currentUser && currentUser.id === userId) {
                showAlert('لا يمكنك حذف حسابك الحالي', 'error');
                return;
            }

            window.showModernConfirm({
                title:'حذف المستخدم',
                message:'هل أنت متأكد من حذف هذا المستخدم؟ سيتم حذف جميع بياناته نهائياً.',
                icon:'🗑️',
                confirmText:'نعم، حذف',
                cancelText:'إلغاء',
                confirmClass:'btn-danger',
                onConfirm: function(){
                    users = users.filter(u => u.id !== userId);
                    saveUsers();
                    displayUsers();
                    showAlert('تم حذف المستخدم بنجاح!', 'success');
                }
            });
        }

        function generateUserIds() {
            if (!currentAssociation) {
                showAlert('يرجى تحديد جمعية أولاً', 'error');
                return;
            }

            const associationMembers = filterMembersByAssociation();

            if (associationMembers.length === 0) {
                showAlert('لا يوجد أعضاء في الجمعية الحالية لتوليد أرقام لهم', 'error');
                return;
            }

            let generatedCount = 0;
            const generatedIds = [];

            associationMembers.forEach(member => {
                if (!member.civilId || member.civilId === '') {
                    // توليد رقم سجل مدني وهمي فريد
                    let randomId;
                    do {
                        randomId = '1' + Math.floor(Math.random() * 999999999).toString().padStart(9, '0');
                    } while (
                        generatedIds.includes(randomId) ||
                        users.some(u => u.civilId === randomId) ||
                        members.some(m => m.civilId === randomId)
                    );

                    member.civilId = randomId;
                    generatedIds.push(randomId);
                    generatedCount++;
                }
            });

            if (generatedCount > 0) {
                saveMembers();

                // عرض الأرقام المولدة
                const idsList = generatedIds.map((id, index) =>
                    `${index + 1}. ${associationMembers.find(m => m.civilId === id)?.name}: ${id}`
                ).join('\n');

                showAlert(`تم توليد ${generatedCount} رقم سجل مدني للأعضاء:\n\n${idsList}`, 'success');
                displayMembers(); // تحديث عرض الأعضاء
            } else {
                showAlert('جميع الأعضاء لديهم أرقام سجل مدني بالفعل', 'info');
            }
        }

        function generateCivilId() {
            let civilId;
            do {
                civilId = '1' + Math.floor(Math.random() * 999999999).toString().padStart(9, '0');
            } while (
                users.some(u => u.civilId === civilId) ||
                members.some(m => m.civilId === civilId)
            );
            return civilId;
        }

        function clearAllPhoneNumbers() {
            let updated = false;
            members.forEach(member => {
                if (member.phone && member.phone.trim() !== '') {
                    member.phone = '';
                    updated = true;
                }
            });

            if (updated) {
                saveMembers();
                console.log('تم مسح جميع أرقام الهواتف');
            }
        }

        function hasPermission(action) {
            if (!currentUser) return false;

            const permissions = {
                'admin': [
                    'view_all', 'add_member', 'edit_member', 'delete_member',
                    'manage_associations', 'manage_collections', 'view_reports',
                    'manage_users', 'lock_unlock', 'manage_terms', 'view_own_details', 'edit_own_details'
                ],
                'supervisor': [
                    'view_all', 'add_member', 'edit_member', 'manage_collections',
                    'view_reports', 'view_own_details', 'edit_own_details'
                ],
                'member': [
                    'view_own_details', 'edit_own_details', 'view_all'
                ],
                'guest': [
                    'view_limited', 'view_all'
                ]
            };

            const userPermissions = permissions[currentUser.role] || [];
            return userPermissions.includes(action);
        }

        function checkPermissionAndAlert(action, errorMessage = 'ليس لديك صلاحية للقيام بهذا الإجراء') {
            if (!hasPermission(action)) {
                showAlert(errorMessage, 'error');
                return false;
            }
            return true;
        }

        function canAccessMemberData(memberId) {
            if (!currentUser) return false;

            // المدير والمشرف يمكنهم الوصول لجميع البيانات
            if (currentUser.role === 'admin' || currentUser.role === 'supervisor') {
                return true;
            }

            // العضو يمكنه الوصول لبياناته فقط
            if (currentUser.role === 'member') {
                // التحقق من ID أولاً
                if (currentUser.id === memberId) {
                    return true;
                }
                
                // إذا لم يطابق ID، تحقق من رقم السجل المدني
                const member = members.find(m => m.id === memberId);
                if (member && currentUser.civilId && member.civilId === currentUser.civilId) {
                    return true;
                }
            }

            return false;
        }

        function buildNavigationMenu() {
            console.log('بناء القائمة للمستخدم:', currentUser);
            const nav = document.getElementById('mainNavigation');
            if (!nav) {
                console.error('لم يتم العثور على عنصر القائمة');
                return;
            }

            const menuItems = [
                { id: 'home', icon: 'fas fa-home', text: 'الرئيسية', permission: 'view_all', always: true },
                { id: 'myProfile', icon: 'fas fa-user', text: 'بياناتي الشخصية', permission: 'view_own_details', memberOnly: true },
                { id: 'associations', icon: 'fas fa-building', text: 'الجمعيات', permission: 'manage_associations' },
                { id: 'register', icon: 'fas fa-hand-holding-heart', text: 'المعاونات', permission: 'add_member' },
                { id: 'members', icon: 'fas fa-users', text: 'الأعضاء', permission: 'view_all' },
                { id: 'collection', icon: 'fas fa-wallet', text: 'التحصيل', permission: 'manage_collections' },
                { id: 'reports', icon: 'fas fa-chart-pie', text: 'التقارير', permission: 'view_reports' },
                { id: 'terms', icon: 'fas fa-shield-alt', text: 'القوانين', permission: 'view_all', always: true },
                { id: 'users', icon: 'fas fa-user-shield', text: 'المستخدمون', permission: 'manage_users' },
                { id: 'idGenerator', icon: 'fas fa-id-badge', text: 'أرقام العضوية', permission: 'manage_users' },
                { id: 'backup', icon: 'fas fa-download', text: 'النسخ الاحتياطية', permission: 'manage_users' }
            ];

            let html = '';

            let firstItem = true;
            menuItems.forEach((item, index) => {
                let canShow = false;

                if (item.always) {
                    canShow = true;
                } else if (item.memberOnly) {
                    // عناصر خاصة بالأعضاء فقط
                    canShow = currentUser.role === 'member' && hasPermission(item.permission);
                } else {
                    // عناصر للمدير والمشرف
                    canShow = hasPermission(item.permission);
                }

                if (canShow) {
                    console.log('إضافة عنصر القائمة:', item.text);
                    const activeClass = firstItem ? 'active' : '';
                    firstItem = false;
                    html += `
                        <button class="nav-btn ${activeClass}" onclick="showSection('${item.id}')">
                            <i class="${item.icon}"></i> ${item.text}
                        </button>
                    `;
                } else {
                    console.log('تم رفض عنصر القائمة:', item.text, 'للمستخدم:', currentUser.role);
                }
            });

            // زر الخروج متاح للجميع
            html += `
                <button class="nav-btn btn-danger" onclick="logout()" style="margin-top: 10px;">
                    <i class="fas fa-sign-out-alt"></i> خروج
                </button>
            `;

            nav.innerHTML = html;
            console.log('تم إنشاء القائمة بنجاح، HTML:', html);
        }

        function getMemberContributions(memberId) {
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            
            // البحث عن التحصيلات التي دفعها هذا العضو للآخرين
            const memberContributions = collections.filter(c => 
                c.contributorId === memberId && 
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );
            
            // حساب إجمالي ما دفعه
            return memberContributions.reduce((total, c) => total + parseFloat(c.amount), 0);
        }

        function getUnmarriedMembersCount() {
            if (!currentAssociation) return 0;
            
            // الحصول على أعضاء الجمعية الحالية
            const associationMembers = members.filter(m => 
                m.associationId === currentAssociation.id && 
                m.isActive !== false
            );
            
            // عد الأعضاء قيد الانتظار (الذين لم يحددوا زواجهم أو لم يتزوجوا بعد)
            const unmarriedMembers = associationMembers.filter(m => {
                const status = m.maritalStatus || 'أعزب';
                return status === 'أعزب' || status === 'غير متزوج' || !status || status === '';
            });
            
            return unmarriedMembers.length;
        }

        function displayMemberProfile() {
            if (!currentUser || currentUser.role !== 'member') {
                return;
            }

            const member = members.find(m => m.id === currentUser.id);
            if (!member) {
                document.getElementById('memberProfileContent').innerHTML = `
                    <div style="text-align: center; padding: 40px; color: #6c757d;">
                        <i class="fas fa-user-slash" style="font-size: 3rem; margin-bottom: 20px;"></i>
                        <h3>لم يتم العثور على بياناتك</h3>
                        <p>يرجى التواصل مع المدير لإضافة بياناتك</p>
                    </div>
                `;
                return;
            }

            const marriageDate = member.marriageDate ? new Date(member.marriageDate).toLocaleDateString('ar-SA') : 'لم يحدد';
            
            // حساب المبلغ المحصل - ما دفعه العضو للآخرين المتزوجين
            const totalCollected = getMemberContributions(member.id);
            
            // حساب المتبقي - عدد الأعضاء قيد الانتظار × المبلغ المتفق عليه
            const unmarriedCount = getUnmarriedMembersCount();
            const agreedAmount = currentAssociation ? currentAssociation.amount || 1000 : 1000;
            const remaining = unmarriedCount * agreedAmount;
            
            // المبلغ المطلوب الإجمالي
            const expectedAmount = totalCollected + remaining;

            document.getElementById('memberProfileContent').innerHTML = `
                <div style="max-width: 800px; margin: 0 auto;">
                    <!-- بطاقة البيانات الشخصية -->
                    <div style="background: linear-gradient(135deg, #0b3535, #145050); color: white; padding: 30px; border-radius: 15px; margin-bottom: 30px; text-align: center;">
                        <div style="font-size: 3rem; margin-bottom: 15px;">
                            <i class="fas fa-user-circle"></i>
                        </div>
                        <h2 style="margin-bottom: 10px;">${member.name}</h2>
                        <p style="opacity: 0.9; font-size: 1.1rem;">عضو في ${currentAssociation ? currentAssociation.name : 'الجمعية'}</p>
                    </div>

                    <!-- البيانات الأساسية -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 30px;">
                        <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
                            <h3 style="color: #2c3e50; margin-bottom: 20px; border-bottom: 2px solid #3498db; padding-bottom: 10px;">
                                <i class="fas fa-info-circle"></i> البيانات الشخصية
                            </h3>
                            <div style="space-y: 15px;">
                                <div style="margin-bottom: 15px;">
                                    <strong>الاسم الكامل:</strong> ${member.name}
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <strong>رقم الهاتف:</strong> ${member.phone || 'لم يحدد'}
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <strong>الحالة الاجتماعية:</strong> ${member.status || 'لم يحدد'}
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <strong>المدينة:</strong> ${member.city || 'لم يحدد'}
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <strong>رقم السجل المدني:</strong> ${member.civilId || 'لم يحدد'}
                                </div>
                            </div>
                            <div style="text-align: center; margin-top: 20px;">
                                <button class="btn btn-primary" onclick="showMemberDetails('${member.id}')">
                                    <i class="fas fa-edit"></i> تعديل البيانات
                                </button>
                            </div>
                        </div>

                        <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
                            <h3 style="color: #2c3e50; margin-bottom: 20px; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">
                                <i class="fas fa-heart"></i> بيانات الزواج
                            </h3>
                            <div style="space-y: 15px;">
                                <div style="margin-bottom: 15px;">
                                    <strong>حالة الزواج:</strong>
                                    <span style="color: ${(member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') ? '#28a745' : member.maritalStatus === 'تم تحديد الزواج' ? '#1e40af' : '#6c757d'}; font-weight: bold;">
                                        ${member.maritalStatus || 'أعزب'}
                                    </span>
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <strong>تاريخ الزواج:</strong> ${marriageDate}
                                </div>
                                ${member.marriageDate && member.maritalStatus === 'تم تحديد الزواج' ? `
                                    <div style="margin-bottom: 15px;">
                                        <strong>المتبقي على الزواج:</strong>
                                        <span style="color: #1e40af; font-weight: bold;">
                                            ${Math.ceil((new Date(member.marriageDate) - new Date()) / (1000 * 60 * 60 * 24))} يوم
                                        </span>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>

                    <!-- البيانات المالية -->
                    <div style="background: white; padding: 20px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); margin-bottom: 30px;">
                        <h3 style="color: #2c3e50; margin-bottom: 20px; border-bottom: 2px solid #28a745; padding-bottom: 10px;">
                            <i class="fas fa-money-bill-wave"></i> البيانات المالية
                        </h3>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                            <div style="text-align: center; padding: 15px; background: linear-gradient(135deg, #e3f2fd, #f3e5f5); border-radius: 8px;">
                                <div style="font-size: 1.5rem; font-weight: bold; color: #1976d2;">${expectedAmount.toLocaleString()}</div>
                                <div style="font-size: 0.9rem; color: #6c757d;">المبلغ المطلوب</div>
                            </div>
                            <div style="text-align: center; padding: 15px; background: linear-gradient(135deg, #e8f5e8, #f0f8f0); border-radius: 8px;">
                                <div style="font-size: 1.5rem; font-weight: bold; color: #28a745;">${totalCollected.toLocaleString()}</div>
                                <div style="font-size: 0.9rem; color: #6c757d;">المبلغ المحصل</div>
                            </div>
                            <div style="text-align: center; padding: 15px; background: linear-gradient(135deg, #ffe6e6, #ffcccc); border-radius: 8px;">
                                <div style="font-size: 1.5rem; font-weight: bold; color: ${remaining > 0 ? '#dc3545' : '#28a745'};">${remaining.toLocaleString()}</div>
                                <div style="font-size: 0.9rem; color: #6c757d;">${remaining > 0 ? 'المتبقي' : 'مكتمل'}</div>
                            </div>
                            <div style="text-align: center; padding: 15px; background: linear-gradient(135deg, #cce7ff, #93c5fd); border-radius: 8px;">
                                <div style="font-size: 1.5rem; font-weight: bold; color: #1e3a8a;">${expectedAmount > 0 ? Math.round((totalCollected / expectedAmount) * 100) : 0}%</div>
                                <div style="font-size: 0.9rem; color: #6c757d;">نسبة الإنجاز</div>
                            </div>
                        </div>
                    </div>

                    <!-- رسالة تشجيعية -->
                    <div style="background: linear-gradient(135deg, #f8f9fa, #e9ecef); padding: 20px; border-radius: 10px; text-align: center; border: 2px solid #dee2e6;">
                        <div style="font-size: 2rem; margin-bottom: 15px; color: #28a745;">
                            <i class="fas fa-heart"></i>
                        </div>
                        <h3 style="color: #2c3e50; margin-bottom: 10px;">بارك الله لك</h3>
                        <p style="color: #6c757d; font-size: 1.1rem; line-height: 1.6;">
                            نسأل الله أن يبارك لك ويبارك عليك ويجمع بينكما في خير
                        </p>
                    </div>
                </div>
            `;
        }

        function getMarriageDataFromCollection(memberId) {
            const member = members.find(m => m.id === memberId);
            if (!member) {
                return {
                    marriageDate: '',
                    maritalStatus: 'أعزب'
                };
            }

            // استخدام بيانات العضو الأساسية
            let marriageDate = member.marriageDate || '';
            let maritalStatus = member.maritalStatus || 'أعزب';

            // التحقق من وجود تحصيل للعضو لتأكيد أنه مؤهل للعرض
            const collections = JSON.parse(localStorage.getItem('associationCollections') || '[]');
            const memberCollections = collections.filter(c =>
                c.beneficiaryId === memberId &&
                c.associationId === currentAssociation.id &&
                parseFloat(c.amount) > 0
            );

            // إذا كان هناك تحصيل، فهو مؤهل للعرض
            const hasCollection = memberCollections.length > 0;

            // تحديث الحالة بناءً على التاريخ إذا وجد
            if (marriageDate) {
                const today = new Date();
                const weddingDate = new Date(marriageDate);

                if (weddingDate > today) {
                    maritalStatus = 'تم تحديد الزواج';
                } else {
                    // إذا كان متزوج سابقاً، يبقى متزوج، وإلا يصبح تزوج
                    if (member.maritalStatus !== 'متزوج') {
                        maritalStatus = 'تزوج';
                    } else {
                        maritalStatus = 'متزوج';
                    }
                }
            }

            return {
                marriageDate: marriageDate,
                maritalStatus: maritalStatus,
                hasCollection: hasCollection
            };
        }

        function resetToFactory() {
            const confirmMessage = 'هل أنت متأكد من مسح جميع البيانات؟\n\nسيتم حذف:\n- جميع الجمعيات والمعاونات\n- جميع الأعضاء\n- جميع المستخدمين\n- جميع التحصيلات\n- تاريخ النسخ الاحتياطية\n\nهذا الإجراء لا يمكن التراجع عنه!';
            
            if (!confirm(confirmMessage)) {
                return;
            }
            
            const finalConfirm = 'تأكيد أخير: هل تريد فعلاً مسح جميع البيانات وإعادة التطبيق للحالة المصنعية؟';
            
            if (!confirm(finalConfirm)) {
                return;
            }
            
            try {
                // مسح جميع البيانات من localStorage
                localStorage.removeItem('associations');
                localStorage.removeItem('members');
                localStorage.removeItem('users');
                localStorage.removeItem('associationCollections');
                localStorage.removeItem('terms');
                localStorage.removeItem('backupHistory');
                localStorage.removeItem('currentUser');
                localStorage.removeItem('currentAssociation');
                
                // إعادة تعيين المتغيرات العامة
                associations = [];
                members = [];
                users = [];
                collections = [];
                terms = getDefaultTerms();
                currentUser = null;
                currentAssociation = null;
                
                // تحديث الإحصائيات لإظهار التطبيق فارغاً
                updateStats();
                
                // عرض شاشة تسجيل الدخول
                if (typeof window.showPortalScreen === 'function') {
                    window.showPortalScreen();
                } else {
                    showLoginScreen();
                }
                
                showAlert('تم مسح جميع البيانات بنجاح! تم إعادة التطبيق للحالة المصنعية.', 'success');
                
            } catch (error) {
                console.error('خطأ في مسح البيانات:', error);
                showAlert('حدث خطأ أثناء مسح البيانات!', 'error');
            }
        }

        function processDirectBulkData() {
            const data = document.getElementById('directBulkData').value.trim();
            
            if (!data) {
                showAlert('يرجى إدخال بيانات الأعضاء', 'error');
                return;
            }
            
            const lines = data.split('\n').filter(line => line.trim());
            const processedMembers = [];
            
            lines.forEach((line, index) => {
                const trimmedLine = line.trim();
                if (!trimmedLine) return;
                
                let name = '', phone = '', status = 'أعزب', city = '';
                
                // محاولة تحليل البيانات بطرق مختلفة
                if (trimmedLine.includes(',')) {
                    const parts = trimmedLine.split(',').map(p => p.trim());
                    name = parts[0] || '';
                    phone = parts[1] || '';
                    status = parts[2] || 'أعزب';
                    city = parts[3] || '';
                } else if (trimmedLine.includes('\t')) {
                    const parts = trimmedLine.split('\t').map(p => p.trim());
                    name = parts[0] || '';
                    phone = parts[1] || '';
                    status = parts[2] || 'أعزب';
                    city = parts[3] || '';
                } else if (trimmedLine.includes('|')) {
                    const parts = trimmedLine.split('|').map(p => p.trim());
                    name = parts[0] || '';
                    phone = parts[1] || '';
                    status = parts[2] || 'أعزب';
                    city = parts[3] || '';
                } else {
                    // إذا لم توجد فواصل، اعتبر السطر كاملاً كاسم
                    name = trimmedLine;
                }
                
                if (name) {
                    processedMembers.push({
                        id: (Date.now() + index).toString(),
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
                    });
                }
            });
            
            if (processedMembers.length === 0) {
                showAlert('لم يتم العثور على بيانات صالحة للمعالجة', 'error');
                return;
            }
            
            // عرض المعاينة
            displayDirectBulkPreview(processedMembers);
        }

        function renderMaounaStats(cooperationsList) {
            const statsGrid = document.getElementById('maounaStatsGrid');
            if (!statsGrid) return;

            let activeCount = 0;
            let totalAmount = 0;
            let totalMembers = 0;

            cooperationsList.forEach(c => {
                if (currentAssociation && currentAssociation.id === c.id) activeCount++;
                const cMembers = members.filter(m => m.associationId === c.id);
                totalMembers += cMembers.length;
                totalAmount += cMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
            });

            statsGrid.innerHTML = `
                <div class="maouna-stat-card">
                    <div class="maouna-stat-info">
                        <span class="maouna-stat-title">المعونات النشطة</span>
                        <span class="maouna-stat-value">${activeCount}</span>
                    </div>
                    <div class="maouna-stat-icon icon-light-teal"><i class="fas fa-hand-holding-heart"></i></div>
                </div>
                <div class="maouna-stat-card">
                    <div class="maouna-stat-info">
                        <span class="maouna-stat-title">إجمالي المبالغ</span>
                        <span class="maouna-stat-value">${totalAmount.toLocaleString()}</span>
                    </div>
                    <div class="maouna-stat-icon icon-light-orange"><i class="fas fa-wallet"></i></div>
                </div>
                <div class="maouna-stat-card">
                    <div class="maouna-stat-info">
                        <span class="maouna-stat-title">عدد الأعضاء</span>
                        <span class="maouna-stat-value">${totalMembers}</span>
                    </div>
                    <div class="maouna-stat-icon icon-light-green"><i class="fas fa-users"></i></div>
                </div>
                <div class="maouna-stat-card">
                    <div class="maouna-stat-info">
                        <span class="maouna-stat-title">إجمالي المعونات</span>
                        <span class="maouna-stat-value">${cooperationsList.length}</span>
                    </div>
                    <div class="maouna-stat-icon icon-light-teal"><i class="fas fa-file-invoice"></i></div>
                </div>
            `;
        }

        function normalizeSearchText(text) {
            if (!text) return '';
            return text.toString().toLowerCase()
                .replace(/[أإآا]/g, 'ا')
                .replace(/ة/g, 'ه')
                .replace(/[يى]/g, 'ي')
                .replace(/[ؤئ]/g, 'ء')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function filterCooperations() {
            displayCooperations();
        }

        function displayCooperations() {
            const container = document.getElementById('cooperationsList');
            if (!container) return;

            let cooperationsList = associations.filter(a => a.type === 'cooperation');
            
            // تحديث الإحصائيات قبل الفلترة لتعكس الإجمالي دائماً
            renderMaounaStats(cooperationsList);

            // تطبيق الفلترة
            const searchInput = document.getElementById('maounaSearchInput');
            const statusFilter = document.getElementById('maounaStatusFilter');
            const sortFilter = document.getElementById('maounaSortFilter');

            const searchText = searchInput ? normalizeSearchText(searchInput.value) : '';
            const statusVal = statusFilter ? statusFilter.value : 'all';
            const sortVal = sortFilter ? sortFilter.value : 'newest';

            if (searchText) {
                cooperationsList = cooperationsList.filter(c => {
                    const cName = normalizeSearchText(c.name);
                    const cPres = normalizeSearchText(c.president);
                    const cSec = normalizeSearchText(c.secretary);
                    const cTreas = normalizeSearchText(c.treasurer);
                    return cName.includes(searchText) || cPres.includes(searchText) || cSec.includes(searchText) || cTreas.includes(searchText);
                });
            }

            if (statusVal === 'active' && currentAssociation) {
                cooperationsList = cooperationsList.filter(c => c.id === currentAssociation.id);
            }

            // تطبيق الترتيب
            cooperationsList.sort((a, b) => {
                const timeA = (a.date ? new Date(a.date).getTime() : NaN) || (a.createdAt ? new Date(a.createdAt).getTime() : NaN) || parseInt(a.id) || 0;
                const timeB = (b.date ? new Date(b.date).getTime() : NaN) || (b.createdAt ? new Date(b.createdAt).getTime() : NaN) || parseInt(b.id) || 0;
                return sortVal === 'newest' ? timeB - timeA : timeA - timeB;
            });

            if (cooperationsList.length === 0) {
                container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;"><i class="fas fa-search fa-3x" style="margin-bottom:15px;opacity:0.2;"></i><p>لا توجد معونات مطابقة للبحث</p></div>';
                return;
            }

            let html = '';
            
            const pureMaounatList = cooperationsList.filter(c => !c.name || !c.name.includes('مساعدة'));
            const pureAidsList = cooperationsList.filter(c => c.name && c.name.includes('مساعدة'));

            const renderCardHtml = (cooperation) => {
                const isActive = currentAssociation && currentAssociation.id === cooperation.id;
                const memberCount = members.filter(m => m.associationId === cooperation.id).length;
                const totalAmount = members.filter(m => m.associationId === cooperation.id)
                    .reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);
                    
                // استخراج الكلمة الأولى من العنوان لوضعها في الشارة
                const titleWords = (cooperation.name || '').trim().split(/\s+/);
                const badgeText = titleWords.length > 0 ? titleWords[0] : 'معونة';

                return `
                    <div class="maouna-card" style="${isActive ? 'border-color: var(--primary); box-shadow: 0 4px 15px rgba(11,53,53,0.1);' : ''}">
                        <div class="maouna-card-header" style="padding-bottom: 10px; border-bottom: 1px solid #eee; margin-bottom: 10px; gap: 8px;">
                            <div style="flex-grow: 1; min-width: 0;">
                                <h4 class="maouna-card-title" style="margin-bottom: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px;" title="${cooperation.name}">${cooperation.name}</h4>
                            </div>
                            ${isActive ? '<span class="maouna-badge" style="background:var(--success); flex-shrink: 0;">نشطة</span>' : `<span class="maouna-badge" style="flex-shrink: 0;">${badgeText}</span>`}
                        </div>
                        
                        <div class="maouna-info-list" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
                            <div class="maouna-info-item" style="margin:0;">
                                <i class="fas fa-users" style="color:var(--primary)"></i>
                                <span><strong>الأعضاء:</strong> ${memberCount}</span>
                            </div>
                            <div class="maouna-info-item" style="margin:0;">
                                <i class="fas fa-wallet" style="color:var(--success)"></i>
                                <span><strong>المبلغ:</strong> ${totalAmount.toLocaleString()}</span>
                            </div>
                        </div>

                        <div class="maouna-actions" style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px;">
                            ${!isActive ? `<button class="maouna-btn btn-m-activate" onclick="selectAssociation('${cooperation.id}'); showSection('members');" style="padding: 6px; font-size: 11px;" title="تنشيط ودخول">
                                <i class="fas fa-sign-in-alt"></i> دخول
                            </button>` : `<button class="maouna-btn btn-m-activate" style="background:var(--success); padding: 6px; font-size: 11px;" onclick="showSection('members');" title="دخول للأعضاء">
                                <i class="fas fa-sign-in-alt"></i> دخول
                            </button>`}
                            
                            <button class="maouna-btn btn-m-details" style="background:#f8f9fa; color:#2c3e50; border:1px solid #ddd; padding: 6px; font-size: 11px;" onclick="showCooperationInfoModal('${cooperation.id}')" title="بيانات المعونة">
                                <i class="fas fa-info-circle"></i> تفاصيل
                            </button>
                            <button class="maouna-btn btn-m-outline" style="padding: 6px; font-size: 11px;" onclick="showAddAssociationModal('cooperation', '${cooperation.id}')" title="تعديل">
                                <i class="fas fa-edit"></i> تعديل
                            </button>
                            <button class="maouna-btn btn-m-danger" style="padding: 6px; font-size: 11px;" onclick="deleteAssociation('${cooperation.id}')" title="حذف">
                                <i class="fas fa-trash"></i> حذف
                            </button>
                        </div>
                    </div>
                `;
            };

            if (pureMaounatList.length > 0) {
                html += `
                    <div style="grid-column: 1 / -1; margin-top: 10px; margin-bottom: 5px;">
                        <h3 style="color: #27ae60; font-size: 1.2rem; border-bottom: 2px solid #27ae60; padding-bottom: 5px; display: inline-block;"><i class="fas fa-handshake"></i> قسم المعاونات</h3>
                    </div>
                `;
                html += pureMaounatList.map(renderCardHtml).join('');
            }

            if (pureAidsList.length > 0) {
                html += `
                    <div style="grid-column: 1 / -1; margin-top: 20px; margin-bottom: 5px;">
                        <h3 style="color: #f39c12; font-size: 1.2rem; border-bottom: 2px solid #f39c12; padding-bottom: 5px; display: inline-block;"><i class="fas fa-hands-helping"></i> قسم المساعدات</h3>
                    </div>
                `;
                html += pureAidsList.map(renderCardHtml).join('');
            }

            container.innerHTML = html;
            
            // تطبيق خيار العرض
            applyMaounaView();
        }

        let isMaounaListView = localStorage.getItem('maounaListView') === 'true';

        window.toggleMaounaView = function() {
            isMaounaListView = !isMaounaListView;
            localStorage.setItem('maounaListView', isMaounaListView);
            applyMaounaView();
        }

        function applyMaounaView() {
            const grid = document.getElementById('cooperationsList');
            const btn = document.getElementById('maounaViewToggleBtn');
            if(isMaounaListView) {
                grid.classList.add('maouna-list-view');
                if(btn) btn.innerHTML = '<i class="fas fa-th-large"></i>';
            } else {
                grid.classList.remove('maouna-list-view');
                if(btn) btn.innerHTML = '<i class="fas fa-list"></i>';
            }
        }

        window.showCooperationInfoModal = function(id) {
            const cooperation = associations.find(a => a.id === id);
            if (!cooperation) return;
            
            const memberCount = members.filter(m => m.associationId === cooperation.id).length;
            const totalAmount = members.filter(m => m.associationId === cooperation.id)
                .reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

            document.getElementById('coopInfoName').textContent = cooperation.name;
            document.getElementById('coopInfoDesc').textContent = cooperation.description || 'لا يوجد وصف';
            document.getElementById('coopInfoDate').textContent = cooperation.date || 'غير محدد';
            document.getElementById('coopInfoPresident').textContent = cooperation.president || 'غير محدد';
            document.getElementById('coopInfoSecretary').textContent = cooperation.secretary || 'غير محدد';
            document.getElementById('coopInfoMembers').textContent = memberCount;
            document.getElementById('coopInfoAmount').textContent = totalAmount.toLocaleString() + ' ريال';

            document.getElementById('cooperationInfoModal').style.display = 'block';
        }

        function displayDirectBulkPreview(processedMembers) {
            const previewDiv = document.getElementById('directBulkPreview');
            const tableDiv = document.getElementById('directBulkPreviewTable');
            
            let tableHTML = `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>الهاتف</th>
                            <th>الحالة الاجتماعية</th>
                            <th>المدينة</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            
            processedMembers.forEach(member => {
                tableHTML += `
                    <tr>
                        <td>${member.name}</td>
                        <td>${member.phone || '-'}</td>
                        <td>${member.status}</td>
                        <td>${member.city || '-'}</td>
                    </tr>
                `;
            });
            
            tableHTML += '</tbody></table>';
            tableDiv.innerHTML = tableHTML;
            
            // حفظ البيانات المعالجة مؤقتاً
            window.tempBulkMembers = processedMembers;
            
            previewDiv.style.display = 'block';
        }

        function saveDirectBulkMembers() {
            if (!window.tempBulkMembers || window.tempBulkMembers.length === 0) {
                showAlert('لا توجد بيانات للحفظ', 'error');
                return;
            }
            
            const membersCount = window.tempBulkMembers.length;
            
            // إضافة جميع الأعضاء
            members.push(...window.tempBulkMembers);
            saveMembers();
            
            // إغلاق النافذة وتنظيف البيانات
            closeModal('directBulkRegistrationModal');
            document.getElementById('directBulkData').value = '';
            document.getElementById('directBulkPreview').style.display = 'none';
            window.tempBulkMembers = null;
            
            displayMembers();
            showAlert(`تم إضافة ${membersCount} عضو بنجاح!`, 'success');
        }

        function showMemberAgreement(memberId) {
            // تحميل محتوى الاتفاقية
            const agreementContent = document.getElementById('agreementContent');
            agreementContent.innerHTML = getDefaultTerms();
            
            // إعادة تعيين حالة مربع الموافقة
            const checkbox = document.getElementById('agreementCheckbox');
            const confirmBtn = document.getElementById('confirmAgreementBtn');
            
            checkbox.checked = false;
            confirmBtn.disabled = true;
            
            // حفظ معرف العضو مؤقتاً
            window.currentAgreementMemberId = memberId;
            
            // إظهار النافذة
            showModal('memberAgreementModal');
        }

        function confirmAgreement() {
            const memberId = window.currentAgreementMemberId;
            if (!memberId) {
                showAlert('خطأ في تحديد العضو', 'error');
                return;
            }
            
            // حفظ حالة الموافقة في localStorage
            const agreementKey = `memberAgreement_${memberId}`;
            localStorage.setItem(agreementKey, 'agreed');
            
            // إغلاق نافذة الاتفاقية
            closeModal('memberAgreementModal');
            
            // إظهار رسالة نجاح
            showAlert('تم قبول الاتفاقية بنجاح! مرحباً بك في حسابك الشخصي', 'success');
            
            // تنظيف المتغير المؤقت
            window.currentAgreementMemberId = null;
            
            // إكمال عملية تسجيل الدخول
            completeLogin();
        }

        function completeLogin() {
            if (typeof window.showAppScreen === 'function') {
                window.showAppScreen();
            } else {
                const portalScreen = document.getElementById('portalScreen');
                if (portalScreen) portalScreen.style.display = 'none';
                document.getElementById('loginScreen').style.display = 'none';
                document.getElementById('mainApp').style.display = 'block';
            }
            document.getElementById('userWelcome').innerHTML = `<i class="fas fa-user"></i> مرحباً ${currentUser.name}`;

            // إنشاء القائمة حسب الصلاحيات
            buildNavigationMenu();

            // حفظ حالة المستخدم والجمعية
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            if (currentAssociation) {
                localStorage.setItem('currentAssociation', JSON.stringify(currentAssociation));
            }

            // عرض القسم المناسب حسب نوع المستخدم (فقط إذا لم يكن هناك قسم محفوظ)
            const savedSection = localStorage.getItem('currentSection');
            if (!savedSection) {
                if (currentUser.role === 'member') {
                    showSection('myProfile');
                } else {
                    showSection('home');
                }
            }
            
            console.log('تم تسجيل الدخول بنجاح للمستخدم:', currentUser.name);
        }

        function hasAgreedToTerms(memberId) {
            const agreementKey = `memberAgreement_${memberId}`;
            return localStorage.getItem(agreementKey) === 'agreed';
        }

        function printIdsList() {
            const associationMembers = filterMembersByAssociation();
            if (associationMembers.length === 0) {
                showAlert('لا توجد أعضاء لطباعة كشف الأرقام', 'error');
                return;
            }

            const associationName = currentAssociation ? currentAssociation.name : 'جميع الأعضاء';
            const currentDate = new Date().toLocaleDateString('ar-SA');

            let tableHTML = `
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <thead>
                        <tr style="background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%); color: white;">
                            <th style="border: 1px solid #bdc3c7; padding: 10px; text-align: center;">م</th>
                            <th style="border: 1px solid #bdc3c7; padding: 10px;">الاسم</th>
                            <th style="border: 1px solid #bdc3c7; padding: 10px; text-align: center;">رقم الهاتف</th>
                            <th style="border: 1px solid #bdc3c7; padding: 10px; text-align: center;">رقم السجل المدني</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            associationMembers.forEach((member, index) => {
                tableHTML += `
                    <tr style="${index % 2 === 0 ? 'background-color: #f8f9fa;' : ''}">
                        <td style="border: 1px solid #bdc3c7; padding: 8px; text-align: center;">${index + 1}</td>
                        <td style="border: 1px solid #bdc3c7; padding: 8px;">${member.name}</td>
                        <td style="border: 1px solid #bdc3c7; padding: 8px; text-align: center;">${member.phone || '-'}</td>
                        <td style="border: 1px solid #bdc3c7; padding: 8px; text-align: center;">${member.nationalId || '-'}</td>
                    </tr>
                `;
            });

            tableHTML += '</tbody></table>';

            const printWindow = window.open('', '_blank');
            printWindow.document.write(`
                <!DOCTYPE html>
                <html dir="rtl" lang="ar">
                <head>
                    <meta charset="UTF-8">
                    <title>كشف أرقام الأعضاء - ${associationName}</title>
                    <style>
                        @page {
                            margin: 12mm;
                            size: A4;
                        }

                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            direction: rtl;
                            margin: 0;
                            padding: 10px;
                            line-height: 1.3;
                            color: #333;
                            font-size: 11px;
                        }

                        .report-header {
                            border: 2px solid #2c3e50;
                            border-radius: 8px;
                            padding: 10px;
                            margin-bottom: 15px;
                            background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                            text-align: center;
                        }

                        .report-title {
                            font-size: 18px;
                            font-weight: bold;
                            color: #2c3e50;
                            margin: 0 0 5px 0;
                        }

                        .association-name {
                            font-size: 14px;
                            color: #34495e;
                            margin: 0 0 5px 0;
                            font-weight: 600;
                        }

                        .report-date {
                            font-size: 11px;
                            color: #7f8c8d;
                            margin: 0;
                        }

                        table {
                            width: 100%;
                            border-collapse: collapse;
                            margin: 8px 0;
                            font-size: 10px;
                            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                        }

                        th, td {
                            border: 1px solid #bdc3c7;
                            padding: 4px 6px;
                            text-align: right;
                            vertical-align: middle;
                        }

                        th {
                            background: linear-gradient(135deg, #34495e 0%, #2c3e50 100%);
                            color: white;
                            font-weight: bold;
                            text-align: center;
                            font-size: 9px;
                        }

                        tr:nth-child(even) {
                            background-color: #f8f9fa;
                        }

                        .content {
                            padding-bottom: 20px;
                        }

                        .report-footer {
                            border-top: 2px solid #dee2e6;
                            padding: 10px 12px;
                            background: #f8f9fa;
                            text-align: center;
                            font-size: 10px;
                            font-weight: bold;
                            color: #2c3e50;
                            line-height: 1.3;
                            page-break-inside: avoid;
                            font-family: 'Arial', 'Tahoma', sans-serif;
                            margin-top: 20px;
                        }

                        .app-title {
                            color: #2c3e50;
                            font-size: 12px;
                            margin-bottom: 5px;
                        }

                        .designer-info {
                            color: #34495e;
                            margin-bottom: 3px;
                        }

                        .phone-number {
                            color: #e74c3c;
                            font-weight: bold;
                        }

                        .dedication {
                            color: #8e44ad;
                            font-style: italic;
                            margin-top: 5px;
                        }

                        @media print {
                            body {
                                margin: 0;
                                padding: 15px;
                                font-size: 11px;
                            }

                            .report-header {
                                border: 2px solid #000;
                                background: #f5f5f5 !important;
                            }

                            .report-footer {
                                border: 1px solid #000;
                                background: #f9f9f9 !important;
                            }

                            th {
                                background: #e0e0e0 !important;
                                color: #000 !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="content">
                        <div class="report-header">
                            <div class="report-title">كشف أرقام الأعضاء</div>
                            <div class="association-name">${associationName}</div>
                            <div class="report-date">تاريخ الكشف: ${currentDate}</div>
                            <div style="font-size: 10px; color: #2c3e50; margin: 5px 0 0 0; font-weight: 600; border-top: 1px solid #bdc3c7; padding-top: 5px;">إجمالي الأعضاء: ${associationMembers.length}</div>
                        </div>

                        ${tableHTML}

                        <div class="report-footer">
                            <span style="color: #2c3e50;">تطبيق معاونة وجمعية الزواج النسخة الاولى</span>
                            <span style="margin: 0 10px; color: #6c757d;">|</span>
                            <span style="color: #495057;">اعداد وتصميم: الأستاذ / ناصر مسعود آل مستنير</span>
                            <span style="margin: 0 10px; color: #6c757d;">|</span>
                            <span style="color: #e74c3c;">📱 0505723776 | ✉️ yam287@gmail.com</span>
                        </div>
                    </div>
                </body>
                </html>
            `);

            printWindow.document.close();
            printWindow.print();
        }
