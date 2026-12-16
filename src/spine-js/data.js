/* The trial case from the Spine repo: the four sample invoices (text as read from their PDFs) and the purchase orders.
   All of them are fictional sample documents, as the PDFs themselves say. */
export const INVOICES = {
 "INV-2026-0417": "Acme Reagents Pvt. Ltd.\nPlot 14, Industrial Area Phase 2\nHyderabad, Telangana 500055\nGSTIN: SAMPLE-36ABCDE1234F1Z0\n TAX INVOICE\n Sample document for testing\nBILL TO\nINVOICE DETAILS\nExample Pharma Labs\nSurvey No. 88, Genome Valley\nShamirpet, Telangana 500078\nGSTIN: SAMPLE-36PQRSX9876K1Z5\nInvoice no.\nINV-2026-0417\nInvoice date\n28 Nov 2026\nDue date\n28 Dec 2026\nPO number\nPO-7731\nPayment terms\nNet 30\n#\nDESCRIPTION\nHSN\n QTY\n RATE (INR)\n AMOUNT (INR)\n1\nSodium carbonate, technical grade (25 kg\nbags)\n2836\n 40 bag\n 1,450.00\n 58,000.00\n2\nIsopropyl alcohol 99%, 200 L drum\n2905\n 6 drum\n 18,750.00\n 112,500.00\n3\nHydrochloric acid 33%, 35 L carboy\n2806\n 25 carboy\n 920.00\n 23,000.00\n4\nActivated carbon, powder (20 kg)\n3802\n 12 bag\n 3,380.00\n 40,560.00\n Subtotal\n 234,060.00\n CGST 9%\n 21,065.40\n SGST 9%\n 21,065.40\n Total (INR)\n 276,190.80",
 "LS-1182": "Lakeview Solvents Pvt. Ltd.\nSurvey No. 211, Pashamylaram IDA\nSangareddy, Telangana 502307\nGSTIN: SAMPLE-36LKVWS4521M1Z8\n TAX INVOICE\n Sample document for testing\nBILL TO\nINVOICE DETAILS\nExample Pharma Labs\nSurvey No. 88, Genome Valley\nShamirpet, Telangana 500078\nGSTIN: SAMPLE-36PQRSX9876K1Z5\nInvoice no.\nLS-1182\nInvoice date\n25 Nov 2026\nPayment terms\nAs agreed\n#\nDESCRIPTION\nHSN\n QTY\n RATE (INR)\n AMOUNT (INR)\n1\nAcetone, industrial grade, 160 kg drum\n2914\n 8 drum\n 14,200.00\n 113,600.00\n2\nToluene, 180 kg drum\n2902\n 4 drum\n 16,850.00\n 67,400.00\n3\nMethanol, 160 kg drum\n2905\n 10 drum\n 7,900.00\n 79,000.00\n Subtotal\n 260,000.00\n CGST 9%\n 23,400.00\n SGST 9%\n 23,400.00\n Total (INR)\n 306,800.00",
 "RIG-4471": "Riverbend Industrial Gases Ltd.\nPlot 3B, Jeedimetla Industrial Estate\nHyderabad, Telangana 500055\nGSTIN: SAMPLE-36RVBIG3310H1Z4\n TAX INVOICE\n Sample document for testing\nBILL TO\nINVOICE DETAILS\nExample Pharma Labs\nSurvey No. 88, Genome Valley\nShamirpet, Telangana 500078\nGSTIN: SAMPLE-36PQRSX9876K1Z5\nInvoice no.\nRIG-4471\nInvoice date\n29 Nov 2026\nDue date\n14 Dec 2026\nPO number\nPO-7752\nPayment terms\nNet 15\n#\nDESCRIPTION\nHSN\n QTY\n RATE (INR)\n AMOUNT (INR)\n1\nNitrogen, 99.999%, 47 L cylinder refill\n2804\n 30 cyl\n 1,150.00\n 34,500.00\n2\nArgon, 99.99%, 47 L cylinder refill\n2804\n 31 cyl\n 2,800.00\n 96,800.00\n3\nCylinder rental, monthly\n9973\n 20 cyl\n 450.00\n 9,000.00\n Subtotal\n 140,300.00\n CGST 9%\n 12,627.00\n SGST 9%\n 12,627.00\n Total (INR)\n 165,554.00",
 "ZP-26-0093": "Zenith Packaging Co.\nShed 7, Cherlapally Industrial Estate\nHyderabad, Telangana 500051\nGSTIN: SAMPLE-36ZNTHP7788Q1Z2\n TAX INVOICE\n Sample document for testing\nBILL TO\nINVOICE DETAILS\nExample Pharma Labs\nSurvey No. 88, Genome Valley\nShamirpet, Telangana 500078\nGSTIN: SAMPLE-36PQRSX9876K1Z5\nInvoice no.\nZP-26-0093\nInvoice date\n27 Nov 2026\nDue date\n27 Dec 2026\nPO number\nPO-7745\nPayment terms\nNet 30\n#\nDESCRIPTION\nHSN\n QTY\n RATE (INR)\n AMOUNT (INR)\n1\nHDPE drum, 200 L, open top with clamp\nring\n3923\n 46 pc\n 1,240.00\n 57,040.00\n2\nHDPE carboy, 35 L, narrow mouth\n3923\n 120 pc\n 310.00\n 37,200.00\n3\nTamper-evident caps, 63 mm (box of 500)\n3923\n 6 box\n 2,150.00\n 12,900.00\n Subtotal\n 107,140.00\n CGST 9%\n 9,642.60\n SGST 9%\n 9,642.60\n Total (INR)\n 126,425.20"
};
export const PURCHASE_ORDERS = {
 "PO-7731": {
  "vendor": "Acme Reagents Pvt. Ltd.",
  "lines": [
   {
    "item": "Sodium carbonate, technical grade (25 kg bags)",
    "qty": 40,
    "rate": 1450.0
   },
   {
    "item": "Isopropyl alcohol 99%, 200 L drum",
    "qty": 6,
    "rate": 18750.0
   },
   {
    "item": "Hydrochloric acid 33%, 35 L carboy",
    "qty": 25,
    "rate": 920.0
   },
   {
    "item": "Activated carbon, powder (20 kg)",
    "qty": 12,
    "rate": 3380.0
   }
  ]
 },
 "PO-7745": {
  "vendor": "Zenith Packaging Co.",
  "lines": [
   {
    "item": "HDPE drum, 200 L, open top with clamp ring",
    "qty": 40,
    "rate": 1180.0
   },
   {
    "item": "HDPE carboy, 35 L, narrow mouth",
    "qty": 120,
    "rate": 310.0
   },
   {
    "item": "Tamper-evident caps, 63 mm (box of 500)",
    "qty": 6,
    "rate": 2150.0
   }
  ]
 },
 "PO-7752": {
  "vendor": "Riverbend Industrial Gases Ltd.",
  "lines": [
   {
    "item": "Nitrogen, 99.999%, 47 L cylinder refill",
    "qty": 30,
    "rate": 1150.0
   },
   {
    "item": "Argon, 99.99%, 47 L cylinder refill",
    "qty": 31,
    "rate": 2800.0
   },
   {
    "item": "Cylinder rental, monthly",
    "qty": 20,
    "rate": 450.0
   }
  ]
 }
};
/* who to write to at each vendor: the ERP's vendors.json. The people and addresses are made up too. */
export const VENDORS = {
 "Acme Reagents Pvt. Ltd.": { contact: "Priya Rao", email: "accounts@acme-reagents.example" },
 "Zenith Packaging Co.": { contact: "Arjun Mehta", email: "billing@zenith-packaging.example" },
 "Riverbend Industrial Gases Ltd.": { contact: "Sana Iqbal", email: "ar@riverbend-gases.example" },
 "Lakeview Solvents Pvt. Ltd.": { contact: "Vikram Shah", email: "accounts@lakeview-solvents.example" }
};
