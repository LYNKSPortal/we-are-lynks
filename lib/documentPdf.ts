// Server-side branded PDF generation for invoices and quotes, used to attach
// the same document the customer sees in the dashboard preview to emails.

import path from 'path';
import fs from 'fs';
import type { TDocumentDefinitions, Content } from 'pdfmake/interfaces';

// pdfmake's Node entry (src/printer.js) exports PdfPrinter; the bundled types
// describe the browser build's createPdf API instead. pdfmake is in
// serverExternalPackages so Next.js requires it natively rather than bundling.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PdfPrinter = require('pdfmake');

const fontsDir = path.join(process.cwd(), 'public', 'fonts');

const printer = new PdfPrinter({
  InstrumentSans: {
    normal: path.join(fontsDir, 'InstrumentSans-Regular.ttf'),
    bold: path.join(fontsDir, 'InstrumentSans-Bold.ttf'),
    italics: path.join(fontsDir, 'InstrumentSans-Regular.ttf'),
    bolditalics: path.join(fontsDir, 'InstrumentSans-Bold.ttf'),
  },
  Syne: {
    normal: path.join(fontsDir, 'Syne-Bold.ttf'),
    bold: path.join(fontsDir, 'Syne-ExtraBold.ttf'),
    italics: path.join(fontsDir, 'Syne-Bold.ttf'),
    bolditalics: path.join(fontsDir, 'Syne-ExtraBold.ttf'),
  },
});

const DARK = '#0c0f17';
const CARD = '#151924';
const CARD_ALT = '#1a2030';
const LIME = '#dbf72c';
const TEXT = '#e5e7eb';
const MUTED = '#9ca3af';
const FAINT = '#4b5563';

const money = (n: number) => `£${n.toFixed(2)}`;
const fmtDate = (d: string | null | undefined) => {
  if (!d) return '-';
  const [y, m, day] = d.slice(0, 10).split('-');
  return y && m && day ? `${day}/${m}/${y}` : d;
};

export interface PdfLineItem {
  description: string;
  quantity: number;
  unit_price?: number;
  unitPrice?: number;
}

export interface DocumentPdfInput {
  docType: string;
  docNumber: string;
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  company?: string | null;
  address?: string | null;
  issueDate: string;
  dueDate?: string | null;
  items: PdfLineItem[];
  notes?: string | null;
}

