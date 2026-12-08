export interface SeedJobItem {
  org: string;
  post: string;
  vacancies: string;
  deadline: string;
  logo: string;
  noticeUrl: string;
  url: string;
}

export interface ImportantLinkItem {
  title: string;
  desc: string;
  cat: string;
  image?: string;
  url: string;
}

export const ITLANCER_JOBS: SeedJobItem[] = [
  {
    org: "স্বাস্থ্য প্রকৌশল অধিদপ্তর (HED)",
    post: "কম্পিউটার অপারেটর, উচ্চমান সহকারী, গাড়ি চালক, অফিস সহায়ক",
    vacancies: "১১২ জন",
    deadline: "৩১ ডিসেম্বর ২০২৬",
    logo: "/job-logos/hed.png",
    noticeUrl: "https://hed.portal.gov.bd/",
    url: "http://hed.teletalk.com.bd/",
  },
  {
    org: "জনস্বাস্থ্য প্রকৌশল অধিদপ্তর (DPHE)",
    post: "উচ্চমান সহকারী",
    vacancies: "২১ জন",
    deadline: "১২ জানুয়ারি ২০২৭",
    logo: "/job-logos/dphe.png",
    noticeUrl: "https://dphe.gov.bd/",
    url: "http://dphe.teletalk.com.bd/dpheV2/",
  },
  {
    org: "বাংলাদেশ পুলিশ (এসআই)",
    post: "Cadet Sub-Inspector (Unarmed)",
    vacancies: "উল্লেখ নেই",
    deadline: "২৬ ডিসেম্বর ২০২৬",
    logo: "/job-logos/bangladesh-police-cadet-sub-inspector-unarmed-2026.png",
    noticeUrl: "https://www.police.gov.bd/storage/upload/announcement/fAoL5WHbrF6mScJ71H4H1uNu.pdf",
    url: "http://police.teletalk.com.bd",
  },
  {
    org: "সমাজকল্যাণ মন্ত্রণালয়",
    post: "কম্পিউটার অপারেটর, ক্যাশিয়ার, ডাটা এন্ট্রি অপারেটর, অফিস সহায়ক",
    vacancies: "৩৩ জন",
    deadline: "২০ ডিসেম্বর ২০২৬",
    logo: "/job-logos/msw-job-circular-2026.png",
    noticeUrl: "https://msw.teletalk.com.bd/",
    url: "https://msw.teletalk.com.bd",
  },
  {
    org: "বিয়াম ফাউন্ডেশন (BIAM)",
    post: "সহকারী শিক্ষক, অফিস সহকারী কাম-কম্পিউটার অপারেটর, অধ্যক্ষ",
    vacancies: "৬৫ জন",
    deadline: "২৪ ডিসেম্বর ২০২৬",
    logo: "/job-logos/biam-job-circular-2026.png",
    noticeUrl: "https://biam.teletalk.com.bd/biam2026/docs/Biam_Circular_2026.pdf",
    url: "http://biam.teletalk.com.bd",
  },
  {
    org: "পল্লী উন্নয়ন ও সমবায় বিভাগ (RDA)",
    post: "চিত্র শিল্পী, টেলিফোন অপারেটর, গাড়ী চালক, নিরাপত্তা প্রহরী",
    vacancies: "১৬ জন",
    deadline: "২০ ডিসেম্বর ২০২৬",
    logo: "/job-logos/rda-development-govt.png",
    noticeUrl: "https://rda.teletalk.com.bd/rda_2026/docs/RDA20261116.pdf",
    url: "https://rda.teletalk.com.bd/",
  },
  {
    org: "পোস্টমাস্টার জেনারেল-এর কার্যালয়",
    post: "পোস্টম্যান, মেইল গার্ড, স্ট্যাম্প ভেন্ডার, রানার, অফিস সহায়ক",
    vacancies: "২৯৫ জন",
    deadline: "৩০ ডিসেম্বর ২০২৬",
    logo: "/job-logos/post-master2.png",
    noticeUrl: "https://pmgcc.bdpost.gov.bd/",
    url: "https://pmgcc.teletalk.com.bd/",
  },
  {
    org: "পোস্টমাস্টার জেনারেল-এর কার্যালয় (ইউনিট-২)",
    post: "সাঁটমুদ্রাক্ষরিক, উচ্চমান সহকারী, ক্যাশিয়ার, পোস্টাল অপারেটর",
    vacancies: "১৯৫ জন",
    deadline: "৩০ ডিসেম্বর ২০২৬",
    logo: "/job-logos/post-master1.png",
    noticeUrl: "https://pmgcc.bdpost.gov.bd/",
    url: "https://pmgcc.teletalk.com.bd/",
  },
  {
    org: "রুরাল পাওয়ার কোম্পানি লিমিটেড (RPCL)",
    post: "বিভিন্ন টেকনিক্যাল ও প্রশাসনিক পদ",
    vacancies: "৭৪৬ জন",
    deadline: "২৭ ডিসেম্বর ২০২৬",
    logo: "/job-logos/rpcl-job-circular-2026.jpg",
    noticeUrl: "https://rpcl.teletalk.com.bd/",
    url: "https://rpcl.teletalk.com.bd/",
  },
  {
    org: "জাতীয় নিরাপত্তা গোয়েন্দা অধিদপ্তর (NSI)",
    post: "সহকারী পরিচালক, ফিল্ড অফিসার, কম্পিউটার অপারেটর, ওয়্যারলেস অপারেটর",
    vacancies: "৭৪৬ জন",
    deadline: "২৩ ডিসেম্বর ২০২৬",
    logo: "/job-logos/ndr-job-circular-2026.jpg",
    noticeUrl: "http://ndr.teletalk.com.bd",
    url: "http://ndr.teletalk.com.bd",
  },
  {
    org: "বাংলাদেশ পানি উন্নয়ন বোর্ড (BWDB)",
    post: "সহকারী পরিচালক, ওয়ার্ক অ্যাসিস্ট্যান্ট, হিসাব করণিক, অফিস সহায়ক",
    vacancies: "৮৭৯ জন",
    deadline: "০৪ জানুয়ারি ২০২৭",
    logo: "/job-logos/bwdb-job-circular-2026.png",
    noticeUrl: "https://en.bwdb.gov.bd/archive/pdf/20146.pdf",
    url: "https://jobs.bwdb.gov.bd/",
  },
  {
    org: "বাংলাদেশ সেনাবাহিনী",
    post: "সৈনিক - সাধারণ ট্রেড (GD) ও টেকনিক্যাল ট্রেড (TT)",
    vacancies: "উল্লেখ নেই",
    deadline: "৩১ জানুয়ারি ২০২৭",
    logo: "/job-logos/bangladesh-army-sainik-circular-2026.png",
    noticeUrl: "http://sainik.teletalk.com.bd",
    url: "http://sainik.teletalk.com.bd",
  },
  {
    org: "বাংলাদেশ রপ্তানী প্রক্রিয়াকরণ এলাকা (BEPZA)",
    post: "নিরাপত্তা কর্মকর্তা, নিরাপত্তা প্রহরী, অফিস সহায়ক",
    vacancies: "৩৩২ জন",
    deadline: "২৪ ডিসেম্বর ২০২৬",
    logo: "/job-logos/bepza-epz.png",
    noticeUrl: "https://bepza.gov.bd/",
    url: "https://bepza.teletalk.com.bd/",
  },
  {
    org: "চট্টগ্রাম বন্দর কর্তৃপক্ষ (CPA)",
    post: "বিভিন্ন গ্রেডের পদ",
    vacancies: "৩৯৩ জন",
    deadline: "চলমান",
    logo: "/job-logos/chittagong-port.jpg",
    noticeUrl: "https://cpa.gov.bd/",
    url: "https://cpadigital.gov.bd:5302/show-dtl-list?cir_id=26110705",
  },
  {
    org: "কৃষি বিপণন অধিদপ্তর (DAM)",
    post: "বিভিন্ন পদ",
    vacancies: "৯৭ জন",
    deadline: "চলমান",
    logo: "/job-logos/dam-job-circular-2026.png",
    noticeUrl: "https://dam.teletalk.com.bd/docs/DAM20261109.pdf",
    url: "https://dam.teletalk.com.bd/circulars.php",
  },
  {
    org: "বাংলাদেশ ডাক বিভাগ (DGBPO)",
    post: "জুনিয়র অ্যাকাউন্ট্যান্ট, ইন্সপেক্টর অব পোস্ট অফিস, কম্পিউটার অপারেটর",
    vacancies: "১৬৯ জন",
    deadline: "চলমান",
    logo: "/job-logos/dgbpo-teletalk-com-bd-dgbpo2026-docs-20261108-pdf.jpg",
    noticeUrl: "http://dgbpo.teletalk.com.bd/dgbpo2026/docs/20261108.pdf",
    url: "http://dgbpo.teletalk.com.bd",
  },
];

