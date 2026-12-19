export const ORDER_STATUSES = [
  'Pendiente de confirmación',
  'Confirmado',
  'Enviado',
  'Completado',
  'Cancelado',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const INITIAL_ORDER_STATUS: OrderStatus = 'Pendiente de confirmación';

export const REVENUE_ORDER_STATUSES: readonly OrderStatus[] = [
  'Confirmado',
  'Enviado',
  'Completado',
];

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  'Pendiente de confirmación': ['Confirmado', 'Cancelado'],
  Confirmado: ['Enviado', 'Completado', 'Cancelado'],
  Enviado: ['Completado', 'Cancelado'],
  Completado: [],
  Cancelado: [],
};

export const REVIEW_STATUSES = ['Pendiente', 'Aprobada', 'Rechazada'] as const;

export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
