import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import toast from 'react-hot-toast';
import {
    HiOutlineClipboardList,
    HiOutlineCheckCircle,
    HiOutlineTruck,
    HiOutlineStar,
    HiOutlineFilter,
    HiOutlineLocationMarker,
    HiRefresh
} from 'react-icons/hi';

const Orders = () => {
    const { user } = useAuth();
    const socket = useSocket();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('All');

    const fetchOrders = async () => {
        try {
            const endpoint = user.role === 'Admin' ? 'http://localhost:5000/api/commerce/orders/admin' : 'http://localhost:5000/api/commerce/orders';
            const { data } = await axios.get(endpoint, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setOrders(data);
            setLoading(false);
        } catch (error) {
            console.error('Orders load error:', error);
            toast.error(`Orders Fetch Failed: ${error.response?.data?.message || error.message}`);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) fetchOrders();
    }, [user]);

    useEffect(() => {
        if (socket) {
            socket.on('orderUpdated', (data) => {
                // If I am the citizen who placed it OR I am an admin in that area
                fetchOrders();
                toast.success(`Order Status Update: ${data.status}`, { icon: '📦' });
            });
            socket.on('newOrder', (data) => {
                if (user.role === 'Admin') {
                    fetchOrders();
                    toast.success('New Order received!', { duration: 5000 });
                }
            });
            return () => {
                socket.off('orderUpdated');
                socket.off('newOrder');
            };
        }
    }, [socket, user.role, user.area]);

    const updateStatus = async (orderId, newStatus) => {
        try {
            await axios.put(`http://localhost:5000/api/commerce/orders/${orderId}`, { status: newStatus }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success(`Order marked as ${newStatus}`);
            fetchOrders();
        } catch (error) {
            console.error('Order status update error:', error);
            toast.error(`Update Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const handleFeedback = async (orderId, rating, feedback) => {
        try {
            await axios.put(`http://localhost:5000/api/commerce/orders/${orderId}/feedback`, { rating, feedback }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Thank you for your rating!');
            fetchOrders();
        } catch (error) {
            console.error('Feedback submit error:', error);
            toast.error(`Rating Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const filteredOrders = filterStatus === 'All' ? orders : orders.filter(o => o.status === filterStatus);

    return (
        <div className="space-y-8 animate-fade-in text-white">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">{user.role === 'Admin' ? 'Regional Order Management' : 'My Weekly Orders'}</h1>
                    <p className="text-slate-400">{user.role === 'Admin' ? `Managing fulfillment city-wide` : 'Track your local purchases'}</p>
                </div>
                <div className="flex gap-4">
                    <div className="flex bg-slate-800 p-1 rounded-xl border border-white/5">
                        {['All', 'Processing', 'Delivered'].map(s => (
                            <button
                                key={s}
                                onClick={() => setFilterStatus(s)}
                                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filterStatus === s ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <HiRefresh className="animate-spin text-blue-500" size={48} />
                </div>
            ) : filteredOrders.length === 0 ? (
                <div className="glass-card flex flex-col items-center justify-center py-20 space-y-4 text-slate-500">
                    <HiOutlineClipboardList size={64} />
                    <p className="italic">No orders found matching your criteria.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6">
                    {filteredOrders.map((order, idx) => (
                        <motion.div
                            key={order._id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="glass-card border-l-4 overflow-hidden relative flex flex-col md:flex-row gap-8 items-center"
                            style={{ borderColor: order.status === 'Delivered' ? '#10b981' : '#3b82f6' }}
                        >
                            <div className="flex-1 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase">Order ID: #{order._id.slice(-8)}</span>
                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${order.status === 'Delivered' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400 animate-pulse'}`}>
                                        {order.status}
                                    </span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg mb-2">Items Summary</h3>
                                    <div className="flex flex-col md:flex-row gap-8">
                                        <div className="flex-1 space-y-1">
                                            {order.items.map((item, i) => (
                                                <div key={i} className="text-sm text-slate-400 flex justify-between">
                                                    <span>{item.name} × {item.quantity}</span>
                                                    <span>₹{item.price * item.quantity}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="shrink-0 bg-white/5 p-4 rounded-xl border border-white/5 min-w-[250px]">
                                            <p className="text-[10px] text-slate-500 uppercase font-bold mb-2 tracking-widest flex items-center gap-2">
                                                <HiOutlineLocationMarker className="text-blue-500" /> Delivery Address
                                            </p>
                                            <div className="text-xs text-slate-300 leading-relaxed space-y-2">
                                                <div>
                                                    <p className="font-bold text-slate-200">
                                                        {order.doorNumber || <span className="text-red-500 underline font-black">NO DOOR NO</span>}, 
                                                        {order.landmark || <span className="text-red-500 underline font-black">NO LANDMARK</span>}
                                                    </p>
                                                    <p className="text-slate-400">
                                                        {order.fullAddress || <span className="text-red-500 italic">Address data not found in DB</span>}
                                                    </p>
                                                    <p className="text-slate-500">{order.pincode || '000000'}</p>
                                                </div>
                                                <div className="pt-2 border-t border-white/5">
                                                    <p className="text-[10px] text-slate-500 uppercase font-bold">Phone Number</p>
                                                    <p className="text-emerald-400 font-mono">
                                                        {order.phone || <span className="text-red-500 font-bold shrink-0">! MISSING PHONE !</span>}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-white/5 flex flex-wrap justify-between items-end gap-4">
                                    <div className="space-y-1">
                                        <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Payment Info</p>
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs text-slate-400">Method: <span className="font-black ml-1 text-blue-400 [text-shadow:0_0_12px_rgba(59,130,246,0.9)]">{['UPI', 'Card', 'Online', 'Online Payment'].includes(order.payment_method || order.paymentMethod) ? 'Online Payment' : 'COD'}</span></span>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-slate-500 text-sm block mb-1">Citizen: {order.userId?.name || 'You'}</span>
                                        <span className="text-xl font-black text-blue-400">Total: ₹{order.totalPrice}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full md:w-64 space-y-4 border-l border-white/5 pl-8 h-full flex flex-col justify-center">
                                {user.role === 'Admin' ? (
                                    <>
                                        <p className="text-xs text-slate-500 uppercase font-bold mb-2">Fulfillment Control</p>
                                        <button
                                            disabled={order.status === 'Delivered'}
                                            onClick={() => updateStatus(order._id, 'Delivered')}
                                            className="w-full py-3 bg-emerald-600 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 disabled:opacity-50 transition-all"
                                        >
                                            <HiOutlineCheckCircle /> Mark Delivered
                                        </button>
                                        <button
                                            disabled={order.status === 'Processing'}
                                            onClick={() => updateStatus(order._id, 'Processing')}
                                            className="w-full py-3 bg-blue-600/20 border border-blue-500/30 text-blue-400 rounded-xl font-bold hover:bg-blue-600/30 disabled:opacity-50 transition-all"
                                        >
                                            Reset to Processing
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {order.status === 'Delivered' ? (
                                            <div className="space-y-4">
                                                <p className="text-xs text-slate-500 uppercase font-bold mb-2">Rate your experience</p>
                                                {!order.rating ? (
                                                    <div className="flex gap-2 mb-4">
                                                        {[1, 2, 3, 4, 5].map(star => (
                                                            <button
                                                                key={star}
                                                                onClick={() => handleFeedback(order._id, star, 'Great service!')}
                                                                className="text-slate-600 hover:text-amber-400 transition-colors"
                                                            >
                                                                <HiOutlineStar size={24} />
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 text-amber-400 font-bold">
                                                        <HiOutlineStar /> {order.rating} Stars Rated
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 space-y-4">
                                                <motion.div
                                                    animate={{ x: [-10, 10, -10] }}
                                                    transition={{ repeat: Infinity, duration: 2 }}
                                                    className="text-blue-400"
                                                >
                                                    <HiOutlineTruck size={48} className="mx-auto" />
                                                </motion.div>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Delivery in progress...</p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Orders;
