// Members Module

        function displayMembers() {
            const container = document.getElementById('membersTable');
            const allMembers = filterMembersByAssociation();

            // تحديث الفلاتر والأزرار حسب نوع الجمعية
            updateMemberFilters();
            updateMemberListActions();

            // فلترة الأعضاء
            const filteredMembers = allMembers.filter(member => {
                if (currentFilter === 'all') return true;

                if (currentAssociation && currentAssociation.type === 'cooperation') {
                    // فلاتر المعاونات
                    if (currentFilter === 'ساهم') {
                        return member.amount && parseFloat(member.amount) > 0;
                    } else if (currentFilter === 'لم يساهم') {
                        return !member.amount || parseFloat(member.amount) === 0;
                    }
                } else {
                    // فلاتر الجمعيات
                    if (currentFilter === 'استلم' || currentFilter === 'لم يستلم') {
                        return member.paymentStatus === currentFilter;
                    }
                    return member.maritalStatus === currentFilter;
                }
                return true;
            });

            if (filteredMembers.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #7f8c8d;">لا توجد أعضاء مطابقة للفلتر المحدد</p>';
                return;
            }

            // إعادة ترقيم الترتيب إذا لم يكن موجوداً
            filteredMembers.forEach((member, index) => {
                if (member.order === undefined || member.order === null) {
                    member.order = index;
                }
            });

            // ترتيب الأعضاء حسب التاريخ مع إعطاء الأولوية للمتزوجين
            filteredMembers.sort((a, b) => {
                // المتزوجون أولاً (الأقدم)
                if (a.maritalStatus === 'متزوج' && b.maritalStatus !== 'متزوج') {
                    return -1;
                }
                if (b.maritalStatus === 'متزوج' && a.maritalStatus !== 'متزوج') {
                    return 1;
                }
                
                // ترتيب حسب التاريخ من الأقدم للأحدث
                const dateA = new Date(a.joinDate || a.createdAt || '1900-01-01');
                const dateB = new Date(b.joinDate || b.createdAt || '1900-01-01');
                const dateComparison = dateA - dateB;
                
                // إذا كانت التواريخ متساوية، ترتيب حسب الترتيب المحفوظ
                if (dateComparison === 0) {
                    return (a.order || 0) - (b.order || 0);
                }
                
                return dateComparison;
            });

            let html = '';

            // تحديث العنوان
            if (currentAssociation) {
                const titleEl = document.getElementById('membersTitleContainer');
                if (titleEl) {
                    titleEl.innerHTML = `
                        | <span style="color: #11998e; font-size: 20px; margin-right: 5px;">${currentAssociation.name}</span>
                    `;
                }
            }

            // جدول مختلف للمعاونات
            if (currentAssociation && currentAssociation.type === 'cooperation') {
                // إحصائيات المعاونة
                const realMembers = allMembers.filter(m => m.type !== 'clan' && m.type !== 'family');
                const totalMembers = realMembers.length;
                const contributors = realMembers.filter(m => m.amount && parseFloat(m.amount) > 0).length;
                const nonContributors = totalMembers - contributors;
                const totalAmount = realMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

                // إحصائيات المسؤولين
                const receiverStats = {};
                const bankStats = {};

                allMembers.forEach(member => {
                    if (member.amount && parseFloat(member.amount) > 0) {
                        // إحصائيات المستلمين
                        const receiver = member.receiver || 'غير محدد';
                        receiverStats[receiver] = (receiverStats[receiver] || 0) + parseFloat(member.amount);

                        // إحصائيات البنوك
                        if (member.transferType !== 'نقداً' && member.bank) {
                            bankStats[member.bank] = (bankStats[member.bank] || 0) + parseFloat(member.amount);
                        }
                    }
                });

                html = `
                    <!-- إحصائيات المعاونة -->
                    <div class="members-stats-grid">
                        <div class="m-stat-card">
                            <div class="m-stat-icon"><i class="fas fa-users"></i></div>
                            <div class="m-stat-number">${totalMembers}</div>
                            <div class="m-stat-label">إجمالي الأعضاء</div>
                        </div>
                        <div class="m-stat-card">
                            <div class="m-stat-icon"><i class="fas fa-wallet"></i></div>
                            <div class="m-stat-number">${totalAmount.toLocaleString()}</div>
                            <div class="m-stat-label">المبلغ الإجمالي (ريال)</div>
                        </div>
                `;

                // إحصائيات المسؤولين
                Object.keys(receiverStats).forEach(receiver => {
                    if (receiver !== 'غير محدد') {
                        let icon = 'fa-user';
                        if (receiver.includes('عريس')) icon = 'fa-ring';
                        if (receiver.includes('جمعية')) icon = 'fa-users';
                        html += `
                            <div class="m-stat-card">
                                <div class="m-stat-icon"><i class="fas ${icon}"></i></div>
                                <div class="m-stat-number">${receiverStats[receiver].toLocaleString()}</div>
                                <div class="m-stat-label">${receiver}</div>
                            </div>
                        `;
                    }
                });

                // إحصائيات البنوك
                Object.keys(bankStats).forEach(bank => {
                    let icon = 'fa-university';
                    if (bank === 'أخرى' || bank === 'اخرى') icon = 'fa-ellipsis-h';
                    html += `
                        <div class="m-stat-card">
                            <div class="m-stat-icon"><i class="fas ${icon}"></i></div>
                            <div class="m-stat-number">${bankStats[bank].toLocaleString()}</div>
                            <div class="m-stat-label">${bank}</div>
                        </div>
                    `;
                });

                html += `</div>`;

                html += `
                    <div class="table-responsive">
                    <table class="table" style="border-collapse: collapse; width: 100%; margin-top: 5px; background: white; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.02); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                        <thead>
                            <tr style="background: #f8fafc; color: #2c3e50; height: 28px; border-bottom: 1px solid #eef2f5;">
                                <th style="width: 3%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">م</th>
                                <th style="width: 32%; padding: 8px; text-align: right; font-size: 12px; font-weight: 700; vertical-align: middle;">اسم العضو</th>
                                <th style="width: 10%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">
                                    <div style="margin-bottom: 4px;">المبلغ</div>
                                    <input type="number" id="bulkAmount" placeholder="تعميم"
                                           class="m-input-box"
                                           onchange="applyBulkAmount()"
                                           onkeypress="if(event.key==='Enter') applyBulkAmount()">
                                </th>
                                <th style="width: 14%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">
                                    <div style="margin-bottom: 4px;">التحويل</div>
                                    <select id="bulkTransferType" class="m-input-box"
                                            onchange="if(this.value) applyBulkData()">
                                        <option value="">اختر</option>
                                        <option value="نقداً">نقداً</option>
                                        <option value="تحويل بنكي">تحويل بنكي</option>
                                    </select>
                                </th>
                                <th style="width: 14%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">
                                    <div style="margin-bottom: 4px;">البنك</div>
                                    <select id="bulkBank" class="m-input-box"
                                            onchange="if(this.value) applyBulkData()">
                                        <option value="">اختر</option>
                                        ${getBankOptions('')}
                                    </select>
                                </th>
                                <th style="width: 14%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">
                                    <div style="margin-bottom: 4px;">المستلم</div>
                                    <select id="bulkReceiver" class="m-input-box"
                                            onchange="if(this.value) applyBulkData()">
                                        <option value="">اختر</option>
                                        ${getReceiverOptions('')}
                                    </select>
                                </th>
                                <th style="width: 13%; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; vertical-align: middle;">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody id="cooperationMembersBody">
                `;

                // ترتيب الأعضاء حسب الـ order للسحب والإفلات
                const sortedCooperationMembers = [...filteredMembers].sort((a, b) => (a.order || 0) - (b.order || 0));

                // حساب المجاميع
                const groupSums = {};
                let currentClan = null;
                let currentFamily = null;
                
                sortedCooperationMembers.forEach(m => {
                    if (m.type === 'clan') {
                        currentClan = m.id;
                        currentFamily = null;
                        groupSums[m.id] = 0;
                    } else if (m.type === 'family') {
                        currentFamily = m.id;
                        groupSums[m.id] = 0;
                    } else {
                        const amt = parseFloat(m.amount) || 0;
                        if (currentClan) groupSums[currentClan] += amt;
                        if (currentFamily) groupSums[currentFamily] += amt;
                    }
                });

                let memberIndex = 1;
                currentClan = null;
                currentFamily = null;

                sortedCooperationMembers.forEach((member, index) => {
                    if (member.type === 'clan') {
                        currentClan = member.id;
                        currentFamily = null;
                        const sum = groupSums[member.id] || 0;
                        html += `
                            <tr id="member-row-${member.id}" class="m-group-row" draggable="true" ondragstart="handleDragStart(event, '${member.id}')" ondragover="handleDragOver(event)" ondrop="handleDrop(event, '${member.id}')" onclick="toggleGroup('${member.id}')">
                                <td colspan="2"><i class="fas fa-grip-lines m-drag-handle"></i> <i class="fas fa-chevron-down" id="icon-${member.id}"></i> <span style="font-size: 13px; font-weight: 800; color: #000;">${member.name}</span></td>
                                <td style="text-align: center;">${sum > 0 ? sum : ''}</td>
                                <td colspan="3"></td>
                                <td style="text-align: center;">
                                    <div style="display: flex; justify-content: center;">
                                        <button class="m-action-btn m-btn-delete" onclick="event.stopPropagation(); deleteMember('${member.id}')" title="حذف الفخذ"><i class="fas fa-trash"></i></button>
                                        <button class="m-action-btn m-btn-success" onclick="event.stopPropagation(); showEditMemberModal('${member.id}')" title="تعديل الفخذ"><i class="fas fa-edit"></i></button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    } else if (member.type === 'family') {
                        currentFamily = member.id;
                        const sum = groupSums[member.id] || 0;
                        html += `
                            <tr id="member-row-${member.id}" class="m-group-row child-of-${currentClan}" draggable="true" ondragstart="handleDragStart(event, '${member.id}')" ondragover="handleDragOver(event)" ondrop="handleDrop(event, '${member.id}')" onclick="toggleGroup('${member.id}')" style="background: linear-gradient(to left, #ffffff, #f3f4f6);">
                                <td colspan="2" style="padding-right: 30px;"><i class="fas fa-grip-lines m-drag-handle"></i> <i class="fas fa-chevron-down" id="icon-${member.id}"></i> <span style="font-size: 13px; font-weight: 800; color: #000;">${member.name}</span></td>
                                <td style="text-align: center;">${sum > 0 ? sum : ''}</td>
                                <td colspan="3"></td>
                                <td style="text-align: center;">
                                    <div style="display: flex; justify-content: center;">
                                        <button class="m-action-btn m-btn-delete" onclick="event.stopPropagation(); deleteMember('${member.id}')" title="حذف العائلة"><i class="fas fa-trash"></i></button>
                                        <button class="m-action-btn m-btn-success" onclick="event.stopPropagation(); showEditMemberModal('${member.id}')" title="تعديل العائلة"><i class="fas fa-edit"></i></button>
                                    </div>
                                </td>
                            </tr>
                        `;
                    } else {
                        const transferTypes = ['نقداً', 'تحويل بنكي', 'شيك', 'تحويل إلكتروني', 'واصل', 'أخرى'];
                        const hasAmount = member.amount && parseFloat(member.amount) > 0;
                        const hasGeneralNotes = member.generalNotes && member.generalNotes.trim();

                        let rowStyle = '';
                        if (hasGeneralNotes) {
                            rowStyle = 'background-color: #ffeaea;';
                        } else if (hasAmount) {
                            rowStyle = 'background-color: #e8f5e8;';
                        }

                        let parentClasses = '';
                        if (currentClan) parentClasses += ` child-of-${currentClan}`;
                        if (currentFamily) parentClasses += ` child-of-${currentFamily}`;

                        html += `
                            <tr id="member-row-${member.id}" class="m-table-row${parentClasses}" style="${rowStyle}" draggable="true" ondragstart="handleDragStart(event, '${member.id}')" ondragover="handleDragOver(event)" ondrop="handleDrop(event, '${member.id}')">
                                <td style="text-align: center;">
                                    <i class="fas fa-grip-lines m-drag-handle" style="font-size:10px; margin-left:2px;"></i>
                                    <strong>${memberIndex++}</strong>
                                </td>
                                <td>
                                    <div><strong style="font-size: 13px; color: #000; font-weight: 800;">${member.name}</strong></div>
                                    ${hasGeneralNotes ? `<div style="font-size: 10px; color: #dc3545; margin-top: 2px;"><i class="fas fa-sticky-note"></i> ${member.generalNotes}</div>` : ''}
                                </td>
                                <td style="text-align: center;">
                                    <input type="number"
                                           value="${member.amount || ''}"
                                           min="0" step="0.01" placeholder="0"
                                           class="m-input-box"
                                           onchange="updateMemberAmount('${member.id}', this.value)">
                                </td>
                                <td style="text-align: center;">
                                    <select onchange="updateMemberTransferType('${member.id}', this.value)" class="m-input-box">
                                        ${transferTypes.map(type =>
                                            `<option value="${type}" ${(member.transferType || 'نقداً') === type ? 'selected' : ''}>${type}</option>`
                                        ).join('')}
                                    </select>
                                </td>
                                <td style="text-align: center;">
                                    <select onchange="updateMemberBank('${member.id}', this.value)" class="m-input-box" ${(member.transferType || 'نقداً') === 'نقداً' ? 'disabled' : ''}>
                                        <option value="">اختر</option>
                                        ${getBankOptions(member.bank || '')}
                                    </select>
                                </td>
                                <td style="text-align: center;">
                                    <select onchange="updateMemberReceiver('${member.id}', this.value)" class="m-input-box">
                                        <option value="">اختر</option>
                                        ${getReceiverOptions(member.receiver || '')}
                                    </select>
                                </td>
                                <td style="text-align: center;">
                                    <div style="display: flex; justify-content: center;">
                                        ${hasPermission('delete_member') ? `
                                            <button class="m-action-btn m-btn-delete" onclick="deleteMember('${member.id}')" title="حذف العضو"><i class="fas fa-trash"></i></button>
                                        ` : ''}
                                        ${hasPermission('edit_member') || canAccessMemberData(member.id) ? `
                                            <button class="m-action-btn m-btn-success" onclick="showEditMemberModal('${member.id}')" title="تعديل العضو"><i class="fas fa-edit"></i></button>
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                        `;
                    }
                });

                html += `
                        </tbody>
                    </table>
                    </div>
                `;
            } else {
                // جدول الجمعيات العادي
                html = `
                    <div class="alert alert-info">
                        <i class="fas fa-building"></i> <strong>أعضاء الجمعية:</strong> ${currentAssociation ? currentAssociation.name : ''}
                        <small style="display: block; margin-top: 5px;">المبلغ الثابت: ${currentAssociation && currentAssociation.amount ? currentAssociation.amount.toLocaleString() : '0'} ريال لكل عضو</small>
                    </div>
                    <table class="table" style="border-collapse: collapse; width: 100%; margin-top: 20px;">
                        <thead>
                            <tr style="background: var(--brand-grad); color: white; height: 35px;">
                                <th style="width: 40px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">م</th>
                                <th style="padding: 8px 10px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">اسم العضو</th>
                                <th style="width: 100px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">رقم الجوال</th>
                                <th style="width: 90px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">رقم الحساب</th>
                                <th style="width: 80px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">اسم البنك</th>
                                <th style="width: 90px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">حالة الزواج</th>
                                <th style="width: 100px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">المتبقي على الزواج</th>
                                <th style="width: 100px; padding: 8px 6px; text-align: center; border: 1px solid #dee2e6; font-size: 0.9rem; font-weight: 600;">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                `;

                // ترتيب الأعضاء: المتزوجون أولاً، ثم المقرر زواجهم، ثم العزاب
                const sortedMembers = [...filteredMembers].sort((a, b) => {
                    // تحديث حالة الزواج تلقائياً
                    updateMaritalStatusAutomatically(a);
                    updateMaritalStatusAutomatically(b);

                    // الأعضاء الذين لديهم ملاحظات يذهبون للأسفل
                    const aHasNotes = (a.notes && a.notes.trim() !== '') || (a.generalNotes && a.generalNotes.trim() !== '');
                    const bHasNotes = (b.notes && b.notes.trim() !== '') || (b.generalNotes && b.generalNotes.trim() !== '');

                    if (aHasNotes && !bHasNotes) return 1;  // a للأسفل
                    if (!aHasNotes && bHasNotes) return -1; // b للأسفل

                    // إذا كان كلاهما لديه ملاحظات أو لا يوجد لديهما ملاحظات، رتب حسب حالة الزواج
                    const statusOrder = { 'تزوج': 1, 'متزوج': 1, 'تم تحديد الزواج': 2, 'أعزب': 3 };
                    const aOrder = statusOrder[a.maritalStatus] || 3;
                    const bOrder = statusOrder[b.maritalStatus] || 3;

                    if (aOrder !== bOrder) {
                        return aOrder - bOrder;
                    }

                    // إذا كانت نفس الحالة، رتب حسب تاريخ الزواج للمتزوجين والمقرر زواجهم
                    if (a.maritalStatus === 'متزوج' || a.maritalStatus === 'تزوج' || a.maritalStatus === 'تم تحديد الزواج') {
                        if (a.marriageDate && b.marriageDate) {
                            const today = new Date();
                            const aMarriageDate = new Date(a.marriageDate);
                            const bMarriageDate = new Date(b.marriageDate);
                            
                            // حساب المسافة من التاريخ الحالي (الأقرب أولاً)
                            const aDistance = Math.abs(aMarriageDate - today);
                            const bDistance = Math.abs(bMarriageDate - today);
                            
                            return aDistance - bDistance;
                        }
                    }

                    return 0;
                });

                sortedMembers.forEach((member, index) => {
                    // تحديث حالة الزواج تلقائياً
                    updateMaritalStatusAutomatically(member);

                    // حساب المتبقي على الزواج
                    let remainingTime = '-';
                    if (member.maritalStatus === 'تم تحديد الزواج' && member.marriageDate) {
                        const today = new Date();
                        const weddingDate = new Date(member.marriageDate);
                        const timeDiff = weddingDate.getTime() - today.getTime();
                        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

                        if (daysDiff > 0) {
                            remainingTime = `${daysDiff} يوم`;
                        } else if (daysDiff === 0) {
                            remainingTime = 'اليوم';
                        } else {
                            remainingTime = 'انتهى';
                        }
                    }

                    // تحديد لون الصف حسب حالة الزواج والملاحظات
                    const hasNotes = (member.notes && member.notes.trim() !== '') || (member.generalNotes && member.generalNotes.trim() !== '');
                    let rowClass = '';
                    let rowStyle = '';

                    if (hasNotes) {
                        rowStyle = 'background-color: #ffeaea;'; // أحمر خفيف للملاحظات
                    } else if (member.maritalStatus === 'متزوج' || member.maritalStatus === 'تزوج') {
                        rowClass = 'married-row';
                    } else if (member.maritalStatus === 'تم تحديد الزواج') {
                        rowClass = 'scheduled-row';
                    } else {
                        rowClass = 'single-row';
                    }

                    html += `
                        <tr class="${rowClass}" style="${rowStyle}">
                            <td style="text-align: center;"><strong>${index + 1}</strong></td>
                            <td>
                                <div><strong>${member.name}</strong></div>
                                ${hasNotes ? `<small style="color: #dc3545; font-size: 0.8rem;"><i class="fas fa-sticky-note"></i> ${member.generalNotes || member.notes || ''}</small>` : ''}
                            </td>
                            <td style="text-align: center;">${member.phone || '-'}</td>
                            <td style="text-align: center;">${member.accountNumber || '-'}</td>
                            <td style="text-align: center;">${member.bankName || '-'}</td>
                            <td style="text-align: center;">${member.maritalStatus || 'أعزب'}</td>
                            <td style="text-align: center;">${remainingTime}</td>
                            <td style="text-align: center;">
                                <button class="btn btn-primary action-btn" onclick="showMemberDetails('${member.id}')" title="تفاصيل العضو">
                                    <i class="fas fa-eye"></i>
                                </button>
                                ${hasPermission('delete_member') ? `
                                    <button class="btn btn-danger action-btn" onclick="deleteMember('${member.id}')" title="حذف العضو">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                ` : ''}
                            </td>
                        </tr>
                    `;
                });

                html += '</tbody></table></div>';
            }

            container.innerHTML = html;

            // إعداد البحث بعد عرض الجدول
            setupMemberSearch();

            // تحديث الإحصائيات
            updateStats();
            
            // تحديث قوائم المستلمين لضمان ظهور الأسهم
            updateReceiverDropdowns();
        }

        function filterMembersByAssociation() {
            return members
                .filter(m => m.associationId === currentAssociation.id)
                .sort((a, b) => (a.order || 0) - (b.order || 0));
        }

        function updateMaritalStatusAutomatically(member) {
            if (!member.marriageDate) {
                if (member.maritalStatus !== 'أعزب' && member.maritalStatus !== 'متزوج') {
                    member.maritalStatus = 'أعزب';
                }
                return;
            }

            const today = new Date();
            const weddingDate = new Date(member.marriageDate);
            const timeDiff = weddingDate.getTime() - today.getTime();
            const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

            if (daysDiff < 0) {
                // تاريخ الزواج مضى، يصبح تزوج (إلا إذا كان متزوج سابقاً)
                if (member.maritalStatus !== 'تزوج' && member.maritalStatus !== 'متزوج') {
                    member.maritalStatus = 'تزوج';
                    saveMembers(); // حفظ التغيير
                    updateStats(); // تحديث الإحصائيات
                }
            } else {
                // تاريخ الزواج لم يحن بعد، يصبح تم تحديد الزواج (إلا إذا كان متزوج سابقاً)
                if (member.maritalStatus !== 'تم تحديد الزواج' && member.maritalStatus !== 'متزوج') {
                    member.maritalStatus = 'تم تحديد الزواج';
                    saveMembers(); // حفظ التغيير
                    updateStats(); // تحديث الإحصائيات
                }
            }
        }

        function checkAndUpdateMaritalStatusAt10PM() {
            const now = new Date();
            const hour = now.getHours();
            
            // إذا كانت الساعة 10 مساءً (22:00)
            if (hour === 22) {
                const today = now.toISOString().split('T')[0]; // تاريخ اليوم بصيغة YYYY-MM-DD
                
                // البحث عن الأعضاء الذين تاريخ زواجهم اليوم وحالتهم "تم تحديد زواجهم"
                members.forEach(member => {
                    if (member.marriageDate === today && member.maritalStatus === 'تم تحديد الزواج') {
                        member.maritalStatus = 'متزوج';
                        console.log(`تم تحديث حالة العضو ${member.name} إلى متزوج`);
                    }
                });
                
                saveMembers();
                updateStats();
                
                // إذا كان المستخدم في صفحة الأعضاء، قم بتحديث العرض
                if (currentSection === 'members') {
                    displayMembers();
                }
            }
        }

        function filterMembers(filter) {
            currentFilter = filter;

            // تحديث أزرار الفلتر
            document.querySelectorAll('.filter-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            event.target.classList.add('active');

            displayMembers();
        }

        function deleteMember(id) {
            if (!checkPermissionAndAlert('delete_member', 'ليس لديك صلاحية لحذف الأعضاء')) {
                return;
            }

            window.showModernConfirm({
                title:'حذف العضو',
                message:'هل أنت متأكد من حذف هذا العضو؟ لا يمكن التراجع عن هذا الإجراء.',
                icon:'🗑️',
                confirmText:'نعم، حذف',
                cancelText:'إلغاء',
                confirmClass:'btn-danger',
                onConfirm: function(){
                    members = members.filter(member => member.id !== id);
                    saveMembers();
                    displayMembers();
                    updateStats();
                    showAlert('تم حذف العضو بنجاح!', 'success');
                }
            });
        }

        function updateMemberAmount(memberId, amount) {
            const member = members.find(m => m.id === memberId);
            if (member) {
                member.amount = parseFloat(amount) || 0;
                saveMembers();
                updateStats();

                // تحديث لون الصف حسب الملاحظات والمبلغ
                updateRowColor(memberId, member);
            }
        }

        function updateRowColor(memberId, member) {
            const row = document.getElementById(`member-row-${memberId}`);
            if (row) {
                const hasNotes = member.notes && member.notes.trim();
                const hasAmount = member.amount && parseFloat(member.amount) > 0;

                if (hasNotes) {
                    row.style.backgroundColor = '#ffeaea'; // أحمر خفيف للملاحظات
                } else if (hasAmount) {
                    row.style.backgroundColor = '#e8f5e8'; // أخضر خفيف للمساهمين
                } else {
                    row.style.backgroundColor = ''; // إزالة اللون
                }
            }
        }

        function updateMemberDisplayData(memberId, member) {
            const row = document.getElementById(`member-row-${memberId}`);
            if (row) {
                if (row.classList.contains('maouna-card')) {
                    // Cooperation card mode
                    const title = row.querySelector('.maouna-card-title');
                    const subtitle = row.querySelector('.maouna-card-subtitle');
                    if (title) title.textContent = member.name;
                    if (subtitle) subtitle.textContent = member.phone || 'بدون رقم';
                } else if (member.type === 'clan' || member.type === 'family') {
                    if (row.cells && row.cells.length > 0) {
                        const nameCell = row.cells[0];
                        if (nameCell) {
                            // Preserve the icon state (expanded/collapsed)
                            const iconEl = document.getElementById(`icon-${memberId}`);
                            const iconClass = iconEl ? iconEl.className : 'fas fa-chevron-down';
                            nameCell.innerHTML = `<i class="fas fa-grip-lines m-drag-handle"></i> <i class="${iconClass}" id="icon-${member.id}"></i> ${member.name}`;
                        }
                    }
                } else {
                    // تحديث الاسم والهاتف والملاحظات في العمود الثاني
                    if (row.cells && row.cells.length > 1) {
                        const nameCell = row.cells[1]; // العمود الثاني (الاسم)
                        if (nameCell) {
                            const hasGeneralNotes = member.generalNotes && member.generalNotes.trim();
                            nameCell.innerHTML = `
                                <div><strong>${member.name}</strong></div>
                                <small style="color: #7f8c8d;">${member.phone || 'لا يوجد رقم'}</small>
                                ${hasGeneralNotes ? `<div style="font-size: 0.8rem; color: #dc3545; margin-top: 2px;"><i class="fas fa-sticky-note"></i> ${member.generalNotes}</div>` : ''}
                            `;
                        }
                    }
                }
            }
        }

        function updateMemberTransferType(memberId, transferType) {
            const member = members.find(m => m.id === memberId);
            if (member) {
                member.transferType = transferType;

                // إذا كان نقداً، نمسح البنك ونعطل القائمة
                if (transferType === 'نقداً') {
                    member.bank = '';
                    const bankSelect = document.querySelector(`#member-row-${memberId} select[onchange*="updateMemberBank"]`);
                    if (bankSelect) {
                        bankSelect.disabled = true;
                        bankSelect.value = '';
                    }
                } else {
                    // تفعيل قائمة البنوك
                    const bankSelect = document.querySelector(`#member-row-${memberId} select[onchange*="updateMemberBank"]`);
                    if (bankSelect) {
                        bankSelect.disabled = false;
                    }
                }

                saveMembers();
                updateCooperationStats(); // تحديث الإحصائيات فقط
            }
        }

        function updateMemberBank(memberId, bank) {
            const member = members.find(m => m.id === memberId);
            if (member) {
                member.bank = matchBankName(bank);
                saveMembers();
                updateCooperationStats(); // تحديث الإحصائيات فقط
            }
        }

        function updateMemberReceiver(memberId, receiver) {
            const member = members.find(m => m.id === memberId);
            if (member) {
                member.receiver = receiver;
                saveMembers();
                updateCooperationStats(); // تحديث الإحصائيات فقط
            }
        }

        function applyBulkData() {
            const amount = document.getElementById('bulkAmount').value;
            const transferType = document.getElementById('bulkTransferType').value;
            const bank = document.getElementById('bulkBank').value;
            const receiver = document.getElementById('bulkReceiver').value;

            if (!amount && !transferType && !bank && !receiver) {
                return; // لا تظهر تنبيه إذا كانت الحقول فارغة
            }

            const associationMembers = filterMembersByAssociation();
            let updatedCount = 0;
            let fieldName = '';

            associationMembers.forEach(member => {
                let updated = false;

                if (amount && amount.trim() !== '') {
                    member.amount = parseFloat(amount) || 0;
                    updated = true;
                    fieldName = 'المبلغ';
                    
                    // تحديث حقل المبلغ في الواجهة
                    const amountInput = document.querySelector(`#member-row-${member.id} input[type="number"]`);
                    if (amountInput) {
                        amountInput.value = member.amount;
                    }
                    
                    // تحديث لون الصف
                    updateRowColor(member.id, member);
                }

                if (transferType && transferType !== '') {
                    member.transferType = transferType;
                    updated = true;
                    fieldName = 'نوع التحويل';
                    
                    // تحديث قائمة نوع التحويل في الواجهة
                    const transferTypeSelect = document.querySelector(`#member-row-${member.id} select[onchange*="updateMemberTransferType"]`);
                    if (transferTypeSelect) {
                        transferTypeSelect.value = transferType;
                        
                        // إذا كان نقداً، تعطيل قائمة البنوك
                        if (transferType === 'نقداً') {
                            member.bank = '';
                            const bankSelect = document.querySelector(`#member-row-${member.id} select[onchange*="updateMemberBank"]`);
                            if (bankSelect) {
                                bankSelect.disabled = true;
                                bankSelect.value = '';
                            }
                        } else {
                            // تفعيل قائمة البنوك
                            const bankSelect = document.querySelector(`#member-row-${member.id} select[onchange*="updateMemberBank"]`);
                            if (bankSelect) {
                                bankSelect.disabled = false;
                            }
                        }
                    }
                }

                if (bank && bank !== '') {
                    const matchedBank = matchBankName(bank);
                    member.bank = matchedBank;
                    updated = true;
                    fieldName = 'البنك';
                    
                    // تحديث قائمة البنك في الواجهة
                    const bankSelect = document.querySelector(`#member-row-${member.id} select[onchange*="updateMemberBank"]`);
                    if (bankSelect && !bankSelect.disabled) {
                        bankSelect.value = matchedBank;
                    }
                }

                if (receiver && receiver !== '') {
                    member.receiver = receiver;
                    updated = true;
                    fieldName = 'المستلم';
                    
                    // تحديث قائمة المستلم في الواجهة
                    const receiverSelect = document.querySelector(`#member-row-${member.id} select[onchange*="updateMemberReceiver"]`);
                    if (receiverSelect) {
                        receiverSelect.value = receiver;
                    }
                }

                if (updated) {
                    updatedCount++;
                }
            });

            if (updatedCount > 0) {
                saveMembers();
                updateStats();
                
                // تحديث قوائم المستلمين لضمان ظهور الأسهم
                updateReceiverDropdowns();

                // مسح الحقل الذي تم تطبيقه فقط
                if (amount) document.getElementById('bulkAmount').value = '';
                if (transferType) document.getElementById('bulkTransferType').value = '';
                if (bank) document.getElementById('bulkBank').value = '';
                if (receiver) document.getElementById('bulkReceiver').value = '';

                showAlert(`تم تطبيق ${fieldName} على ${updatedCount} عضو`, 'success');
            }
        }

        function applyBulkAmount() {
            const amount = document.getElementById('bulkAmount').value;
            
            if (!amount || amount.trim() === '') {
                return;
            }

            const associationMembers = filterMembersByAssociation();
            let updatedCount = 0;

            associationMembers.forEach(member => {
                member.amount = parseFloat(amount) || 0;
                
                // تحديث حقل المبلغ في الواجهة
                const amountInput = document.querySelector(`#member-row-${member.id} input[type="number"]`);
                if (amountInput) {
                    amountInput.value = member.amount;
                }
                
                // تحديث لون الصف
                updateRowColor(member.id, member);
                
                updatedCount++;
            });

            if (updatedCount > 0) {
                saveMembers();
                updateStats();
                
                // مسح حقل المبلغ
                document.getElementById('bulkAmount').value = '';

                showAlert(`تم تطبيق المبلغ ${parseFloat(amount).toLocaleString()} ريال على ${updatedCount} عضو`, 'success');
            }
        }

        function getReceiverOptions(selectedReceiver) {
            let options = '';

            // إضافة أمين السر وأمين الصندوق أولاً
            if (currentAssociation) {
                if (currentAssociation.secretary) {
                    options += `<option value="${currentAssociation.secretary}" ${selectedReceiver === currentAssociation.secretary ? 'selected' : ''}>${currentAssociation.secretary}</option>`;
                }
                if (currentAssociation.treasurer) {
                    options += `<option value="${currentAssociation.treasurer}" ${selectedReceiver === currentAssociation.treasurer ? 'selected' : ''}>${currentAssociation.treasurer}</option>`;
                }
                // إضافة الرئيس إذا كان موجوداً
                if (currentAssociation.president) {
                    options += `<option value="${currentAssociation.president}" ${selectedReceiver === currentAssociation.president ? 'selected' : ''}>${currentAssociation.president}</option>`;
                }
            }

            // إضافة العريس
            options += `<option value="العريس" ${selectedReceiver === 'العريس' ? 'selected' : ''}>العريس</option>`;
            
            // إضافة والد العريس
            options += `<option value="والد العريس" ${selectedReceiver === 'والد العريس' ? 'selected' : ''}>والد العريس</option>`;
            
            // إضافة خيار آخر
            options += `<option value="آخر" ${selectedReceiver === 'آخر' ? 'selected' : ''}>آخر</option>`;
            
            return options;
        }

        function getBankOptions(selectedBank) {
            // خيارات خاصة
            const specialOptions = ['جمعية', 'مناولة', 'أخرى'];
            let options = '';

            // إضافة الخيارات الخاصة
            specialOptions.forEach(option => {
                options += `<option value="${option}" ${selectedBank === option ? 'selected' : ''}>${option}</option>`;
            });

            // إضافة فاصل
            options += '<option disabled>──────────</option>';

            // إضافة البنوك السعودية
            const banks = getSaudiBanks();
            banks.forEach(bank => {
                options += `<option value="${bank}" ${selectedBank === bank ? 'selected' : ''}>${bank}</option>`;
            });

            return options;
        }

        function updateMemberFilters() {
            const filtersContainer = document.getElementById('memberFilters');

            if (currentAssociation && currentAssociation.type === 'cooperation') {
                // فلاتر المعاونات
                filtersContainer.innerHTML = ``;
            } else {
                // فلاتر الجمعيات
                filtersContainer.innerHTML = `
                    <button class="filter-btn active" onclick="filterMembers('all')">الكل</button>
                    <button class="filter-btn" onclick="filterMembers('لم يتزوج')">لم يتزوج</button>
                    <button class="filter-btn" onclick="filterMembers('تم تحديد الزواج')">تم تحديد الزواج</button>
                    <button class="filter-btn" onclick="filterMembers('تزوج')">تزوج</button>
                    <button class="filter-btn" onclick="filterMembers('استلم')">استلم المبلغ</button>
                    <button class="filter-btn" onclick="filterMembers('لم يستلم')">لم يستلم المبلغ</button>
                `;
            }
        }

        function updateMemberListActions() {
            const actionsContainer = document.getElementById('memberListActions');
            
            // إضافة رسالة تشخيصية
            console.log('updateMemberListActions called:', {
                currentAssociation: currentAssociation,
                type: currentAssociation ? currentAssociation.type : 'no association'
            });

            if (currentAssociation && currentAssociation.type === 'cooperation') {
                // أزرار المعاونات - إضافة أزرار الفخذ والعائلة
                actionsContainer.innerHTML = `
                    <button class="btn" onclick="addGroup('clan')" style="background: #9b59b6; color: white; border: none; padding: 5px 10px; border-radius: 4px; font-weight: 700; font-size: 11px;">
                        <i class="fas fa-sitemap" style="margin-left: 4px;"></i>فخذ
                    </button>
                    <button class="btn" onclick="addGroup('family')" style="background: #e67e22; color: white; border: none; padding: 5px 10px; border-radius: 4px; font-weight: 700; font-size: 11px;">
                        <i class="fas fa-users" style="margin-left: 4px;"></i>عائلة
                    </button>
                    <button class="btn" onclick="openModal('addCooperationMemberModal')" style="background: #0b3535; color: white; border: none; padding: 5px 10px; border-radius: 4px; font-weight: 700; font-size: 11px;">
                        <i class="fas fa-user-plus" style="margin-left: 4px;"></i>عضو
                    </button>
                    <button class="btn" onclick="openModal('bulkCooperationImportModal')" style="background: #11998e; color: white; border: none; padding: 5px 10px; border-radius: 4px; font-weight: 700; font-size: 11px;">
                        <i class="fas fa-file-import" style="margin-left: 4px;"></i>استيراد
                    </button>
                `;
                console.log('Cooperation buttons added');
            } else if (currentAssociation && currentAssociation.type === 'association') {
                // أزرار الجمعيات - تعمل مباشرة بدون الانتقال لقسم آخر
                actionsContainer.innerHTML = `
                    <button class="btn" onclick="openSingleRegistration()">
                        <i class="fas fa-user-plus"></i> تسجيل عضو فردي
                    </button>
                    <button class="btn btn-success" onclick="openBulkRegistration()">
                        <i class="fas fa-users"></i> استيراد جماعي
                    </button>
                `;
                console.log('Association buttons added');
            } else {
                // لا توجد جمعية محددة
                actionsContainer.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i>
                        <strong>تنبيه:</strong> يجب اختيار جمعية أو معاونة أولاً من قسم "الجمعيات" لإظهار أزرار إضافة الأعضاء.
                    </div>
                `;
                console.log('No association selected - warning message shown');
            }
        }

        function updateCooperationStats() {
            if (!currentAssociation || currentAssociation.type !== 'cooperation') return;

            const allMembers = filterMembersByAssociation();
            const realMembers = allMembers.filter(m => m.type !== 'clan' && m.type !== 'family');
            const totalMembers = realMembers.length;
            const contributors = realMembers.filter(m => m.amount && parseFloat(m.amount) > 0).length;
            const nonContributors = totalMembers - contributors;
            const totalAmount = realMembers.reduce((sum, m) => sum + (parseFloat(m.amount) || 0), 0);

            // إحصائيات المسؤولين
            const receiverStats = {};
            const bankStats = {};

            allMembers.forEach(member => {
                if (member.amount && parseFloat(member.amount) > 0) {
                    // إحصائيات المستلمين
                    const receiver = member.receiver || 'غير محدد';
                    receiverStats[receiver] = (receiverStats[receiver] || 0) + parseFloat(member.amount);

                    // إحصائيات البنوك/الوجهات
                    if (member.transferType !== 'نقداً' && member.bank) {
                        bankStats[member.bank] = (bankStats[member.bank] || 0) + parseFloat(member.amount);
                    }
                }
            });

            // تحديث الإحصائيات في الصفحة
            const statsGrid = document.querySelector('.members-stats-grid');
            if (statsGrid) {
                let html = `
                    <div class="m-stat-card">
                        <div class="m-stat-icon"><i class="fas fa-users"></i></div>
                        <div class="m-stat-number">${totalMembers}</div>
                        <div class="m-stat-label">إجمالي الأعضاء</div>
                    </div>
                    <div class="m-stat-card">
                        <div class="m-stat-icon"><i class="fas fa-wallet"></i></div>
                        <div class="m-stat-number">${totalAmount.toLocaleString()}</div>
                        <div class="m-stat-label">المبلغ الإجمالي (ريال)</div>
                    </div>
                `;

                Object.keys(receiverStats).forEach(receiver => {
                    if (receiver !== 'غير محدد') {
                        let icon = 'fa-user';
                        if (receiver.includes('عريس')) icon = 'fa-ring';
                        if (receiver.includes('جمعية')) icon = 'fa-users';
                        html += `
                            <div class="m-stat-card">
                                <div class="m-stat-icon"><i class="fas ${icon}"></i></div>
                                <div class="m-stat-number">${receiverStats[receiver].toLocaleString()}</div>
                                <div class="m-stat-label">${receiver}</div>
                            </div>
                        `;
                    }
                });

                Object.keys(bankStats).forEach(bank => {
                    let icon = 'fa-university';
                    if (bank === 'أخرى' || bank === 'اخرى') icon = 'fa-ellipsis-h';
                    html += `
                        <div class="m-stat-card">
                            <div class="m-stat-icon"><i class="fas ${icon}"></i></div>
                            <div class="m-stat-number">${bankStats[bank].toLocaleString()}</div>
                            <div class="m-stat-label">${bank}</div>
                        </div>
                    `;
                });

                statsGrid.innerHTML = html;
            }
        }

        function moveMemberUp(memberId) {
            const associationMembers = filterMembersByAssociation();

            // إعادة ترقيم الترتيب إذا لم يكن موجوداً
            associationMembers.forEach((member, index) => {
                if (member.order === undefined || member.order === null) {
                    member.order = index;
                }
            });

            // ترتيب الأعضاء حسب الترتيب الحالي
            associationMembers.sort((a, b) => a.order - b.order);
            const memberIndex = associationMembers.findIndex(m => m.id === memberId);

            if (memberIndex > 0) {
                // تبديل الترتيب مع العضو الذي قبله
                const currentMember = associationMembers[memberIndex];
                const previousMember = associationMembers[memberIndex - 1];

                const tempOrder = currentMember.order;
                currentMember.order = previousMember.order;
                previousMember.order = tempOrder;

                saveMembers();
                displayMembers();
                showAlert('تم تحريك العضو للأعلى', 'success');
            }
        }

        function moveMemberDown(memberId) {
            const associationMembers = filterMembersByAssociation();

            // إعادة ترقيم الترتيب إذا لم يكن موجوداً
            associationMembers.forEach((member, index) => {
                if (member.order === undefined || member.order === null) {
                    member.order = index;
                }
            });

            // ترتيب الأعضاء حسب الترتيب الحالي
            associationMembers.sort((a, b) => a.order - b.order);
            const memberIndex = associationMembers.findIndex(m => m.id === memberId);

            if (memberIndex < associationMembers.length - 1) {
                // تبديل الترتيب مع العضو الذي بعده
                const currentMember = associationMembers[memberIndex];
                const nextMember = associationMembers[memberIndex + 1];

                const tempOrder = currentMember.order;
                currentMember.order = nextMember.order;
                nextMember.order = tempOrder;

                saveMembers();
                displayMembers();
                showAlert('تم تحريك العضو للأسفل', 'success');
            }
        }

        function setupMemberSearch() {
            const memberSearch = document.getElementById('memberSearch');
            if (memberSearch) {
                // إزالة المستمعين السابقين لتجنب التكرار
                memberSearch.removeEventListener('input', memberSearchHandler);
                memberSearch.addEventListener('input', memberSearchHandler);
            }
        }

        function memberSearchHandler(e) {
            // إلغاء البحث السابق لتجنب التأخير
            clearTimeout(searchTimeout);

            searchTimeout = setTimeout(() => {
                const searchTerm = e.target.value.toLowerCase().trim();
                const rows = document.querySelectorAll('#membersTable tbody tr, #membersTable tr:not(:first-child)');

                rows.forEach(row => {
                    const text = row.textContent.toLowerCase();
                    row.style.display = text.includes(searchTerm) ? '' : 'none';
                });
            }, 300); // تأخير 300ms لتجنب البحث المستمر
        }
// --- Drag and Drop & Grouping Logic ---

let draggedRowId = null;

function handleDragStart(e, id) {
    draggedRowId = id;
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => {
        const el = document.getElementById(`member-row-${id}`);
        if(el) el.style.opacity = '0.5';
    }, 0);
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e, targetId) {
    e.preventDefault();
    if (!draggedRowId || draggedRowId === targetId) return;

    const el = document.getElementById(`member-row-${draggedRowId}`);
    if(el) el.style.opacity = '1';

    const allMembers = filterMembersByAssociation();
    const draggedIndex = allMembers.findIndex(m => m.id === draggedRowId);
    const targetIndex = allMembers.findIndex(m => m.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    // Remove from old position and insert at new position
    const [draggedMember] = allMembers.splice(draggedIndex, 1);
    allMembers.splice(targetIndex, 0, draggedMember);

    // Update order property for all members in the current association
    allMembers.forEach((m, idx) => {
        m.order = idx;
        // update main members array
        const mainIndex = members.findIndex(orig => orig.id === m.id);
        if (mainIndex > -1) {
            members[mainIndex].order = idx;
        }
    });

    saveMembers();
    displayMembers();
}

function addGroup(type) {
    const typeLabel = type === 'clan' ? 'فخذ' : 'عائلة';
    const name = prompt(`أدخل اسم الـ ${typeLabel}:`);
    if (!name || name.trim() === '') return;
    
    const allMembers = filterMembersByAssociation();
    const newOrder = allMembers.length > 0 ? Math.max(...allMembers.map(m => m.order || 0)) + 1 : 0;
    
    const newMember = {
        id: Date.now().toString(),
        associationId: currentAssociation.id,
        name: `${typeLabel} / ${name.trim()}`,
        type: type,
        order: newOrder
    };
    
    members.push(newMember);
    saveMembers();
    displayMembers();
    if (typeof showAlert === 'function') showAlert(`تمت إضافة ${typeLabel} بنجاح`, 'success');
}

function toggleGroup(groupId) {
    const icon = document.getElementById(`icon-${groupId}`);
    const isCollapsed = icon.classList.contains('fa-chevron-left');
    
    // Toggle icon
    if (isCollapsed) {
        icon.classList.remove('fa-chevron-left');
        icon.classList.add('fa-chevron-down');
    } else {
        icon.classList.remove('fa-chevron-down');
        icon.classList.add('fa-chevron-left');
    }
    
    // Toggle children visibility
    const children = document.querySelectorAll(`.child-of-${groupId}`);
    children.forEach(child => {
        if (isCollapsed) {
            child.style.display = '';
        } else {
            child.style.display = 'none';
        }
    });
}
