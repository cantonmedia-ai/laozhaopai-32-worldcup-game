export const PRIZE_EXPIRY_ISO = "2026-09-30T15:59:59Z";

export type PrizeKey =
  | "grand_prize"
  | "second_prize"
  | "third_prize"
  | "fourth_prize"
  | "fifth_prize"
  | "sixth_prize"
  | "participant_reward";

export type RedemptionStatus = "available" | "redeemed" | "expired";

export type BilingualLine = {
  zh: string;
  en: string;
};

export type PrizeDefinition = {
  key: PrizeKey;
  tierZh: string;
  tierEn: string;
  nameZh: string;
  nameEn: string;
  value: number;
  image: string;
  conditions: BilingualLine[];
};

export type PublicPrizeResult = {
  name: string;
  prizeKey: PrizeKey;
  prize: PrizeDefinition;
  status: RedemptionStatus;
  redeemedAt: string | null;
  expiresAt: string;
};

export const PRIZE_CATALOG: Record<PrizeKey, PrizeDefinition> = {
  grand_prize: {
    key: "grand_prize",
    tierZh: "特等奖",
    tierEn: "Grand Prize",
    nameZh: "老招牌广西鲍鱼盆菜（6人份）",
    nameEn: "Canton Kitchen Guangxi Abalone Poon Choi for 6 Persons",
    value: 368,
    image: "/assets/vouchers/grand-prize-poon-choi.png",
    conditions: [
      { zh: "须至少提前3天预约。", en: "Booking must be made at least 3 days in advance." },
      { zh: "可通过线上预约系统预订，或直接联系门店。", en: "Book online or contact the outlet directly." },
      { zh: "仅限在指定门店堂食享用。", en: "Valid for dine-in at the designated outlet only." },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
    ],
  },
  second_prize: {
    key: "second_prize",
    tierZh: "二等奖",
    tierEn: "Second Prize",
    nameZh: "Jera Studio 赞助明星肖像体验",
    nameEn: "Celebrity Portrait Experience Sponsored by Jera Studio",
    value: 298,
    image: "/assets/vouchers/second-prize-jera-studio.png",
    conditions: [
      { zh: "Jera Studio 将直接联系得奖者。", en: "Jera Studio will contact the winner directly." },
      {
        zh: "预约日期、时间及体验安排以 Jera Studio 的确认为准。",
        en: "The appointment date, time and experience arrangements are subject to Jera Studio's confirmation.",
      },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
    ],
  },
  third_prize: {
    key: "third_prize",
    tierZh: "三等奖",
    tierEn: "Third Prize",
    nameZh: "TCWAY 赞助招牌马草鸡一只",
    nameEn: "One Whole Signature Ma Cho Chicken Sponsored by TCWAY",
    value: 135,
    image: "/assets/vouchers/third-prize-tcway-chicken.png",
    conditions: [
      { zh: "须至少提前1天预约。", en: "Booking must be made at least 1 day in advance." },
      { zh: "可通过线上预约系统预订，或直接联系门店。", en: "Book online or contact the outlet directly." },
      { zh: "仅限堂食，不适用于外带或外送。", en: "Valid for dine-in only. Not applicable for takeaway or delivery." },
      {
        zh: "每张得奖券可兑换招牌马草鸡一只。",
        en: "Each winning voucher is valid for one whole Signature Ma Cho Chicken.",
      },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
    ],
  },
  fourth_prize: {
    key: "fourth_prize",
    tierZh: "四等奖",
    tierEn: "Fourth Prize",
    nameZh: "燕遇美赞助现炖燕窝一罐",
    nameEn: "One Jar of Freshly Steamed Bird's Nest Sponsored by Yan Yu Mei",
    value: 38,
    image: "/assets/vouchers/fourth-prize-birds-nest.png",
    conditions: [
      { zh: "须至少提前1天预约。", en: "Booking must be made at least 1 day in advance." },
      { zh: "可通过线上预约系统预订，或直接联系门店。", en: "Book online or contact the outlet directly." },
      {
        zh: "每张得奖券可兑换现炖燕窝一罐。",
        en: "Each winning voucher is valid for one jar of freshly steamed bird's nest.",
      },
      { zh: "仅限在指定门店享用。", en: "Valid at the designated outlet only." },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
    ],
  },
  fifth_prize: {
    key: "fifth_prize",
    tierZh: "五等奖",
    tierEn: "Fifth Prize",
    nameZh: "老招牌RM50现金礼券",
    nameEn: "Canton Kitchen RM50 Cash Voucher",
    value: 50,
    image: "/assets/vouchers/fifth-prize-rm50.png",
    conditions: [
      { zh: "仅限堂食使用。", en: "Valid for dine-in only." },
      { zh: "最低消费为RM100。", en: "A minimum spend of RM100 is required." },
      { zh: "无须预约，可直接到门店使用。", en: "No advance booking is required. Walk-in redemption is allowed." },
      { zh: "每张礼券仅限使用一次。", en: "Each voucher can only be used once." },
      { zh: "不可兑换现金或找零。", en: "Not exchangeable for cash and no change will be given." },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
    ],
  },
  sixth_prize: {
    key: "sixth_prize",
    tierZh: "六等奖",
    tierEn: "Sixth Prize",
    nameZh: "老招牌招牌亚三酱一罐",
    nameEn: "One Jar of Canton Kitchen Signature Assam Sauce",
    value: 18,
    image: "/assets/vouchers/sixth-prize-assam-sauce.png",
    conditions: [
      { zh: "无须预约，可直接到指定门店领取。", en: "No advance booking is required. Walk-in redemption is allowed." },
      {
        zh: "每张得奖券可兑换招牌亚三酱一罐。",
        en: "Each winning voucher is valid for one jar of Signature Assam Sauce.",
      },
      { zh: "兑换时须出示有效得奖凭证。", en: "A valid winning voucher must be presented for redemption." },
      {
        zh: "须在指定兑换期限内领取，逾期作废。",
        en: "The prize must be collected within the stated redemption period.",
      },
    ],
  },
  participant_reward: {
    key: "participant_reward",
    tierZh: "参与奖",
    tierEn: "Participant Reward",
    nameZh: "RM20堂食礼券，最低消费RM60",
    nameEn: "RM20 Dine-in Voucher with RM60 Minimum Spend",
    value: 20,
    image: "/assets/vouchers/participant-reward-rm20.png",
    conditions: [
      { zh: "仅限堂食使用。", en: "Valid for dine-in only." },
      { zh: "最低消费为RM60。", en: "A minimum spend of RM60 is required." },
      { zh: "无须预约，可直接到门店使用。", en: "No advance booking is required. Walk-in redemption is allowed." },
      { zh: "每张礼券仅限使用一次。", en: "Each voucher can only be used once." },
      { zh: "不可兑换现金或找零。", en: "Not exchangeable for cash and no change will be given." },
      { zh: "兑换时须出示有效参与凭证。", en: "A valid participant voucher must be presented for redemption." },
    ],
  },
};

