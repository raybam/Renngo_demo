import React, { useState, useEffect, useMemo } from "react";
import { io, Socket } from "socket.io-client";
import { 
  Package, 
  Truck, 
  ShieldCheck, 
  MapPin, 
  Navigation, 
  Clock, 
  CheckCircle2, 
  Wallet, 
  Plus, 
  ArrowRight,
  User as UserIcon,
  LogOut,
  ChevronRight,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { User, Order, Bid, UserRole } from "./types";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const socket: Socket = io();

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
    fetchOrders();

    socket.on("order:created", (newOrder: Order) => {
      setOrders(prev => [newOrder, ...prev]);
    });

    socket.on("order:updated", (updatedOrder: Order) => {
      setOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
    });

    return () => {
      socket.off("order:created");
      socket.off("order:updated");
    };
  }, []);

  const fetchUsers = async () => {
    const res = await fetch("/api/users");
    const data = await res.json();
    setUsers(data);
    setLoading(false);
  };

  const fetchOrders = async () => {
    const res = await fetch("/api/orders");
    const data = await res.json();
    setOrders(data);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-stone-200"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="bg-emerald-600 p-3 rounded-2xl">
              <Package className="text-white w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-stone-900">Renngo</h1>
          </div>
          
          <p className="text-stone-500 mb-8">Select a role to explore the platform</p>
          
          <div className="space-y-4">
            {users.map(user => (
              <button
                key={user.id}
                onClick={() => setCurrentUser(user)}
                className="w-full flex items-center justify-between p-4 rounded-2xl border border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/50 transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "p-2 rounded-xl",
                    user.role === 'customer' ? "bg-blue-100 text-blue-600" :
                    user.role === 'rider' ? "bg-orange-100 text-orange-600" :
                    "bg-purple-100 text-purple-600"
                  )}>
                    {user.role === 'customer' ? <UserIcon size={20} /> :
                     user.role === 'rider' ? <Truck size={20} /> :
                     <ShieldCheck size={20} />}
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-stone-900">{user.name}</div>
                    <div className="text-xs text-stone-500 capitalize">{user.role}</div>
                  </div>
                </div>
                <ChevronRight className="text-stone-300 group-hover:text-emerald-500 transition-colors" size={20} />
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      <nav className="bg-white border-b border-stone-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <Package className="text-emerald-600 w-6 h-6" />
              <span className="text-xl font-bold tracking-tight">Renngo</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col items-end mr-4">
                <span className="text-sm font-semibold">{currentUser.name}</span>
                <span className="text-xs text-stone-500 capitalize">{currentUser.role}</span>
              </div>
              {currentUser.role === 'rider' && (
                <div className="bg-stone-100 px-3 py-1 rounded-full flex items-center gap-2 border border-stone-200">
                  <Wallet size={14} className="text-stone-500" />
                  <span className="text-sm font-mono font-medium">₦{currentUser.wallet_balance.toLocaleString()}</span>
                </div>
              )}
              <button 
                onClick={() => setCurrentUser(null)}
                className="p-2 text-stone-400 hover:text-red-500 transition-colors"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentUser.role === 'customer' && <CustomerView user={currentUser} orders={orders} />}
        {currentUser.role === 'rider' && <RiderView user={currentUser} orders={orders} />}
        {currentUser.role === 'admin' && <AdminView orders={orders} />}
      </main>
    </div>
  );
}

