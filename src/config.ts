export const SITE = {
  website: "https://4beshinji.com/",
  author: "Shinji",
  profile: undefined,
  desc: "閉塞した社会に一石を投じる活動を記録する、日本語の個人ブログ。",
  title: "SlingStoneLOG",
  ogImage: "astropaper-og.jpg",
  lightAndDarkMode: true,
  postPerIndex: 4,
  postPerPage: 4,
  showArchives: true,
  showBackButton: true, // show back button in post detail
  editPost: {
    enabled: false,
    text: "Edit page",
    url: "",
  },
  dynamicOgImage: true,
  dir: "ltr", // "rtl" | "auto"
  lang: "ja",
  timezone: "Asia/Tokyo",
} as const;
