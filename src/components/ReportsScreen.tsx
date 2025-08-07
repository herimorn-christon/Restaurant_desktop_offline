import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  Calendar,
  Download,
  Filter,
  Users,
  Clock,
  Package,
  Target
} from 'lucide-react';
import { useDatabase } from '../contexts/DatabaseContext';

interface SalesData {
  date: string;
  total_sales: number;
  total_orders: number;
  average_order: number;
}

interface TopItem {
  name: string;
  total_quantity: number;
  total_revenue: number;
}

interface HourlyData {
  hour: number;
  orders: number;
  sales: number;
}

export const ReportsScreen: React.FC = () => {
  const { query } = useDatabase();
  const [dateRange, setDateRange] = useState('today');
  const [salesData, setSalesData] = useState<SalesData[]>([]);
  const [topItems, setTopItems] = useState<TopItem[]>([]);
  const [hourlyData, setHourlyData] = useState<HourlyData[]>([]);
  const [totalStats, setTotalStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrder: 0,
    totalCustomers: 0
  });

  useEffect(() => {
    loadReportsData();
  }, [dateRange]);

  const loadReportsData = async () => {
    try {
      let dateCondition = '';
      const today = new Date().toISOString().split('T')[0];
      
      switch (dateRange) {
        case 'today':
          dateCondition = `DATE(created_at) = '${today}'`;
          break;
        case 'week':
          dateCondition = `DATE(created_at) >= DATE('${today}', '-7 days')`;
          break;
        case 'month':
          dateCondition = `DATE(created_at) >= DATE('${today}', '-30 days')`;
          break;
        case 'year':
          dateCondition = `DATE(created_at) >= DATE('${today}', '-365 days')`;
          break;
        default:
          dateCondition = `DATE(created_at) = '${today}'`;
      }

      // Sales data by date
      const sales = await query(`
        SELECT 
          DATE(created_at) as date,
          SUM(total_amount) as total_sales,
          COUNT(*) as total_orders,
          AVG(total_amount) as average_order
        FROM orders 
        WHERE ${dateCondition}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `);

      // Top selling items
      const items = await query(`
        SELECT 
          mi.name,
          SUM(oi.quantity) as total_quantity,
          SUM(oi.quantity * oi.price) as total_revenue
        FROM order_items oi
        JOIN menu_items mi ON oi.menu_item_id = mi.id
        JOIN orders o ON oi.order_id = o.id
        WHERE ${dateCondition}
        GROUP BY mi.id, mi.name
        ORDER BY total_revenue DESC
        LIMIT 10
      `);

      // Hourly sales data
      const hourly = await query(`
        SELECT 
          CAST(strftime('%H', created_at) AS INTEGER) as hour,
          COUNT(*) as orders,
          SUM(total_amount) as sales
        FROM orders 
        WHERE ${dateCondition}
        GROUP BY CAST(strftime('%H', created_at) AS INTEGER)
        ORDER BY hour
      `);

      // Total statistics
      const stats = await query(`
        SELECT 
          SUM(total_amount) as total_revenue,
          COUNT(*) as total_orders,
          AVG(total_amount) as average_order
        FROM orders 
        WHERE ${dateCondition}
      `);

      const customers = await query('SELECT COUNT(*) as total FROM customers');

      setSalesData(sales);
      setTopItems(items);
      setHourlyData(hourly);
      setTotalStats({
        totalRevenue: stats[0]?.total_revenue || 0,
        totalOrders: stats[0]?.total_orders || 0,
        averageOrder: stats[0]?.average_order || 0,
        totalCustomers: customers[0]?.total || 0
      });

    } catch (error) {
      console.error('Error loading reports data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const exportReport = () => {
    const csvContent = [
      ['Date', 'Sales', 'Orders', 'Average Order'],
      ...salesData.map(row => [
        row.date,
        row.total_sales.toFixed(2),
        row.total_orders.toString(),
        row.average_order.toFixed(2)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${dateRange}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6 bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center">
            <BarChart3 className="h-8 w-8 mr-3 text-blue-400" />
            Reports & Analytics
          </h1>
          <p className="text-gray-400 mt-2">Comprehensive business insights and performance metrics</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="year">Last Year</option>
            </select>
          </div>
          <button
            onClick={exportReport}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center"
          >
            <Download className="h-5 w-5 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Total Revenue</p>
              <p className="text-3xl font-bold">{formatCurrency(totalStats.totalRevenue)}</p>
            </div>
            <div className="bg-green-500 p-3 rounded-full">
              <DollarSign className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Orders</p>
              <p className="text-3xl font-bold">{totalStats.totalOrders}</p>
            </div>
            <div className="bg-blue-500 p-3 rounded-full">
              <ShoppingCart className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Average Order</p>
              <p className="text-3xl font-bold">{formatCurrency(totalStats.averageOrder)}</p>
            </div>
            <div className="bg-purple-500 p-3 rounded-full">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Total Customers</p>
              <p className="text-3xl font-bold">{totalStats.totalCustomers}</p>
            </div>
            <div className="bg-orange-500 p-3 rounded-full">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">Sales Trend</h2>
            <Calendar className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {salesData.slice(0, 7).map((day, index) => (
              <div key={day.date} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div>
                  <p className="font-medium text-white">{new Date(day.date).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-400">{day.total_orders} orders</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-400">{formatCurrency(day.total_sales)}</p>
                  <p className="text-sm text-gray-400">Avg: {formatCurrency(day.average_order)}</p>
                </div>
              </div>
            ))}
          </div>
          {salesData.length === 0 && (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-400">No sales data available</p>
            </div>
          )}
        </div>

        {/* Top Selling Items */}
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">Top Selling Items</h2>
            <Target className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {topItems.slice(0, 5).map((item, index) => (
              <div key={item.name} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm mr-3">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-white">{item.name}</p>
                    <p className="text-sm text-gray-400">{item.total_quantity} sold</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-400">{formatCurrency(item.total_revenue)}</p>
                </div>
              </div>
            ))}
          </div>
          {topItems.length === 0 && (
            <div className="text-center py-8">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-400">No sales data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Hourly Sales */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Hourly Sales Distribution</h2>
          <Clock className="h-5 w-5 text-gray-400" />
        </div>
        <div className="grid grid-cols-12 gap-2">
          {Array.from({ length: 24 }, (_, hour) => {
            const data = hourlyData.find(h => h.hour === hour);
            const maxSales = Math.max(...hourlyData.map(h => h.sales), 1);
            const height = data ? (data.sales / maxSales) * 100 : 0;
            
            return (
              <div key={hour} className="text-center">
                <div className="h-32 flex items-end justify-center mb-2">
                  <div
                    className="w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t"
                    style={{ height: `${height}%`, minHeight: height > 0 ? '4px' : '0' }}
                    title={`${hour}:00 - ${data?.orders || 0} orders, ${formatCurrency(data?.sales || 0)}`}
                  />
                </div>
                <p className="text-xs text-gray-400">{hour}</p>
              </div>
            );
          })}
        </div>
        {hourlyData.length === 0 && (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-400">No hourly data available</p>
          </div>
        )}
      </div>
    </div>
  );
};