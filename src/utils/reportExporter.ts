/**
 * Utility functions to export library reports as CSV and formal print-ready PDF files.
 * Designed for librarians to maintain physical paper backups and digital archives.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export type ReportType = 'most_borrowed' | 'monthly' | 'overdue' | 'fines' | 'students' | 'all';

export interface ReportExportData {
  mostBorrowed?: any[];
  monthlyChart?: any[];
  overdueList?: any[];
  fineReport?: any;
  studentReport?: any[];
  dashboardStats?: any;
}

/**
 * Escapes fields for standard RFC 4180 CSV compliance
 */
export function escapeCsvField(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Generates CSV string for a specific report type
 */
export function generateReportCsv(reportType: ReportType, data: ReportExportData): { filename: string; content: string } {
  const dateStr = new Date().toISOString().split('T')[0];
  let rows: string[][] = [];
  let filename = `absontech_${reportType}_report_${dateStr}.csv`;

  if (reportType === 'most_borrowed') {
    filename = `absontech_most_borrowed_books_${dateStr}.csv`;
    rows.push(['Rank', 'Book Title', 'Author', 'ISBN', 'Category', 'Total Copies', 'Available Copies', 'Total Borrows']);
    (data.mostBorrowed || []).forEach((b, i) => {
      rows.push([
        String(i + 1),
        b.title || '',
        b.author || '',
        b.isbn || '',
        b.category || '',
        String(b.totalCopies ?? ''),
        String(b.availableCopies ?? ''),
        String(b.borrowCount ?? 0),
      ]);
    });
  } else if (reportType === 'monthly') {
    filename = `absontech_monthly_circulation_${dateStr}.csv`;
    rows.push(['Month', 'Books Issued', 'Books Returned', 'Net Turnover']);
    (data.monthlyChart || data.dashboardStats?.monthlyChart || []).forEach((m: any) => {
      rows.push([
        m.month || '',
        String(m.issued ?? 0),
        String(m.returned ?? 0),
        String((m.issued ?? 0) - (m.returned ?? 0)),
      ]);
    });
  } else if (reportType === 'overdue') {
    filename = `absontech_overdue_loans_report_${dateStr}.csv`;
    rows.push(['Student Name', 'Student ID', 'Department', 'Book Title', 'ISBN', 'Issue Date', 'Due Date', 'Days Overdue', 'Fine Amount (INR)', 'Payment Status']);
    (data.overdueList || []).forEach((o: any) => {
      rows.push([
        o.student?.fullName || o.studentName || '',
        o.student?.studentId || o.studentId || '',
        o.student?.department || o.department || '',
        o.book?.title || o.bookTitle || '',
        o.book?.isbn || o.isbn || '',
        o.issueDate || '',
        o.dueDate || '',
        String(o.overdueDays ?? 0),
        String(o.fineAmount ?? 0),
        o.finePaymentStatus || 'unpaid',
      ]);
    });
  } else if (reportType === 'fines') {
    filename = `absontech_fine_collection_audit_${dateStr}.csv`;
    rows.push(['Fine ID / Ref', 'Student Name', 'Student ID', 'Book Title', 'Due Date', 'Return Date', 'Days Overdue', 'Fine Amount (INR)', 'Payment Status']);
    (data.fineReport?.fineHistory || []).forEach((f: any, idx: number) => {
      rows.push([
        `FINE-${idx + 1}`,
        f.studentName || '',
        f.studentId || '',
        f.bookTitle || '',
        f.dueDate || '',
        f.returnDate || 'Pending Return',
        String(f.daysOverdue ?? ''),
        String(f.fineAmount ?? 0),
        f.status || 'unpaid',
      ]);
    });
  } else if (reportType === 'students') {
    filename = `absontech_student_borrowing_leaderboard_${dateStr}.csv`;
    rows.push(['Rank', 'Student Name', 'Student ID', 'Department', 'Semester', 'Lifetime Borrows', 'Currently Issued', 'Total Returned', 'Pending Fines (INR)']);
    (data.studentReport || []).forEach((s: any, idx: number) => {
      rows.push([
        String(idx + 1),
        s.fullName || '',
        s.studentId || '',
        s.department || '',
        String(s.semester || ''),
        String(s.totalBorrowed ?? 0),
        String(s.currentlyIssued ?? 0),
        String(s.totalReturned ?? 0),
        String(s.outstandingFine ?? 0),
      ]);
    });
  } else if (reportType === 'all') {
    filename = `absontech_comprehensive_library_audit_${dateStr}.csv`;
    rows.push(['=== ABSONTECH LMS - COMPREHENSIVE FORMAL AUDIT REPORT ===']);
    rows.push([`Generated At: ${new Date().toLocaleString()}`]);
    rows.push([]);

    rows.push(['--- 1. MOST BORROWED BOOKS ---']);
    rows.push(['Rank', 'Book Title', 'Author', 'ISBN', 'Category', 'Available Copies', 'Total Borrows']);
    (data.mostBorrowed || []).forEach((b, i) => {
      rows.push([String(i + 1), b.title, b.author, b.isbn, b.category, `${b.availableCopies}/${b.totalCopies}`, String(b.borrowCount)]);
    });
    rows.push([]);

    rows.push(['--- 2. MONTHLY CIRCULATION VOLUME ---']);
    rows.push(['Month', 'Books Issued', 'Books Returned']);
    (data.monthlyChart || data.dashboardStats?.monthlyChart || []).forEach((m: any) => {
      rows.push([m.month, String(m.issued), String(m.returned)]);
    });
    rows.push([]);

    rows.push(['--- 3. OVERDUE LOANS AUDIT ---']);
    rows.push(['Student Name', 'Student ID', 'Book Title', 'Due Date', 'Days Overdue', 'Fine Amount (INR)', 'Status']);
    (data.overdueList || []).forEach((o: any) => {
      rows.push([o.student?.fullName || '', o.student?.studentId || '', o.book?.title || '', o.dueDate || '', String(o.overdueDays), String(o.fineAmount), o.finePaymentStatus || 'unpaid']);
    });
    rows.push([]);

    rows.push(['--- 4. FINE REVENUE AUDIT ---']);
    rows.push(['Total Generated', `INR ${data.fineReport?.summary?.totalGenerated || 0}`]);
    rows.push(['Total Collected', `INR ${data.fineReport?.summary?.totalCollected || 0}`]);
    rows.push(['Total Outstanding', `INR ${data.fineReport?.summary?.totalOutstanding || 0}`]);
    rows.push(['Student Name', 'Book Title', 'Due Date', 'Return Date', 'Fine Amount (INR)', 'Status']);
    (data.fineReport?.fineHistory || []).forEach((f: any) => {
      rows.push([f.studentName, f.bookTitle, f.dueDate, f.returnDate || 'Pending', String(f.fineAmount), f.status]);
    });
    rows.push([]);

    rows.push(['--- 5. STUDENT BORROWING LEADERBOARD ---']);
    rows.push(['Student Name', 'Student ID', 'Department', 'Lifetime Borrows', 'Currently Held', 'Returned', 'Outstanding Fines']);
    (data.studentReport || []).forEach((s: any) => {
      rows.push([s.fullName, s.studentId, s.department, String(s.totalBorrowed), String(s.currentlyIssued), String(s.totalReturned), String(s.outstandingFine)]);
    });
  }

  const content = rows.map(r => r.map(escapeCsvField).join(',')).join('\r\n');
  return { filename, content };
}

/**
 * Initiates browser download of CSV string
 */
export function downloadCsvFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a formal, print-ready PDF file for physical backups
 */
export function exportReportAsPdf(
  reportType: ReportType,
  data: ReportExportData,
  libraryName: string = 'AbsonTech Academic Library',
  adminName: string = 'Administrator'
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const dateStr = new Date().toISOString().split('T')[0];
  const generatedTime = new Date().toLocaleString();

  // Helper: Draw Header on top of page
  const drawPageHeader = (title: string, subtitle: string) => {
    // Header dark bar
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, pageWidth, 28, 'F');

    // Accent line
    doc.setFillColor(37, 99, 235); // blue-600
    doc.rect(0, 28, pageWidth, 2, 'F');

    // Title text
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(libraryName.toUpperCase(), 14, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225); // slate-300
    doc.text('OFFICIAL LIBRARY CIRCULATION & AUDIT REPORT • PHYSICAL BACKUP RECORD', 14, 19);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`DATE: ${dateStr}`, pageWidth - 14, 12, { align: 'right' });
    doc.text(`TIME: ${generatedTime}`, pageWidth - 14, 18, { align: 'right' });

    // Report Title Section
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(title, 14, 38);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(subtitle, 14, 44);
  };

  // Helper: Draw Footer on all pages
  const addFooters = () => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240); // slate-200
      doc.setLineWidth(0.5);
      doc.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`AbsonTech LMS • Official Archival Copy • Generated by: ${adminName}`, 14, pageHeight - 10);
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
    }
  };

  // Helper: Draw Formal Sign-off Section on last page
  const drawSignOffBlock = (startY: number) => {
    let y = startY + 12;
    if (y > pageHeight - 45) {
      doc.addPage();
      y = 35;
    }

    doc.setFillColor(248, 250, 252); // slate-50
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, pageWidth - 28, 30, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('PHYSICAL VERIFICATION & ARCHIVAL ATTESTATION', 20, y + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('I hereby certify that this physical report accurately represents library records and inventory balances.', 20, y + 13);

    doc.text('Librarian In-Charge Signature: ____________________________', 20, y + 23);
    doc.text('Date of Filing: _____________________', pageWidth - 80, y + 23);
  };

  // Generate Report based on type
  if (reportType === 'most_borrowed') {
    drawPageHeader('Most Borrowed Books Report', 'Top titles ranked by frequency of student checkout transactions');

    const headers = [['#', 'Book Title', 'Author', 'ISBN', 'Category', 'Stock', 'Borrows']];
    const rows = (data.mostBorrowed || []).map((b, i) => [
      `#${i + 1}`,
      b.title,
      b.author,
      b.isbn,
      b.category,
      `${b.availableCopies}/${b.totalCopies}`,
      String(b.borrowCount),
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 48,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: [51, 65, 85],
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 55 },
        2: { cellWidth: 40 },
        3: { cellWidth: 28 },
        4: { cellWidth: 25 },
        5: { cellWidth: 16, halign: 'center' },
        6: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_most_borrowed_report_${dateStr}.pdf`);
  } else if (reportType === 'monthly') {
    drawPageHeader('Monthly Circulation Volume Report', 'Comparative analysis of books issued vs returned over the past 6 months');

    const chartData = data.monthlyChart || data.dashboardStats?.monthlyChart || [];
    const totalIssued = chartData.reduce((acc: number, m: any) => acc + (m.issued || 0), 0);
    const totalReturned = chartData.reduce((acc: number, m: any) => acc + (m.returned || 0), 0);

    // Summary Box
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 48, pageWidth - 28, 16, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`6-Month Volume Summary:  Total Issued: ${totalIssued} books   |   Total Returned: ${totalReturned} books   |   Turnover Ratio: ${totalIssued > 0 ? ((totalReturned / totalIssued) * 100).toFixed(1) : 0}%`, 18, 58);

    const headers = [['Month', 'Books Issued', 'Books Returned', 'Net Turnover', 'Operational Status']];
    const rows = chartData.map((m: any) => [
      m.month,
      String(m.issued || 0),
      String(m.returned || 0),
      String((m.issued || 0) - (m.returned || 0)),
      (m.issued || 0) >= (m.returned || 0) ? 'High Circulation' : 'Balanced Circulation',
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 68,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: [51, 65, 85],
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 40, fontStyle: 'bold' },
        1: { cellWidth: 35, halign: 'center' },
        2: { cellWidth: 35, halign: 'center' },
        3: { cellWidth: 35, halign: 'center' },
        4: { cellWidth: 40 },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_monthly_circulation_${dateStr}.pdf`);
  } else if (reportType === 'overdue') {
    drawPageHeader('Overdue Loans & Penalties Audit', 'Official roster of active book loans exceeding authorized return schedules');

    const totalOverdue = (data.overdueList || []).length;
    const totalFines = (data.overdueList || []).reduce((acc: number, o: any) => acc + (o.fineAmount || 0), 0);

    // Alert Callout
    doc.setFillColor(254, 242, 242); // rose-50
    doc.setDrawColor(254, 205, 211); // rose-200
    doc.roundedRect(14, 48, pageWidth - 28, 16, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(190, 18, 60); // rose-700
    doc.text(`ACTION REQUIRED: ${totalOverdue} overdue loan(s) currently unreturned. Total outstanding penalties: Rs. ${totalFines}`, 18, 58);

    const headers = [['Student Name', 'ID', 'Book Title', 'Due Date', 'Late (Days)', 'Fine (INR)', 'Status']];
    const rows = (data.overdueList || []).map((o: any) => [
      o.student?.fullName || o.studentName,
      o.student?.studentId || o.studentId,
      o.book?.title || o.bookTitle,
      o.dueDate,
      `+${o.overdueDays}d`,
      `Rs. ${o.fineAmount}`,
      (o.finePaymentStatus || 'unpaid').toUpperCase(),
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 68,
      theme: 'grid',
      headStyles: {
        fillColor: [190, 18, 60], // rose-700
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: [51, 65, 85],
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: [255, 241, 242],
      },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: 'bold' },
        1: { cellWidth: 22 },
        2: { cellWidth: 56 },
        3: { cellWidth: 22 },
        4: { cellWidth: 16, halign: 'center', textColor: [225, 29, 72] },
        5: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        6: { cellWidth: 18, halign: 'center' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_overdue_loans_report_${dateStr}.pdf`);
  } else if (reportType === 'fines') {
    drawPageHeader('Fine Collection & Financial Audit Report', 'Comprehensive ledger of overdue penalties, settlements, and revenue');

    const totalGen = data.fineReport?.summary?.totalGenerated || 0;
    const totalCol = data.fineReport?.summary?.totalCollected || 0;
    const totalOut = data.fineReport?.summary?.totalOutstanding || 0;

    // Financial 3-stat box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 48, pageWidth - 28, 16, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    doc.text(`Total Generated: Rs. ${totalGen}   |   Collected: Rs. ${totalCol} (Paid)   |   Outstanding Balance: Rs. ${totalOut}`, 18, 58);

    const headers = [['Student', 'Student ID', 'Book Title', 'Due Date', 'Return Date', 'Fine', 'Status']];
    const rows = (data.fineReport?.fineHistory || []).map((f: any) => [
      f.studentName,
      f.studentId,
      f.bookTitle,
      f.dueDate,
      f.returnDate || 'Pending',
      `Rs. ${f.fineAmount}`,
      (f.status || 'unpaid').toUpperCase(),
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 68,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: [51, 65, 85],
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 35, fontStyle: 'bold' },
        1: { cellWidth: 22 },
        2: { cellWidth: 60 },
        3: { cellWidth: 22 },
        4: { cellWidth: 22 },
        5: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
        6: { cellWidth: 15, halign: 'center' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_fine_audit_report_${dateStr}.pdf`);
  } else if (reportType === 'students') {
    drawPageHeader('Student Borrowing Leaderboard & Health', 'Readership activity, active borrowing volumes, and account compliance');

    const headers = [['Rank', 'Student Name', 'ID', 'Department', 'Total Borrows', 'Active', 'Returned', 'Fines']];
    const rows = (data.studentReport || []).map((s: any, idx: number) => [
      `#${idx + 1}`,
      s.fullName,
      s.studentId,
      s.department,
      String(s.totalBorrowed),
      String(s.currentlyIssued),
      String(s.totalReturned),
      `Rs. ${s.outstandingFine}`,
    ]);

    autoTable(doc, {
      head: headers,
      body: rows,
      startY: 48,
      theme: 'grid',
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 8,
        textColor: [51, 65, 85],
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 40, fontStyle: 'bold' },
        2: { cellWidth: 24 },
        3: { cellWidth: 45 },
        4: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
        5: { cellWidth: 16, halign: 'center' },
        6: { cellWidth: 16, halign: 'center' },
        7: { cellWidth: 17, halign: 'center' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_student_leaderboard_${dateStr}.pdf`);
  } else if (reportType === 'all') {
    // Multi-page comprehensive master audit
    drawPageHeader('Comprehensive Library Physical Audit Dossier', 'Complete composite audit covering titles, circulation, overdues, fines, and student compliance');

    // Section 1: Most Borrowed
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text('SECTION 1: TOP BORROWED BOOKS', 14, 52);

    autoTable(doc, {
      head: [['#', 'Book Title', 'Author', 'Category', 'Copies', 'Borrows']],
      body: (data.mostBorrowed || []).slice(0, 10).map((b, i) => [
        `#${i + 1}`,
        b.title,
        b.author,
        b.category,
        `${b.availableCopies}/${b.totalCopies}`,
        String(b.borrowCount),
      ]),
      startY: 56,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
    });

    let currentY = (doc as any).lastAutoTable?.finalY + 10;

    // Section 2: Overdues
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(225, 29, 72);
    doc.text('SECTION 2: OVERDUE LOANS AUDIT', 14, currentY);

    autoTable(doc, {
      head: [['Student Name', 'ID', 'Book Title', 'Due Date', 'Days Late', 'Fine']],
      body: (data.overdueList || []).map((o: any) => [
        o.student?.fullName || o.studentName,
        o.student?.studentId || o.studentId,
        o.book?.title || o.bookTitle,
        o.dueDate,
        `+${o.overdueDays}d`,
        `Rs. ${o.fineAmount}`,
      ]),
      startY: currentY + 4,
      theme: 'grid',
      headStyles: { fillColor: [190, 18, 60], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
    });

    currentY = (doc as any).lastAutoTable?.finalY + 10;

    // Section 3: Fine Summary
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text('SECTION 3: FINE FINANCIAL AUDIT', 14, currentY);

    autoTable(doc, {
      head: [['Student', 'Book Title', 'Due Date', 'Return Date', 'Fine Amount', 'Status']],
      body: (data.fineReport?.fineHistory || []).slice(0, 12).map((f: any) => [
        f.studentName,
        f.bookTitle,
        f.dueDate,
        f.returnDate || 'Pending',
        `Rs. ${f.fineAmount}`,
        (f.status || 'unpaid').toUpperCase(),
      ]),
      startY: currentY + 4,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
    });

    currentY = (doc as any).lastAutoTable?.finalY + 10;

    // Section 4: Student Top Readers
    if (currentY > pageHeight - 60) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 185, 129);
    doc.text('SECTION 4: STUDENT READERSHIP AUDIT', 14, currentY);

    autoTable(doc, {
      head: [['Student Name', 'ID', 'Department', 'Total Borrows', 'Active', 'Returned']],
      body: (data.studentReport || []).slice(0, 10).map((s: any) => [
        s.fullName,
        s.studentId,
        s.department,
        String(s.totalBorrowed),
        String(s.currentlyIssued),
        String(s.totalReturned),
      ]),
      startY: currentY + 4,
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    drawSignOffBlock(finalY);
    addFooters();
    doc.save(`absontech_comprehensive_audit_dossier_${dateStr}.pdf`);
  }
}
