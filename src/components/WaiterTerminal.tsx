import React, { useState, useEffect } from 'react';
import { ClipboardList, Eye, CheckCircle, Clock, Users } from 'lucide-react';
import { useDatabase } from '../contexts/DatabaseContext';

interface Order {
  id: number;
  table_id: number;
  table_number: string;
  status: string;
  created_at: string;
  total_amount: number;
  items: OrderItem[];
}

interface OrderItem {
  id: number;
  menu_item_name: string;
  quantity: number;
  price: number;
  notes?: string;
  status: string;
}

export const WaiterTerminal: React.FC = () => {
  const { query, run } = useDatabase();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 3000); // Refresh every 3 seconds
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
          o.total_amount,
          GROUP_CONCAT(mi.name) as item_names,
          GROUP_CONCAT(oi.quantity) as quantities,
          GROUP_CONCAT(oi.price) as prices,
          GROUP_CONCAT(oi.notes) as notes,
          GROUP_CONCAT(oi.status) as item_statuses,
          GROUP_CONCAT(oi.id) as item_ids
        FROM orders o
        LEFT JOIN restaurant_tables rt ON o.table_id = rt.id
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN menu_items mi ON oi.menu_item_id = mi.id
        WHERE o.status IN ('pending', 'preparing', 'ready')
        GROUP BY o.id
        ORDER BY o.created_at ASC
      `);

      const formattedOrders: Order[] = ordersData.map(order => ({
        id: order.id,
        table_id: order.table_id,
        table_number: order.table_number,
        status: order.status,
        created_at: order.created_at,
        total_amount: order.total_amount,
        items: order.item_names ? order.item_names.split(',').map((name: string, index: number) => ({
          id: parseInt(order.item_ids.split(',')[index]),
          menu_item_name: name,
          quantity: parseInt(order.quantities.split(',')[index]),
          price: parseFloat(order.prices.split(',')[index]),
          notes: order.notes.split(',')[index] || '',
          status: order.item_statuses.split(',')[index]
        })) : []
      }));

      setOrders(formattedOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const serveOrder = async (orderId: number) => {
    try {
      await run('UPDATE orders SET status = ? WHERE id = ?', ['completed', orderId]);
      await run('UPDATE restaurant_tables SET status = ? WHERE id = (SELECT table_id FROM orders WHERE id = ?)', 
        ['available', orderId]);
      loadOrders();
      setSelectedOrder(null);
    } catch (error) {
      console.error('Error serving order:', error);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'preparing': return <Eye className="h-4 w-4" />;
      case 'ready': return <CheckCircle className="h-4 w-4" />;
      default: return <ClipboardList className="h-4 w-4" />;
    }
  };

  const readyToServeOrders = orders.filter(order => order.status === 'ready');
  const activeOrders = orders.filter(order => order.status !== 'ready');

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="mb-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Waiter Terminal</h1>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Ready to Serve Orders */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-green-400">Ready to Serve ({readyToServeOrders.length})</h2>
          <div className="space-y-4">
            {readyToServeOrders.map(order => (
              <div key={order.id} className="bg-green-800 rounded-lg p-4 border-l-4 border-green-500">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold">Table {order.table_number}</h3>
                    <p className="text-green-200">Order #{order.id}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-green-200">
                      <Clock className="h-4 w-4 inline mr-1" />
                      {getTimeElapsed(order.created_at)}m
                    </div>
                    <div className="text-lg font-bold text-white">
                      ₹{order.total_amount.toFixed(2)}
                    </div>
                  </div>
                </div>
                
                <div className="mb-3">
                  <p className="text-sm text-green-200 mb-2">Items:</p>
                  <div className="space-y-1">
                    {order.items.map(item => (
                      <div key={item.id} className="text-sm flex justify-between">
                        <span>{item.quantity}x {item.menu_item_name}</span>
                        <span className="text-green-200">₹{(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    View Details
                  </button>
                  <button
                    onClick={() => serveOrder(order.id)}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Serve
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          {readyToServeOrders.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <CheckCircle className="h-12 w-12 mx-auto mb-2" />
              <p>No orders ready to serve</p>
            </div>
          )}
        </div>

        {/* Active Orders */}
        <div>
          <h2 className="text-2xl font-semibold mb-4 text-blue-400">Active Orders ({activeOrders.length})</h2>
          <div className="space-y-4">
            {activeOrders.map(order => (
              <div key={order.id} className="bg-gray-800 rounded-lg p-4 border-l-4 border-blue-500">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold">Table {order.table_number}</h3>
                    <p className="text-gray-400">Order #{order.id}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center mb-1">
                      {getStatusIcon(order.status)}
                      <span className="ml-1 text-sm">{getTimeElapsed(order.created_at)}m</span>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(order.status)} text-white`}>
                      {order.status.toUpperCase()}
                    </div>
                  </div>
                </div>
                
                <div className="mb-3">
                  <p className="text-sm text-gray-400 mb-2">Items: {order.items.length}</p>
                  <div className="text-lg font-bold text-white">
                    ₹{order.total_amount.toFixed(2)}
                  </div>
                </div>

                <button
                  onClick={() => setSelectedOrder(order)}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </button>
              </div>
            ))}
          </div>
          
          {activeOrders.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <ClipboardList className="h-12 w-12 mx-auto mb-2" />
              <p>No active orders</p>
            </div>
          )}
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-bold">Table {selectedOrder.table_number}</h3>
                <p className="text-gray-400">Order #{selectedOrder.id}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="space-y-3 mb-6">
              {selectedOrder.items.map(item => (
                <div key={item.id} className="bg-gray-700 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium">{item.menu_item_name}</h4>
                      <div className="flex items-center text-sm text-gray-400">
                        <Users className="h-3 w-3 mr-1" />
                        <span>Qty: {item.quantity}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-green-400">₹{(item.price * item.quantity).toFixed(2)}</div>
                      <div className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(item.status)} text-white mt-1`}>
                        {item.status.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  {item.notes && (
                    <p className="text-sm text-yellow-400 italic">Note: {item.notes}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-gray-700 pt-4">
              <div className="text-right mb-4">
                <div className="text-xl font-bold">Total: ₹{selectedOrder.total_amount.toFixed(2)}</div>
                <div className="text-sm text-gray-400">
                  Ordered {getTimeElapsed(selectedOrder.created_at)} minutes ago
                </div>
              </div>
              
              {selectedOrder.status === 'ready' && (
                <button
                  onClick={() => serveOrder(selectedOrder.id)}
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-medium transition-colors flex items-center justify-center"
                >
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Serve to Table
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};