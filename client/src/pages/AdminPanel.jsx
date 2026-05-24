import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
    HiOutlineSpeakerphone,
    HiOutlineClipboardCheck,
    HiOutlineEye,
    HiOutlineCheckCircle,
    HiOutlineFilter,
    HiOutlineRefresh,
    HiOutlineStar,
    HiOutlinePhone,
    HiOutlineExclamationCircle,
    HiOutlinePlay,
    HiOutlinePause,
    HiOutlinePlus,
    HiOutlineLibrary,
    HiOutlineTrash
} from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';
import { useMemo } from 'react';
import ModuleChart from '../components/ModuleChart';
import { downloadReport } from '../utils/ReportUtility';
import { HiOutlineDownload } from 'react-icons/hi';

const AdminPanel = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('announcements');
    const [announcements, setAnnouncements] = useState([]);
    const [reports, setReports] = useState([]);
    const [orders, setOrders] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [emergencies, setEmergencies] = useState([]);
    const [govApps, setGovApps] = useState([]);

    const [formData, setFormData] = useState({ title: '', content: '', priority: 'Medium' });


    const [filterCategory, setFilterCategory] = useState('All');
    const [showCompleted, setShowCompleted] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const socket = useSocket();

    const fetchReports = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const [traffic, waste, utility, safety, commerceOrders, serviceBookings] = await Promise.all([
                axios.get('http://localhost:5000/api/traffic', config),
                axios.get('http://localhost:5000/api/waste', config),
                axios.get('http://localhost:5000/api/utility', config),
                axios.get('http://localhost:5000/api/safety', config),
                axios.get('http://localhost:5000/api/commerce/orders/admin', config),
                axios.get('http://localhost:5000/api/bookings/admin', config)
            ]);

            const allReports = [
                ...traffic.data.map(r => ({ ...r, module: 'Traffic' })),
                ...waste.data.map(r => ({ ...r, module: 'Waste' })),
                ...utility.data.map(r => ({ ...r, module: 'Utility' })),
                ...safety.data.map(r => ({ ...r, module: 'Safety', image: r.image || r.evidence }))
            ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

            setReports(allReports);
            setOrders(commerceOrders.data);
            setBookings(serviceBookings.data);
        } catch (error) {
            toast.error('Failed to fetch reports');
        }
    };

    const fetchAnnouncements = async () => {
        try {
            const { data } = await axios.get('http://localhost:5000/api/announcements', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setAnnouncements(data);
        } catch (error) {
            toast.error('Failed to fetch announcements');
        }
    };



    const fetchEmergencies = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get('http://localhost:5000/api/emergency', config);
            setEmergencies(data);
        } catch (error) {
            toast.error('Failed to fetch emergencies');
        }
    };

    const fetchGovApps = async () => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            const { data } = await axios.get('http://localhost:5000/api/gov-services/admin', config);
            setGovApps(data);
        } catch (error) {
            toast.error('Failed to fetch gov applications');
        }
    };

    // Analytics Calculation
    const reportStats = useMemo(() => {
        const counts = { 'Completed': 0, 'In Progress': 0, 'Pending': 0 };
        reports.forEach(r => { counts[r.status] = (counts[r.status] || 0) + 1; });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [reports]);

    const orderStats = useMemo(() => {
        const counts = { 'Delivered': 0, 'Processing': 0, 'Cancelled': 0 };
        orders.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [orders]);

    const bookingStats = useMemo(() => {
        const counts = { 'Pending': 0, 'Approved': 0, 'On the Way': 0, 'In Progress': 0, 'Completed': 0 };
        bookings.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1; });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [bookings]);

    const emergencyStats = useMemo(() => {
        const counts = { 'Pending': 0, 'Dispatched': 0, 'Resolved': 0 };
        emergencies.forEach(e => { counts[e.status] = (counts[e.status] || 0) + 1; });
        return [
            { name: 'Active', value: counts['Pending'] || 0 },
            { name: 'Dispatched', value: counts['Dispatched'] || 0 },
            { name: 'Resolved', value: counts['Resolved'] || 0 }
        ];
    }, [emergencies]);

    const govStats = useMemo(() => {
        const counts = { 'Approved': 0, 'Rejected': 0, 'Pending': 0 };
        govApps.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1; });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [govApps]);

    const handleDownloadReport = (moduleType, format = 'excel') => {
        let data = [];
        let columns = [];
        let filename = `${moduleType}_Report_${new Date().toISOString().split('T')[0]}`;
        let title = `${moduleType} Comprehensive Report`;

        switch (moduleType) {
            case 'Citizen_Reports':
                data = reports.map(r => ({
                    ...r,
                    date: new Date(r.createdAt).toLocaleString()
                }));
                columns = [
                    { key: '_id', label: 'ID' },
                    { key: 'module', label: 'Type' },
                    { key: 'description', label: 'Description' },
                    { key: 'area', label: 'Location' },
                    { key: 'status', label: 'Status' },
                    { key: 'date', label: 'Date' }
                ];
                break;
            case 'Commerce_Orders':
                data = orders.map(o => ({
                    ...o,
                    itemsList: o.items.map(i => `${i.name} (${i.quantity})`).join(', '),
                    address: o.fullAddress || `${o.doorNumber}, ${o.landmark}`,
                    payment: ['UPI', 'Card', 'Online', 'Online Payment'].includes(o.payment_method || o.paymentMethod) ? 'Online Payment' : 'COD'
                }));
                columns = [
                    { key: '_id', label: 'Order ID' },
                    { key: 'itemsList', label: 'Items' },
                    { key: 'address', label: 'Address' },
                    { key: 'phone', label: 'Phone' },
                    { key: 'payment', label: 'Payment Method' },
                    { key: 'status', label: 'Status' }
                ];
                break;
            case 'Service_Bookings':
                data = bookings.map(b => ({
                    ...b,
                    date: new Date(b.preferredDate).toLocaleDateString(),
                    staff: b.assignedPerson || 'Not Assigned',
                    desc: b.description || 'N/A'
                }));
                columns = [
                    { key: '_id', label: 'Booking ID' },
                    { key: 'serviceType', label: 'Service Type' },
                    { key: 'desc', label: 'Description' },
                    { key: 'date', label: 'Date' },
                    { key: 'staff', label: 'Staff' },
                    { key: 'status', label: 'Status' }
                ];
                break;
            case 'Emergency_Alerts':
                data = emergencies.map(e => ({
                    ...e,
                    voice: e.audioUrl ? 'Available' : 'None'
                }));
                columns = [
                    { key: '_id', label: 'Alert ID' },
                    { key: 'type', label: 'Type' },
                    { key: 'area', label: 'Location' },
                    { key: 'voice', label: 'Voice Record' },
                    { key: 'status', label: 'Status' }
                ];
                break;
            case 'Gov_Services':
                data = govApps.map(a => ({
                    ...a,
                    docs: a.document ? 'Uploaded' : 'Missing',
                    remarks: a.adminReason || 'No remarks'
                }));
                columns = [
                    { key: 'applicationId', label: 'Application ID' },
                    { key: 'serviceType', label: 'Service Type' },
                    { key: 'docs', label: 'Documents' },
                    { key: 'status', label: 'Status' },
                    { key: 'remarks', label: 'Remarks' }
                ];
                break;
        }

        downloadReport(format, data, columns, filename, title);
    };

    useEffect(() => {
        fetchAnnouncements();
        fetchReports();
        fetchEmergencies();
        fetchGovApps();
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('newReport', (data) => {
                if (data.area === user.area) {
                    fetchReports();
                    toast(`New ${data.type} report in your area!`, { icon: '📢', position: 'bottom-right' });
                }
            });
            socket.on('reportUpdated', (data) => {
                if (data.area === user.area) {
                    fetchReports();
                }
            });
            socket.on('newAnnouncement', () => fetchAnnouncements());
            socket.on('newBooking', () => fetchReports());
            socket.on('newEmergency', (data) => {
                fetchEmergencies();
                toast(`EMERGENCY: ${data.type} request from ${data.userName}!`, { 
                    icon: '🚨', 
                    position: 'top-center',
                    style: { background: '#ef4444', color: '#fff' }
                });
            });
            socket.on('emergencyUpdated', () => fetchEmergencies());

            return () => {
                socket.off('newReport');
                socket.off('reportUpdated');
                socket.off('newAnnouncement');
                socket.off('newBooking');
                socket.off('newEmergency');
                socket.off('emergencyUpdated');
            };
        }
    }, [socket]);

    const handleCreateAnnouncement = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/announcements', formData, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Announcement published!');
            setFormData({ title: '', content: '', priority: 'Medium' });
            fetchAnnouncements();
        } catch (error) {
            toast.error('Failed to publish');
        }
    };

    const handleUpdateReport = async (report, updates) => {
        try {
            const endpoint = `http://localhost:5000/api/${report.module.toLowerCase()}/${report._id}`;
            await axios.put(endpoint, updates, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success(`${report.module} report updated to ${updates.status}`);
            fetchReports();
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Update failed';
            toast.error(errorMsg);
            console.error('Full update error:', error);
        }
    };

    const handleUpdateBooking = async (bookingId, updates) => {
        try {
            await axios.put(`http://localhost:5000/api/bookings/${bookingId}`, updates, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Booking updated');
            fetchReports();
        } catch (error) {
            toast.error('Booking update failed');
        }
    };

    const handleConfirmReschedule = async (bookingId, overrides = {}) => {
        try {
            await axios.put(`http://localhost:5000/api/bookings/${bookingId}/confirm-reschedule`, overrides, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Reschedule confirmed');
            fetchReports();
        } catch (error) {
            toast.error('Confirmation failed');
        }
    };

    const handleUpdateOrder = async (orderId, status) => {
        try {
            await axios.put(`http://localhost:5000/api/commerce/orders/${orderId}`, { status }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success(`Order ${status === 'Delivered' ? 'Approved' : 'Rejected'}`);
            fetchOrders();
        } catch (error) {
            toast.error('Order update failed');
        }
    };

    const handleUpdateEmergency = async (emergencyId, status) => {
        try {
            await axios.put(`http://localhost:5000/api/emergency/${emergencyId}`, { status }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success(`Emergency status updated to ${status}`);
            fetchEmergencies();
        } catch (error) {
            toast.error('Emergency update failed');
        }
    };

    const handleUpdateGovApp = async (appId, status, reason = '') => {
        try {
            const config = { headers: { Authorization: `Bearer ${user.token}` } };
            await axios.put(`http://localhost:5000/api/gov-services/${appId}`, { status, adminReason: reason }, config);
            toast.success(`Application ${status}`);
            fetchGovApps();
        } catch (error) {
            toast.error('Failed to update application');
        }
    };

    const markInProgress = (report) => handleUpdateReport(report, { status: 'In Progress' });

    const markCompleted = (report) => handleUpdateReport(report, { status: 'Completed' });

    const filteredReports = reports.filter(report => {
        const matchesCategory = filterCategory === 'All' || report.module === filterCategory;
        const isFinished = report.status === 'Completed';
        const matchesStatus = showCompleted ? true : !isFinished;
        return matchesCategory && matchesStatus;
    });

    return (
        <div className="space-y-8 animate-fade-in text-white">
            <div className="flex flex-wrap gap-4 border-b border-slate-700 pb-4">
                <button
                    onClick={() => setActiveTab('announcements')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'announcements' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Announcements
                </button>
                <button
                    onClick={() => setActiveTab('reports')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'reports' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Citizen Reports
                </button>
                <button
                    onClick={() => setActiveTab('orders')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'orders' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Commerce Orders
                </button>
                <button
                    onClick={() => setActiveTab('bookings')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'bookings' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Service Bookings
                </button>
                <button
                    onClick={() => setActiveTab('emergency')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'emergency' ? 'bg-red-600 shadow-lg shadow-red-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Emergency Alerts
                </button>


                <button
                    onClick={() => setActiveTab('gov-services')}
                    className={`px-6 py-2 rounded-lg transition-all ${activeTab === 'gov-services' ? 'bg-blue-600 shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:bg-slate-800'}`}
                >
                    Gov Services
                </button>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'announcements' ? (
                    <motion.div
                        key="announcements"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
                    >
                        <div className="glass-card h-fit">
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                                <HiOutlineSpeakerphone className="text-blue-500" />
                                New Announcement
                            </h3>
                            <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Title</label>
                                    <input
                                        required
                                        className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Announcement heading..."
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Priority</label>
                                    <select
                                        className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-3 outline-none"
                                        value={formData.priority}
                                        onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                                    >
                                        <option value="Low">Low</option>
                                        <option value="Medium">Medium</option>
                                        <option value="High">High</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Content</label>
                                    <textarea
                                        required
                                        className="w-full bg-slate-700/50 border border-slate-600 rounded-lg p-3 h-32 outline-none"
                                        placeholder="Broadcast details..."
                                        value={formData.content}
                                        onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    ></textarea>
                                </div>
                                <button type="submit" className="btn-primary w-full py-4 text-lg font-bold">Broadcast Now</button>
                            </form>
                        </div>

                        <div className="lg:col-span-2 glass-card">
                            <h3 className="text-xl font-bold mb-6">Recent Broadcasts</h3>
                            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                                {announcements.map((item) => (
                                    <div key={item._id} className="p-4 rounded-xl bg-slate-700/30 border border-white/5 flex justify-between items-start hover:bg-white/5 transition-colors">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold ${item.priority === 'High' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'}`}>
                                                    {item.priority}
                                                </span>
                                                <h4 className="font-bold">{item.title}</h4>
                                            </div>
                                            <p className="text-sm text-slate-400 leading-relaxed">{item.content}</p>
                                        </div>
                                        <span className="text-[10px] text-slate-500 shrink-0">{new Date(item.createdAt).toLocaleDateString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                ) : activeTab === 'orders' ? (
                    <motion.div
                        key="orders"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card"
                    >
                        <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                            <HiOutlineClipboardCheck className="text-blue-500" />
                            Marketplace Delivery Management
                        </h3>

                        {/* Analytics Overlay */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 border-b border-slate-700 pb-8">
                            <div className="bg-slate-800/30 rounded-2xl border border-white/5 p-4">
                                <ModuleChart data={orderStats} title="Orders" />
                            </div>
                            <div className="flex flex-col justify-center items-center glass-card bg-blue-600/5 border-blue-500/20">
                                <HiOutlineDownload className="text-blue-400 text-4xl mb-4" />
                                <h4 className="text-lg font-bold mb-2">Export Data</h4>
                                <p className="text-xs text-slate-400 mb-6 text-center max-w-[250px]">Generate real-time reports of all marketplace orders and delivery statuses.</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <button onClick={() => handleDownloadReport('Commerce_Orders', 'pdf')} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-blue-500/20">PDF Report</button>
                                    <button onClick={() => handleDownloadReport('Commerce_Orders', 'excel')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">Excel Sheet</button>
                                    <button onClick={() => handleDownloadReport('Commerce_Orders', 'csv')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-all">CSV File</button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-slate-400 border-b border-slate-700 text-sm">
                                    <tr>
                                        <th className="pb-4 font-medium pl-2">Citizen</th>
                                        <th className="pb-4 font-medium">Order Items</th>
                                        <th className="pb-4 font-medium text-blue-400">Delivery Address</th>
                                        <th className="pb-4 font-medium text-emerald-400">Phone Number</th>
                                        <th className="pb-4 font-medium text-blue-400">Payment</th>
                                        <th className="pb-4 font-medium">Progress</th>
                                        <th className="pb-4 font-medium text-right pr-2">Manage Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {orders.map((order) => (
                                        <tr key={order._id} className="group hover:bg-white/5 transition-colors">
                                            <td className="py-4 pl-2 font-medium">
                                                <p className="text-slate-200">{order.userId?.name}</p>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-widest">{order.area}</p>
                                            </td>
                                            <td className="py-4 text-slate-400 text-xs">
                                                {order.items.map(i => `${i.name} (${i.quantity})`).join(', ')}
                                            </td>
                                            <td className="py-4 text-slate-300 text-[10px] leading-relaxed">
                                                <div className="space-y-1">
                                                    <p className="font-bold text-slate-200">
                                                        {order.doorNumber || <span className="text-red-500 font-bold underline">MISSING DOOR NO</span>}, 
                                                        {order.landmark || <span className="text-red-500 font-bold underline">MISSING LANDMARK</span>}
                                                    </p>
                                                    <p className="text-slate-400">
                                                        {order.fullAddress || <span className="text-red-500 italic">No address found in database</span>}
                                                    </p>
                                                    <p className="text-slate-500">{order.pincode || '000000'}</p>
                                                </div>
                                            </td>
                                            <td className="py-4 text-emerald-400 font-mono text-xs">
                                                {order.phone || <span className="text-red-500 font-bold">MISSING TEL!</span>}
                                            </td>

                                            <td className="py-4 font-mono text-xs">
                                                    <span className="text-[10px] text-slate-500 font-bold ml-1">
                                                        Method: <span className="font-black ml-1 text-blue-400 [text-shadow:0_0_12px_rgba(59,130,246,0.9)]">{['UPI', 'Card', 'Online', 'Online Payment'].includes(order.payment_method || order.paymentMethod) ? 'Online Payment' : 'COD'}</span>
                                                    </span>
                                            </td>

                                            <td className="py-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider w-fit border ${
                                                    order.status === 'Delivered' ? 'bg-green-500/20 text-green-400 border-green-500/20' :
                                                    order.status === 'Cancelled' ? 'bg-red-500/20 text-red-400 border-red-500/20' :
                                                    'bg-blue-500/20 text-blue-400 border-blue-500/20'
                                                }`}>
                                                    {order.status}
                                                </span>
                                            </td>

                                            <td className="py-4 text-right pr-2">
                                                <div className="flex flex-col gap-1 items-end">
                                                    <span className="text-blue-400 font-bold text-xs">₹{order.totalPrice}</span>
                                                    <div className="flex gap-1">
                                                        {order.status === 'Processing' && (
                                                            <>
                                                                <button onClick={() => handleUpdateOrder(order._id, 'Delivered')} className="px-2 py-1 bg-green-600/20 text-green-400 text-[8px] rounded border border-green-500/30 font-bold hover:bg-green-600/40">Approve</button>
                                                                <button onClick={() => handleUpdateOrder(order._id, 'Cancelled')} className="px-2 py-1 bg-red-600/20 text-red-400 text-[8px] rounded border border-red-500/30 font-bold hover:bg-red-600/40">Reject</button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                ) : activeTab === 'bookings' ? (
                    <motion.div
                        key="bookings"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card"
                    >
                        <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                            <HiOutlineClipboardCheck className="text-amber-500" />
                            Service Appointment Management
                        </h3>

                        {/* Analytics Overlay */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 border-b border-slate-700 pb-8">
                            <div className="bg-slate-800/30 rounded-2xl border border-white/5 p-4">
                                <ModuleChart data={bookingStats} title="Bookings" />
                            </div>
                            <div className="flex flex-col justify-center items-center glass-card bg-amber-600/5 border-amber-500/20">
                                <HiOutlineDownload className="text-amber-400 text-4xl mb-4" />
                                <h4 className="text-lg font-bold mb-2">Service Audit</h4>
                                <p className="text-xs text-slate-400 mb-6 text-center max-w-[250px]">Export professional service booking reports including staff assignments and status.</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <button onClick={() => handleDownloadReport('Service_Bookings', 'pdf')} className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-amber-500/20">PDF Report</button>
                                    <button onClick={() => handleDownloadReport('Service_Bookings', 'excel')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">Excel Sheet</button>
                                    <button onClick={() => handleDownloadReport('Service_Bookings', 'csv')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-all">CSV File</button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-slate-400 border-b border-slate-700 text-sm">
                                    <tr>
                                        <th className="pb-4 font-medium pl-2">Citizen</th>
                                        <th className="pb-4 font-medium">Service Details</th>
                                        <th className="pb-4 font-medium text-blue-400">Assignment & Images</th>
                                        <th className="pb-4 font-medium">Progress</th>
                                        <th className="pb-4 text-right pr-2">Manage Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {bookings.map((booking) => (
                                        <tr key={booking._id} className={`group hover:bg-white/5 transition-colors ${booking.priority === 'Urgent' ? 'bg-rose-500/5' : ''}`}>
                                            <td className="py-4 pl-2">
                                                <div className="flex items-center gap-3">
                                                    <div>
                                                        <p className="font-bold text-slate-200 flex items-center gap-2">
                                                            {booking.userId?.name}
                                                            {booking.priority === 'Urgent' && <span className="bg-rose-500 text-[7px] px-1 py-0.5 rounded shadow-lg shadow-rose-500/30 font-black">URGENT</span>}
                                                        </p>
                                                        <p className="text-[10px] text-slate-500 uppercase">{booking.area}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4">
                                                <p className={`font-bold text-xs ${booking.serviceType === 'Electrician' ? 'text-amber-400' : 'text-blue-400'}`}>{booking.serviceType}</p>
                                                <p className="text-[10px] text-slate-400 mt-1">{new Date(booking.preferredDate).toLocaleDateString()} | {booking.preferredTimeSlot}</p>
                                                <p className="text-[10px] text-slate-500 italic mt-1 max-w-[150px] truncate" title={booking.description}>"{booking.description}"</p>
                                            </td>
                                            <td className="py-4">
                                                <div className="flex items-center gap-3">
                                                    {booking.problemImage && (
                                                        <img 
                                                            src={booking.problemImage} 
                                                            className="w-10 h-10 rounded border border-white/10 object-cover cursor-zoom-in hover:scale-110 transition-transform" 
                                                            alt="Problem" 
                                                            onClick={() => setSelectedImage(booking.problemImage)}
                                                        />
                                                    )}
                                                    <div className="space-y-1">
                                                        <input 
                                                            type="text" 
                                                            placeholder="Staff Name" 
                                                            className="bg-slate-800 border border-slate-700 rounded p-1 text-[9px] outline-none w-24 block focus:ring-1 focus:ring-blue-500"
                                                            defaultValue={booking.assignedPerson}
                                                            onBlur={(e) => handleUpdateBooking(booking._id, { assignedPerson: e.target.value })}
                                                        />
                                                        <input 
                                                            type="text" 
                                                            placeholder="Staff Phone" 
                                                            className="bg-slate-800 border border-slate-700 rounded p-1 text-[9px] outline-none w-24 block focus:ring-1 focus:ring-blue-500"
                                                            defaultValue={booking.assignedPersonPhone}
                                                            onBlur={(e) => handleUpdateBooking(booking._id, { assignedPersonPhone: e.target.value })}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4">
                                                <div className="flex flex-col gap-1.5">
                                                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider w-fit border ${
                                                        booking.status === 'Completed' ? 'bg-green-500/20 text-green-400 border-green-500/20' :
                                                        booking.status === 'On the Way' ? 'bg-purple-600/20 text-purple-400 border-purple-500/30' :
                                                        booking.status === 'In Progress' ? 'bg-orange-500/20 text-orange-400 border-orange-500/20' :
                                                        booking.status === 'Approved' ? 'bg-blue-500/20 text-blue-400 border-blue-500/20' :
                                                        booking.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                                                        booking.status === 'Reschedule Requested' ? 'bg-amber-600/20 text-amber-400 border-amber-500/30' :
                                                        booking.status === 'Rescheduled' ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30' :
                                                        'bg-slate-500/20 text-slate-400'
                                                    }`}>
                                                        {booking.status}
                                                    </span>
                                                    {booking.status === 'Reschedule Requested' && (
                                                        <p className="text-[7px] text-amber-500 font-bold leading-tight">
                                                            REQ: {new Date(booking.requestedDate).toLocaleDateString()}
                                                        </p>
                                                    )}
                                                    {booking.rating > 0 && (
                                                        <div className="flex items-center gap-0.5 text-amber-500">
                                                            {[...Array(5)].map((_, i) => <HiOutlineStar key={i} size={8} className={i < booking.rating ? 'fill-current' : 'opacity-20'} />)}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 text-right pr-2">
                                                <div className="flex flex-col gap-2 items-end">
                                                    <div className="flex flex-wrap gap-1 justify-end max-w-[150px]">
                                                        {booking.status === 'Reschedule Requested' && (
                                                            <div className="flex flex-col gap-2 items-end">
                                                                <button 
                                                                    onClick={() => handleConfirmReschedule(booking._id)} 
                                                                    className="px-2 py-1 bg-emerald-600 text-white text-[8px] rounded font-black hover:bg-emerald-500 transition-colors w-full"
                                                                >
                                                                    Approve Requested
                                                                </button>
                                                                <div className="flex gap-1">
                                                                    <input 
                                                                        type="date" 
                                                                        className="bg-slate-800 border border-slate-700 rounded p-1 text-[8px] outline-none w-20"
                                                                        id={`date-${booking._id}`}
                                                                    />
                                                                    <button 
                                                                        onClick={() => {
                                                                            const date = document.getElementById(`date-${booking._id}`).value;
                                                                            if (!date) return toast.error('Pick a date first');
                                                                            handleConfirmReschedule(booking._id, { preferredDate: date });
                                                                        }}
                                                                        className="px-2 py-1 bg-blue-600 text-white text-[8px] rounded font-black hover:bg-blue-500 whitespace-nowrap"
                                                                    >
                                                                        Modify & Approve
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {booking.status === 'Pending' && (
                                                            <>
                                                                <button onClick={() => handleUpdateBooking(booking._id, { status: 'Approved' })} className="px-2 py-1 bg-blue-600/20 text-blue-400 text-[8px] rounded border border-blue-500/30 font-bold hover:bg-blue-600/40 transition-colors">Approve</button>
                                                                <button onClick={() => handleUpdateBooking(booking._id, { status: 'Rejected' })} className="px-2 py-1 bg-red-600/20 text-red-400 text-[8px] rounded border border-red-500/30 font-bold hover:bg-red-600/40 transition-colors">Reject</button>
                                                            </>
                                                        )}
                                                        {(booking.status === 'Approved' || booking.status === 'Rescheduled') && (
                                                            <button onClick={() => handleUpdateBooking(booking._id, { status: 'On the Way' })} className="px-2 py-1 bg-blue-600 text-white text-[8px] rounded font-black hover:bg-blue-500 transition-colors shadow-lg shadow-blue-500/20">Send Staff</button>
                                                        )}
                                                        {booking.status === 'On the Way' && (
                                                            <button onClick={() => handleUpdateBooking(booking._id, { status: 'In Progress' })} className="px-2 py-1 bg-amber-600 text-white text-[8px] rounded font-black hover:bg-amber-500 transition-colors shadow-lg shadow-amber-500/20">Start Work</button>
                                                        )}
                                                        {booking.status === 'In Progress' && (
                                                            <div className="flex flex-col gap-1 items-end">
                                                                <label className="cursor-pointer px-2 py-1 bg-blue-600/20 hover:bg-blue-600/30 text-[8px] rounded border border-blue-500/50 transition-all font-bold text-blue-400">
                                                                    {booking.completionImage ? '✓ Image Set' : '+ Proof Image'}
                                                                    <input 
                                                                        type="file" 
                                                                        accept="image/*" 
                                                                        className="hidden" 
                                                                        onChange={(e) => {
                                                                            const file = e.target.files[0];
                                                                            if (file) {
                                                                                const reader = new FileReader();
                                                                                reader.readAsDataURL(file);
                                                                                reader.onloadend = () => handleUpdateBooking(booking._id, { completionImage: reader.result });
                                                                            }
                                                                        }} 
                                                                    />
                                                                </label>
                                                                <button 
                                                                    onClick={() => {
                                                                        if (!booking.completionImage) return toast.error('Please upload completion proof image first');
                                                                        handleUpdateBooking(booking._id, { status: 'Completed' });
                                                                    }} 
                                                                    className="px-2 py-1 bg-green-600 text-white text-[8px] rounded font-black hover:bg-green-500 transition-colors shadow-lg shadow-green-500/20"
                                                                >
                                                                    Finish Task
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                ) : activeTab === 'emergency' ? (
                    <motion.div
                        key="emergency"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card border-red-500/20 bg-red-500/5 shadow-[0_0_50px_rgba(239,68,68,0.05)]"
                    >
                        <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                            <HiOutlineExclamationCircle className="text-red-500" />
                            Active Emergency Alerts
                        </h3>

                        {/* Analytics Overlay */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 border-b border-white/10 pb-8">
                            <div className="bg-red-600/5 rounded-2xl border border-red-500/10 p-4">
                                <ModuleChart data={emergencyStats} title="Emergencies" />
                            </div>
                            <div className="flex flex-col justify-center items-center glass-card bg-red-600/5 border-red-500/20">
                                <HiOutlineDownload className="text-red-400 text-4xl mb-4" />
                                <h4 className="text-lg font-bold mb-2">Incident Reports</h4>
                                <p className="text-xs text-slate-400 mb-6 text-center max-w-[250px]">Critical data export for emergency response and resolution tracking.</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <button onClick={() => handleDownloadReport('Emergency_Alerts', 'pdf')} className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-red-500/20">PDF Report</button>
                                    <button onClick={() => handleDownloadReport('Emergency_Alerts', 'excel')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">Excel Sheet</button>
                                    <button onClick={() => handleDownloadReport('Emergency_Alerts', 'csv')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-all">CSV File</button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-slate-400 border-b border-white/10 text-sm">
                                    <tr>
                                        <th className="pb-4 font-medium pl-2">Status</th>
                                        <th className="pb-4 font-medium">Citizen & Location</th>
                                        <th className="pb-4 font-medium">Service Type</th>
                                        <th className="pb-4 font-medium">Voice Report</th>
                                        <th className="pb-4 text-right pr-2">Manage Response</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {emergencies.map((alert) => (
                                        <tr key={alert._id} className={`group hover:bg-white/5 transition-colors ${alert.isSOS ? 'bg-red-600/10' : ''}`}>
                                            <td className="py-6 pl-2">
                                                <span className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                                                    alert.status === 'Resolved' ? 'bg-green-500/20 text-green-400' :
                                                    alert.status === 'Dispatched' ? 'bg-blue-500/20 text-blue-400' :
                                                    'bg-red-500/20 text-red-500 animate-pulse'
                                                }`}>
                                                    {alert.status}
                                                </span>
                                            </td>
                                            <td className="py-6">
                                                <p className="font-bold text-slate-200">{alert.userId?.name || 'Unknown'}</p>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-widest">{alert.area}</p>
                                            </td>
                                            <td className="py-6">
                                                <div className="flex items-center gap-2">
                                                    <span className={`px-3 py-1 rounded-xl text-xs font-bold ${
                                                        alert.type === 'SOS' ? 'bg-red-600 text-white shadow-lg shadow-red-500/40 italic' : 
                                                        'bg-white/5 text-slate-300 border border-white/10'
                                                    }`}>
                                                        {alert.type}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500">{new Date(alert.createdAt).toLocaleTimeString()}</span>
                                                </div>
                                            </td>
                                            <td className="py-6">
                                                {alert.audioUrl ? (
                                                    <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl w-fit border border-white/5">
                                                        <audio 
                                                            src={`http://localhost:5000${alert.audioUrl}`} 
                                                            controls 
                                                            className="h-8 max-w-[150px] opacity-70 hover:opacity-100 transition-opacity"
                                                        />
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] text-slate-600 italic">No audio clip</span>
                                                )}
                                            </td>
                                            <td className="py-6 text-right pr-2">
                                                <div className="flex gap-2 justify-end">
                                                    {alert.status === 'Pending' && (
                                                        <button 
                                                            onClick={() => handleUpdateEmergency(alert._id, 'Dispatched')}
                                                            className="px-3 py-1.5 bg-blue-600 text-white text-[10px] font-black rounded-lg hover:bg-blue-500 transition-all shadow-lg shadow-blue-500/20"
                                                        >
                                                            DISPATCH
                                                        </button>
                                                    )}
                                                    {alert.status !== 'Resolved' && (
                                                        <button 
                                                            onClick={() => handleUpdateEmergency(alert._id, 'Resolved')}
                                                            className="px-3 py-1.5 bg-emerald-600 text-white text-[10px] font-black rounded-lg hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-500/20"
                                                        >
                                                            RESOLVE
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {emergencies.length === 0 && (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-slate-500 italic">No active emergency alerts</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>

                ) : activeTab === 'gov-services' ? (
                    <motion.div
                        key="gov-services"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card"
                    >
                        <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                            <HiOutlineLibrary className="text-blue-500" />
                            Government Certificate Applications
                        </h3>

                        {/* Analytics Overlay */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 border-b border-slate-700 pb-8">
                            <div className="bg-slate-800/30 rounded-2xl border border-white/5 p-4">
                                <ModuleChart data={govStats} title="Applications" />
                            </div>
                            <div className="flex flex-col justify-center items-center glass-card bg-blue-600/5 border-blue-500/20">
                                <HiOutlineDownload className="text-blue-400 text-4xl mb-4" />
                                <h4 className="text-lg font-bold mb-2">Document Audit</h4>
                                <p className="text-xs text-slate-400 mb-6 text-center max-w-[250px]">Generate lists of approved, rejected, and pending government service requests.</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <button onClick={() => handleDownloadReport('Gov_Services', 'pdf')} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-blue-500/20">PDF Report</button>
                                    <button onClick={() => handleDownloadReport('Gov_Services', 'excel')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">Excel Sheet</button>
                                    <button onClick={() => handleDownloadReport('Gov_Services', 'csv')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-all">CSV File</button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-slate-400 border-b border-slate-700 text-sm">
                                    <tr>
                                        <th className="pb-4 font-medium pl-2">Citizen</th>
                                        <th className="pb-4 font-medium">Service Type</th>
                                        <th className="pb-4 font-medium">Application Details</th>
                                        <th className="pb-4 font-medium">Evidence</th>
                                        <th className="pb-4 font-medium">Status</th>
                                        <th className="pb-4 text-right pr-2">Manage</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {govApps.map((app) => (
                                        <tr key={app._id} className="group hover:bg-white/5 transition-colors">
                                            <td className="py-4 pl-2 font-medium">
                                                <p className="text-slate-200">{app.userId?.name}</p>
                                                <p className="text-[10px] text-slate-500 uppercase tracking-widest">{app.userId?.area}</p>
                                            </td>
                                            <td className="py-4 font-bold text-blue-400 text-xs">
                                                {app.serviceType}
                                            </td>
                                            <td className="py-4 text-[10px] leading-relaxed">
                                                <div className="space-y-1">
                                                    <p className="text-slate-400 font-mono">ID: {app.applicationId}</p>
                                                    <div className="max-w-[200px] text-slate-500">
                                                        {Object.entries(app.formData || {}).map(([key, val]) => (
                                                            <div key={key} className="flex gap-2">
                                                                <span className="font-bold opacity-60 uppercase shrink-0">{key}:</span>
                                                                <span className="truncate">{val}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4">
                                                {app.document && (
                                                    <img 
                                                        src={app.document} 
                                                        className="w-12 h-12 rounded border border-white/10 object-cover cursor-zoom-in hover:scale-110 transition-transform" 
                                                        alt="Proof" 
                                                        onClick={() => setSelectedImage(app.document)}
                                                    />
                                                )}
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider w-fit border ${
                                                    app.status === 'Approved' ? 'bg-green-500/20 text-green-400 border-green-500/20' :
                                                    app.status === 'Rejected' ? 'bg-red-500/20 text-red-400 border-red-500/20' :
                                                    'bg-blue-500/20 text-blue-400 border-blue-500/20'
                                                }`}>
                                                    {app.status}
                                                </span>
                                            </td>
                                            <td className="py-4 text-right pr-2">
                                                <div className="flex gap-1 justify-end">
                                                    {app.status === 'Pending' && (
                                                        <>
                                                            <button 
                                                                onClick={() => handleUpdateGovApp(app._id, 'Approved')} 
                                                                className="px-2 py-1 bg-green-600/20 text-green-400 text-[8px] rounded border border-green-500/30 font-bold hover:bg-green-600/40"
                                                            >
                                                                Approve
                                                            </button>
                                                            <button 
                                                                onClick={() => {
                                                                    const reason = prompt('Rejection Reason:');
                                                                    if (reason) handleUpdateGovApp(app._id, 'Rejected', reason);
                                                                }} 
                                                                className="px-2 py-1 bg-red-600/20 text-red-400 text-[8px] rounded border border-red-500/30 font-bold hover:bg-red-600/40"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {govApps.length === 0 && (
                                        <tr>
                                            <td colSpan="6" className="py-12 text-center text-slate-500 italic">No government certificate applications pending review.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="reports"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card"
                    >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                            <h3 className="text-xl font-bold flex items-center gap-2">
                                <HiOutlineClipboardCheck className="text-green-500" />
                                Manage Citizen Issues
                            </h3>

                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2 bg-slate-800/50 p-1 rounded-lg border border-slate-700">
                                    <span className="text-xs text-slate-400 pl-2 flex items-center gap-1">
                                        <HiOutlineFilter size={14} /> Filter:
                                    </span>
                                    {['All', 'Traffic', 'Waste', 'Utility', 'Safety'].map(cat => {
                                        const count = cat === 'All'
                                            ? reports.length
                                            : reports.filter(r => r.module === cat).length;
                                        return (
                                            <button
                                                key={cat}
                                                onClick={() => setFilterCategory(cat)}
                                                className={`px-3 py-1 text-xs rounded-md transition-all flex items-center gap-2 ${filterCategory === cat ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
                                            >
                                                {cat}
                                                <span className="opacity-60 text-[10px] bg-white/10 px-1 rounded-full">{count}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                <label className="flex items-center gap-2 cursor-pointer bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded border-slate-600 bg-slate-700 accent-blue-500"
                                        checked={showCompleted}
                                        onChange={(e) => setShowCompleted(e.target.checked)}
                                    />
                                    <span className="text-xs text-slate-400">Show Completed</span>
                                </label>
                            </div>
                        </div>

                        {/* Analytics Overlay */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 border-b border-slate-700 pb-8">
                            <div className="bg-slate-800/30 rounded-2xl border border-white/5 p-4">
                                <ModuleChart data={reportStats} title="Issues" />
                            </div>
                            <div className="flex flex-col justify-center items-center glass-card bg-emerald-600/5 border-emerald-500/20">
                                <HiOutlineDownload className="text-emerald-400 text-4xl mb-4" />
                                <h4 className="text-lg font-bold mb-2">Citizen Report Export</h4>
                                <p className="text-xs text-slate-400 mb-6 text-center max-w-[250px]">Export all citizen reported issues across traffic, waste, and utility modules.</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    <button onClick={() => handleDownloadReport('Citizen_Reports', 'pdf')} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-blue-500/20">PDF Report</button>
                                    <button onClick={() => handleDownloadReport('Citizen_Reports', 'excel')} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">Excel Sheet</button>
                                    <button onClick={() => handleDownloadReport('Citizen_Reports', 'csv')} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition-all">CSV File</button>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="text-slate-400 border-b border-slate-700 text-sm">
                                    <tr>
                                        <th className="pb-4 font-medium pl-2">Category</th>
                                        <th className="pb-4 font-medium">Issue Location</th>
                                        <th className="pb-4 font-medium">Current Status</th>
                                        <th className="pb-4 font-medium">Reported Date</th>
                                        <th className="pb-4 text-right pr-2">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {filteredReports.length > 0 ? filteredReports.map((report) => (
                                        <tr key={report._id} className={`group hover:bg-white/5 transition-colors ${!report.isRead ? 'border-l-4 border-blue-500 bg-blue-500/5' : ''}`}>
                                            <td className="py-4 font-bold text-blue-400 pl-2">{report.module}</td>
                                            <td className="py-4 text-slate-300">
                                                <p className="font-medium">
                                                    {report.area}
                                                    {report.module === 'Waste' && report.wardNumber && ` (Ward ${report.wardNumber})`}
                                                </p>
                                                <p className="text-[10px] text-slate-500 truncate max-w-[200px]">{report.description}</p>
                                                {(report.image || report.evidence) && (
                                                    <div className="mt-2">
                                                        <img 
                                                            src={report.image || report.evidence} 
                                                            alt="Evidence" 
                                                            className="w-12 h-12 rounded object-cover cursor-zoom-in hover:opacity-80 transition-opacity border border-slate-600 shadow-md"
                                                            onClick={(e) => { e.stopPropagation(); setSelectedImage(report.image || report.evidence); }}
                                                        />
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 w-fit ${report.status === 'Completed'
                                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                                                    : report.status === 'In Progress'
                                                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20 shadow-[0_0_10px_rgba(251,191,36,0.2)]'
                                                        : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
                                                    }`}>
                                                    {report.status === 'In Progress' && <HiOutlineRefresh className="animate-spin-slow" size={12} />}
                                                    {report.status}
                                                </span>
                                            </td>
                                            <td className="py-4 text-slate-500 text-xs">
                                                {new Date(report.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="py-4 text-right space-x-2 pr-2">
                                                {!report.isRead && (
                                                    <button
                                                        onClick={() => handleUpdateReport(report, { isRead: true })}
                                                        className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-all"
                                                        title="Mark as Seen"
                                                    >
                                                        <HiOutlineEye size={20} />
                                                    </button>
                                                )}
                                                {report.status !== 'Completed' && (
                                                    <>
                                                        {report.status !== 'In Progress' && (
                                                            <button
                                                                onClick={() => markInProgress(report)}
                                                                className="p-2 text-amber-400 hover:bg-amber-500/20 rounded-lg transition-all"
                                                                title="Mark In Progress"
                                                            >
                                                                <HiOutlineRefresh size={20} />
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => markCompleted(report)}
                                                            className="p-2 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-all"
                                                            title="Mark Completed"
                                                        >
                                                            <HiOutlineCheckCircle size={20} />
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-slate-500 italic">
                                                No active issues found matching your filters.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {selectedImage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm cursor-zoom-out" onClick={() => setSelectedImage(null)}>
                    <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
                        <img src={selectedImage} className="max-w-full max-h-[85vh] rounded-lg shadow-2xl object-contain border border-slate-700" alt="Full view" onClick={(e) => e.stopPropagation()} />
                        <button className="absolute -top-12 right-0 text-white hover:text-rose-500 text-4xl leading-none font-bold transition-colors" onClick={() => setSelectedImage(null)}>&times;</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
