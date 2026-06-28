// Associations Module

        function openSingleRegistration() {
            console.log('openSingleRegistration called:', {
                currentAssociation: currentAssociation,
                type: currentAssociation ? currentAssociation.type : 'no association'
            });
            if (!currentAssociation) {
                console.log('No association selected - showing error');
                showAlert('يرجى تحديد جمعية أولاً', 'error');
                return;
            }
            console.log('Opening directSingleRegistrationModal');
            openModal('directSingleRegistrationModal');
        }

        function openBulkRegistration() {
            console.log('openBulkRegistration called:', {
                currentAssociation: currentAssociation,
                type: currentAssociation ? currentAssociation.type : 'no association'
            });
            if (!currentAssociation) {
                console.log('No association selected - showing error');
                showAlert('يرجى تحديد جمعية أولاً', 'error');
                return;
            }
            console.log('Opening directBulkRegistrationModal');
            openModal('directBulkRegistrationModal');
        }

        function deleteAssociation(associationId) {
            function performDelete(){
                associations = associations.filter(a => a.id !== associationId);
                members = members.filter(m => m.associationId !== associationId);
                collections = collections.filter(c => c.associationId !== associationId);

                if (currentAssociation && currentAssociation.id === associationId) {
                    currentAssociation = associations.length > 0 ? associations[0] : null;
                }

                saveAssociations();
                saveMembers();
                saveCollections();
                displayAssociations();
                updateStats();
                showAlert('تم حذف الجمعية بنجاح!', 'success');
            }

            window.showModernConfirm({
                title:'حذف الجمعية',
                message:'هل أنت متأكد من حذف هذه الجمعية؟ سيتم حذف جميع الأعضاء المرتبطين بها نهائياً.',
                icon:'🗑️',
                confirmText:'نعم، حذف',
                cancelText:'إلغاء',
                confirmClass:'btn-danger',
                onConfirm: performDelete
            });
        }