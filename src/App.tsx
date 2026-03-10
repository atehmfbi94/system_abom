import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Users, 
  TrendingUp, 
  Plus, 
  MapPin, 
  Phone, 
  Clock, 
  Package, 
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Edit2,
  Trash2,
  UserPlus,
  MessageCircle,
  ExternalLink,
  Search,
  Filter,
  LayoutDashboard,
  Bell,
  Share2,
  ClipboardList,
  BarChart3,
  PieChart as PieChartIcon,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  parseISO,
  setMonth,
  setYear
} from 'date-fns';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link,
  useLocation
} from 'react-router-dom';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { Booking, Team, SalesStat, PackageStat, Staff } from './types';
import CustomerForm from './components/CustomerForm';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

function Dashboard() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar' | 'bookings' | 'sales' | 'staff'>('dashboard');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [isEditingBooking, setIsEditingBooking] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<string>('Pakej A');
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [stats, setStats] = useState<{ stats: SalesStat[], packageStats: PackageStat[] } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [staffSearchTerm, setStaffSearchTerm] = useState('');
  const [filterTeam, setFilterTeam] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [showShareToast, setShowShareToast] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, teamsRes, statsRes, staffRes] = await Promise.all([
        fetch('/api/bookings'),
        fetch('/api/teams'),
        fetch('/api/stats'),
        fetch('/api/staff')
      ]);
      
      const [bookingsData, teamsData, statsData, staffData] = await Promise.all([
        bookingsRes.json(),
        teamsRes.json(),
        statsRes.json(),
        staffRes.json()
      ]);
      
      if (Array.isArray(bookingsData)) setBookings(bookingsData);
      if (Array.isArray(teamsData)) setTeams(teamsData);
      if (statsData && !statsData.error) setStats(statsData);
      if (Array.isArray(staffData)) setStaff(staffData);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleAddBooking = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    const priceMap: { [key: string]: number } = {
      'Pakej A': 400,
      'Pakej B': 600,
      'Pakej C': 800
    };

    const bookingData = {
      ...data,
      pax: parseInt(data.pax as string),
      price: selectedPackage === 'Premium' ? parseFloat(data.price as string) : priceMap[selectedPackage],
      pieces: selectedPackage === 'Premium' && data.pieces ? parseInt(data.pieces as string) : null,
      team_id: parseInt(data.team_id as string),
      event_date: editingBooking ? editingBooking.event_date : format(selectedDate, 'yyyy-MM-dd')
    };

    try {
      const url = editingBooking ? `/api/bookings/${editingBooking.id}` : '/api/bookings';
      const method = editingBooking ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
      });
      
      if (res.ok) {
        setShowBookingModal(false);
        setEditingBooking(null);
        setIsEditingBooking(false);
        fetchData();
      }
    } catch (error) {
      console.error('Error saving booking:', error);
    }
  };

  const handleAddStaff = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    
    try {
      const url = editingStaff ? `/api/staff/${editingStaff.id}` : '/api/staff';
      const method = editingStaff ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          team_id: parseInt(data.team_id as string)
        })
      });
      
      if (res.ok) {
        setShowStaffModal(false);
        setEditingStaff(null);
        fetchData();
      }
    } catch (error) {
      console.error('Error saving staff:', error);
    }
  };

  const deleteStaff = async (id: number) => {
    if (!confirm('Are you sure you want to delete this staff member?')) return;
    try {
      await fetch(`/api/staff/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error('Error deleting staff:', error);
    }
  };

  const deleteBooking = async (id: number) => {
    if (!confirm('Are you sure you want to delete this booking?')) return;
    try {
      const res = await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setShowBookingModal(false);
        setEditingBooking(null);
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting booking:', error);
    }
  };

  const sendWhatsApp = (booking: Booking) => {
    // Clean phone number (remove non-digits)
    let cleanPhone = booking.phone.replace(/\D/g, '');
    // Add 6 if it starts with 0 (Malaysia country code)
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '6' + cleanPhone;
    }

    const message = `Hi ${booking.customer_name}, APAM BALIK ORANG MUDA here! 👋

Your booking for ${booking.event_type} is confirmed! 

📅 Date: ${format(parseISO(booking.event_date), 'dd/MM/yyyy')}
⏰ Time: ${booking.event_time}
📍 Location: ${booking.location}
📦 Package: ${booking.package_type}
💰 Total: RM${booking.price.toFixed(2)}

Thank you for choosing us! See you there! 🥞`;

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Confirmed': return 'bg-emerald-100 text-emerald-700';
      case 'Completed': return 'bg-blue-100 text-blue-700';
      case 'Cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const filteredBookings = bookings.filter(b => {
    const matchesSearch = 
      b.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.phone.includes(searchTerm) ||
      b.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTeam = filterTeam === 'all' || b.team_id.toString() === filterTeam;
    const matchesStatus = filterStatus === 'all' || b.status === filterStatus;
    const matchesMonth = filterMonth === 'all' || format(parseISO(b.event_date), 'yyyy-MM') === filterMonth;

    return matchesSearch && matchesTeam && matchesStatus && matchesMonth;
  });

  const filteredStaff = staff.filter(s => 
    s.name.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
    s.phone.includes(staffSearchTerm) ||
    s.role.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
    (s.team_name && s.team_name.toLowerCase().includes(staffSearchTerm.toLowerCase()))
  );

  const copyShareLink = () => {
    const shareUrl = `${window.location.origin}/book`;
    navigator.clipboard.writeText(shareUrl);
    setShowShareToast(true);
    setTimeout(() => setShowShareToast(false), 3000);
  };

  const renderCalendar = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;
    let formattedDate = "";

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, "d");
        const cloneDay = day;
        const dayBookings = bookings.filter(b => isSameDay(parseISO(b.event_date), cloneDay));
        const isFull = teams.length > 0 && dayBookings.length >= teams.length;
        const isSelected = isSameDay(day, selectedDate);

        days.push(
          <div
            key={day.toString()}
            className={`min-h-[80px] sm:min-h-[120px] p-2 border-r border-b transition-all cursor-pointer relative ${
              !isSameMonth(day, monthStart) ? "text-slate-300" : "text-slate-700"
            } ${isSelected ? "bg-emerald-50 ring-2 ring-emerald-500 ring-inset z-10" : "hover:bg-slate-50"}`}
            onClick={() => setSelectedDate(cloneDay)}
          >
            <span className={`text-xs sm:text-sm font-semibold ${isSameDay(day, new Date()) ? 'bg-emerald-500 text-white w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full' : ''}`}>
              {formattedDate}
            </span>
            <div className="mt-1 space-y-1 overflow-hidden">
              {dayBookings.map(b => (
                <div 
                  key={b.id} 
                  className="text-[8px] sm:text-[10px] px-1 py-0.5 bg-emerald-100 text-emerald-700 rounded truncate cursor-pointer hover:bg-emerald-200 transition-colors hidden sm:block"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingBooking(b);
                    setIsEditingBooking(false);
                    setSelectedPackage(b.package_type);
                    setShowBookingModal(true);
                  }}
                >
                  {b.customer_name}
                </div>
              ))}
              {dayBookings.length > 0 && (
                <div className="sm:hidden flex gap-0.5 flex-wrap">
                  {dayBookings.map(b => (
                    <div key={b.id} className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  ))}
                </div>
              )}
              {isFull && (
                <div className="text-[8px] sm:text-[10px] px-1 py-0.5 bg-red-100 text-red-700 rounded font-black uppercase tracking-tighter">
                  FULL
                </div>
              )}
              {!isFull && isSameMonth(day, monthStart) && dayBookings.length > 0 && (
                <div className="text-[8px] sm:text-[10px] px-1 py-0.5 bg-blue-50 text-blue-600 rounded font-medium hidden sm:block">
                  {teams.length - dayBookings.length} left
                </div>
              )}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }

    return (
      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-display font-bold text-slate-800">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
            <div className="flex gap-2">
              <select 
                value={format(currentMonth, 'M')}
                onChange={(e) => setCurrentMonth(setMonth(currentMonth, parseInt(e.target.value) - 1))}
                className="text-sm border rounded px-2 py-1 outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={i + 1}>{format(new Date(2024, i, 1), 'MMMM')}</option>
                ))}
              </select>
              <select 
                value={format(currentMonth, 'yyyy')}
                onChange={(e) => setCurrentMonth(setYear(currentMonth, parseInt(e.target.value)))}
                className="text-sm border rounded px-2 py-1 outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i} value={2024 + i}>{2024 + i}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 bg-slate-50 border-b">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="py-2 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
              {d}
            </div>
          ))}
        </div>
        <div>{rows}</div>
      </div>
    );
  };

  const salesData = {
    totalSales: stats?.stats.reduce((acc, curr) => acc + curr.total_revenue, 0) || 0,
    totalBookings: bookings.length,
    monthlySales: stats?.stats || []
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-slate-900 selection:bg-emerald-100 selection:text-emerald-900 relative">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 w-72 bg-slate-900 text-white flex flex-col z-50 transition-transform duration-300 lg:translate-x-0 lg:static lg:h-screen
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-8">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20 rotate-3 hover:rotate-0 transition-transform duration-300">
                <Package className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-display font-black tracking-tight text-white leading-none">APAM BALIK</h1>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em]">Orang Muda • 2026</span>
              </div>
            </div>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-2 hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-6 h-6 text-slate-400" />
            </button>
          </div>

          <nav className="space-y-2">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
              { id: 'bookings', label: 'Bookings', icon: ClipboardList },
              { id: 'sales', label: 'Sales Analysis', icon: TrendingUp },
              { id: 'staff', label: 'Staff Management', icon: Users },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as any);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all duration-300 ${
                  activeTab === item.id 
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 translate-x-1' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'text-white' : 'text-slate-400'}`} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-8 space-y-4">
          <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Share2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-slate-300">Share Booking</span>
            </div>
            <button 
              onClick={copyShareLink}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 rounded-xl text-xs font-bold text-white transition-all shadow-lg shadow-emerald-500/20"
            >
              Copy Link
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-30 px-4 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <Menu className="w-6 h-6 text-slate-600" />
            </button>
            <h2 className="text-lg font-bold text-slate-900 capitalize hidden sm:block">{activeTab.replace('-', ' ')}</h2>
            <div className="h-4 w-px bg-slate-200 hidden sm:block" />
            <span className="text-sm text-slate-500 font-medium hidden md:block">{format(new Date(), 'EEEE, MMMM do')}</span>
          </div>
          
          <div className="flex items-center gap-2 lg:gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search anything..." 
                className="pl-10 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-transparent rounded-xl text-sm outline-none transition-all w-48 lg:w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
            </button>
          </div>
        </header>

        <div className="p-4 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {activeTab === 'dashboard' && (
                <div className="space-y-8">
                  {/* Quick Actions */}
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={() => {
                        setEditingBooking(null);
                        setIsEditingBooking(true);
                        setSelectedPackage('Pakej A');
                        setShowBookingModal(true);
                      }}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white p-6 rounded-[2rem] shadow-lg shadow-emerald-500/20 transition-all hover:-translate-y-1 active:scale-[0.98] flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                          <Plus className="w-6 h-6 text-white" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-black uppercase tracking-widest text-emerald-100">Quick Action</p>
                          <h3 className="text-xl font-display font-black"> Booking Slot</h3>
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 text-emerald-200 group-hover:translate-x-1 transition-transform" />
                    </button>
                    
                    <div className="flex-1 hidden md:flex bg-slate-900 p-6 rounded-[2rem] shadow-lg shadow-slate-900/10 items-center justify-between group cursor-pointer hover:-translate-y-1 transition-all" onClick={() => setActiveTab('calendar')}>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                          <CalendarIcon className="w-6 h-6 text-white" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-black uppercase tracking-widest text-slate-500">Schedule</p>
                          <h3 className="text-xl font-display font-black text-white">View Calendar</h3>
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 text-slate-700 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                      <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-500 group-hover:text-white transition-colors duration-300">
                          <DollarSign className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">+12.5%</span>
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Total Sales</p>
                      <h3 className="text-3xl font-display font-black text-slate-900 mt-1">RM{salesData.totalSales.toLocaleString()}</h3>
                    </div>

                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                      <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-blue-500 group-hover:text-white transition-colors duration-300">
                          <ClipboardList className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">Active</span>
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Total Bookings</p>
                      <h3 className="text-3xl font-display font-black text-slate-900 mt-1">{salesData.totalBookings}</h3>
                    </div>

                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                      <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:bg-amber-500 group-hover:text-white transition-colors duration-300">
                          <Users className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">Teams</span>
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Active Staff</p>
                      <h3 className="text-3xl font-display font-black text-slate-900 mt-1">{staff.length}</h3>
                    </div>

                    <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                      <div className="flex items-center justify-between mb-4">
                        <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl group-hover:bg-purple-500 group-hover:text-white transition-colors duration-300">
                          <MapPin className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-lg">Popular</span>
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">Top Location</p>
                      <h3 className="text-3xl font-display font-black text-slate-900 mt-1 truncate">KL / Selangor</h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h3 className="text-xl font-display font-bold text-slate-900">Sales Performance</h3>
                          <p className="text-sm text-slate-500">Monthly revenue overview for 2026</p>
                        </div>
                        <select className="bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-600 px-4 py-2 outline-none">
                          <option>Last 6 Months</option>
                          <option>Last Year</option>
                        </select>
                      </div>
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={salesData.monthlySales}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                            <XAxis 
                              dataKey="month" 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{fill: '#94A3B8', fontSize: 12, fontWeight: 600}} 
                              dy={10}
                            />
                            <YAxis 
                              axisLine={false} 
                              tickLine={false} 
                              tick={{fill: '#94A3B8', fontSize: 12, fontWeight: 600}}
                              tickFormatter={(value) => `RM${value}`}
                            />
                            <Tooltip 
                              contentStyle={{backgroundColor: '#fff', borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                              cursor={{fill: '#F8FAFC'}}
                            />
                            <Bar dataKey="sales" fill="#10B981" radius={[6, 6, 0, 0]} barSize={40} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                      <h3 className="text-xl font-display font-bold text-slate-900 mb-6">Recent Activity</h3>
                      <div className="space-y-6">
                        {bookings.slice(0, 5).map((b, i) => (
                          <div key={b.id} className="flex gap-4 relative">
                            {i !== 4 && <div className="absolute left-5 top-10 bottom-0 w-px bg-slate-100" />}
                            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 z-10">
                              <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{b.customer_name} booked {b.event_type}</p>
                              <p className="text-xs text-slate-500 mt-1">{format(parseISO(b.event_date), 'MMM d, yyyy')} • {b.event_time}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button 
                        onClick={() => setActiveTab('bookings')}
                        className="w-full mt-8 py-3 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-2xl text-sm font-bold transition-colors"
                      >
                        View All Activity
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'calendar' && (
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                  <div className="xl:col-span-3">
                    {renderCalendar()}
                  </div>

                  <div className="space-y-6">
                    <div className="bg-emerald-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-500/20 relative overflow-hidden group">
                      <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700" />
                      <div className="relative z-10">
                        <h4 className="text-lg font-bold mb-2">{format(selectedDate, 'MMMM d, yyyy')}</h4>
                        <p className="text-emerald-100 text-sm mb-6">
                          You have {teams.length - bookings.filter(b => isSameDay(parseISO(b.event_date), selectedDate)).length} teams available for this date.
                        </p>
                        <button 
                          onClick={() => {
                            setIsEditingBooking(true);
                            setSelectedPackage('Pakej A');
                            setShowBookingModal(true);
                          }}
                          className="w-full bg-white text-emerald-600 py-3 rounded-2xl font-bold hover:bg-emerald-50 transition-all shadow-lg active:scale-95"
                        >
                          Book Now
                        </button>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
                      <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-emerald-500" /> Schedule for Today
                      </h4>
                      <div className="space-y-4">
                        {bookings.filter(b => isSameDay(parseISO(b.event_date), selectedDate)).length === 0 ? (
                          <div className="py-8 text-center">
                            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3">
                              <CalendarIcon className="w-6 h-6 text-slate-300" />
                            </div>
                            <p className="text-xs text-slate-400 font-medium">No bookings for this date</p>
                          </div>
                        ) : (
                          bookings
                            .filter(b => isSameDay(parseISO(b.event_date), selectedDate))
                            .map(b => (
                              <div key={b.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-emerald-200 transition-colors group cursor-pointer" onClick={() => {
                                setEditingBooking(b);
                                setIsEditingBooking(false);
                                setSelectedPackage(b.package_type);
                                setShowBookingModal(true);
                              }}>
                                <div className="flex justify-between items-start mb-2">
                                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">{b.event_time}</span>
                                  <span className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase ${getStatusColor(b.status)}`}>{b.status}</span>
                                </div>
                                <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{b.customer_name}</p>
                                <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-1">
                                  <MapPin className="w-3 h-3" /> {b.location}
                                </p>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'bookings' && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="flex gap-2">
                      <select 
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      >
                        <option value="all">All Status</option>
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                      <select 
                        value={filterTeam}
                        onChange={(e) => setFilterTeam(e.target.value)}
                        className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      >
                        <option value="all">All Teams</option>
                        {teams.map(t => <option key={t.id} value={t.id.toString()}>{t.name}</option>)}
                      </select>
                    </div>
                    <button 
                      onClick={() => {
                        setEditingBooking(null);
                        setIsEditingBooking(true);
                        setSelectedPackage('Pakej A');
                        setShowBookingModal(true);
                      }}
                      className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
                    >
                      <Plus className="w-4 h-4" /> New Booking
                    </button>
                  </div>

                  <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Customer</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Event</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Team</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Amount</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {filteredBookings.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-8 py-5">
                                <p className="font-bold text-slate-900">{b.customer_name}</p>
                                <p className="text-xs text-slate-500 font-medium">{b.phone}</p>
                              </td>
                              <td className="px-8 py-5">
                                <p className="text-sm font-bold text-slate-700">{b.event_type}</p>
                                <p className="text-xs text-slate-500 font-medium">{format(parseISO(b.event_date), 'dd MMM yyyy')} • {b.event_time}</p>
                                <a 
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.location)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-slate-400 hover:text-emerald-600 font-bold flex items-center gap-1 mt-1 transition-colors"
                                >
                                  <MapPin className="w-2 h-2" />
                                  Google Maps
                                </a>
                              </td>
                              <td className="px-8 py-5">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                  <span className="text-sm font-bold text-slate-600">{b.team_name}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5">
                                <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${getStatusColor(b.status)}`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="px-8 py-5">
                                <p className="text-sm font-black text-slate-900">RM{b.price}</p>
                              </td>
                              <td className="px-8 py-5">
                                <div className="flex items-center justify-end gap-2">
                                  <button 
                                    onClick={() => {
                                      setEditingBooking(b);
                                      setIsEditingBooking(false);
                                      setSelectedPackage(b.package_type);
                                      setShowBookingModal(true);
                                    }}
                                    className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => sendWhatsApp(b)}
                                    className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => deleteBooking(b.id)}
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredBookings.length === 0 && (
                            <tr>
                              <td colSpan={6} className="px-8 py-12 text-center">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                  <ClipboardList className="w-8 h-8 text-slate-200" />
                                </div>
                                <p className="text-slate-400 font-bold">No bookings found</p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
            </div>
          )}

          {activeTab === 'staff' && (
            <motion.div
              key="staff"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="bg-white p-4 rounded-2xl shadow-sm border flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="Search staff by name, phone, role or team..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm"
                    value={staffSearchTerm}
                    onChange={(e) => setStaffSearchTerm(e.target.value)}
                  />
                </div>
                <button 
                  onClick={() => {
                    setEditingStaff(null);
                    setShowStaffModal(true);
                  }}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 text-sm"
                >
                  <UserPlus className="w-4 h-4" /> Add Staff
                </button>
              </div>

                  <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Staff Member</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Role</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Team</th>
                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {filteredStaff.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-8 py-12 text-center">
                                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                  <Users className="w-8 h-8 text-slate-200" />
                                </div>
                                <p className="text-slate-400 font-bold">No staff members found</p>
                              </td>
                            </tr>
                          ) : (
                            filteredStaff.map(s => (
                              <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group">
                                <td className="px-8 py-5">
                                  <p className="font-bold text-slate-900">{s.name}</p>
                                  <p className="text-xs text-slate-500 font-medium">{s.phone}</p>
                                </td>
                                <td className="px-8 py-5">
                                  <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                                    s.role === 'Leader' ? 'bg-blue-50 text-blue-600' : 'bg-slate-50 text-slate-600'
                                  }`}>
                                    {s.role}
                                  </span>
                                </td>
                                <td className="px-8 py-5">
                                  <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${s.team_name ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                                    <span className="text-sm font-bold text-slate-600">{s.team_name || 'Unassigned'}</span>
                                  </div>
                                </td>
                                <td className="px-8 py-5">
                                  <div className="flex items-center justify-end gap-2">
                                    <button 
                                      onClick={() => {
                                        setEditingStaff(s);
                                        setShowStaffModal(true);
                                      }}
                                      className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                    >
                                      <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button 
                                      onClick={() => deleteStaff(s.id)}
                                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
            </motion.div>
          )}

          {activeTab === 'sales' && stats && (
            <motion.div
              key="sales"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border">
                  <p className="text-slate-500 text-sm font-medium mb-1">Total Revenue</p>
                  <h3 className="text-3xl font-display font-bold text-slate-900">
                    RM {stats.stats.reduce((acc, curr) => acc + curr.total_revenue, 0).toLocaleString()}
                  </h3>
                  <div className="mt-2 text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> +12.5% from last month
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border">
                  <p className="text-slate-500 text-sm font-medium mb-1">Total Bookings</p>
                  <h3 className="text-3xl font-display font-bold text-slate-900">
                    {stats.stats.reduce((acc, curr) => acc + curr.total_bookings, 0)}
                  </h3>
                  <div className="mt-2 text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> All teams active
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border">
                  <p className="text-slate-500 text-sm font-medium mb-1">Avg. Order Value</p>
                  <h3 className="text-3xl font-display font-bold text-slate-900">
                    RM {(stats.stats.reduce((acc, curr) => acc + curr.total_revenue, 0) / 
                        (stats.stats.reduce((acc, curr) => acc + curr.total_bookings, 0) || 1)).toFixed(2)}
                  </h3>
                  <div className="mt-2 text-xs text-blue-600 font-bold flex items-center gap-1">
                    <Package className="w-3 h-3" /> Based on all packages
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-2xl shadow-sm border">
                  <h3 className="text-lg font-bold mb-6">Monthly Revenue</h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.stats}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          cursor={{ fill: '#f8fafc' }}
                        />
                        <Bar dataKey="total_revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border">
                  <h3 className="text-lg font-bold mb-6">Package Distribution</h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.packageStats}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={5}
                          dataKey="count"
                          nameKey="package_type"
                        >
                          {stats.packageStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {stats.packageStats.map((pkg, index) => (
                      <div key={pkg.package_type} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-xs font-medium text-slate-600">{pkg.package_type} ({pkg.count})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
      </div>
      </main>

      {/* Booking Modal */}
      <AnimatePresence>
        {showBookingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowBookingModal(false);
                setEditingBooking(null);
                setIsEditingBooking(false);
              }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b flex items-center justify-between bg-slate-50 shrink-0">
                <div>
                  <h3 className="text-xl font-display font-bold text-slate-900">
                    {editingBooking ? (isEditingBooking ? 'Edit Booking' : 'Booking Details') : ' Booking Slot'}
                  </h3>
                  <p className="text-sm text-slate-500">
                    Event Date: {editingBooking ? format(parseISO(editingBooking.event_date), 'MMMM d, yyyy') : format(selectedDate, 'MMMM d, yyyy')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {editingBooking && !isEditingBooking && (
                    <button 
                      onClick={() => setIsEditingBooking(true)}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl font-bold text-sm hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20"
                    >
                      <Edit2 className="w-4 h-4" /> Edit
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      setShowBookingModal(false);
                      setEditingBooking(null);
                      setIsEditingBooking(false);
                    }}
                    className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto p-8">
                {editingBooking && !isEditingBooking ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div>
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Customer</label>
                        <p className="text-lg font-bold text-slate-900">{editingBooking.customer_name}</p>
                        <p className="text-slate-500">{editingBooking.phone}</p>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Location</label>
                        <p className="text-slate-700 flex items-start gap-2 mt-1">
                          <MapPin className="w-4 h-4 text-slate-400 mt-1 shrink-0" />
                          {editingBooking.location}
                        </p>
                        <a 
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(editingBooking.location)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-600 hover:text-emerald-700 text-xs font-bold flex items-center gap-1 mt-2 group"
                        >
                          <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                          View on Google Maps
                        </a>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Time</label>
                          <p className="text-slate-700 flex items-center gap-2 mt-1">
                            <Clock className="w-4 h-4 text-slate-400" />
                            {editingBooking.event_time}
                          </p>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pax</label>
                          <p className="text-slate-700 flex items-center gap-2 mt-1">
                            <Users className="w-4 h-4 text-slate-400" />
                            {editingBooking.pax} Pax
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Package Details</label>
                        <div className="mt-2 space-y-2">
                          <div className="flex justify-between">
                            <span className="text-slate-600">{editingBooking.package_type}</span>
                            <span className="font-bold text-slate-900">RM{editingBooking.price}</span>
                          </div>
                          {editingBooking.pieces && (
                            <div className="flex justify-between text-sm">
                              <span className="text-slate-500">Pieces</span>
                              <span className="text-slate-700">{editingBooking.pieces}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Team</label>
                          <div className="mt-1 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span className="font-medium text-slate-700">{editingBooking.team_name}</span>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status</label>
                          <div className="mt-1">
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${getStatusColor(editingBooking.status)}`}>
                              {editingBooking.status}
                            </span>
                          </div>
                        </div>
                      </div>
                      {editingBooking.notes && (
                        <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Notes / Remarks</label>
                          <p className="text-sm text-slate-600 mt-1 bg-slate-50 p-3 rounded-xl border border-slate-100 italic">
                            "{editingBooking.notes}"
                          </p>
                        </div>
                      )}
                      <button 
                        onClick={() => sendWhatsApp(editingBooking)}
                        className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20"
                      >
                        <MessageCircle className="w-5 h-5" /> Send WhatsApp Confirmation
                      </button>
                      <button 
                        onClick={() => deleteBooking(editingBooking.id)}
                        className="w-full flex items-center justify-center gap-2 bg-white border border-red-100 text-red-600 py-3 rounded-xl font-bold hover:bg-red-50 transition-all"
                      >
                        <Trash2 className="w-5 h-5" /> Delete Booking
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleAddBooking} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Customer Name</label>
                    <input required name="customer_name" type="text" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="e.g. Ahmad" defaultValue={editingBooking?.customer_name} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Phone Number</label>
                    <input required name="phone" type="tel" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="e.g. 0123456789" defaultValue={editingBooking?.phone} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Location</label>
                    <input required name="location" type="text" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="Full address or venue name" defaultValue={editingBooking?.location} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Event Time</label>
                    <input required name="event_time" type="time" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingBooking?.event_time} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Event Type</label>
                    <select required name="event_type" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingBooking?.event_type}>
                      <option value="Wedding">Wedding</option>
                      <option value="Rumah Terbuka">Rumah Terbuka</option>
                      <option value="Birthday">Birthday</option>
                      <option value="Corporate">Corporate</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Pax</label>
                    <input required name="pax" type="number" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="e.g. 100" defaultValue={editingBooking?.pax} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Package</label>
                    <select 
                      required 
                      name="package_type" 
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      defaultValue={editingBooking?.package_type || 'Pakej A'}
                      onChange={(e) => setSelectedPackage(e.target.value)}
                    >
                      <option value="Pakej A">Pakej A (RM400)</option>
                      <option value="Pakej B">Pakej B (RM600)</option>
                      <option value="Pakej C">Pakej C (RM800)</option>
                      <option value="Premium">Premium (Custom)</option>
                    </select>
                  </div>
                  {selectedPackage === 'Premium' ? (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">Price (RM)</label>
                        <input required name="price" type="number" step="0.01" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingBooking?.price || ""} placeholder="Enter custom price" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-slate-700">Pieces</label>
                        <input name="pieces" type="number" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="Enter number of pieces" defaultValue={editingBooking?.pieces || ""} />
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-700">Price (Fixed)</label>
                      <div className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-bold">
                        RM {selectedPackage === 'Pakej A' ? '400' : selectedPackage === 'Pakej B' ? '600' : '800'}
                      </div>
                    </div>
                  )}
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Assign Team</label>
                    <select required name="team_id" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingBooking?.team_id}>
                      {teams.map(team => {
                        const isBooked = bookings.some(b => 
                          isSameDay(parseISO(b.event_date), editingBooking ? parseISO(editingBooking.event_date) : selectedDate) && 
                          b.team_id === team.id && 
                          b.id !== editingBooking?.id
                        );
                        return (
                          <option key={team.id} value={team.id} disabled={isBooked}>
                            {team.name} {isBooked ? '(Booked)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700">Status</label>
                    <select required name="status" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingBooking?.status || 'Pending'}>
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-slate-700">Notes / Remarks</label>
                    <textarea name="notes" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none min-h-[80px]" placeholder="Any special requests..." defaultValue={editingBooking?.notes} />
                  </div>
                  <div className="space-y-2 md:col-span-2 pt-4">
                    <button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-emerald-500/20 active:scale-[0.98]">
                      {editingBooking ? 'Update Booking' : 'Confirm Booking'}
                    </button>
                  </div>
                </form>
              )}
            </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Staff Modal */}
      <AnimatePresence>
        {showStaffModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowStaffModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b flex items-center justify-between bg-slate-50">
                <h3 className="text-xl font-display font-bold text-slate-900">
                  {editingStaff ? 'Edit Staff Member' : 'Add New Staff'}
                </h3>
                <button 
                  onClick={() => {
                    setShowStaffModal(false);
                    setEditingStaff(null);
                  }}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleAddStaff} className="p-8 space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Full Name</label>
                  <input required name="name" type="text" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="e.g. John Doe" defaultValue={editingStaff?.name} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Phone Number</label>
                  <input required name="phone" type="tel" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="e.g. 0123456789" defaultValue={editingStaff?.phone} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Role</label>
                  <select required name="role" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingStaff?.role}>
                    <option value="Leader">Leader</option>
                    <option value="Assistant">Assistant</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Assign to Team</label>
                  <select required name="team_id" className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" defaultValue={editingStaff?.team_id}>
                    {teams.map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-emerald-500/20 active:scale-[0.98]">
                  {editingStaff ? 'Update Staff Member' : 'Save Staff Member'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/book" element={<CustomerForm />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </Router>
  );
}
