import { createContext, useContext, useEffect, useMemo, useState } from "react";

const translations = {
  en: {
    appName: "School Management",
    dashboard: "Dashboard",
    overview: "Overview of your school management system",
    mainMenu: "MAIN MENU",
    logout: "Logout",
    notifications: "Notifications",
    calendar: "Calendar",
    announcements: "Announcements",
    chat: "Chat",
    performance: "Performance",
    parentPortal: "Parent Portal",
    homework: "Homework",
    onlineClass: "Online Class",
    welcomeBack: "Welcome back",
    welcomeSubtitle: "Here is what's happening in your school today.",
    signIn: "Sign in to your account",
    signInSubtitle: "Enter your credentials to access your dashboard.",
    emailAddress: "Email Address",
    password: "Password",
    show: "Show",
    hide: "Hide",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    signInButton: "Sign In",
    signingIn: "Signing in...",
    passwordRecovery: "Password recovery will be added soon.",
    welcomeLabel: "WELCOME BACK",
    featuresStudent: "Student Management",
    featuresTeacher: "Teacher Management",
    featuresAttendance: "Attendance & Results",
    featuresSecure: "Secure Role-Based Access",
    loginError: "Please enter your email and password.",
    loginFailed: "Login failed. Please check your email and password.",
    passwordTooShort: "Password must be at least 8 characters.",
    loginLocked: "Too many failed attempts. Try again in {seconds} seconds.",
    language: "Language",
    students: "Students",
    teachers: "Teachers",
    classes: "Classes",
    subjects: "Subjects",
    attendance: "Attendance",
    examinations: "Examinations",
    results: "Results",
    fees: "Fees",
    reports: "Reports",
    onlineClass: "Online Class",
    parentPortal: "Parent Portal",
    homework: "Homework",
    schoolOverview: "School Overview",
    currentStatistics: "Current statistics from your database",
    refresh: "Refresh",
    statisticsUnavailable: "Statistics unavailable",
    studentRecords: "Manage student records",
    recordAttendance: "Record daily attendance",
    manageExams: "Manage exams and marks",
    viewResults: "View student results",
    scheduleClasses: "Schedule virtual classes",
    trackSchoolUpdates: "Track school updates and parent access",
    reviewAssignments: "Submit and review assignments",
  },
  ps: {
    appName: "د ښوونځي مدیریت",
    dashboard: "ډشبورډ",
    overview: "د ښوونځي مدیریت سیسټم ژور لید",
    mainMenu: "اصلي مینو",
    logout: "وتل",
    notifications: "خبرتیاوې",
    calendar: "کیلنڈر",
    announcements: "اعلامیه ها",
    chat: "چت",
    performance: "کارایی",
    parentPortal: "د والدین پورټل",
    homework: "د منزل اعمال",
    onlineClass: "آنلاین کلاس",
    welcomeBack: "نه ښه راغلاست",
    welcomeSubtitle: "دا چې نن ورځي په ښوونځي کې پیښیږي.",
    signIn: "په حساب کې ننوزئ",
    signInSubtitle: "د ډاشبورډ لیدلو لپاره خپل مشخصات ولیکئ.",
    emailAddress: "بریښنالیک",
    password: "پاسورډ",
    show: "ښودل",
    hide: "پټول",
    rememberMe: "یادونه خامخا",
    forgotPassword: "پاسورډ هیر شوی؟",
    signInButton: "ننوتل",
    signingIn: "ننوتل کیږي...",
    passwordRecovery: "د پاسورډ بیا رغونه به به زودی اضافه شي.",
    welcomeLabel: "بیا ښه راغلاست",
    featuresStudent: "د زده کونکو مدیریت",
    featuresTeacher: "د ښوومندونو مدیریت",
    featuresAttendance: "حضور او پایلې",
    featuresSecure: "امنیتي رول-بنیاد شوی لاسرسی",
    loginError: "مهربانی وکړئ ایمیل او پاسورډ داخل کړئ.",
    loginFailed: "ننوتل ناکام شو. مهربانی وکړئ بریښنالیک او پاسورډ چک کړئ.",
    passwordTooShort: "پاسورډ باید لږ تر لږه ۸ کرکټرونه ولري.",
    loginLocked: "د ناسم پاسورډ له امله ننوتل بند دي. {seconds} ثانیې وروسته بیا هڅه وکړئ.",
    language: "ژبه",
    students: "زده کوونکي",
    teachers: "ښوومندونه",
    classes: "کلاسونه",
    subjects: "مضامین",
    attendance: "حضور",
    examinations: "امتحانات",
    results: "پایلې",
    fees: "فیسونه",
    reports: "راپورونه",
    onlineClass: "آنلاین کلاس",
    parentPortal: "د والدین پورټل",
    homework: "د منزل اعمال",
    schoolOverview: "د ښوونځي کتنه",
    currentStatistics: "د اݰبیس څخه اوسنی شمیره",
    refresh: "تازه کول",
    statisticsUnavailable: "شمیرنه شتون نلري",
    studentRecords: "د زده کوونکو ریکارډونه مدیریت کړئ",
    recordAttendance: "روزانه حضور ثبت کړئ",
    manageExams: "امتحانات او نمرې مدیریت کړئ",
    viewResults: "د زده کوونکو پایلې وګورئ",
    scheduleClasses: "مجازی کلاسونه پلان کړئ",
    trackSchoolUpdates: "د ښوونځي تازه معلومات او والدین لاسرسی تعقیب کړئ",
    reviewAssignments: "تکلیفونه وسپاري او بیاکتنه وکړئ",
  },
  fa: {
    appName: "سیستم مدیریت مدرسه",
    dashboard: "داشبورد",
    overview: "نمای کلی سیستم مدیریت مدرسه",
    mainMenu: "منوی اصلی",
    logout: "خروج",
    notifications: "پیام‌ها",
    calendar: "تقویم",
    announcements: "اطلاعیه‌ها",
    chat: "گفتگو",
    performance: "عملکرد",
    parentPortal: "پورتال والدین",
    homework: "تکالیف",
    onlineClass: "کلاس آنلاین",
    welcomeBack: "خوش آمدید",
    welcomeSubtitle: "در حال حاضر رویدادهای مدرسه را اینجا ببینید.",
    signIn: "وارد حساب خود شوید",
    signInSubtitle: "برای دسترسی به داشبورد، اطلاعات خود را وارد کنید.",
    emailAddress: "آدرس ایمیل",
    password: "رمز عبور",
    show: "نمایش",
    hide: "مخفی",
    rememberMe: "مرا به خاطر بسپار",
    forgotPassword: "رمز عبور را فراموش کرده‌اید؟",
    signInButton: "ورود",
    signingIn: "در حال ورود...",
    passwordRecovery: "بازیابی رمز عبور به زودی اضافه می‌شود.",
    welcomeLabel: "خوش آمدید",
    featuresStudent: "مدیریت دانش‌آموزان",
    featuresTeacher: "مدیریت معلمان",
    featuresAttendance: "حضور و نمرات",
    featuresSecure: "دسترسی امن مبتنی بر نقش",
    loginError: "لطفاً ایمیل و رمز عبور را وارد کنید.",
    loginFailed: "ورود ناموفق بود. لطفاً ایمیل و رمز عبور را بررسی کنید.",
    passwordTooShort: "رمز عبور باید حداقل ۸ نویسه داشته باشد.",
    loginLocked: "به دلیل تلاش‌های ناموفق، ورود موقتاً بسته است. {seconds} ثانیه دیگر دوباره تلاش کنید.",
    language: "زبان",
    students: "دانش‌آموزان",
    teachers: "معلمان",
    classes: "کلاس‌ها",
    subjects: "دروس",
    attendance: "حضور",
    examinations: "امتحانات",
    results: "نتایج",
    fees: "شهریه",
    reports: "گزارش‌ها",
    onlineClass: "کلاس آنلاین",
    parentPortal: "پورتال والدین",
    homework: "تکالیف",
    schoolOverview: "نمای کلی مدرسه",
    currentStatistics: "آمار فعلی از پایگاه داده",
    refresh: "تازه‌سازی",
    statisticsUnavailable: "آمار در دسترس نیست",
    studentRecords: "مدیریت سوابق دانش‌آموزان",
    recordAttendance: "ثبت حضور روزانه",
    manageExams: "مدیریت امتحانات و نمرات",
    viewResults: "مشاهده نتایج دانش‌آموزان",
    scheduleClasses: "برنامه‌ریزی کلاس‌های مجازی",
    trackSchoolUpdates: "پیگیری به‌روزرسانی‌های مدرسه و دسترسی والدین",
    reviewAssignments: "ارسال و بررسی تکالیف",
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem("school-language");
      return saved ? JSON.parse(saved) : "en";
    } catch (error) {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "fa" ? "rtl" : "ltr";
    localStorage.setItem("school-language", JSON.stringify(language));
  }, [language]);

  const t = (key) => { 
    return translations[language]?.[key] ?? translations.en[key] ?? key;
  };

  const value = useMemo(() => ({
    language,
    setLanguage,
    t,
    languages: [
      { value: "en", label: "English" },
      { value: "ps", label: "Pashto" },
      { value: "fa", label: "Dari" },
    ],
  }), [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }

  return context;
}
