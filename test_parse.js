const lines = [
    "عائلة / عوض بن مسعود",
    "عوض مسعود",
    "خالد عوض",
    "عائلة المرحوم / حمد مسعود",
    "مسعود حمد مسعود",
    "صالح حمد مسعود",
    "ناصر حمد مسعود",
    "دهام حمد مسعود",
    "جاسر حمد مسعود",
    "مهدي حمد مسعود"
];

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

    let filteredColumns = [];
    let startIndex = 0;

    for (let i = 0; i < columns.length; i++) {
        const cleanColumn = columns[i].trim();
        if (/^\d+$/.test(cleanColumn) && cleanColumn.length <= 4 && i === startIndex) {
            startIndex++;
        } else {
            break;
        }
    }

    filteredColumns = columns.slice(startIndex);

    if (filteredColumns.length >= 1) {
        memberData.name = filteredColumns[0].trim();
        if (memberData.name.includes('فخذ')) {
            memberData.type = 'clan';
        } else if (memberData.name.includes('عائلة')) {
            memberData.type = 'family';
        }
    }

    return memberData;
}

function parseSmartImportData(lines) {
    const members = [];
    
    lines.forEach((line, index) => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return;

        let columns = [];
        if (trimmedLine.includes('\t')) {
            columns = trimmedLine.split('\t');
        } else if (trimmedLine.includes(',')) {
            columns = trimmedLine.split(',');
        } else if (trimmedLine.includes('  ')) { // مسافتين أو أكثر
            columns = trimmedLine.split(/\s{2,}/);
        } else {
            columns = [trimmedLine];
        }

        if (columns.length === 0) return;

        const memberData = analyzeColumns(columns, index);
        if (memberData.name) {
            members.push(memberData);
        }
    });

    return members;
}

console.log(parseSmartImportData(lines));