function logoData(): string | null {
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), 'public', 'new-logo.png'));
    return `data:image/png;base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function buildDocumentPdf(doc: DocumentPdfInput): Promise<Buffer> {
  const isInvoice = doc.docType === 'invoice';
  const title = doc.docType === 'quote' ? 'QUOTE' : doc.docType === 'proposal' ? 'PROPOSAL' : 'INVOICE';
  const priceOf = (i: PdfLineItem) => Number(i.unit_price ?? i.unitPrice ?? 0) || 0;
  const total = (doc.items || []).reduce((s, i) => s + (Number(i.quantity) || 0) * priceOf(i), 0);
  const logo = logoData();

  const contactLines: Content[] = [
    { text: 'Unit 02, Hills Meadow Industrial Estate, Peel Road,\nDouglas, Isle of Man, IM1 5EA', color: MUTED, fontSize: 9, lineHeight: 1.4, margin: [0, 0, 0, 10] },
    { columns: [{ text: 'Call Us:', color: LIME, bold: true, fontSize: 9, width: 70 }, { text: '0044 7624 217466', color: TEXT, fontSize: 9 }] },
    { columns: [{ text: 'Email Us:', color: LIME, bold: true, fontSize: 9, width: 70 }, { text: 'support@wearelynks.com', color: TEXT, fontSize: 9 }] },
    { columns: [{ text: 'Our Website:', color: LIME, bold: true, fontSize: 9, width: 70 }, { text: 'www.wearelynks.com', color: TEXT, fontSize: 9 }] },
  ];

  const itemRows = (doc.items || []).map((i, idx) => {
    const lines = String(i.description).split('\n').map((l) => l.trim()).filter(Boolean);
    const [heading, ...bullets] = lines.length ? lines : [''];
    return [
      {
        stack: [
          { text: heading, bold: true, fontSize: 10.5, color: TEXT },
          ...(bullets.length
            ? [{ ul: bullets.map((b) => ({ text: b, color: MUTED, fontSize: 9.5 })), margin: [0, 6, 0, 0] as [number, number, number, number] }]
            : []),
        ],
        fillColor: idx % 2 === 0 ? DARK : CARD_ALT,
        margin: [12, 10, 12, 10] as [number, number, number, number],
      },
      {
        text: money((Number(i.quantity) || 0) * priceOf(i)),
        color: '#ffffff',
        fontSize: 10.5,
        alignment: 'right' as const,
        fillColor: idx % 2 === 0 ? DARK : CARD_ALT,
        margin: [12, 10, 12, 10] as [number, number, number, number],
      },
    ];
  });

  const content: Content[] = [
    // Header card
    {
      table: {
        widths: ['*', 'auto'],
        body: [[
          {
            stack: [
              logo
                ? { image: logo, width: 160, margin: [0, 0, 0, 12] as [number, number, number, number] }
                : { text: 'We Are LYNKS', font: 'Syne', fontSize: 20, color: LIME, margin: [0, 0, 0, 12] as [number, number, number, number] },
              ...contactLines,
            ],
            border: [false, false, false, false],
          },
          {
            stack: [
              { text: title, font: 'Syne', fontSize: 26, color: LIME, alignment: 'right' },
              { text: doc.docNumber, fontSize: 14, bold: true, color: TEXT, alignment: 'right', margin: [0, 4, 0, 16] as [number, number, number, number] },
              { text: isInvoice ? 'Balance Due' : 'Total', color: MUTED, fontSize: 9, alignment: 'right' },
              { text: money(total), fontSize: 17, bold: true, color: LIME, alignment: 'right', margin: [0, 2, 0, 12] as [number, number, number, number] },
              { text: 'Issue Date', color: MUTED, fontSize: 9, alignment: 'right' },
              { text: fmtDate(doc.issueDate), color: TEXT, fontSize: 10, alignment: 'right', margin: [0, 2, 0, 10] as [number, number, number, number] },
              { text: isInvoice ? 'Due Date' : 'Valid Until', color: MUTED, fontSize: 9, alignment: 'right' },
              { text: fmtDate(doc.dueDate), color: TEXT, fontSize: 11, bold: true, alignment: 'right', margin: [0, 2, 0, 0] as [number, number, number, number] },
            ],
            border: [false, false, false, false],
          },
        ]],
      },
      layout: { fillColor: CARD, paddingLeft: () => 20, paddingRight: () => 20, paddingTop: () => 20, paddingBottom: () => 20 },
    },
    { text: '', margin: [0, 8] },

    // Customer details / address
    {
      table: {
        widths: ['*', '*'],
        body: [[
          {
            stack: [
              { text: 'CUSTOMER DETAILS', font: 'Syne', fontSize: 8.5, color: LIME, characterSpacing: 1, margin: [0, 0, 0, 8] as [number, number, number, number] },
              { text: doc.clientName, fontSize: 12, bold: true, color: '#ffffff', margin: [0, 0, 0, 4] as [number, number, number, number] },
              ...(doc.company ? [{ text: doc.company, color: MUTED, fontSize: 9.5 }] : []),
              ...(doc.clientEmail ? [{ text: doc.clientEmail, color: MUTED, fontSize: 9.5 }] : []),
              ...(doc.clientPhone ? [{ text: doc.clientPhone, color: MUTED, fontSize: 9.5 }] : []),
            ],
            border: [false, false, false, false],
          },
          {
            stack: [
              { text: doc.address ? 'CUSTOMER ADDRESS' : 'BUSINESS ADDRESS', font: 'Syne', fontSize: 8.5, color: LIME, characterSpacing: 1, margin: [0, 0, 0, 8] as [number, number, number, number] },
              { text: doc.address || 'Unit 02, Hills Meadow Industrial Estate,\nPeel Road, Douglas, Isle of Man, IM1 5EA', color: MUTED, fontSize: 9.5, lineHeight: 1.5 },
            ],
            border: [false, false, false, false],
          },
        ]],
      },
      layout: { fillColor: CARD, paddingLeft: () => 20, paddingRight: () => 20, paddingTop: () => 16, paddingBottom: () => 16 },
    },
    { text: '', margin: [0, 8] },

    // Items
    {
      table: {
        widths: ['*', 'auto'],
        headerRows: 1,
        body: [
          [
            { text: 'DESCRIPTION', fontSize: 8.5, bold: true, color: DARK, characterSpacing: 1, fillColor: LIME, margin: [12, 9, 12, 9] as [number, number, number, number] },
            { text: 'AMOUNT', fontSize: 8.5, bold: true, color: DARK, characterSpacing: 1, alignment: 'right' as const, fillColor: LIME, margin: [12, 9, 12, 9] as [number, number, number, number] },
          ],
          ...itemRows,
        ],
      },
      layout: {
        fillColor: CARD,
        hLineWidth: () => 0,
        vLineWidth: () => 0,
      },
    },
    { text: '', margin: [0, 8] },

    // Total
    {
      columns: [
        { text: '', width: '*' },
        {
          width: 'auto',
          table: {
            widths: ['auto', 'auto'],
            body: [[
              { text: isInvoice ? 'BALANCE DUE' : 'TOTAL', fontSize: 9.5, bold: true, color: MUTED, characterSpacing: 1, border: [false, false, false, false], margin: [0, 4, 16, 0] as [number, number, number, number] },
              { text: money(total), fontSize: 15, bold: true, color: LIME, border: [false, false, false, false] },
            ]],
          },
          layout: { fillColor: CARD, paddingLeft: () => 18, paddingRight: () => 18, paddingTop: () => 10, paddingBottom: () => 10 },
        },
      ],
    },
  ];

  if (isInvoice) {
    content.push(
      { text: '', margin: [0, 8] },
      {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'PAYMENT DETAILS', font: 'Syne', fontSize: 8.5, color: LIME, characterSpacing: 1, margin: [0, 0, 0, 10] as [number, number, number, number] },
              {
                columns: [
                  {
                    width: 110,
                    stack: [
                      { text: 'Trading Name', color: MUTED, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Bank Name', color: MUTED, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Account Name', color: MUTED, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Account Number', color: MUTED, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Sort Code', color: MUTED, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Reference', color: MUTED, fontSize: 9.5 },
                    ],
                  },
                  {
                    width: '*',
                    stack: [
                      { text: 'We Are LYNKS', color: TEXT, bold: true, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Revolut Business', color: TEXT, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: 'Yellowbush Limited', color: TEXT, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: '1763 3621', color: TEXT, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: '23-01-20', color: TEXT, fontSize: 9.5, margin: [0, 0, 0, 4] as [number, number, number, number] },
                      { text: doc.docNumber, color: LIME, bold: true, fontSize: 9.5 },
                    ],
                  },
                ],
              },
            ],
            border: [false, false, false, false],
          }]],
        },
        layout: { fillColor: CARD, paddingLeft: () => 20, paddingRight: () => 20, paddingTop: () => 16, paddingBottom: () => 16 },
      }
    );
  }

  if (doc.notes) {
    content.push(
      { text: '', margin: [0, 8] },
      {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: 'NOTES', font: 'Syne', fontSize: 8.5, color: LIME, characterSpacing: 1, margin: [0, 0, 0, 8] as [number, number, number, number] },
              { text: doc.notes, color: MUTED, fontSize: 9.5, lineHeight: 1.5 },
            ],
            border: [false, false, false, false],
          }]],
        },
        layout: { fillColor: CARD, paddingLeft: () => 20, paddingRight: () => 20, paddingTop: () => 16, paddingBottom: () => 16 },
      }
    );
  }

  const definition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [36, 36, 36, 70],
    background: () => ({
      canvas: [{ type: 'rect', x: 0, y: 0, w: 595.28, h: 841.89, color: DARK }],
    }),
    footer: (currentPage, pageCount) => ({
      margin: [36, 16, 36, 0] as [number, number, number, number],
      stack: [
        {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 523, y2: 0, lineWidth: 0.5, lineColor: '#2a3040' }],
        },
        {
          text: `We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931-2004 (Company No. 132894C). Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man. IOM Data Protection: The content of this ${doc.docType} is confidential and intended for the recipient specified in the message only. It is strictly forbidden to share any part of this ${doc.docType} with any third party, without the written consent of the sender. If you received this message by mistake, please reply to this message and follow with its deletion, so we can ensure such a mistake does not occur. Terms & Conditions: All deposits are non-refundable.${pageCount > 1 ? `  Page ${currentPage} of ${pageCount}` : ''}`,
          color: FAINT,
          fontSize: 6.8,
          alignment: 'center',
          lineHeight: 1.5,
          margin: [0, 8, 0, 0] as [number, number, number, number],
        },
      ],
    }),
    defaultStyle: { font: 'InstrumentSans', color: TEXT, fontSize: 10 },
    content,
  };

  const pdfDoc = printer.createPdfKitDocument(definition);
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
    pdfDoc.on('error', reject);
    pdfDoc.end();
  });
}
