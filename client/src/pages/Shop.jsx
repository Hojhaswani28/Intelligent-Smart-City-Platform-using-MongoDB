import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
    HiOutlineShoppingCart,
    HiOutlineShoppingBag,
    HiOutlinePlus,
    HiOutlineMinus,
    HiOutlineTruck,
    HiOutlineLocationMarker,
    HiOutlineCreditCard,
    HiOutlineCash,
    HiOutlineCheckCircle,
    HiOutlineArrowRight
} from 'react-icons/hi';

const Shop = () => {
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [showAdminAdd, setShowAdminAdd] = useState(false);
    const [productForm, setProductForm] = useState({
        name: '',
        category: 'Food',
        price: '',
        location: '',
        vendor: '',
        image: ''
    });
    const [addressForm, setAddressForm] = useState({
        doorNumber: '',
        fullAddress: '',
        landmark: '',
        phone: '',
        pincode: ''
    });

    // Payment Flow State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState(''); // 'COD' or 'Online'
    const [onlineMethod, setOnlineMethod] = useState(''); // 'UPI' or 'Card'
    const [paymentStep, setPaymentStep] = useState('selection'); // selection, details, confirmation, success
    const [paymentFormData, setPaymentFormData] = useState({
        upiId: '',
        upiName: '',
        cardNumber: '',
        cardExpiry: '',
        cardCvv: '',
        cardName: ''
    });
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);



    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = () => {
                setProductForm((prev) => ({ ...prev, image: reader.result }));
            };
        }
    };

    const fetchProducts = async () => {
        try {
            console.log('Fetching products from /api/commerce/products...');
            const { data } = await axios.get('http://localhost:5000/api/commerce/products', {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            console.log('Products fetched:', data.length, data);
            setProducts(data);
        } catch (error) {
            console.error('Products load error:', error);
            toast.error(`Products Fetch Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    useEffect(() => {
        if (user) fetchProducts();
    }, [user]);

    const addToCart = (product) => {
        const existing = cart.find(item => item._id === product._id);
        if (existing) {
            setCart(cart.map(item => item._id === product._id ? { ...item, quantity: item.quantity + 1 } : item));
        } else {
            setCart([...cart, { ...product, quantity: 1 }]);
        }
        toast.success(`Added ${product.name} to cart!`, { icon: '🛒' });
    };

    const removeFromCart = (productId) => {
        const existing = cart.find(item => item._id === productId);
        if (existing.quantity > 1) {
            setCart(cart.map(item => item._id === productId ? { ...item, quantity: item.quantity - 1 } : item));
        } else {
            setCart(cart.filter(item => item._id !== productId));
        }
    };

    const handlePlaceOrder = async () => {
        if (cart.length === 0) return;
        
        // Validation
        const { doorNumber, fullAddress, landmark, phone, pincode } = addressForm;
        if (!doorNumber || !fullAddress || !landmark || !phone || !pincode) {
            toast.error('Please fill all required fields');
            return;
        }

        if (phone.length !== 10 || !/^\d+$/.test(phone)) {
            toast.error('Phone number must be 10 digits');
            return;
        }

        if (pincode.length !== 6 || !/^\d+$/.test(pincode)) {
            toast.error('Pincode must be 6 digits');
            return;
        }

        try {
            setIsPaymentModalOpen(true);
        } catch (error) {
            console.error('Order placement error:', error);
            toast.error(`Ordering Failed: ${error.response?.data?.message || error.message}`);
        }
    };

    const confirmOrder = async () => {
        if (cart.length === 0) return;
        setIsProcessing(true);
        try {
            if (paymentMethod === 'Online') {
                await new Promise(res => setTimeout(res, 1500));
            }

            const totalPrice = cart.reduce((acc, i) => acc + (i.price * i.quantity), 0);
            const items = cart.map(i => ({ productId: i._id, name: i.name, quantity: i.quantity, price: i.price }));

            const finalPaymentMethod = paymentMethod === 'Online' ? 'Online Payment' : 'COD';
            const finalPaymentStatus = paymentMethod === 'Online' ? 'Paid' : 'Pending';

            await axios.post('http://localhost:5000/api/commerce/orders', { 
                items, totalPrice, ...addressForm,
                payment_method: finalPaymentMethod,
                payment_status: finalPaymentStatus
            }, { headers: { Authorization: `Bearer ${user.token}` } });

            setIsSuccess(true);
            setPaymentStep('success');

            setTimeout(() => {
                setCart([]);
                setAddressForm({ doorNumber: '', fullAddress: '', landmark: '', phone: '', pincode: '' });
                setIsCartOpen(false);
                setIsPaymentModalOpen(false);
                setPaymentStep('selection');
                setPaymentMethod('');
                setOnlineMethod('');
                setPaymentFormData({ upiId: '', upiName: '', cardNumber: '', cardExpiry: '', cardCvv: '', cardName: '' });
                setIsSuccess(false);
                setIsProcessing(false);
            }, 3000);
        } catch (error) {
            console.error('Confirm order error:', error)
            toast.error(`Order Failed: ${error.response?.data?.message || error.message}`);
            setIsProcessing(false);
        }
    };

    const handleConfirmOrder = () => {
        confirmOrder();
    };

    const handlePaymentModalClose = () => {
        setIsPaymentModalOpen(false);
        setPaymentStep('selection');
        setPaymentMethod('');
        setOnlineMethod('');
        setPaymentFormData({
            upiId: '', upiName: '',
            cardNumber: '', cardExpiry: '', cardCvv: '', cardName: ''
        });
    };


    const handleAddProduct = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/commerce/products', productForm, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Product added to market!');
            setShowAdminAdd(false);
            fetchProducts();
            setProductForm({ name: '', category: 'Food', price: '', location: '', vendor: '', image: '' });
        } catch (error) {
            toast.error('Failed to add product');
        }
    };

    return (
        <div className="space-y-8 animate-fade-in text-white relative">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold">Local Marketplace</h1>
                    <p className="text-slate-400">Available services city-wide</p>
                </div>
                <div className="flex gap-4">
                    {user.role === 'Admin' && (
                        <button
                            onClick={() => setShowAdminAdd(!showAdminAdd)}
                            className="bg-emerald-600 px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center gap-2"
                        >
                            <HiOutlinePlus /> Add Link
                        </button>
                    )}
                    {user.role !== 'Admin' && (
                        <button
                            onClick={() => setIsCartOpen(!isCartOpen)}
                            className="relative p-3 bg-blue-600 rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/40"
                        >
                            <HiOutlineShoppingCart size={24} />
                            {cart.length > 0 && (
                                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-slate-900 animate-pulse">
                                    {cart.reduce((acc, i) => acc + i.quantity, 0)}
                                </span>
                            )}
                        </button>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {showAdminAdd && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="glass-card"
                    >
                        <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <input type="text" placeholder="Product Name" className="bg-slate-700/50 p-3 rounded-xl border border-slate-600 outline-none" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} required />
                            <input type="number" placeholder="Price (₹)" className="bg-slate-700/50 p-3 rounded-xl border border-slate-600 outline-none" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: e.target.value })} required />
                            <input type="text" placeholder="Vendor/Store" className="bg-slate-700/50 p-3 rounded-xl border border-slate-600 outline-none" value={productForm.vendor} onChange={e => setProductForm({ ...productForm, vendor: e.target.value })} required />
                            <input type="text" placeholder="Location" className="bg-slate-700/50 p-3 rounded-xl border border-slate-600 outline-none" value={productForm.location} onChange={e => setProductForm({ ...productForm, location: e.target.value })} required />
                            <select className="bg-slate-700/50 p-3 rounded-xl border border-slate-600 outline-none" value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })}>
                                <option value="Food">Food</option>
                                <option value="Laundry">Laundry</option>
                                <option value="Pharmacy">Pharmacy</option>
                                <option value="Grocery">Grocery</option>
                            </select>
                            <div className="md:col-span-2 relative group overflow-hidden rounded-xl border border-dashed border-slate-600 hover:border-blue-500 transition-all flex items-center justify-center p-2 bg-slate-700/50">
                                <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={handleImageUpload}
                                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                />
                                {productForm.image ? (
                                    <div className="flex items-center gap-4 w-full h-12">
                                        <img src={productForm.image} alt="Preview" className="h-full w-12 object-cover rounded-lg" />
                                        <span className="text-sm text-blue-400 font-medium">Image Selected! Click to change.</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-slate-200 font-medium">
                                        <HiOutlinePlus />
                                        <span className="text-sm">Upload Image</span>
                                    </div>
                                )}
                            </div>
                            <button type="submit" className="bg-blue-600 h-full rounded-xl font-bold">Add to Catalog</button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pb-20">
                {products.length > 0 ? (
                    products.map((product, idx) => (
                        <motion.div
                            key={product._id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.05 }}
                            className="glass-card group hover:border-blue-500/50 transition-all flex flex-col"
                        >
                            <div className="h-40 bg-slate-800/50 rounded-lg mb-4 flex items-center justify-center overflow-hidden">
                                {product.image ? (
                                    <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                ) : (
                                    <HiOutlineShoppingBag size={48} className="text-slate-600" />
                                )}
                            </div>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-lg">{product.name}</h3>
                                <span className="text-blue-400 font-bold">₹{product.price}</span>
                            </div>
                            <p className="text-xs text-slate-500 mb-4">{product.vendor}</p>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 mb-6 uppercase tracking-widest">
                                <HiOutlineLocationMarker /> {product.location}
                            </div>
                            {user.role !== 'Admin' && (
                                <button
                                    onClick={() => addToCart(product)}
                                    className="mt-auto w-full py-3 bg-white/5 border border-white/10 rounded-xl font-bold text-blue-600 group-hover:text-white group-hover:bg-blue-600 group-hover:border-blue-500 transition-all flex items-center justify-center gap-2"
                                >
                                    <HiOutlinePlus size={16} /> Add to Cart
                                </button>
                            )}
                        </motion.div>
                    ))
                ) : (
                    <div className="col-span-full py-20 text-center space-y-4 opacity-50">
                        <HiOutlineShoppingBag size={64} className="mx-auto text-slate-500" />
                        <p className="font-bold uppercase tracking-widest text-sm italic">No products currently available in the marketplace.</p>
                        <p className="text-xs">If you just updated the system, please ensure the backend server has been restarted.</p>
                    </div>
                )}
            </div>

            {/* Cart Sidebar */}
            <AnimatePresence>
                {isCartOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsCartOpen(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            className="fixed right-0 top-0 h-screen w-full max-w-md bg-white border-l border-slate-100 p-8 z-[70] shadow-2xl flex flex-col text-slate-900"
                        >
                            <div className="flex justify-between items-center mb-10">
                                <h2 className="text-2xl font-black flex items-center gap-3 text-slate-800">
                                    <HiOutlineShoppingCart className="text-blue-600" />
                                    Cart Summary
                                </h2>
                                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-50 rounded-full transition-colors text-slate-400">
                                    <HiOutlinePlus className="rotate-45" size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar">
                                {cart.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                                        <HiOutlineShoppingBag size={64} />
                                        <p className="italic font-medium">Your cart is feeling a bit light...</p>
                                    </div>
                                ) : (
                                    <>
                                        <div className="space-y-4">
                                            {cart.map(item => (
                                                <div key={item._id} className="flex justify-between items-center p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                                    <div>
                                                        <h4 className="font-bold text-slate-800">{item.name}</h4>
                                                        <p className="text-sm font-bold text-blue-600">₹{item.price}</p>
                                                    </div>
                                                    <div className="flex items-center gap-4 bg-white border border-slate-200 p-2 rounded-xl shadow-sm">
                                                        <button onClick={() => removeFromCart(item._id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors"><HiOutlineMinus /></button>
                                                        <span className="font-bold min-w-[20px] text-center text-slate-800">{item.quantity}</span>
                                                        <button onClick={() => addToCart(item)} className="p-1 text-slate-400 hover:text-blue-600 transition-colors"><HiOutlinePlus /></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="pt-6 border-t border-slate-100 space-y-4">
                                            <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Delivery Details</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Door No</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="House/Unit"
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm outline-none focus:border-blue-500/50 focus:bg-white transition-all text-slate-900"
                                                        value={addressForm.doorNumber}
                                                        onChange={e => setAddressForm({...addressForm, doorNumber: e.target.value})}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Pincode</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="6 Digits"
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm outline-none focus:border-blue-500/50 focus:bg-white transition-all text-slate-900"
                                                        value={addressForm.pincode}
                                                        onChange={e => setAddressForm({...addressForm, pincode: e.target.value})}
                                                        maxLength={6}
                                                    />
                                                </div>
                                            </div>
                                            
                                            <div className="space-y-1">
                                                <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Full Address</label>
                                                <textarea 
                                                    placeholder="Stree, Area, Colony..."
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm outline-none focus:border-blue-500/50 focus:bg-white transition-all h-24 resize-none text-slate-900"
                                                    value={addressForm.fullAddress}
                                                    onChange={e => setAddressForm({...addressForm, fullAddress: e.target.value})}
                                                />
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Landmark</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="Near to..."
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm outline-none focus:border-blue-500/50 focus:bg-white transition-all text-slate-900"
                                                        value={addressForm.landmark}
                                                        onChange={e => setAddressForm({...addressForm, landmark: e.target.value})}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[10px] font-bold text-slate-400 uppercase pl-1">Phone</label>
                                                    <input 
                                                        type="text" 
                                                        placeholder="10 Digits"
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm outline-none focus:border-blue-500/50 focus:bg-white transition-all text-slate-900"
                                                        value={addressForm.phone}
                                                        onChange={e => setAddressForm({...addressForm, phone: e.target.value})}
                                                        maxLength={10}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>



                            <div className="mt-auto pt-8 border-t border-slate-100 space-y-4">
                                <div className="flex justify-between items-center text-xl font-black">
                                    <span className="text-slate-400 text-sm italic font-medium">Grand Total</span>
                                    <span className="text-slate-900 border-b-2 border-blue-500">₹{cart.reduce((acc, i) => acc + (i.price * i.quantity), 0)}</span>
                                </div>
                                <button
                                    disabled={cart.length === 0}
                                    onClick={handlePlaceOrder}
                                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center gap-3 disabled:opacity-50 disabled:grayscale transition-all hover:bg-black shadow-xl shadow-slate-200"
                                >
                                    PROCEED TO PAYMENT <HiOutlineArrowRight size={20} />
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
            
            {/* Multi-Step Payment Modal */}
            <AnimatePresence>
                {isPaymentModalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden text-slate-900 relative min-h-[500px] flex flex-col"
                        >
                            <div className="p-8 flex-1 flex flex-col">
                                <div className="flex justify-between items-center mb-6">
                                    <div className="flex items-center gap-3">
                                        {paymentStep !== 'selection' && paymentStep !== 'success' && (
                                            <button 
                                                onClick={() => setPaymentStep(paymentStep === 'details' ? 'selection' : 'details')}
                                                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                                            >
                                                <HiOutlineArrowRight className="rotate-180" />
                                            </button>
                                        )}
                                        <h2 className="text-xl font-black text-slate-800">
                                            {paymentStep === 'selection' ? 'Select Payment' : 
                                             paymentStep === 'details' ? `${onlineMethod} Details` : 
                                             paymentStep === 'confirmation' ? 'Confirm Details' : 'Status'}
                                        </h2>
                                    </div>
                                    <button onClick={handlePaymentModalClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                                        <HiOutlinePlus className="rotate-45" size={24} />
                                    </button>
                                </div>

                                <div className="flex-1">
                                <AnimatePresence mode="wait">
                                    {paymentStep === 'selection' && (
                                        <motion.div key="selection" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }} className="space-y-4">
                                            <div 
                                                onClick={() => { setPaymentMethod('COD'); setOnlineMethod(''); }}
                                                className={`p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'COD' ? 'border-blue-600 bg-blue-50' : 'border-slate-100 hover:border-slate-200 bg-slate-50'}`}
                                            >
                                                <div className={`p-3 rounded-xl ${paymentMethod === 'COD' ? 'bg-blue-600 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                                    <HiOutlineCash size={24} />
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="font-bold text-slate-800">Cash on Delivery</h3>
                                                    <p className="text-xs text-slate-500">Directly place your order</p>
                                                </div>
                                                {paymentMethod === 'COD' && <HiOutlineCheckCircle className="text-blue-600" size={24} />}
                                            </div>

                                            <div 
                                                onClick={() => setPaymentMethod('Online')}
                                                className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${paymentMethod === 'Online' ? 'border-blue-600 bg-blue-50' : 'border-slate-100 hover:border-slate-200 bg-slate-50'}`}
                                            >
                                                <div className="flex items-center gap-4 mb-4">
                                                    <div className={`p-3 rounded-xl ${paymentMethod === 'Online' ? 'bg-blue-600 text-white' : 'bg-white text-slate-400 border border-slate-200'}`}>
                                                        <HiOutlineCreditCard size={24} />
                                                    </div>
                                                    <div className="flex-1">
                                                        <h3 className="font-bold text-slate-800">Online Payment</h3>
                                                        <p className="text-xs text-slate-500">Secure UPI or Card</p>
                                                    </div>
                                                    {paymentMethod === 'Online' && <HiOutlineCheckCircle className="text-blue-600" size={24} />}
                                                </div>
                                                {paymentMethod === 'Online' && (
                                                    <div className="flex gap-3 pt-2">
                                                        <button onClick={(e) => { e.stopPropagation(); setOnlineMethod('UPI'); }} className={`flex-1 py-3 px-4 rounded-xl border-2 font-bold text-sm transition-all ${onlineMethod === 'UPI' ? 'border-blue-500 bg-blue-600 text-white shadow-lg' : 'border-slate-200 bg-white text-slate-600'}`}>UPI App</button>
                                                        <button onClick={(e) => { e.stopPropagation(); setOnlineMethod('Card'); }} className={`flex-1 py-3 px-4 rounded-xl border-2 font-bold text-sm transition-all ${onlineMethod === 'Card' ? 'border-blue-500 bg-blue-600 text-white shadow-lg' : 'border-slate-200 bg-white text-slate-600'}`}>Card</button>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}


                                    {paymentStep === 'details' && (
                                        <motion.div key="details" initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -20, opacity: 0 }} className="space-y-4">
                                            {onlineMethod === 'UPI' ? (
                                                <div className="space-y-4">
                                                    <div className="space-y-1">
                                                        <label className="text-xs font-bold text-slate-400 uppercase">UPI ID</label>
                                                        <input type="text" placeholder="example@upi" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.upiId} onChange={e => setPaymentFormData({...paymentFormData, upiId: e.target.value})} />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-xs font-bold text-slate-400 uppercase">A/C Holder Name (Optional)</label>
                                                        <input type="text" placeholder="Full Name" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.upiName} onChange={e => setPaymentFormData({...paymentFormData, upiName: e.target.value})} />
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="space-y-4">
                                                    <div className="space-y-1">
                                                        <label className="text-xs font-bold text-slate-400 uppercase">Card Number</label>
                                                        <input type="text" placeholder="XXXX XXXX XXXX XXXX" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.cardNumber} onChange={e => setPaymentFormData({...paymentFormData, cardNumber: e.target.value})} />
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div className="space-y-1">
                                                            <label className="text-xs font-bold text-slate-400 uppercase">Expiry</label>
                                                            <input type="text" placeholder="MM/YY" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.cardExpiry} onChange={e => setPaymentFormData({...paymentFormData, cardExpiry: e.target.value})} />
                                                        </div>
                                                        <div className="space-y-1">
                                                            <label className="text-xs font-bold text-slate-400 uppercase">CVV</label>
                                                            <input type="password" placeholder="***" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.cardCvv} onChange={e => setPaymentFormData({...paymentFormData, cardCvv: e.target.value})} />
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-xs font-bold text-slate-400 uppercase">Cardholder Name</label>
                                                        <input type="text" placeholder="Full Name" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm outline-none focus:border-blue-500" value={paymentFormData.cardName} onChange={e => setPaymentFormData({...paymentFormData, cardName: e.target.value})} />
                                                    </div>
                                                </div>
                                            )}
                                        </motion.div>
                                    )}

                                    {paymentStep === 'confirmation' && (
                                        <motion.div key="confirmation" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="space-y-6">
                                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                                <h4 className="text-sm font-black text-slate-400 uppercase mb-4 tracking-widest">Payment Summary</h4>
                                                <div className="space-y-3">
                                                    <div className="flex justify-between">
                                                        <span className="text-slate-500 text-sm">Method</span>
                                                        <span className="font-bold text-sm">Online Payment</span>
                                                    </div>
                                                    <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                                                        <span className="text-slate-500 font-bold">Total Amount</span>
                                                        <span className="text-xl font-black text-blue-600">₹{cart.reduce((a, i) => a + (i.price * i.quantity), 0)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <p className="text-[10px] text-center text-slate-400 font-medium">Verify your details before clicking Pay Now.</p>
                                        </motion.div>
                                    )}

                                    {paymentStep === 'success' && (
                                        <motion.div key="success" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex-1 flex flex-col items-center justify-center text-center p-6">
                                            <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-6">
                                                <HiOutlineCheckCircle size={56} className="animate-bounce" />
                                            </div>
                                            <h2 className="text-2xl font-black text-slate-800 mb-2">
                                                {paymentMethod === 'Online' ? 'Payment Successful' : 'Order Placed Successfully'}
                                            </h2>
                                            <p className="text-slate-500 text-sm">
                                                {paymentMethod === 'Online' 
                                                    ? 'Your transaction was completed securely.' 
                                                    : 'Your order has been recorded. Pay when it arrives!'}
                                            </p>
                                            <div className="mt-8 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                                <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2.5 }} className="h-full bg-emerald-500" />
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                </div>

                                {paymentStep !== 'success' && (
                                    <div className="mt-auto pt-6">
                                        <button
                                            disabled={
                                                (paymentStep === 'selection' && (!paymentMethod || (paymentMethod === 'Online' && !onlineMethod))) ||
                                                (paymentStep === 'details' && onlineMethod === 'UPI' && !paymentFormData.upiId) ||
                                                (paymentStep === 'details' && onlineMethod === 'Card' && (!paymentFormData.cardNumber || !paymentFormData.cardExpiry || !paymentFormData.cardCvv || !paymentFormData.cardName)) ||
                                                isProcessing
                                            }
                                            onClick={() => {
                                                if (paymentStep === 'selection') {
                                                    if (paymentMethod === 'COD') confirmOrder();
                                                    else setPaymentStep('details');
                                                } else if (paymentStep === 'details') {
                                                    setPaymentStep('confirmation');
                                                } else if (paymentStep === 'confirmation') {
                                                    confirmOrder();
                                                }
                                            }}
                                            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-3 hover:bg-black transition-all disabled:opacity-50"
                                        >
                                            {isProcessing ? (
                                                <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                                            ) : (
                                                <>
                                                    {paymentStep === 'selection' && paymentMethod === 'COD' ? 'Place Order' : 
                                                     paymentStep === 'confirmation' ? 'Pay Now' : 'Next'}
                                                    <HiOutlineArrowRight />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Shop;