function CustomerView({ user, orders }: { user: User, orders: Order[] }) {
  const [showCreate, setShowCreate] = useState(false);
  const myOrders = orders.filter(o => o.customer_id === user.id);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">My Deliveries</h2>
          <p className="text-stone-500">Track and manage your package requests</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-semibold flex items-center gap-2 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20"
        >
          <Plus size={20} />
          New Request
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {myOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 border border-dashed border-stone-300 flex flex-col items-center text-center">
              <div className="bg-stone-100 p-4 rounded-full mb-4">
                <Package className="text-stone-400" size={32} />
              </div>
              <h3 className="text-lg font-semibold">No active requests</h3>
              <p className="text-stone-500 max-w-xs">Create your first delivery request to see it here.</p>
            </div>
          ) : (
            myOrders.map(order => (
              <OrderCard key={order.id} order={order} role="customer" />
            ))
          )}
        </div>
        
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Clock size={18} className="text-emerald-600" />
              Recent Activity
            </h3>
            <div className="space-y-4">
              {myOrders.slice(0, 3).map(o => (
                <div key={o.id} className="flex gap-3 text-sm">
                  <div className="w-1 bg-emerald-200 rounded-full" />
                  <div>
                    <p className="font-medium">Order {o.status}</p>
                    <p className="text-stone-500 text-xs">{new Date(o.created_at).toLocaleTimeString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showCreate && (
          <CreateOrderModal 
            onClose={() => setShowCreate(false)} 
            userId={user.id} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function RiderView({ user, orders }: { user: User, orders: Order[] }) {
  const pendingOrders = orders.filter(o => o.status === 'pending');
  const myActiveOrders = orders.filter(o => o.rider_id === user.id && o.status === 'in-transit');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Rider Dashboard</h2>
        <p className="text-stone-500">Find nearby deliveries and manage your trips</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {myActiveOrders.length > 0 && (
            <section>
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Navigation size={20} className="text-emerald-600" />
                Active Delivery
              </h3>
              {myActiveOrders.map(order => (
                <OrderCard key={order.id} order={order} role="rider" />
              ))}
            </section>
          )}

          <section>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Plus size={20} className="text-emerald-600" />
              Available Requests
            </h3>
            <div className="space-y-4">
              {pendingOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 border border-dashed border-stone-300 text-center">
                  <p className="text-stone-500">No new requests in your area right now.</p>
                </div>
              ) : (
                pendingOrders.map(order => (
                  <OrderCard key={order.id} order={order} role="rider" />
                ))
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <div className="bg-emerald-900 text-white rounded-3xl p-6 shadow-xl shadow-emerald-900/20">
            <div className="flex justify-between items-start mb-4">
              <Wallet size={24} />
              <span className="text-xs font-bold uppercase tracking-wider opacity-60">Rider Wallet</span>
            </div>
            <div className="text-3xl font-mono font-bold mb-1">₦{user.wallet_balance.toLocaleString()}</div>
            <p className="text-emerald-200 text-sm mb-6">Available for commission</p>
            <button className="w-full bg-white/10 hover:bg-white/20 transition-colors py-3 rounded-xl text-sm font-semibold border border-white/10">
              Top Up Wallet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminView({ orders }: { orders: Order[] }) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">System Overview</h2>
        <p className="text-stone-500">Global logistics monitoring</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="text-stone-500 text-sm font-medium mb-1">Total Orders</div>
          <div className="text-3xl font-bold">{orders.length}</div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="text-stone-500 text-sm font-medium mb-1">Active Trips</div>
          <div className="text-3xl font-bold">{orders.filter(o => o.status === 'in-transit').length}</div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
          <div className="text-stone-500 text-sm font-medium mb-1">Completed</div>
          <div className="text-3xl font-bold">{orders.filter(o => o.status === 'delivered').length}</div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-stone-50 border-b border-stone-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold uppercase text-stone-500">Order ID</th>
              <th className="px-6 py-4 text-xs font-bold uppercase text-stone-500">Status</th>
              <th className="px-6 py-4 text-xs font-bold uppercase text-stone-500">Price</th>
              <th className="px-6 py-4 text-xs font-bold uppercase text-stone-500">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.map(order => (
              <tr key={order.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm text-stone-600">#{order.id.slice(0, 8)}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase",
                    order.status === 'pending' ? "bg-blue-100 text-blue-600" :
                    order.status === 'in-transit' ? "bg-orange-100 text-orange-600" :
                    order.status === 'delivered' ? "bg-emerald-100 text-emerald-600" :
                    "bg-stone-100 text-stone-600"
                  )}>
                    {order.status}
                  </span>
                </td>
                <td className="px-6 py-4 font-medium">₦{order.price}</td>
                <td className="px-6 py-4 text-sm text-stone-500">{new Date(order.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface OrderCardProps {
  order: Order;
  role: UserRole;
}

function OrderCard({ order, role }: OrderCardProps) {
  const [bids, setBids] = useState<Bid[]>([]);
  const [showBids, setShowBids] = useState(false);
  const [bidAmount, setBidAmount] = useState(order.price.toString());
  const [otpInput, setOtpInput] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (order.status === 'pending') {
      fetchBids();
      socket.on("bid:created", (newBid: Bid) => {
        if (newBid.order_id === order.id) {
          setBids(prev => [...prev, newBid]);
        }
      });
    }
    return () => {
      socket.off("bid:created");
    };
  }, [order.id, order.status]);

  const fetchBids = async () => {
    const res = await fetch(`/api/orders/${order.id}/bids`);
    const data = await res.json();
    setBids(data);
  };

  const placeBid = async () => {
    const res = await fetch("/api/bids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: Math.random().toString(36).substr(2, 9),
        order_id: order.id,
        rider_id: "r1", // Mock current rider
        amount: parseFloat(bidAmount)
      })
    });
    if (res.ok) setShowBids(false);
  };

  const acceptBid = async (bid: Bid) => {
    await fetch(`/api/orders/${order.id}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rider_id: bid.rider_id, price: bid.amount })
    });
  };

  const completeDelivery = async () => {
    const res = await fetch(`/api/orders/${order.id}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ otp: otpInput })
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      setError("");
    }
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden"
    >
      <div className="p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-stone-100 p-2 rounded-xl">
              <Package size={20} className="text-stone-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-stone-400 uppercase tracking-wider">Order ID</div>
              <div className="font-mono text-sm">#{order.id.slice(0, 8)}</div>
            </div>
          </div>
          <div className={cn(
            "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
            order.status === 'pending' ? "bg-blue-100 text-blue-600" :
            order.status === 'in-transit' ? "bg-orange-100 text-orange-600" :
            order.status === 'delivered' ? "bg-emerald-100 text-emerald-600" :
            "bg-stone-100 text-stone-600"
          )}>
            {order.status}
          </div>
        </div>

        <div className="space-y-4 mb-6">
          <div className="flex gap-4">
            <div className="flex flex-col items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <div className="w-0.5 h-8 bg-stone-100" />
              <MapPin size={14} className="text-red-500" />
            </div>
            <div className="flex-1 space-y-4">
              <div>
                <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Pickup</div>
                <div className="text-sm font-medium">{order.pickup_address}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Dropoff</div>
                <div className="text-sm font-medium">{order.dropoff_address}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-6 border-t border-stone-100">
          <div>
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Price</div>
            <div className="text-xl font-bold text-emerald-600">₦{order.price}</div>
          </div>

          {role === 'customer' && order.status === 'pending' && (
            <button 
              onClick={() => setShowBids(!showBids)}
              className="bg-stone-900 text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2"
            >
              {bids.length} Bids
              <ChevronRight size={16} className={cn("transition-transform", showBids && "rotate-90")} />
            </button>
          )}

          {role === 'rider' && order.status === 'pending' && (
            <button 
              onClick={() => setShowBids(true)}
              className="bg-emerald-600 text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              Place Bid
            </button>
          )}

          {role === 'customer' && order.status === 'in-transit' && (
            <div className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2">
              <ShieldCheck size={16} />
              OTP: {order.otp}
            </div>
          )}
        </div>

        {role === 'rider' && order.status === 'in-transit' && (
          <div className="mt-6 pt-6 border-t border-stone-100 space-y-4">
            <div className="text-sm font-semibold">Verify Delivery</div>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Enter 4-digit OTP"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button 
                onClick={completeDelivery}
                className="bg-emerald-600 text-white px-6 py-2 rounded-xl text-sm font-semibold"
              >
                Complete
              </button>
            </div>
            {error && <p className="text-red-500 text-xs flex items-center gap-1"><AlertCircle size={12} /> {error}</p>}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showBids && order.status === 'pending' && (
          <motion.div 
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="bg-stone-50 border-t border-stone-200 overflow-hidden"
          >
            <div className="p-6 space-y-4">
              {role === 'rider' ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <input 
                      type="number" 
                      value={bidAmount}
                      onChange={(e) => setBidAmount(e.target.value)}
                      className="flex-1 bg-white border border-stone-200 rounded-xl px-4 py-2 text-sm"
                    />
                    <button 
                      onClick={placeBid}
                      className="bg-emerald-600 text-white px-6 py-2 rounded-xl text-sm font-semibold"
                    >
                      Send Offer
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Active Bids</h4>
                  {bids.length === 0 ? (
                    <p className="text-sm text-stone-500 italic">Waiting for riders to bid...</p>
                  ) : (
                    bids.map(bid => (
                      <div key={bid.id} className="bg-white p-3 rounded-2xl border border-stone-200 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
                            <Truck size={16} />
                          </div>
                          <div>
                            <div className="text-sm font-semibold">{bid.rider_name}</div>
                            <div className="text-[10px] text-stone-500">4.8 ★ Rating</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-lg font-bold text-emerald-600">₦{bid.amount}</div>
                          <button 
                            onClick={() => acceptBid(bid)}
                            className="bg-stone-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold"
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function CreateOrderModal({ onClose, userId }: { onClose: () => void, userId: string }) {
  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [price, setPrice] = useState("1500");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: Math.random().toString(36).substr(2, 9),
        customer_id: userId,
        pickup_address: pickup,
        dropoff_address: dropoff,
        price: parseFloat(price)
      })
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-[2rem] w-full max-w-lg shadow-2xl overflow-hidden"
      >
        <form onSubmit={handleSubmit} className="p-8">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-2xl font-bold tracking-tight">New Delivery</h3>
            <button type="button" onClick={onClose} className="text-stone-400 hover:text-stone-600">
              <Plus className="rotate-45" />
            </button>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-400 uppercase tracking-wider">Pickup Address</label>
              <div className="relative">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-500" size={18} />
                <input 
                  required
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  placeholder="Where are we picking up from?"
                  className="w-full bg-stone-50 border border-stone-200 rounded-2xl pl-12 pr-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-400 uppercase tracking-wider">Dropoff Address</label>
              <div className="relative">
                <Navigation className="absolute left-4 top-1/2 -translate-y-1/2 text-red-500" size={18} />
                <input 
                  required
                  value={dropoff}
                  onChange={(e) => setDropoff(e.target.value)}
                  placeholder="Where is it going?"
                  className="w-full bg-stone-50 border border-stone-200 rounded-2xl pl-12 pr-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-400 uppercase tracking-wider">Suggested Price (₦)</label>
              <input 
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-2xl px-4 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold mt-8 hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
          >
            Post Request
            <ArrowRight size={20} />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
