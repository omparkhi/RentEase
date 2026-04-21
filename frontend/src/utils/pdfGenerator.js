import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';

export function generateAgreementPDF(agreement) {
  const doc = new jsPDF();
  const { tenant, owner, property, rentAmount, startDate, endDate, securityDeposit, terms, signedAt } = agreement;

  const PRIMARY = [108, 99, 255];
  const DARK    = [13, 13, 20];
  const GRAY    = [100, 100, 120];

  // ─── Header ─────────────────────────────────────────────────
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('YOUR RENTING SERVICE', 14, 18);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Smart. Verified. Broker-Free.', 14, 28);
  doc.text('RENTAL AGREEMENT', 140, 18);
  doc.setFontSize(9);
  doc.text(`Generated: ${format(new Date(signedAt || Date.now()), 'dd MMM yyyy')}`, 140, 28);

  // ─── Property Info ───────────────────────────────────────────
  doc.setTextColor(...DARK);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('PROPERTY DETAILS', 14, 55);

  autoTable(doc, {
    startY: 60,
    head: [],
    body: [
      ['Property', property?.title || 'N/A'],
      ['Address', `${property?.address || ''}, ${property?.city || ''}`],
      ['BHK', `${property?.bhk || ''} BHK`],
      ['Monthly Rent', `₹ ${rentAmount?.toLocaleString('en-IN') || 0}`],
      ['Security Deposit', `₹ ${securityDeposit?.toLocaleString('en-IN') || 0}`],
      ['Tenure', `${format(new Date(startDate), 'dd MMM yyyy')} — ${format(new Date(endDate), 'dd MMM yyyy')}`],
    ],
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 4, textColor: DARK },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: GRAY, cellWidth: 50 },
      1: { textColor: DARK }
    },
    tableLineColor: [200, 200, 220],
    tableLineWidth: 0.1,
  });

  const afterPropY = doc.lastAutoTable.finalY + 10;

  // ─── Parties ─────────────────────────────────────────────────
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('PARTIES INVOLVED', 14, afterPropY);

  autoTable(doc, {
    startY: afterPropY + 5,
    head: [['', 'TENANT', 'OWNER']],
    body: [
      ['Name', tenant?.name || '', owner?.name || ''],
      ['Email', tenant?.email || '', owner?.email || ''],
      ['Phone', tenant?.phone || 'N/A', owner?.phone || 'N/A'],
    ],
    theme: 'striped',
    styles: { fontSize: 10, cellPadding: 5 },
    headStyles: { fillColor: PRIMARY, textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 245, 252] },
    columnStyles: { 0: { fontStyle: 'bold', textColor: GRAY, cellWidth: 40 } },
  });

  const afterPartiesY = doc.lastAutoTable.finalY + 10;

  // ─── Terms ───────────────────────────────────────────────────
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('TERMS & CONDITIONS', 14, afterPartiesY);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GRAY);
  const lines = doc.splitTextToSize(terms || '', 182);
  doc.text(lines, 14, afterPartiesY + 8);

  const afterTermsY = afterPartiesY + 10 + lines.length * 4.5;

  // ─── Signatures ──────────────────────────────────────────────
  const sigY = Math.max(afterTermsY + 15, 240);
  if (sigY > 265) {
    doc.addPage();
  }
  const finalSigY = sigY > 265 ? 30 : sigY;

  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(0.5);

  doc.line(14, finalSigY + 20, 90, finalSigY + 20);
  doc.line(120, finalSigY + 20, 196, finalSigY + 20);

  doc.setTextColor(...GRAY);
  doc.setFontSize(9);
  doc.text('TENANT SIGNATURE', 14, finalSigY + 26);
  doc.text('OWNER SIGNATURE', 120, finalSigY + 26);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...DARK);
  doc.text(tenant?.name || '', 14, finalSigY + 33);
  doc.text(owner?.name || '', 120, finalSigY + 33);

  // ─── Footer ──────────────────────────────────────────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text('Your Renting Service — Smart. Verified. Broker-Free.', 14, 290);
    doc.text(`Page ${i} of ${pageCount}`, 180, 290, { align: 'right' });
  }

  doc.save(`YRS_Agreement_${property?.title?.replace(/\s+/g, '_') || 'property'}.pdf`);
}
