export type ToolCategory =
  | "photo"
  | "career"
  | "document"
  | "business"
  | "quick";

export interface ToolItem {
  id: string;
  title: string;
  bnTitle: string;
  description: string;
  href: string;
  category: ToolCategory;
  badge: "Free" | "AI";
  tag?: "নতুন" | "জনপ্রিয়";
  isPremium?: boolean;
  iconImage?: string;
  iconName:
    | "Camera"
    | "Sparkles"
    | "FileScan"
    | "CreditCard"
    | "FileText"
    | "FileImage"
    | "PenTool"
    | "Users"
    | "Image"
    | "Briefcase"
    | "Megaphone"
    | "GraduationCap"
    | "Palette"
    | "Award"
    | "Calculator"
    | "CheckSquare"
    | "Crop"
    | "Link2";
}

export const CATEGORY_GROUPS: {
  id: ToolCategory;
  bnTitle: string;
  enTitle: string;
  count: number;
}[] = [
  { id: "photo", bnTitle: "ছবি ও প্রিন্টিং", enTitle: "Photo & Print", count: 8 },
  {
    id: "career",
    bnTitle: "চাকরি, CV ও ভর্তি",
    enTitle: "Career & Education",
    count: 6,
  },
  {
    id: "document",
    bnTitle: "ডিজাইন ও লিগ্যাল",
    enTitle: "Design, Court & Docs",
    count: 8,
  },
  {
    id: "business",
    bnTitle: "দৈনন্দিন ও ব্যবসায়িক",
    enTitle: "Business & Daily",
    count: 3,
  },
  {
    id: "quick",
    bnTitle: "দ্রুত প্রয়োজনীয় লিংক",
    enTitle: "Quick Access",
    count: 5,
  },
];

