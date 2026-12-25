export interface Prize {
  id: string;
  title: string;
  desc: string;
  icon: string;
  minPoints: number;
  accent: string;
}

export const PRIZES: Prize[] = [
  {
    id: 'discount-5',
    title: 'Скидка 5%',
    desc: 'на категорию «Продукты»',
    icon: 'pi pi-percentage',
    minPoints: 0,
    accent: '#ff8fb0'
  },
  {
    id: 'free-delivery',
    title: 'Бесплатная доставка',
    desc: 'на следующий заказ',
    icon: 'pi pi-truck',
    minPoints: 150,
    accent: '#4f8cff'
  },
  {
    id: 'discount-10',
    title: 'Скидка 10%',
    desc: 'на категорию «Готовая еда»',
    icon: 'pi pi-shopping-bag',
    minPoints: 300,
    accent: '#ffb020'
  },
  {
    id: 'discount-15',
    title: 'Скидка 15%',
    desc: 'на весь заказ',
    icon: 'pi pi-star',
    minPoints: 500,
    accent: '#9164c9'
  },
  {
    id: 'combo',
    title: 'Доставка + скидка 10%',
    desc: 'максимальный бонус смены',
    icon: 'pi pi-gift',
    minPoints: 800,
    accent: '#ff2e63'
  }
];
