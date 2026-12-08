import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const JOBS_SEED = [
  {
    org: "স্বাস্থ্য প্রকৌশল অধিদপ্তর নিয়োগ-2",
    post: "কম্পিউটার অপারেটর, উচ্চমান সহকারী + ২ টি পদ",
    vacancies: "১১২ জন",
    category: "সরকারি",
    startDate: "2026-12-10T10:00:00+06:00",
    endDate: "2026-12-31T16:00:00+06:00",
    deadline: "31 Dec 2026, 04:00 PM",
    url: "http://hed.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/hed",
  },
  {
    org: "স্বাস্থ্য প্রকৌশল অধিদপ্তর",
    post: "উচ্চমান সহকারী",
    vacancies: "২১ জন",
    category: "সরকারি",
    startDate: "2026-12-13T10:00:00+06:00",
    endDate: "2027-01-12T16:00:00+06:00",
    deadline: "12 Jan 2027, 04:00 PM",
    url: "http://dphe.teletalk.com.bd/dpheV2/",
    noticeUrl: "https://itlancerbd.com/jobs/dphe",
  },
  {
    org: "বাংলাদেশ পুলিশ (এসআই)",
    post: "Cadet Sub-Inspector (Unarmed)",
    vacancies: "উল্লেখ নেই",
    category: "সরকারি",
    startDate: "2026-12-06T10:00:00+06:00",
    endDate: "2026-12-26T23:59:00+06:00",
    deadline: "26 Dec 2026, 11:59 PM",
    url: "http://police.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/bangladesh-police-cadet-sub-inspector-unarmed-2026",
  },
  {
    org: "সমাজকল্যাণ মন্ত্রণালয়",
    post: "সাঁট-মুদ্রাক্ষরিক কাম কম্পিউটার অপারেটর, কম্পিউটার অপারেটর + ৫ টি পদ",
    vacancies: "৩৩ জন",
    category: "সরকারি",
    startDate: "2026-11-30T10:00:00+06:00",
    endDate: "2026-12-20T17:00:00+06:00",
    deadline: "20 Dec 2026, 05:00 PM",
    url: "https://msw.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/msw-job-circular-2026",
  },
  {
    org: "বিয়াম ফাউন্ডেশন",
    post: "সহকারী শিক্ষক (গণিত), অফিস সহকারী কাম-কম্পিউটার অপারেটর + ২০ টি পদ",
    vacancies: "৬৫ জন",
    category: "সরকারি",
    startDate: "2026-12-01T10:00:00+06:00",
    endDate: "2026-12-24T17:00:00+06:00",
    deadline: "24 Dec 2026, 05:00 PM",
    url: "http://biam.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/biam-job-circular-2026",
  },
  {
    org: "পল্লী উন্নয়ন ও সমবায় বিভাগ",
    post: "চিত্র শিল্পী, টেলিফোন অপারেটর + ২ টি পদ",
    vacancies: "১৬ জন",
    category: "সরকারি",
    startDate: "2026-12-01T10:00:00+06:00",
    endDate: "2026-12-20T17:00:00+06:00",
    deadline: "20 Dec 2026, 05:00 PM",
    url: "https://rda.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/rda-development-govt",
  },
  {
    org: "পোস্টমাস্টার জেনারেল-এর কার্যালয় 1",
    post: "পোস্টম্যান, মেইল গার্ড + ৯ টি পদ",
    vacancies: "২৯৫ জন",
    category: "সরকারি",
    startDate: "2026-11-30T10:00:00+06:00",
    endDate: "2026-12-30T17:00:00+06:00",
    deadline: "30 Dec 2026, 05:00 PM",
    url: "https://pmgcc.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/post-master2",
  },
  {
    org: "পোস্টমাস্টার জেনারেল-এর কার্যালয় 2",
    post: "সাঁটমুদ্রাক্ষরিক-কাম-কম্পিউটার অপারেটর, উচ্চমান সহকারী + ৬ টি পদ",
    vacancies: "১৯৫ জন",
    category: "সরকারি",
    startDate: "2026-11-30T10:00:00+06:00",
    endDate: "2026-12-30T17:00:00+06:00",
    deadline: "30 Dec 2026, 05:00 PM",
    url: "https://pmgcc.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/post-master1",
  },
  {
    org: "রুরাল পাওয়ার কোম্পানি লিমিটেড",
    post: "সহকারী প্রকৌশলী, উপ-সহকারী প্রকৌশলী ও অন্যান্য পদ",
    vacancies: "৭৪৬ জন",
    category: "সরকারি",
    startDate: "2026-11-27T10:00:00+06:00",
    endDate: "2026-12-27T17:00:00+06:00",
    deadline: "27 Dec 2026, 05:00 PM",
    url: "https://rpcl.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/rpcl-job-circular-2026",
  },
  {
    org: "জাতীয় নিরাপত্তা গোয়েন্দা অধিদপ্তর (NSI)",
    post: "সহকারী পরিচালক, টেলিফোন ইঞ্জিনিয়ার + ১৫ টি পদ",
    vacancies: "৭৪৬ জন",
    category: "সরকারি",
    startDate: "2026-12-03T08:00:00+06:00",
    endDate: "2026-12-23T20:00:00+06:00",
    deadline: "23 Dec 2026, 08:00 PM",
    url: "http://ndr.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/ndr-job-circular-2026",
  },
  {
    org: "বাংলাদেশ পানি উন্নয়ন বোর্ড",
    post: "সহকারী পরিচালক (প্রশাসন), ওয়ার্ক এসিস্ট্যান্ট + ২ টি পদ",
    vacancies: "৮৭৯ জন",
    category: "সরকারি",
    startDate: "2026-12-03T09:00:00+06:00",
    endDate: "2027-01-04T16:00:00+06:00",
    deadline: "04 Jan 2027, 04:00 PM",
    url: "https://jobs.bwdb.gov.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/bwdb-job-circular-2026",
  },
  {
    org: "বাংলাদেশ সেনাবাহিনী",
    post: "সৈনিক - সাধারণ ট্রেড (GD), সৈনিক - টেকনিক্যাল ট্রেড (TT)",
    vacancies: "উল্লেখ নেই",
    category: "সরকারি",
    startDate: "2026-12-01T00:00:00+06:00",
    endDate: "2027-01-31T23:59:00+06:00",
    deadline: "31 Jan 2027, 11:59 PM",
    url: "http://sainik.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/bangladesh-army-sainik-circular-2026",
  },
  {
    org: "বাংলাদেশ রপ্তানী প্রক্রিয়াকরণ এলাকা কর্তৃপক্ষ",
    post: "নিরাপত্তা কর্মকর্তা, নিরাপত্তা প্রহরী + ১ টি পদ",
    vacancies: "৩৩২ জন",
    category: "সরকারি",
    startDate: "2026-11-24T10:37:00+06:00",
    endDate: "2026-12-24T17:00:00+06:00",
    deadline: "24 Dec 2026, 05:00 PM",
    url: "https://bepza.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/bepza-epz",
  },
  {
    org: "কৃষি বিপনন অধিদপ্তর",
    post: "কম্পিউটার অপারেটর ও মাঠ পর্যায়ের বিভিন্ন পদ",
    vacancies: "৯৭ জন",
    category: "সরকারি",
    startDate: "2026-11-16T09:00:00+06:00",
    endDate: "2026-12-10T17:00:00+06:00",
    deadline: "10 Dec 2026, 05:00 PM",
    url: "https://dam.teletalk.com.bd/circulars.php",
    noticeUrl: "https://itlancerbd.com/jobs/dam-job-circular-2026",
  },
  {
    org: "বাংলাদেশ ডাক বিভাগ",
    post: "জুনিয়র অ্যাকাউন্ট্যান্ট, ইন্সপেক্টর অব পোস্ট অফিস + ১০ টি পদ",
    vacancies: "১৬৯ জন",
    category: "সরকারি",
    startDate: "2026-11-10T10:00:00+06:00",
    endDate: "2026-12-10T17:00:00+06:00",
    deadline: "10 Dec 2026, 05:00 PM",
    url: "http://dgbpo.teletalk.com.bd/",
    noticeUrl: "https://itlancerbd.com/jobs/dgbpo-teletalk-com-bd-dgbpo2026-docs-20261108-pdf",
  },
  {
    org: "বাংলাদেশ ব্যাংক (ব্যাংকার্স সিলেকশন)",
    post: "সিনিয়র অফিসার (জেনারেল) - সমন্বিত ৯ ব্যাংক",
    vacancies: "৯২২ জন",
    category: "সরকারি",
    startDate: "2026-11-01T10:00:00+06:00",
    endDate: "2026-12-01T23:59:00+06:00",
    deadline: "01 Dec 2026, 11:59 PM",
    url: "https://erecruitment.bb.org.bd/",
    noticeUrl: "https://erecruitment.bb.org.bd/",
  },
  {
    org: "প্রাথমিক শিক্ষা অধিদপ্তর (DPE)",
    post: "সহকারী শিক্ষক নিয়োগ (বিশেষ কোটা)",
    vacancies: "১৪৫ জন",
    category: "সরকারি",
    startDate: "2026-10-20T10:00:00+06:00",
    endDate: "2026-11-30T17:00:00+06:00",
    deadline: "30 Nov 2026, 05:00 PM",
    url: "http://dpe.teletalk.com.bd/",
    noticeUrl: "http://dpe.teletalk.com.bd/",
  },
  {
    org: "বাংলাদেশ রেলওয়ে",
    post: "সহকারী স্টেশন মাস্টার ও পয়েন্টসম্যান",
    vacancies: "৪১০ জন",
    category: "সরকারি",
    startDate: "2026-10-15T10:00:00+06:00",
    endDate: "2026-11-25T17:00:00+06:00",
    deadline: "25 Nov 2026, 05:00 PM",
    url: "http://br.teletalk.com.bd/",
    noticeUrl: "http://br.teletalk.com.bd/",
  },
];