export const ITLANCER_LINKS: ImportantLinkItem[] = [
  {
    title: "জাতীয় পরিচয়পত্র নতুন আবেদন",
    desc: "জাতীয় পরিচয়পত্রের নতুন আবেদন, সংশোধন ও পুনঃইস্যুর সেবা নিন।",
    cat: "জাতীয় পরিচয় পত্র",
    image: "/link-icons/e5e7183646f63cccef6ac81c.png",
    url: "https://services.nidw.gov.bd/nid-pub/",
  },
  {
    title: "পাসপোর্টের অবস্থান যাচাই",
    desc: "ই-পাসপোর্ট আবেদনের বর্তমান অবস্থা যাচাই করুন।",
    cat: "পাসপোর্ট",
    image: "/link-icons/ddc31f2d972cb618bf309eb4.png",
    url: "https://www.epassport.gov.bd/authorization/application-status",
  },
  {
    title: "ইডুকেশন বোর্ড রেজাল্ট JSC-SSC-HSC-BTEB",
    desc: "JSC, SSC, HSC ও BTEB পরীক্ষার ফলাফল অনুসন্ধান করুন।",
    cat: "রেজাল্ট",
    url: "http://www.educationboardresults.gov.bd/",
  },
  {
    title: "টিন সার্টিফিকেট ডাউনলোড (e-TIN)",
    desc: "নিজের TIN সার্টিফিকেট দেখতে বা ডাউনলোড করতে লগইন করুন।",
    cat: "ভ্যাট / ই-টিন",
    url: "https://secure.incometax.gov.bd/Registration/Login",
  },
  {
    title: "সৌদি আরব মোফা চেক (MOFA)",
    desc: "সৌদি আরবের MOFA ভিসা তথ্য অনুসন্ধান করুন।",
    cat: "ভিসা",
    image: "/link-icons/dd3d55479e4d2b421f5add51.jpg",
    url: "https://visa.mofa.gov.sa/visaperson/getapplicantdata",
  },
  {
    title: "বাসের টিকেট বুকিং (Shohoz)",
    desc: "সহজের মাধ্যমে অনলাইনে বাসের টিকিট বুক করুন।",
    cat: "টিকেট",
    image: "/link-icons/fec52a040f97c5708d285835.png",
    url: "https://www.shohoz.com/bus-tickets",
  },
  {
    title: "বিমান বাংলাদেশ এয়ার টিকেট",
    desc: "বিমান বাংলাদেশ এয়ারলাইন্সের ফ্লাইট ও টিকিট বুকিং সেবা নিন।",
    cat: "টিকেট",
    image: "/link-icons/dea741dd59f4c776ebbc4ccc.png",
    url: "https://www.biman-airlines.com/",
  },
  {
    title: "টিসিবি ওয়েবসাইট (TCB)",
    desc: "টিসিবির পণ্য ও সেবা সংক্রান্ত তথ্য দেখুন।",
    cat: "ভাতা",
    url: "https://tcbsheba.com/",
  },
  {
    title: "মুক্তিযোদ্ধা জামুকা নোটিশ",
    desc: "জামুকার প্রকাশিত বিজ্ঞপ্তি ও নোটিশ দেখুন।",
    cat: "মুক্তিযোদ্ধা",
    image: "/link-icons/fbde0cc842e10e2092f69de7.png",
    url: "https://jamuka.gov.bd/site/view/notices",
  },
  {
    title: "মুক্তিযোদ্ধা সমন্বিত তালিকা ডাউনলোড",
    desc: "মুক্তিযোদ্ধাদের সমন্বিত তালিকা দেখুন ও ডাউনলোড করুন।",
    cat: "মুক্তিযোদ্ধা",
    image: "/link-icons/fab8c0ae15cc2abd64146f05.png",
    url: "https://mis.molwa.gov.bd/combined-list",
  },
  {
    title: "মুক্তিযোদ্ধা কল্যাণ ট্রাস্ট",
    desc: "বাংলাদেশ মুক্তিযোদ্ধা কল্যাণ ট্রাস্টের তথ্য ও সেবা ব্যবহার করুন।",
    cat: "মুক্তিযোদ্ধা",
    image: "/link-icons/f9200e62a2c4e4ee5837f073.jpg",
    url: "https://tmis.bffwt.gov.bd/tatthoform/",
  },
  {
    title: "জন্ম ও মৃত্যু নিবন্ধন (BDRIS)",
    desc: "নতুন জন্ম নিবন্ধন আবেদন ও যাচাই।",
    cat: "জন্ম নিবন্ধন",
    url: "https://bdris.gov.bd/",
  },
  {
    title: "ভূমি উন্নয়ন কর ও খতিয়ান",
    desc: "অনলাইন খতিয়ান ও জমির খাজনা প্রদান।",
    cat: "ভূমি সেবা",
    url: "https://land.gov.bd/",
  },
  {
    title: "পুলিশ ক্লিয়ারেন্স (PCC)",
    desc: "অনলাইন পুলিশ ক্লিয়ারেন্স আবেদন।",
    cat: "পুলিশ",
    url: "https://pcc.police.gov.bd/",
  },
  {
    title: "BRTA ড্রাইভিং লাইসেন্স",
    desc: "লার্নার ও স্মার্ট কার্ড লাইসেন্স সেবা।",
    cat: "BRTA",
    url: "https://bsp.brta.gov.bd/",
  },
];
