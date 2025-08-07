import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, AlertCircle, Users } from 'lucide-react';
import { useDatabase } from '../contexts/DatabaseContext';

interface Order {
  id: number;
  table_id: number;
  table_number: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}

interface OrderItem {
  id: number;
  menu_item_name: string;
  quantity: number;
  notes?: string;
  status: string;
}

export const KitchenDisplay: React.FC = () => {
  const { query, run } = useDatabase();
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 5000); // Refresh every 5 seconds
    const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000);

    return () => {
      clearInterval(interval);
      clearInterval(timeInterval);
    };
  }, []);

  const loadOrders = async () => {
    try {
      const ordersData = await query(`
        SELECT 
          o.id,
          o.table_id,
          rt.table_number,
          o.status,
          o.created_at,
          GROUP_CONCAT(mi.name) as item_names,
          GROUP_CONCAT(oi.quantity) as quantities,
          GROUP_CONCAT(oi.notes) as notes,
          GROUP_CONCAT(oi.status) as item_statuses,
          GROUP_CONCAT(oi.id) as item_ids
        FROM orders o
        LEFT JOIN restaurant_tables rt ON o.table_id = rt.id
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN menu_items mi ON oi.menu_item_id = mi.id
        WHERE o.status IN ('pending', 'preparing')
        GROUP BY o.id
        ORDER BY o.created_at ASC
      `);

      const formattedOrders: Order[] = ordersData.map(order => ({
        id: order.id,
        table_id: order.table_id,
        table_number: order.table_number,
        status: order.status,
        created_at: order.created_at,
        items: order.item_names ? order.item_names.split(',').map((name: string, index: number) => ({
          id: parseInt(order.item_ids.split(',')[index]),
          menu_item_name: name,
          quantity: parseInt(order.quantities.split(',')[index]),
          notes: order.notes.split(',')[index] || '',
          status: order.item_statuses.split(',')[index]
        })) : []
      }));

      setOrders(formattedOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      await run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
      if (status === 'completed') {
        await run('UPDATE restaurant_tables SET status = ? WHERE id = (SELECT table_id FROM orders WHERE id = ?)', 
          ['available', orderId]);
      }
      loadOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const updateItemStatus = async (itemId: number, status: string) => {
    try {
      await run('UPDATE order_items SET status = ? WHERE id = ?', [status, itemId]);
      loadOrders();
    } catch (error) {
      console.error('Error updating item status:', error);
    }
  };

  const getTimeElapsed = (createdAt: string) => {
    const orderTime = new Date(createdAt);
    const elapsed = Math.floor((currentTime.getTime() - orderTime.getTime()) / 1000 / 60);
    return elapsed;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500';
      case 'preparing': return 'bg-blue-500';
      case 'ready': return 'bg-green-500';
      case 'completed': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getTimeColor = (elapsed: number) => {
    if (elapsed < 10) return 'text-green-400';
    if (elapsed < 20) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Kitchen Display System</h1>
          <div className="text-right">
            <div className="text-2xl font-mono">
              {currentTime.toLocaleTimeString()}
            </div>
            <div className="text-gray-400">
              {currentTime.toLocaleDateString()}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders.map(order => (
          <div key={order.id} className="bg-gray-800 rounded-lg p-6 border-l-4 border-blue-500">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold">Table {order.table_number}</h3>
                <p className="text-gray-400">Order #{order.id}</p>
              </div>
              <div className="text-right">
                <div className={`flex items-center ${getTimeColor(getTimeElapsed(order.created_at))}`}>
                  <Clock className="h-4 w-4 mr-1" />
                  <span className="font-mono">{getTimeElapsed(order.created_at)}m</span>
                </div>
                <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)} text-white mt-1`}>
                  {order.status.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              {order.items.map(item => (
                <div key={item.id} className="bg-gray-700 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium">{item.menu_item_name}</h4>
                      <div className="flex items-center text-sm text-gray-400">
                        <Users className="h-3 w-3 mr-1" />
                        <span>Qty: {item.quantity}</span>
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(item.status)} text-white`}>
                      {item.status.toUpperCase()}
                    </div>
                  </div>
                  {item.notes && (
                    <p className="text-sm text-yellow-400 italic">Note: {item.notes}</p>
                  )}
                  <div className="flex space-x-2 mt-2">
                    {item.status === 'pending' && (
                      <button
                        onClick={() => updateItemStatus(item.id, 'preparing')}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs transition-colors"
                      >
                        Start Cooking
                      </button>
                    )}
                    {item.status === 'preparing' && (
                      <button
                        onClick={() => updateItemStatus(item.id, 'ready')}
                        className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-xs transition-colors"
                      >
                        Mark Ready
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex space-x-2">
              {order.status === 'pending' && (
                <button
                  onClick={() => updateOrderStatus(order.id, 'preparing')}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Start Order
                </button>
              )}
              {order.status === 'preparing' && (
                <button
                  onClick={() => updateOrderStatus(order.id, 'completed')}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete Order
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12">
          <CheckCircle className="h-16 w-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">All caught up!</h3>
          <p className="text-gray-400">No pending orders in the kitchen.</p>
        </div>
      )}
    </div>
  );
};