// StoryVoice 요금제 설정 — 가격·한도는 이 파일 한 곳에서만 바꿉니다. (기준: 기획 페이지 7장 '세 단계 요금제', 11/28)
// 카피에는 한도를 없애는 듯한 과장 표현은 쓰지 않습니다(기획 7장).
export const TIERS_CONFIG = {
  // 결제 대신 이 기기에서 요금제를 바꿔 보는 '테스트 결제' 스위치를 보여 줄지. 실제 결제를 붙여 출시할 때는 false.
  testPurchase: true,
  currency: "KRW",
  order: ["free", "adfree", "pro"],
  free: {
    id: "free", name: "무료", price: { month: 0, year: 0 },
    // 앱(APK): 하루 booksPerDay권, 부모 모드 보상형 광고 1편마다 +booksPerRewardedAd권, 하루 rewardedAdsPerDay번까지. (웹은 광고가 없어 한도도 두지 않음)
    booksPerDay: 2, rewardedAdsPerDay: 3, booksPerRewardedAd: 1,
    rerollsPerBook: null, rerollsPerDay: null,   // null = 한도 없음(내 키 한도 안에서)
    watermark: true, pdf: false,
  },
  adfree: {
    id: "adfree", name: "광고 제거", price: { month: 2900, year: 29000 },
    booksPerDay: 1, booksPerMonth: 15, rerollsPerBook: 2, rerollsPerDay: 3,
    watermark: false, pdf: false,
    productIds: { month: "sv_adfree_monthly", year: "sv_adfree_yearly" },   // Google Play 정기결제 상품 ID(나중에 Play Console에서 같은 이름으로 만들기)
  },
  pro: {
    id: "pro", name: "Pro", price: { month: 6900, year: 69000 },
    booksPerDay: 2, booksPerMonth: 30, rerollsPerBook: 3, rerollsPerDay: 5,
    watermark: false, pdf: true,
    productIds: { month: "sv_pro_monthly", year: "sv_pro_yearly" },
    comingSoon: ["클라우드 동기화", "가족 공유"],   // 서버가 생긴 뒤에 열기. 지금은 '준비 중'으로만 표시
  },
  watermarkText: "StoryVoice",
};