export const TOOLS: ToolItem[] = [
  // 1. Photo & Print (6)
  {
    id: "ai-photo-studio",
    title: "AI Photo Studio",
    bnTitle: "Photo Studio AI",
    description: "AI background removal and studio backdrop.",
    href: "/tools/ai-photo-studio",
    category: "photo",
    badge: "AI",
    tag: "নতুন",
    iconImage: "/tool-icons/ai-photo-studio.png",
    iconName: "Sparkles",
  },
  {
    id: "passport-photo",
    title: "Photo Studio",
    bnTitle: "ফটো স্টুডিও",
    description: "Passport, Visa & Stamp size photo + A4/4R print sheet.",
    href: "/tools/passport-photo",
    category: "photo",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/photo-studio.png",
    iconName: "Camera",
  },
  {
    id: "joint-photo",
    title: "Joint Photo",
    bnTitle: "যৌথ ছবি",
    description: "Combine two photos side-by-side into one joint frame.",
    href: "/tools/joint-photo",
    category: "photo",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/joint-photo.png",
    iconName: "Users",
  },
  {
    id: "nid-print-ready",
    title: "NID Print Ready",
    bnTitle: "NID প্রিন্ট রেডি",
    description: "Auto-crop, clean & print Old/Smart NID on A4/Letter/4R.",
    href: "/tools/id-card-layout",
    category: "photo",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/nid-print-ready.png",
    iconName: "CreditCard",
  },
  {
    id: "a4-print-ready",
    title: "A4 Print Ready",
    bnTitle: "A4 প্রিন্ট রেডি",
    description: "Clean blurry documents & export A4 print-ready PDF.",
    href: "/tools/document-scan",
    category: "photo",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/a4-print-ready.png",
    iconName: "FileScan",
  },
  {
    id: "photo-card",
    title: "Photo Card",
    bnTitle: "ফটো কার্ড",
    description: "Create framed news, greeting or ID photo cards.",
    href: "/tools/photo-card",
    category: "photo",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/photo-card.png",
    iconName: "Image",
  },
  {
    id: "birth-cert-print",
    title: "Birth Cert & e-TIN",
    bnTitle: "জন্মনিবন্ধন ও e-TIN প্রিন্ট",
    description: "Auto-crop BRIS Birth Cert, e-TIN & Vaccine PDF to A4 or Smart Card.",
    href: "/tools/birth-cert-print",
    category: "photo",
    badge: "Free",
    tag: "নতুন",
    iconName: "FileScan",
  },
  {
    id: "bulk-passport",
    title: "Bulk Passport Sheet",
    bnTitle: "বাল্ক পাসপোর্ট ফটো",
    description: "Print multiple people's passport & stamp photos on 1 A4/4R sheet.",
    href: "/tools/bulk-passport",
    category: "photo",
    badge: "Free",
    tag: "নতুন",
    iconName: "Users",
  },
  {
    id: "age-calculator",
    title: "Job Age Calculator",
    bnTitle: "বয়স ক্যালকুলেটর (চাকরি)",
    description: "Calculate exact BD Govt job age (18-32/40 quota checker).",
    href: "/tools/age-calculator",
    category: "career",
    badge: "Free",
    tag: "নতুন",
    iconName: "Calculator",
  },

  // 2. Career & Education (5)
  {
    id: "jobs",
    title: "Jobs",
    bnTitle: "চাকরি",
    description: "BD Govt & Private job circular links and deadlines.",
    href: "/tools/jobs",
    category: "career",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/jobs.png",
    iconName: "Briefcase",
  },
  {
    id: "job-autofill",
    title: "Job Autofill",
    bnTitle: "জবস্ অটো ফিল",
    description: "Save applicant details for quick copy-paste form filling.",
    href: "/tools/job-autofill",
    category: "career",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/job-autofill.png",
    iconName: "Sparkles",
  },
  {
    id: "my-job-ads",
    title: "My Job Ads",
    bnTitle: "আমার বিজ্ঞাপন",
    description: "Design custom shop or coaching job/notice flyers.",
    href: "/tools/my-job-ads",
    category: "career",
    badge: "Free",
    tag: "জনপ্রিয়",
    iconImage: "/tool-icons/my-job-ads.png",
    iconName: "Megaphone",
  },
  {
    id: "cv-autofill",
    title: "CV Autofill",
    bnTitle: "সিভি অটোফিল",
    description: "Quick CV builder with live form & A4 PDF print.",
    href: "/tools/cv-maker",
    category: "career",
    badge: "Free",
    iconImage: "/tool-icons/cv-format.png",
    iconName: "FileText",
  },
  {
    id: "admission",
    title: "Admission",
    bnTitle: "ভর্তি",
    description: "University/College admission portals & photo presets.",
    href: "/tools/admission",
    category: "career",
    badge: "Free",
    iconImage: "/tool-icons/admission.png",
    iconName: "GraduationCap",
  },

  // 3. Design & Documents (5)
  {
    id: "cv-format",
    title: "CV Format",
    bnTitle: "সিভি",
    description: "Professional CV templates & instant print.",
    href: "/tools/cv-maker",
    category: "document",
    badge: "Free",
    isPremium: true,
    iconImage: "/tool-icons/cv-format.png",
    iconName: "FileText",
  },
  {
    id: "graphics-format",
    title: "Graphics Format",
    bnTitle: "গ্রাফিক্স ফরম্যাট",
    description: "Ready-to-print shop banner & visiting card maker.",
    href: "/tools/graphics-format",
    category: "document",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/graphics-format.png",
    iconName: "Palette",
  },
  {
    id: "certificate-format",
    title: "Certificate Format",
    bnTitle: "সনদ ফরম্যাট",
    description: "Bangla/English Prottoyon Potro & certificate generator.",
    href: "/tools/certificate-format",
    category: "document",
    badge: "Free",
    isPremium: true,
    iconImage: "/tool-icons/certificate-format.png",
    iconName: "Award",
  },
  {
    id: "pdf-studio",
    title: "PDF Studio",
    bnTitle: "পিডিএফ স্টুডিও",
    description: "Combine images into A4 PDF & reorder pages.",
    href: "/tools/image-to-pdf",
    category: "document",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/pdf-studio.png",
    iconName: "FileImage",
  },
  {
    id: "any-to-word",
    title: "Any to Word",
    bnTitle: "এনি টু ওয়ার্ড",
    description: "Format text or notes and export as MS Word (.doc).",
    href: "/tools/any-to-word",
    category: "document",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/any-to-word.png",
    iconName: "FileText",
  },
  {
    id: "affidavit-maker",
    title: "Affidavit & Holofnama",
    bnTitle: "হলফনামা (স্ট্যাম্প)",
    description: "Court Affidavit with 3.5-inch stamp margin & Legal print.",
    href: "/tools/affidavit-maker",
    category: "document",
    badge: "Free",
    iconName: "Award",
  },
  {
    id: "deed-agreement",
    title: "Deed & Agreement",
    bnTitle: "চুক্তিনামা ও বায়নাপত্র",
    description: "Shop rent, land bayna & partnership deed with .DOC export.",
    href: "/tools/deed-agreement",
    category: "document",
    badge: "Free",
    iconName: "FileText",
  },
  {
    id: "gd-draft",
    title: "GD Application Draft",
    bnTitle: "জিডি ড্রাফট (থানা)",
    description: "Lost NID/Certificate/Passport GD draft & A4 print.",
    href: "/tools/gd-draft",
    category: "document",
    badge: "Free",
    iconName: "FileText",
  },

  // 4. Business & Daily (3)
  {
    id: "auto-invoice",
    title: "Auto Invoice",
    bnTitle: "অটো ইনভয়েস",
    description: "Create shop cash memos & A4/receipt invoices.",
    href: "/tools/auto-invoice",
    category: "business",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/auto-invoice.png",
    iconName: "Calculator",
  },
  {
    id: "it-hisab",
    title: "IT Hisab",
    bnTitle: "আইটি হিসাব",
    description: "Daily shop income & expense ledger tracker.",
    href: "/tools/it-hisab",
    category: "business",
    badge: "Free",
    tag: "জনপ্রিয়",
    isPremium: true,
    iconImage: "/tool-icons/it-hisab.png",
    iconName: "Calculator",
  },
  {
    id: "todo-list",
    title: "Todo List",
    bnTitle: "মনে রাখুন",
    description: "Track pending customer orders & reminders.",
    href: "/tools/todo-list",
    category: "business",
    badge: "Free",
    tag: "জনপ্রিয়",
    iconImage: "/tool-icons/todo.png",
    iconName: "CheckSquare",
  },

  // 5. Quick Access (4)
  {
    id: "image-resizer",
    title: "Image Resizer & Crop",
    bnTitle: "ইমেজ রিসাইজার",
    description: "Resize to 300×300px or 300×80px for job applications.",
    href: "/tools/image-resizer",
    category: "quick",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/image-resizer.png",
    iconName: "Crop",
  },
  {
    id: "voter-slip",
    title: "Voter Slip",
    bnTitle: "ভোটার স্লিপ তৈরি",
    description: "Generate printable voter slip cards.",
    href: "/tools/voter-slip",
    category: "quick",
    badge: "Free",
    tag: "নতুন",
    isPremium: true,
    iconImage: "/tool-icons/make-voter-slip.png",
    iconName: "CreditCard",
  },
  {
    id: "prompt-studio",
    title: "Prompt Studio",
    bnTitle: "প্রম্পট স্টুডিও",
    description: "Ready AI prompts for formal dress, photo & design.",
    href: "/tools/prompt-studio",
    category: "quick",
    badge: "Free",
    tag: "নতুন",
    iconImage: "/tool-icons/ai-prompt.png",
    iconName: "Sparkles",
  },
  {
    id: "qr-print-inbox",
    title: "QR Print Inbox",
    bnTitle: "QR প্রিন্ট ইনবক্স",
    description: "Receive customer photos, NID & PDFs via QR & 1-click print.",
    href: "/tools/qr-print-inbox",
    category: "quick",
    badge: "Free",
    tag: "নতুন",
    iconName: "Link2",
  },
  {
    id: "important-links",
    title: "Important Links",
    bnTitle: "গুরুত্বপূর্ণ লিংক",
    description: "NID, Birth Reg, Passport, Land & Education links.",
    href: "/tools/important-links",
    category: "quick",
    badge: "Free",
    iconName: "Link2",
  },
];
