import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  Users, 
  AlertTriangle,
  Calendar,
  BarChart3,
  Package
} from 'lucide-react';
import { useDatabase } from '../contexts/DatabaseContext';

interface DashboardStats {
  todaySales: number;
  todayOrders: number;
  averageOrder: number;
  totalCustomers: number;
}

interface InventoryAlert {
  id: number;
  item_name: string;
  quantity: number;
  reorder_level: number;
  unit: string;
}

export const Dashboard: React.FC = () => {
  const { query } = useDatabase();
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayOrders: 0,
    averageOrder: 0,
    totalCustomers: 0
  });
  const [inventoryAlerts, setInventoryAlerts] = useState<InventoryAlert[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      // Today's sales
      const today = new Date().toISOString().split('T')[0];
      const salesData = await query(`
        SELECT 
          COUNT(*) as total_orders,
          COALESCE(SUM(total_amount), 0) as total_sales,
          COALESCE(AVG(total_amount), 0) as average_order
        FROM orders 
        WHERE DATE(created_at) = ?
      `, [today]);

      // Total customers
      const customerData = await query('SELECT COUNT(*) as total FROM customers');

      // Inventory alerts
      const alerts = await query('SELECT * FROM inventory WHERE quantity <= reorder_level');

      // Recent orders
      const orders = await query(`
        SELECT 
          o.id,
          o.total_amount,
          o.status,
          o.created_at,
          rt.table_number
        FROM orders o
        LEFT JOIN restaurant_tables rt ON o.table_id = rt.id
        ORDER BY o.created_at DESC
        LIMIT 5
      `);

      setStats({
        todaySales: salesData[0]?.total_sales || 0,
        todayOrders: salesData[0]?.total_orders || 0,
        averageOrder: salesData[0]?.average_order || 0,
        totalCustomers: customerData[0]?.total || 0
      });

      setInventoryAlerts(alerts);
      setRecentOrders(orders);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-yellow-400';
      case 'preparing': return 'text-blue-400';
      case 'ready': return 'text-green-400';
      case 'completed': return 'text-gray-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <div className="flex items-center text-gray-400">
          <Calendar className="h-5 w-5 mr-2" />
          <span>{new Date().toLocaleDateString()}</span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Today's Sales</p>
              <p className="text-2xl font-bold text-green-400">{formatCurrency(stats.todaySales)}</p>
            </div>
            <div className="bg-green-600 p-3 rounded-full">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Today's Orders</p>
              <p className="text-2xl font-bold text-blue-400">{stats.todayOrders}</p>
            </div>
            <div className="bg-blue-600 p-3 rounded-full">
              <ShoppingCart className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Average Order</p>
              <p className="text-2xl font-bold text-purple-400">{formatCurrency(stats.averageOrder)}</p>
            </div>
            <div className="bg-purple-600 p-3 rounded-full">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Customers</p>
              <p className="text-2xl font-bold text-orange-400">{stats.totalCustomers}</p>
            </div>
            <div className="bg-orange-600 p-3 rounded-full">
              <Users className="h-6 w-6 text-white" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Recent Orders</h2>
            <BarChart3 className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            {recentOrders.map(order => (
              <div key={order.id} className="flex justify-between items-center p-3 bg-gray-700 rounded-lg">
                <div>
                  <p className="font-medium text-white">Order #{order.id}</p>
                  <p className="text-sm text-gray-400">Table {order.table_number} • {formatTime(order.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-400">{formatCurrency(order.total_amount)}</p>
                  <p className={`text-sm capitalize ${getStatusColor(order.status)}`}>{order.status}</p>
                </div>
              </div>
            ))}
          </div>
          {recentOrders.length === 0 && (
            <p className="text-gray-400 text-center py-4">No recent orders</p>
          )}
        </div>

        {/* Inventory Alerts */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">Inventory Alerts</h2>
            <Package className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-3">
            {inventoryAlerts.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-red-900/20 border border-red-800 rounded-lg">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 text-red-400 mr-3" />
                  <div>
                    <p className="font-medium text-white">{item.item_name}</p>
                    <p className="text-sm text-gray-400">Reorder Level: {item.reorder_level} {item.unit}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-red-400">{item.quantity} {item.unit}</p>
                  <p className="text-xs text-red-300">Low Stock</p>
                </div>
              </div>
            ))}
          </div>
          {inventoryAlerts.length === 0 && (
            <div className="text-center py-4">
              <Package className="h-8 w-8 text-green-400 mx-auto mb-2" />
              <p className="text-green-400">All inventory levels good</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};