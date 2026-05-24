import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    HiOutlineViewGrid,
    HiOutlineTruck,
    HiOutlineTrash,
    HiOutlineLightningBolt,
    HiOutlineShieldCheck,
    HiOutlineCog,
    HiOutlineUserGroup,
    HiOutlineShoppingBag,
    HiOutlineClipboardCheck,
    HiOutlineCalendar,
    HiOutlineExclamationCircle,
    HiOutlineMap,
    HiOutlineLibrary,
    HiChevronLeft,
    HiChevronRight
} from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen, setIsOpen }) => {
    const { user } = useAuth();

    let links = [
        { name: 'Dashboard', icon: HiOutlineViewGrid, path: '/dashboard' },
        { name: 'Emergency Services', icon: HiOutlineExclamationCircle, path: '/emergency' },
        { name: 'Traffic', icon: HiOutlineTruck, path: '/traffic' },
        { name: 'Waste', icon: HiOutlineTrash, path: '/waste' },
        { name: 'Utilities', icon: HiOutlineLightningBolt, path: '/utility' },
        { name: 'Safety', icon: HiOutlineShieldCheck, path: '/safety' },
        { name: 'Community', icon: HiOutlineUserGroup, path: '/community' },
        { name: 'Marketplace', icon: HiOutlineShoppingBag, path: '/shop' },
        { name: 'Orders', icon: HiOutlineClipboardCheck, path: '/orders' },
        { name: 'Service Booking', icon: HiOutlineCalendar, path: '/service-booking' },
        { name: 'Gov Services', icon: HiOutlineLibrary, path: '/gov-services' },
        { name: 'Feedback', icon: HiOutlineCog, path: '/feedback' },
        { name: 'Public Transport', icon: HiOutlineMap, path: '/public-transport' },
    ];

    if (user?.role === 'Admin') {
        links = links.filter(link => 
            link.name !== 'Service Booking' && 
            link.name !== 'Emergency Services' &&
            link.name !== 'Gov Services'
        );
        links.push({ name: 'Admin Panel', icon: HiOutlineCog, path: '/admin' });
    }

    return (
        <aside className={`fixed left-0 top-0 h-screen glass border-r border-white border-opacity-10 transition-all duration-300 z-50 ${isOpen ? 'w-64' : 'w-20'}`}>
            <div className="flex items-center justify-between p-6">
                {isOpen && <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">SmartCity</h1>}
                <button onClick={() => setIsOpen(!isOpen)} className="p-2 hover:bg-white hover:bg-opacity-10 rounded-lg transition-colors">
                    {isOpen ? <HiChevronLeft size={20} /> : <HiChevronRight size={20} />}
                </button>
            </div>

            <nav className="mt-6 px-4 space-y-2">
                {links.map((link) => (
                    <NavLink
                        key={link.name}
                        to={link.path}
                        className={({ isActive }) => `flex items-center p-3 rounded-xl transition-all duration-200 group ${isActive ? 'bg-blue-600 bg-opacity-20 text-blue-400 border border-blue-500 border-opacity-30' : 'hover:bg-white hover:bg-opacity-5 text-slate-400'}`}
                    >
                        <link.icon size={24} className="min-w-[24px]" />
                        {isOpen && <span className="ml-4 font-medium">{link.name}</span>}
                        {!isOpen && (
                            <div className="absolute left-20 bg-slate-800 text-white px-2 py-1 rounded text-xs opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                                {link.name}
                            </div>
                        )}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
};

export default Sidebar;