export const GENERAL_REDEMPTION_TERMS: BilingualLine[] = [
  {
    zh: "所有奖品及礼券不可兑换现金、转售或转让。",
    en: "All prizes and vouchers are not exchangeable for cash, resale or transfer.",
  },
  {
    zh: "每份奖品或礼券仅限兑换一次。",
    en: "Each prize or voucher can only be redeemed once.",
  },
  {
    zh: "得奖者须在指定有效期内完成预约或兑换，逾期作废。",
    en: "Winners must make their booking or redemption within the stated validity period.",
  },
  {
    zh: "所有预约须视门店座位、食材及供应情况而定。",
    en: "All bookings are subject to outlet availability, ingredients and stock.",
  },
  {
    zh: "礼券不可与其他优惠、折扣或促销同时使用。",
    en: "Vouchers cannot be used together with other promotions or discounts.",
  },
  {
    zh: "如有任何争议，老招牌及相关赞助商保留最终决定权。",
    en: "In the event of any dispute, Canton Kitchen and the respective sponsors reserve the right of final decision.",
  },
];

export function prizeKeyForRank(rank: number | null): PrizeKey {
  if (rank !== null && rank >= 1 && rank <= 2) return "grand_prize";
  if (rank !== null && rank >= 3 && rank <= 5) return "second_prize";
  if (rank !== null && rank >= 6 && rank <= 55) return "third_prize";
  if (rank !== null && rank >= 56 && rank <= 105) return "fourth_prize";
  if (rank !== null && rank >= 106 && rank <= 135) return "fifth_prize";
  if (rank !== null && rank >= 136 && rank <= 153) return "sixth_prize";
  return "participant_reward";
}

export function redemptionStatus(
  row: { redeemedAt: string | null; expiresAt: string },
  now = new Date(),
): RedemptionStatus {
  if (row.redeemedAt) return "redeemed";
  return now.getTime() > new Date(row.expiresAt).getTime() ? "expired" : "available";
}

export function maskParticipantName(name: string) {
  const value = name.trim();
  if (value.length <= 2) return value;
  return `${value[0]}${"*".repeat(value.length - 2)}${value.at(-1)}`;
}
