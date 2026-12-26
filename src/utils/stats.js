import { STATUS_FLOW } from '../data/menuData';

const UZ_MONTHS = [
  'Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun',
  'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek',
];

function toDate(createdAt) {
  if (!createdAt) return null;
  if (typeof createdAt.toDate === 'function') return createdAt.toDate();
  if (createdAt instanceof Date) return createdAt;
  return new Date(createdAt);
}

export function buildMonthlyStats(orders, monthsCount = 6) {
  const now = new Date();
  const buckets = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      label: `${UZ_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      revenue: 0,
      ordersCount: 0,
    });
  }

  const map = new Map(buckets.map((b) => [b.key, b]));

  for (const order of orders) {
    if (order.status !== 'Tugatilgan') continue;
    const dt = toDate(order.createdAt);
    if (!dt || Number.isNaN(dt.getTime())) continue;

    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const bucket = map.get(key);
    if (bucket) {
      bucket.revenue += Number(order.total || 0);
      bucket.ordersCount += 1;
    }
  }

  const current = buckets[buckets.length - 1] || { revenue: 0, ordersCount: 0 };
  const prev = buckets[buckets.length - 2] || { revenue: 0, ordersCount: 0 };

  const growthPercent =
    prev.revenue > 0
      ? Math.round(((current.revenue - prev.revenue) / prev.revenue) * 100)
      : current.revenue > 0
        ? 100
        : 0;

  return {
    buckets,
    currentMonthRevenue: current.revenue,
    prevMonthRevenue: prev.revenue,
    growthPercent,
    completedTotalCount: orders.filter((o) => o.status === 'Tugatilgan').length,
    statuses: STATUS_FLOW,
  };
}
