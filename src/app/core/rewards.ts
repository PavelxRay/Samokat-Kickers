import { RewardTier } from './models';

export const REWARD_TIERS: RewardTier[] = [
  {
    minScore: 0,
    title: 'Стартовый бонус',
    desc: 'Скидка 5% в столовой Московского Политеха',
    icon: 'pi pi-box',
    accent: '#9aa4b8'
  },
  {
    minScore: 120,
    title: 'Бронза',
    desc: 'Скидка 10% в столовой + стикерпак',
    icon: 'pi pi-shield',
    accent: '#cd7f32'
  },
  {
    minScore: 280,
    title: 'Серебро',
    desc: 'Скидка 15% + фирменный блокнот',
    icon: 'pi pi-star',
    accent: '#c0c7d6'
  },
  {
    minScore: 480,
    title: 'Золото',
    desc: 'Скидка 20% + мерч Московского Политеха',
    icon: 'pi pi-gift',
    accent: '#ffb020'
  },
  {
    minScore: 750,
    title: 'Легенда Политеха',
    desc: 'Максимальный бонус + приглашение на турнир',
    icon: 'pi pi-trophy',
    accent: '#ec2550'
  }
];

export function getReward(score: number): RewardTier {
  let current = REWARD_TIERS[0];
  for (const tier of REWARD_TIERS) {
    if (score >= tier.minScore) {
      current = tier;
    }
  }
  return current;
}

export function getNextReward(score: number): RewardTier | null {
  return REWARD_TIERS.find((tier) => tier.minScore > score) ?? null;
}
