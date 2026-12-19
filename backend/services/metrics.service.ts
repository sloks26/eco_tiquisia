import { OrderModel } from '../models';
import { INITIAL_ORDER_STATUS, REVENUE_ORDER_STATUSES } from '../constants/orderStatus';

export interface DashboardMetrics {
  ingresosTotales: number;
  ingresosHoy: number;
  ordenesTotales: number;
  ordenesPendientes: number;
  chartData: { fecha: string; ingresos: number }[];
}

export const getDashboardMetrics = async (): Promise<DashboardMetrics> => {
  const today = new Date().toISOString().split('T')[0];

  const [facet] = await OrderModel.aggregate([
    {
      $project: {
        total: { $ifNull: ['$total', 0] },
        estado: '$estado',
        fechaStr: {
          $cond: [
            { $ne: ['$fecha', null] },
            { $dateToString: { format: '%Y-%m-%d', date: '$fecha' } },
            today,
          ],
        },
        isRevenue: { $in: ['$estado', REVENUE_ORDER_STATUSES] },
      },
    },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              ordenesTotales: { $sum: 1 },
              ordenesPendientes: {
                $sum: { $cond: [{ $eq: ['$estado', INITIAL_ORDER_STATUS] }, 1, 0] },
              },
              ingresosTotales: {
                $sum: { $cond: ['$isRevenue', '$total', 0] },
              },
              ingresosHoy: {
                $sum: {
                  $cond: [{ $and: ['$isRevenue', { $eq: ['$fechaStr', today] }] }, '$total', 0],
                },
              },
            },
          },
        ],
        chartData: [
          {
            $group: {
              _id: '$fechaStr',
              ingresos: { $sum: { $cond: ['$isRevenue', '$total', 0] } },
            },
          },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, fecha: '$_id', ingresos: 1 } },
        ],
      },
    },
  ]);

  const summary = facet?.totals?.[0];
  return {
    ingresosTotales: summary?.ingresosTotales || 0,
    ingresosHoy: summary?.ingresosHoy || 0,
    ordenesTotales: summary?.ordenesTotales || 0,
    ordenesPendientes: summary?.ordenesPendientes || 0,
    chartData: Array.isArray(facet?.chartData) ? facet.chartData : [],
  };
};