async function main() {
  const adminHash = await bcrypt.hash("admin123", 10);
  const shopHash = await bcrypt.hash("shop123", 10);

  await prisma.user.upsert({
    where: { email: "admin@revus.com" },
    update: { shopCode: "ADMIN-01" },
    create: {
      name: "Super Admin",
      email: "admin@revus.com",
      phone: "01700000000",
      shopCode: "ADMIN-01",
      passwordHash: adminHash,
      role: "ADMIN",
      credits: 1000,
      plan: "PRO",
    },
  });

  await prisma.user.upsert({
    where: { email: "shop@revus.com" },
    update: { shopCode: "FOYSAL-01" },
    create: {
      name: "Foysal Digital Studio",
      email: "shop@revus.com",
      phone: "01711111111",
      shopCode: "FOYSAL-01",
      passwordHash: shopHash,
      role: "USER",
      credits: 25,
      plan: "FREE",
    },
  });

  await prisma.jobCircular.deleteMany({});
  await prisma.jobCircular.createMany({ data: JOBS_SEED });

  const LINKS_SEED = [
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
      title: "মুক্তিযোদ্ধা জামুকা নোটিশ",
      desc: "জামুকার প্রকাশিত বিজ্ঞপ্তি ও নোটিশ দেখুন।",
      cat: "মুক্তিযোদ্ধা",
      image: "/link-icons/fbde0cc842e10e2092f69de7.png",
      url: "https://jamuka.gov.bd/site/view/notices",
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
  ];

  for (const l of LINKS_SEED) {
    await prisma.importantLink.upsert({
      where: { url: l.url },
      update: l,
      create: l,
    });
  }

  console.log("Seeded admin@revus.com, shop@revus.com, jobs & important links");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
