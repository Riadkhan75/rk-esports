/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import { io } from 'socket.io-client';
import { 
  Trophy, 
  Zap, 
  Calendar,
  User, 
  Plus, 
  Check, 
  X, 
  LogOut, 
  LayoutDashboard, 
  MapPin, 
  Clock, 
  Coins, 
  Target,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  CreditCard,
  History,
  Users,
  Medal,
  Star,
  Award,
  MessageSquare,
  ShoppingBag,
  Ticket,
  Bot,
  Bell,
  Share2,
  Settings,
  Image as ImageIcon,
  ArrowUpRight,
  BarChart,
  Activity,
  BarChart3,
  Send,
  ExternalLink,
  Trash2,
  Edit2,
  Save,
  ChevronLeft,
  Search,
  Filter,
  MoreVertical,
  RefreshCw,
  Copy,
  CheckCircle2,
  AlertCircle,
  Info,
  Wallet,
  Download,
  Flag,
  Layout
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface ShopItem {
  id: string;
  name: string;
  description: string;
  price: number;
  type: 'frame' | 'badge' | 'entry_card' | 'name_color';
  imageUrl?: string;
  color?: string; // For frames, badges, or name colors
}

interface UserData {
  userId: string;
  gameName: string;
  password?: string;
  balance: number;
  winnings: number;
  role: 'user' | 'admin';
  achievements?: string[];
  referralCode: string;
  referredBy?: string;
  avatarUrl?: string;
  xp: number;
  level: number;
  lastCheckIn?: number;
  totalMatches: number;
  totalWins: number;
  totalKills: number;
  referralCount: number;
  lastSpinDate?: string; // YYYY-MM-DD
  isBanned?: boolean;
  banReason?: string;
  inventory?: string[]; 
  equippedFrame?: string;
  equippedNameColor?: string;
  isVip?: boolean;
  entryCards?: number;
  missionProgress?: { [missionId: string]: number };
  claimedMissions?: string[];
  lastGameId?: string;
  hasToppedUp?: boolean;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string; // 'admin' or userId
  text: string;
  timestamp: number;
  isRead: boolean;
}

interface Banner {
  id: string;
  imageUrl: string;
  title?: string;
  link?: string;
}

interface WithdrawRequest {
  id: string;
  userId: string;
  amount: number;
  number: string;
  method: 'bKash' | 'Nagad';
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
}

interface MatchResult {
  id: string;
  matchId: string;
  matchName: string;
  winners: { 
    rank: number; 
    gameName: string; 
    kills: number; 
    prize: number;
  }[];
  timestamp: number;
}

interface Notification {
  id: string;
  userId: string | 'all';
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  timestamp: number;
  isRead: boolean;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  requirement: string;
}

interface Match {
  id: string;
  name: string;
  map: string;
  time: string;
  startTime: number;
  entryFee: number;
  totalPrize: number;
  perKill: number;
  totalSlots: number;
  joinedPlayers: { userId: string; joinedAt: number }[]; 
  imageUrl?: string;
  roomId?: string;
  roomPassword?: string;
  isRoomPublished?: boolean;
}

interface PaymentRequest {
  id: string;
  userId: string;
  amount: number;
  senderNumber: string;
  trxId: string;
  method: 'bKash' | 'Nagad';
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
}

interface SpinPrize {
  type: 'balance' | 'xp';
  amount: number;
  color: string;
}

interface AppConfig {
  bkash: string;
  nagad: string;
  referralBonus: number;
  matchRules: string;
  dailyRewardAmount: number;
  dailyRewardXP: number;
  isDiscussionEnabled: boolean;
  spinPrizes: SpinPrize[];
  isMaintenanceMode: boolean;
  maintenanceMessage: string;
  featureMaintenance: {
    topup: boolean;
    shop: boolean;
    spin: boolean;
    matches: boolean;
    withdraw: boolean;
    wallet: boolean;
    discussion: boolean;
    leaderboard: boolean;
    results: boolean;
    support: boolean;
    notifications: boolean;
  };
}

interface PromoCode {
  id: string;
  code: string;
  reward: number;
  discount?: number;
  bonusDiamonds?: number;
  usedBy: string[];
}

interface MatchComment {
  id: string;
  matchId: string;
  userId: string;
  gameName: string;
  text: string;
  timestamp: number;
}

interface Mission {
  id: string;
  title: string;
  description: string;
  reward: number;
  xpReward: number;
  requirement: number;
  type: 'matches' | 'wins' | 'kills' | 'spin' | 'checkin' | 'refer' | 'topup';
}

interface UserReport {
  id: string;
  userId: string;
  gameName: string;
  userName?: string;
  title?: string;
  type: string;
  description: string;
  reportedPlayerId?: string;
  status: 'pending' | 'resolved';
  timestamp: number;
}

interface MatchTemplate {
  id: string;
  name: string;
  map: string;
  type?: string;
  entryFee: number;
  totalPrize: number;
  perKill: number;
  totalSlots: number;
  imageUrl?: string;
}

interface TransactionLog {
  id: string;
  userId: string;
  type: 'payment' | 'withdraw' | 'purchase' | 'topup';
  amount: number;
  method: string;
  status: 'approved' | 'rejected';
  timestamp: number;
  details: string;
}

interface TopupPackage {
  id: string;
  diamonds: number;
  price: number;
  bonus?: number;
  imageUrl?: string;
  tag?: string;
}

interface TopupRequest {
  id: string;
  userId: string;
  gameId: string;
  packageId: string;
  diamonds: number;
  price: number;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
}

// --- Constants ---
const ADMIN_CREDENTIALS = {
  username: 'Riadkhan75',
  password: '205090'
};

const DEFAULT_MISSIONS: Mission[] = [
  { id: 'mission_1', title: 'First Match', description: 'Join 1 match today.', reward: 5, xpReward: 50, requirement: 1, type: 'matches' },
  { id: 'mission_2', title: 'Warrior', description: 'Kill 5 players in total today.', reward: 10, xpReward: 100, requirement: 5, type: 'kills' },
  { id: 'mission_3', title: 'Champion', description: 'Win 1 match today.', reward: 20, xpReward: 200, requirement: 1, type: 'wins' },
  { id: 'mission_4', title: 'Daily Spinner', description: 'Spin the wheel 1 time today.', reward: 2, xpReward: 20, requirement: 1, type: 'spin' },
  { id: 'mission_5', title: 'Check-in', description: 'Check-in today.', reward: 2, xpReward: 20, requirement: 1, type: 'checkin' },
];

const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  { id: 'frame_gold', name: 'Golden Frame', description: 'A shiny golden frame for your profile.', price: 500, type: 'frame', color: '#FFD700' },
  { id: 'frame_neon', name: 'Neon Blue Frame', description: 'Glow in the dark with this neon blue frame.', price: 300, type: 'frame', color: '#00FFFF' },
  { id: 'frame_crimson', name: 'Crimson Fury', description: 'Intense red frame for aggressive players.', price: 400, type: 'frame', color: '#FF0000' },
  { id: 'frame_emerald', name: 'Emerald Guardian', description: 'A rare emerald green frame.', price: 600, type: 'frame', color: '#50C878' },
  { id: 'frame_obsidian', name: 'Obsidian Shadow', description: 'The darkest frame for the stealthiest players.', price: 800, type: 'frame', color: '#1A1A1A' },
  { id: 'frame_diamond', name: 'Diamond Frame', description: 'The rarest frame for the top players.', price: 2000, type: 'frame', color: '#B9F2FF' },
  { id: 'frame_ruby', name: 'Ruby Frame', description: 'A vibrant ruby red frame.', price: 1200, type: 'frame', color: '#E0115F' },
  { id: 'badge_vip', name: 'VIP Badge', description: 'Show everyone your VIP status.', price: 1000, type: 'badge', color: '#FF00FF' },
  { id: 'badge_pro', name: 'Pro Player', description: 'A badge for the elite competitors.', price: 1500, type: 'badge', color: '#FF4500' },
  { id: 'badge_legend', name: 'Legendary Badge', description: 'A badge for the true legends of RK Tournament.', price: 2500, type: 'badge', color: '#FFD700' },
  { id: 'card_entry', name: 'Special Entry Card', description: 'Use this to join any match for free.', price: 200, type: 'entry_card' },
  { id: 'name_red', name: 'Red Name', description: 'Make your name stand out in red.', price: 300, type: 'name_color', color: '#FF0000' },
  { id: 'name_gold', name: 'Gold Name', description: 'The ultimate prestige name color.', price: 500, type: 'name_color', color: '#FFD700' },
  { id: 'name_green', name: 'Green Name', description: 'A fresh green color for your name.', price: 300, type: 'name_color', color: '#00FF00' },
  { id: 'name_cyan', name: 'Cyan Name', description: 'A cool cyan color for your name.', price: 400, type: 'name_color', color: '#00FFFF' },
  { id: 'name_magenta', name: 'Magenta Name', description: 'A bold magenta color for your name.', price: 400, type: 'name_color', color: '#FF00FF' },
  { id: 'name_orange', name: 'Orange Name', description: 'A bright orange color for your name.', price: 400, type: 'name_color', color: '#FFA500' },
];

const DEFAULT_TOPUP_PACKAGES: TopupPackage[] = [
  { id: 'tp_1', diamonds: 115, price: 85, bonus: 0, tag: 'Starter' },
  { id: 'tp_2', diamonds: 240, price: 165, bonus: 0 },
  { id: 'tp_3', diamonds: 355, price: 250, bonus: 0, tag: 'Best Value' },
  { id: 'tp_4', diamonds: 505, price: 340, bonus: 0, tag: 'Popular' },
  { id: 'tp_5', diamonds: 610, price: 420, bonus: 0 },
  { id: 'tp_6', diamonds: 1240, price: 830, bonus: 0, tag: 'Pro' },
];

const DEFAULT_APP_CONFIG: AppConfig = {
  bkash: '01950-849094',
  nagad: '01939296244',
  referralBonus: 10,
  matchRules: "1. No hacking allowed.\n2. Team up is strictly prohibited.\n3. Room ID & Password will be shared 15 mins before match.\n4. Decisions of admins are final.",
  dailyRewardAmount: 1,
  dailyRewardXP: 20,
  isDiscussionEnabled: true,
  spinPrizes: [
    { type: 'balance', amount: 5, color: '#f97316' },
    { type: 'xp', amount: 50, color: '#14b8a6' },
    { type: 'balance', amount: 2, color: '#f97316' },
    { type: 'xp', amount: 20, color: '#14b8a6' },
    { type: 'balance', amount: 10, color: '#f97316' },
    { type: 'xp', amount: 100, color: '#14b8a6' },
    { type: 'balance', amount: 1, color: '#f97316' },
    { type: 'xp', amount: 10, color: '#14b8a6' },
  ],
  isMaintenanceMode: false,
  maintenanceMessage: "App is under maintenance. Please check back later.",
  featureMaintenance: {
    topup: false,
    shop: false,
    spin: false,
    matches: false,
    withdraw: false,
    wallet: false,
    discussion: false,
    leaderboard: false,
    results: false,
    support: false,
    notifications: false,
  }
};

const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_match', title: 'First Blood', description: 'Join your first tournament match.', icon: 'Zap', requirement: 'Join 1 match' },
  { id: 'high_roller', title: 'High Roller', description: 'Maintain a balance over ৳1000.', icon: 'Trophy', requirement: 'Balance > ৳1000' },
  { id: 'veteran', title: 'Veteran', description: 'Join 10 tournament matches.', icon: 'Medal', requirement: 'Join 10 matches' },
  { id: 'rich', title: 'Richie Rich', description: 'Add more than ৳5000 in total.', icon: 'Wallet', requirement: 'Total added > ৳5000' },
];

// --- UI Components ---
const Countdown = ({ targetTime, showLabel = true }: { targetTime: number; showLabel?: boolean }) => {
  const [timeLeft, setTimeLeft] = useState<{ h: number; m: number; s: number } | null>(null);

  useEffect(() => {
    if (!targetTime || isNaN(targetTime)) {
      setTimeLeft(null);
      return;
    }
    
    const calculateTime = () => {
      const now = Date.now();
      const diff = targetTime - now;

      if (diff <= 0) {
        setTimeLeft(null);
        return false;
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ h, m, s });
        return true;
      }
    };

    calculateTime();
    const timer = setInterval(() => {
      if (!calculateTime()) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [targetTime]);

  if (!timeLeft) return (
    <div className="flex flex-col items-center justify-center bg-red-500/10 border border-red-500/20 px-4 py-2 rounded-2xl animate-pulse">
      <span className="text-red-500 font-black uppercase text-[10px] tracking-[0.2em]">Live Now</span>
      <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-1 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
    </div>
  );

  return (
    <div className="flex flex-col items-end gap-1">
      {showLabel && <span className="text-[8px] text-gray-500 uppercase font-black tracking-widest mr-1">Starts In</span>}
      <div className="flex gap-1.5 items-center font-mono font-black text-teal-500 bg-teal-500/5 border border-teal-500/20 px-3 py-2 rounded-2xl shadow-inner shadow-teal-500/5">
        <div className="flex flex-col items-center min-w-[24px]">
          <span className="text-base leading-none tracking-tighter">{timeLeft.h.toString().padStart(2, '0')}</span>
          <span className="text-[6px] uppercase tracking-tighter text-gray-500 mt-0.5">Hr</span>
        </div>
        <span className="text-xs text-teal-500/30 mb-2">:</span>
        <div className="flex flex-col items-center min-w-[24px]">
          <span className="text-base leading-none tracking-tighter">{timeLeft.m.toString().padStart(2, '0')}</span>
          <span className="text-[6px] uppercase tracking-tighter text-gray-500 mt-0.5">Min</span>
        </div>
        <span className="text-xs text-teal-500/30 mb-2">:</span>
        <div className="flex flex-col items-center min-w-[24px]">
          <span className="text-base leading-none tracking-tighter">{timeLeft.s.toString().padStart(2, '0')}</span>
          <span className="text-[6px] uppercase tracking-tighter text-gray-500 mt-0.5">Sec</span>
        </div>
      </div>
    </div>
  );
};

// --- Spin Wheel Component ---
const SpinWheel = ({ onSpin, lastSpinDate, prizes, isMaintenance }: { onSpin: (prize: { type: 'balance' | 'xp', amount: number }) => void, lastSpinDate?: string, prizes: SpinPrize[], isMaintenance?: boolean }) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);

  if (isMaintenance) return <MaintenanceOverlay />;
  const [result, setResult] = useState<{ type: 'balance' | 'xp', amount: number } | null>(null);
  
  const today = new Date().toISOString().split('T')[0];
  const hasSpunToday = lastSpinDate === today;

  const spin = () => {
    if (isSpinning || hasSpunToday) return;
    
    setIsSpinning(true);
    const newRotation = rotation + 1800 + Math.random() * 360;
    setRotation(newRotation);
    
    setTimeout(() => {
      const normalizedRotation = newRotation % 360;
      const prizeIndex = Math.floor((360 - normalizedRotation) / (360 / prizes.length)) % prizes.length;
      const prize = prizes[prizeIndex];
      setResult(prize);
      setIsSpinning(false);
      onSpin(prize);
    }, 3000);
  };

  return (
    <div className="flex flex-col items-center gap-8 py-12">
      <div className="relative">
        {/* Pointer */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 w-8 h-8 bg-white rounded-full shadow-xl flex items-center justify-center">
          <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[15px] border-t-orange-500" />
        </div>
        
        {/* Wheel */}
        <motion.div 
          animate={{ rotate: rotation }}
          transition={{ duration: 3, ease: "easeOut" }}
          className="w-72 h-72 rounded-full border-8 border-white/10 relative overflow-hidden shadow-[0_0_50px_rgba(249,115,22,0.2)]"
          style={{ background: 'conic-gradient(' + prizes.map((p, i) => `${p.color} ${i * (360 / prizes.length)}deg ${(i + 1) * (360 / prizes.length)}deg`).join(', ') + ')' }}
        >
          {prizes.map((prize, i) => (
            <div 
              key={i}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full flex items-start justify-center pt-8"
              style={{ transform: `translate(-50%, -50%) rotate(${i * (360 / prizes.length) + (360 / prizes.length / 2)}deg)` }}
            >
              <div className="flex flex-col items-center gap-1 text-black font-black">
                <span className="text-lg leading-none">{prize.amount}</span>
                <span className="text-[8px] uppercase tracking-widest">{prize.type}</span>
              </div>
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white rounded-full shadow-2xl z-10 flex items-center justify-center">
            <div className="w-8 h-8 bg-black rounded-full" />
          </div>
        </motion.div>
      </div>

      <div className="text-center space-y-4">
        {result ? (
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="space-y-2"
          >
            <h3 className="text-3xl font-black uppercase italic text-orange-500">Congratulations!</h3>
            <p className="text-gray-400 font-bold uppercase tracking-widest">You won {result.amount} {result.type === 'balance' ? '৳' : 'XP'}</p>
          </motion.div>
        ) : (
          <div className="space-y-2">
            <h3 className="text-2xl font-black uppercase italic">Spin & Win</h3>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Try your luck today!</p>
          </div>
        )}

        <button 
          onClick={spin}
          disabled={isSpinning || hasSpunToday}
          className={`px-12 py-4 rounded-2xl font-black uppercase tracking-widest transition-all ${isSpinning || hasSpunToday ? 'bg-white/5 text-gray-500 cursor-not-allowed' : 'bg-orange-500 text-black shadow-xl shadow-orange-500/20 hover:scale-105 active:scale-95'}`}
        >
          {isSpinning ? 'Spinning...' : hasSpunToday ? 'Come back tomorrow' : 'Spin Now'}
        </button>
      </div>
    </div>
  );
};

const MaintenanceOverlay = ({ message }: { message?: string }) => (
  <div className="flex flex-col items-center justify-center p-12 text-center space-y-4 bg-black/20 border border-white/5 rounded-3xl">
    <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center">
      <ShieldAlert className="text-red-500" size={32} />
    </div>
    <h3 className="text-2xl font-black uppercase italic text-white">Coming Soon</h3>
    <p className="text-gray-400 text-sm max-w-xs">{message || "This feature is currently under maintenance. Please check back later."}</p>
  </div>
);

const BannedOverlay = ({ reason }: { reason?: string }) => (
  <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[200] flex flex-col items-center justify-center text-center p-8 space-y-8">
    <div className="w-24 h-24 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center text-red-500 animate-pulse shadow-2xl shadow-red-500/20">
      <ShieldAlert size={56} />
    </div>
    <div className="space-y-3">
      <h2 className="text-5xl font-black uppercase italic tracking-tighter text-red-500 drop-shadow-lg">Account Banned</h2>
      <p className="text-gray-400 text-sm font-medium max-w-xs mx-auto leading-relaxed">
        Your access to the arena has been revoked due to a violation of our terms of service.
      </p>
      {reason && (
        <div className="bg-red-500/5 border border-red-500/10 p-4 rounded-2xl mt-4">
          <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Reason</p>
          <p className="text-xs text-white font-bold italic">"{reason}"</p>
        </div>
      )}
    </div>
    <div className="flex flex-col gap-4 w-full max-w-xs">
      <a 
        href="https://t.me/riad_support" 
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl text-center shadow-lg shadow-teal-500/20"
      >
        Contact Support
      </a>
      <button 
        onClick={() => {
          localStorage.removeItem('currentUser');
          window.location.reload();
        }}
        className="w-full py-4 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all"
      >
        Logout
      </button>
    </div>
  </div>
);

const Shop = ({ items, onBuy, userBalance, userInventory, isMaintenance }: { items: ShopItem[], onBuy: (id: string) => void, userBalance: number, userInventory: string[], isMaintenance?: boolean }) => {
  if (isMaintenance) return <MaintenanceOverlay />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black uppercase italic flex items-center gap-2">
          <ShoppingBag className="text-orange-500" />
          Store
        </h2>
        <div className="bg-orange-500/10 border border-orange-500/20 px-4 py-2 rounded-xl flex items-center gap-2">
          <Coins className="text-orange-500" size={16} />
          <span className="text-sm font-black text-orange-500">৳{userBalance}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map(item => {
          const isOwned = userInventory.includes(item.id);
          return (
            <div key={item.id} className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4 hover:border-orange-500/50 transition-all group relative overflow-hidden">
              {isOwned && (
                <div className="absolute top-4 right-4 bg-teal-500 text-black text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded rotate-12 z-10">
                  Owned
                </div>
              )}
              
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <div className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full inline-block ${
                    item.type === 'frame' ? 'bg-blue-500/20 text-blue-500' :
                    item.type === 'badge' ? 'bg-purple-500/20 text-purple-500' :
                    item.type === 'name_color' ? 'bg-orange-500/20 text-orange-500' :
                    'bg-teal-500/20 text-teal-500'
                  }`}>
                    {item.type.replace('_', ' ')}
                  </div>
                  <h3 className="text-lg font-black uppercase italic tracking-tight">{item.name}</h3>
                  <p className="text-xs text-gray-400">{item.description}</p>
                </div>
                <div className="text-xl font-black text-orange-500 italic">৳{item.price}</div>
              </div>

              <div className="h-32 bg-black/40 rounded-2xl border border-white/5 flex items-center justify-center relative overflow-hidden">
                {item.type === 'frame' && (
                  <div className="w-20 h-20 rounded-full border-4 shadow-[0_0_20px_rgba(255,255,255,0.1)]" style={{ borderColor: item.color }} />
                )}
                {item.type === 'badge' && (
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10" style={{ color: item.color }}>
                    <Award size={40} />
                  </div>
                )}
                {item.type === 'name_color' && (
                  <div className="text-2xl font-black uppercase italic" style={{ color: item.color }}>
                    Your Name
                  </div>
                )}
                
                {/* Decorative background elements */}
                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl" />
                <div className="absolute -top-4 -left-4 w-24 h-24 bg-teal-500/5 rounded-full blur-2xl" />
              </div>

              <button 
                onClick={() => !isOwned && onBuy(item.id)}
                disabled={isOwned}
                className={`w-full py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${
                  isOwned 
                  ? 'bg-white/5 text-gray-500 cursor-not-allowed border border-white/5' 
                  : 'bg-white/5 border border-white/10 hover:bg-orange-500 hover:text-black hover:border-orange-500'
                }`}
              >
                {isOwned ? 'Already Purchased' : 'Purchase Now'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Topup = ({ packages, onTopup, userBalance, history, currentUser, promoCodes, isMaintenance }: { packages: TopupPackage[], onTopup: (pkg: TopupPackage, gameId: string, saveId: boolean, promoCode?: string) => void, userBalance: number, history: TopupRequest[], currentUser: UserData | null, promoCodes: PromoCode[], isMaintenance?: boolean }) => {
  const [selectedPackage, setSelectedPackage] = useState<TopupPackage | null>(null);
  const [gameId, setGameId] = useState(currentUser?.lastGameId || '');
  const [saveId, setSaveId] = useState(true);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);

  if (isMaintenance) return <MaintenanceOverlay />;

  const handleApplyPromo = () => {
    const promo = promoCodes.find(p => p.code.toUpperCase() === promoCode.toUpperCase());
    if (!promo) {
      alert('Invalid Promo Code');
      return;
    }
    if (promo.usedBy.includes(currentUser?.userId || '')) {
      alert('Promo Code already used');
      return;
    }
    setAppliedPromo(promo);
    alert('Promo Code Applied!');
  };

  const calculateDiscountedPrice = (price: number) => {
    if (!appliedPromo?.discount) return price;
    return Math.floor(price * (1 - appliedPromo.discount / 100));
  };

  const calculateBonusDiamonds = (diamonds: number) => {
    let bonus = 0;
    if (appliedPromo?.bonusDiamonds) bonus += appliedPromo.bonusDiamonds;
    if (!currentUser?.hasToppedUp) bonus += Math.floor(diamonds * 0.1); // 10% First Topup Bonus
    return bonus;
  };

  return (
    <div className="space-y-8 py-4">
      <header className="space-y-2">
        <h2 className="text-3xl font-black uppercase italic tracking-tighter text-teal-500">Free Fire Topup</h2>
        <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Instant Diamonds Delivery via Game ID</p>
      </header>

      {/* Packages Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {packages.map(pkg => (
          <motion.button
            key={pkg.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSelectedPackage(pkg)}
            className={`relative p-6 rounded-3xl border-2 transition-all flex flex-col items-center gap-3 overflow-hidden group ${
              selectedPackage?.id === pkg.id 
              ? 'bg-teal-500 border-teal-500 text-black shadow-2xl shadow-teal-500/20' 
              : 'bg-white/5 border-white/10 text-white hover:border-white/20'
            }`}
          >
            {pkg.tag && (
              <div className="absolute top-0 left-0 bg-pink-500 text-black text-[7px] font-black uppercase px-2 py-1 rounded-br-xl tracking-tighter z-10">
                {pkg.tag}
              </div>
            )}
            <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 blur-2xl rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-700" />
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
              selectedPackage?.id === pkg.id ? 'bg-black/10' : 'bg-teal-500/10'
            }`}>
              <Smartphone size={24} className={selectedPackage?.id === pkg.id ? 'text-black' : 'text-teal-500'} />
            </div>
            <div className="text-center">
              <div className="text-xl font-black italic leading-none">{pkg.diamonds}</div>
              <div className="text-[8px] font-black uppercase tracking-widest opacity-60">Diamonds</div>
            </div>
            <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
              selectedPackage?.id === pkg.id ? 'bg-black text-teal-500' : 'bg-teal-500/20 text-teal-500'
            }`}>
              ৳{pkg.price}
            </div>
            {pkg.bonus && pkg.bonus > 0 && (
              <div className="absolute top-2 right-2 bg-orange-500 text-black text-[7px] font-black uppercase px-2 py-0.5 rounded-full tracking-tighter">
                +{pkg.bonus} Bonus
              </div>
            )}
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selectedPackage && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Confirm Order</h3>
              <button 
                onClick={() => {
                  setSelectedPackage(null);
                  setAppliedPromo(null);
                  setPromoCode('');
                }}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <X size={16} className="text-gray-500" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Player Game ID</label>
                <input 
                  type="text" 
                  placeholder="Enter Free Fire ID" 
                  value={gameId}
                  onChange={(e) => setGameId(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm font-bold focus:border-teal-500 outline-none transition-all placeholder:text-gray-700"
                />
                <label className="flex items-center gap-2 mt-2 ml-1 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={saveId}
                    onChange={(e) => setSaveId(e.target.checked)}
                    className="hidden"
                  />
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${saveId ? 'bg-teal-500 border-teal-500' : 'border-white/20 group-hover:border-white/40'}`}>
                    {saveId && <Check size={10} className="text-black" />}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">Save Game ID for next time</span>
                </label>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Promo Code (Optional)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Enter Code" 
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold focus:border-teal-500 outline-none transition-all placeholder:text-gray-700"
                  />
                  <button 
                    onClick={handleApplyPromo}
                    className="px-4 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-colors"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="bg-black/40 rounded-2xl p-4 space-y-2 border border-white/5">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                  <span className="text-gray-500">Package</span>
                  <span className="text-white">{selectedPackage.diamonds} Diamonds</span>
                </div>
                {calculateBonusDiamonds(selectedPackage.diamonds) > 0 && (
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-gray-500">Bonus Diamonds</span>
                    <span className="text-orange-500">+{calculateBonusDiamonds(selectedPackage.diamonds)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                  <span className="text-gray-500">Original Price</span>
                  <span className="text-white">৳{selectedPackage.price}</span>
                </div>
                {appliedPromo?.discount && (
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                    <span className="text-gray-500">Promo Discount ({appliedPromo.discount}%)</span>
                    <span className="text-green-500">-৳{selectedPackage.price - calculateDiscountedPrice(selectedPackage.price)}</span>
                  </div>
                )}
                <div className="h-px bg-white/5 my-2" />
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                  <span className="text-gray-500">Final Price</span>
                  <span className="text-teal-500">৳{calculateDiscountedPrice(selectedPackage.price)}</span>
                </div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                  <span className="text-gray-500">Your Balance</span>
                  <span className={userBalance >= calculateDiscountedPrice(selectedPackage.price) ? 'text-green-500' : 'text-red-500'}>
                    ৳{userBalance}
                  </span>
                </div>
              </div>

              <button 
                disabled={!gameId || userBalance < calculateDiscountedPrice(selectedPackage.price)}
                onClick={() => {
                  onTopup(selectedPackage, gameId, saveId, appliedPromo?.code);
                  setSelectedPackage(null);
                  setAppliedPromo(null);
                  setPromoCode('');
                }}
                className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all ${
                  !gameId || userBalance < calculateDiscountedPrice(selectedPackage.price)
                  ? 'bg-white/5 text-gray-600 cursor-not-allowed'
                  : 'bg-teal-500 text-black hover:bg-teal-400 shadow-xl shadow-teal-500/20 active:scale-[0.98]'
                }`}
              >
                {userBalance < calculateDiscountedPrice(selectedPackage.price) ? 'Insufficient Balance' : 'Confirm Topup'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Topup History */}
      <div className="space-y-4">
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
          <History size={16} className="text-teal-500" />
          Topup History
        </h3>
        <div className="space-y-3">
          {history.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">No topup history yet</p>
            </div>
          ) : (
            history.map(req => (
              <div key={req.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex justify-between items-center">
                <div className="space-y-1">
                  <div className="text-xs font-black uppercase italic">{req.diamonds} Diamonds</div>
                  <div className="text-[8px] text-gray-500 font-black uppercase tracking-widest">ID: {req.gameId} • {new Date(req.timestamp).toLocaleDateString()}</div>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-xs font-black italic text-teal-500">৳{req.price}</div>
                  <div className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                    req.status === 'approved' ? 'bg-green-500/10 text-green-500' :
                    req.status === 'rejected' ? 'bg-red-500/10 text-red-500' :
                    'bg-orange-500/10 text-orange-500'
                  }`}>
                    {req.status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// --- App Component ---
export default function App() {
  // --- State ---
  const [users, setUsers] = useState<UserData[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [withdrawRequests, setWithdrawRequests] = useState<WithdrawRequest[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [view, setView] = useState<'home' | 'wallet' | 'profile' | 'admin' | 'login' | 'signup' | 'adminLogin' | 'achievements' | 'results' | 'leaderboard' | 'support' | 'notifications' | 'spin' | 'report' | 'shop' | 'topup'>('home');
  const [shopItems, setShopItems] = useState<ShopItem[]>(DEFAULT_SHOP_ITEMS);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [adminSubView, setAdminSubView] = useState<'dashboard' | 'notifications' | 'banners' | 'support' | 'results' | 'withdraws' | 'spin' | 'settings' | 'promo' | 'balance' | 'wallets' | 'payments' | 'matches' | 'users' | 'reports' | 'templates' | 'logs' | 'analytics' | 'shop' | 'topup' | 'topup_packages' | 'maintenance' | 'missions'>('dashboard');
  const [missions, setMissions] = useState<Mission[]>(DEFAULT_MISSIONS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userReports, setUserReports] = useState<UserReport[]>([]);
  const [matchTemplates, setMatchTemplates] = useState<MatchTemplate[]>([]);
  const [transactionLogs, setTransactionLogs] = useState<TransactionLog[]>([]);
  const [topupPackages, setTopupPackages] = useState<TopupPackage[]>(DEFAULT_TOPUP_PACKAGES);
  const [topupRequests, setTopupRequests] = useState<TopupRequest[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [adminViewingMatchId, setAdminViewingMatchId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [matchComments, setMatchComments] = useState<MatchComment[]>([]);
  const [leaderboardTab, setLeaderboardTab] = useState<'winnings' | 'referrals' | 'kills'>('winnings');
  const [matchModalTab, setMatchModalTab] = useState<'details' | 'discussion'>('details');
  const [isLoading, setIsLoading] = useState(true);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [aiChatMessages, setAIChatMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [isAITyping, setIsAITyping] = useState(false);
  const [showAddTopupModal, setShowAddTopupModal] = useState(false);
  const [showAddMissionModal, setShowAddMissionModal] = useState(false);

  const socket = useMemo(() => io(), []);

  const [isInstallable, setIsInstallable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').then(registration => {
          console.log('SW registered: ', registration);
        }).catch(registrationError => {
          console.log('SW registration failed: ', registrationError);
        });
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    });

    window.addEventListener('appinstalled', () => {
      setIsInstallable(false);
      setDeferredPrompt(null);
    });

    const storedUsers = localStorage.getItem('ff_users');
    const storedMatches = localStorage.getItem('ff_matches');
    const storedPayments = localStorage.getItem('ff_payments');
    const storedWithdraws = localStorage.getItem('ff_withdraws');
    const storedResults = localStorage.getItem('ff_results');
    const storedNotifications = localStorage.getItem('ff_notifications');
    const storedSession = localStorage.getItem('ff_session');
    const storedAppConfig = localStorage.getItem('ff_app_config') || localStorage.getItem('ff_wallet');
    const storedBanners = localStorage.getItem('ff_banners');
    const storedPromoCodes = localStorage.getItem('ff_promo_codes');
    const storedComments = localStorage.getItem('ff_comments');
    const storedMessages = localStorage.getItem('ff_messages');
    const storedReports = localStorage.getItem('ff_reports');
    const storedTemplates = localStorage.getItem('ff_templates');
    const storedLogs = localStorage.getItem('ff_logs');
    const storedShopItems = localStorage.getItem('ff_shop_items');
    const storedTopupPackages = localStorage.getItem('ff_topup_packages');
    const storedTopupRequests = localStorage.getItem('ff_topup_requests');

    let migratedUsers: UserData[] = [];
    if (storedUsers) {
      const parsedUsers = JSON.parse(storedUsers);
      migratedUsers = parsedUsers.map((u: any) => ({
        ...u,
        xp: u.xp || 0,
        level: u.level || 1,
        totalMatches: u.totalMatches || 0,
        totalWins: u.totalWins || 0,
        totalKills: u.totalKills || 0,
        referralCount: u.referralCount || 0
      }));
      setUsers(migratedUsers);
    }
    if (storedAppConfig) setAppConfig(JSON.parse(storedAppConfig));
    if (storedWithdraws) setWithdrawRequests(JSON.parse(storedWithdraws));
    if (storedResults) setMatchResults(JSON.parse(storedResults));
    if (storedNotifications) setNotifications(JSON.parse(storedNotifications));
    if (storedPromoCodes) setPromoCodes(JSON.parse(storedPromoCodes));
    if (storedComments) setMatchComments(JSON.parse(storedComments));
    if (storedMessages) setMessages(JSON.parse(storedMessages));
    if (storedReports) setUserReports(JSON.parse(storedReports));
    if (storedTemplates) setMatchTemplates(JSON.parse(storedTemplates));
    if (storedLogs) setTransactionLogs(JSON.parse(storedLogs));
    if (storedShopItems) setShopItems(JSON.parse(storedShopItems));
    if (storedTopupPackages) setTopupPackages(JSON.parse(storedTopupPackages));
    if (storedTopupRequests) setTopupRequests(JSON.parse(storedTopupRequests));
    
    const storedMissions = localStorage.getItem('ff_missions');
    if (storedMissions) setMissions(JSON.parse(storedMissions));

    if (storedBanners) {
      setBanners(JSON.parse(storedBanners));
    } else {
      const defaultBanners: Banner[] = [
        { id: '1', imageUrl: 'https://picsum.photos/seed/tournament1/1200/400', title: 'Big Tournament Coming Soon!' },
        { id: '2', imageUrl: 'https://picsum.photos/seed/winner1/1200/400', title: 'Congrats to Last Week\'s Winners!' },
        { id: '3', imageUrl: 'https://picsum.photos/seed/offer1/1200/400', title: 'Get 10% Extra on Your First Deposit' }
      ];
      setBanners(defaultBanners);
      localStorage.setItem('ff_banners', JSON.stringify(defaultBanners));
    }

    if (storedMatches) {
      try {
        const parsedMatches = JSON.parse(storedMatches);
        // Data Migration: Ensure joinedPlayers is always an array of objects and startTime exists
        const migratedMatches = parsedMatches.map((m: any) => ({
          ...m,
          startTime: m.startTime || (Date.now() + 3600000), // Default to 1 hour from now if missing
          joinedPlayers: (m.joinedPlayers || []).map((p: any) => 
            typeof p === 'string' ? { userId: p, joinedAt: Date.now() } : p
          )
        }));
        setMatches(migratedMatches);
      } catch (e) {
        console.error("Failed to parse matches", e);
      }
    } else {
      // Initial sample matches
      const initialMatches: Match[] = [
        { id: '1', name: 'Elite Clash Squad', map: 'Bermuda', time: '20:00 PM', startTime: Date.now() + 3600000, entryFee: 50, totalPrize: 500, perKill: 10, totalSlots: 48, joinedPlayers: [], imageUrl: 'https://picsum.photos/seed/elite/800/400' },
        { id: '2', name: 'Sunday Battle Royal', map: 'Purgatory', time: '21:30 PM', startTime: Date.now() + 7200000, entryFee: 100, totalPrize: 1000, perKill: 20, totalSlots: 48, joinedPlayers: [], imageUrl: 'https://picsum.photos/seed/battle/800/400' }
      ];
      setMatches(initialMatches);
      localStorage.setItem('ff_matches', JSON.stringify(initialMatches));
    }
    if (storedPayments) setPayments(JSON.parse(storedPayments));
    if (storedSession) {
      const user = JSON.parse(storedSession);
      const latestUser = migratedUsers.find((u: any) => u.userId === user.userId);
      if (latestUser) {
        setCurrentUser(latestUser);
      } else {
        setCurrentUser({
          ...user,
          xp: user.xp || 0,
          level: user.level || 1,
          totalMatches: user.totalMatches || 0,
          totalWins: user.totalWins || 0,
          totalKills: user.totalKills || 0,
          referralCount: user.referralCount || 0
        });
      }
    }

    // Socket.io listeners
    socket.on('init_data', (data) => {
      if (data.users) setUsers(data.users);
      if (data.matches) setMatches(data.matches);
      if (data.appConfig) setAppConfig(data.appConfig);
      if (data.missions) setMissions(data.missions);
      if (data.topupPackages) setTopupPackages(data.topupPackages);
      if (data.topupRequests) setTopupRequests(data.topupRequests);
      if (data.withdrawRequests) setWithdrawRequests(data.withdrawRequests);
      if (data.notifications) setNotifications(data.notifications);
      if (data.messages) setMessages(data.messages);
      if (data.banners) setBanners(data.banners);
      if (data.matchResults) setMatchResults(data.matchResults);
      if (data.userReports) setUserReports(data.userReports);
      setIsLoading(false);
    });

    socket.on('data_updated', (data) => {
      if (data.users) setUsers(data.users);
      if (data.matches) setMatches(data.matches);
      if (data.appConfig) setAppConfig(data.appConfig);
      if (data.missions) setMissions(data.missions);
      if (data.topupPackages) setTopupPackages(data.topupPackages);
      if (data.topupRequests) setTopupRequests(data.topupRequests);
      if (data.withdrawRequests) setWithdrawRequests(data.withdrawRequests);
      if (data.notifications) setNotifications(data.notifications);
      if (data.messages) setMessages(data.messages);
      if (data.banners) setBanners(data.banners);
      if (data.matchResults) setMatchResults(data.matchResults);
      if (data.userReports) setUserReports(data.userReports);
    });

    return () => {
      socket.off('init_data');
      socket.off('data_updated');
    };
  }, [socket]);

  // Sync state to server
  const syncData = useCallback((newData: any) => {
    socket.emit('update_data', newData);
  }, [socket]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_promo_codes', JSON.stringify(promoCodes));
      syncData({ promoCodes });
    }
  }, [promoCodes, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_comments', JSON.stringify(matchComments));
      syncData({ matchComments });
    }
  }, [matchComments, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_banners', JSON.stringify(banners));
      syncData({ banners });
    }
  }, [banners, isLoading, syncData]);

  useEffect(() => {
    if (banners.length > 0) {
      const timer = setInterval(() => {
        setCurrentBannerIndex((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [banners.length]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_messages', JSON.stringify(messages));
      syncData({ messages });
    }
  }, [messages, isLoading, syncData]);

  useEffect(() => {
    if (currentUser) {
      const user = users.find(u => u.userId === currentUser.userId);
      if (user?.isBanned) {
        setCurrentUser(user);
        localStorage.setItem('ff_session', JSON.stringify(user));
      }
    }
  }, [users]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_users', JSON.stringify(users));
      syncData({ users });
    }
  }, [users, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_matches', JSON.stringify(matches));
      syncData({ matches });
    }
  }, [matches, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_payments', JSON.stringify(payments));
      syncData({ payments });
    }
  }, [payments, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_withdraws', JSON.stringify(withdrawRequests));
      syncData({ withdrawRequests });
    }
  }, [withdrawRequests, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_results', JSON.stringify(matchResults));
      syncData({ matchResults });
    }
  }, [matchResults, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_notifications', JSON.stringify(notifications));
      syncData({ notifications });
    }
  }, [notifications, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_app_config', JSON.stringify(appConfig));
      syncData({ appConfig });
    }
  }, [appConfig, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_shop_items', JSON.stringify(shopItems));
      syncData({ shopItems });
    }
  }, [shopItems, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_topup_packages', JSON.stringify(topupPackages));
      syncData({ topupPackages });
    }
  }, [topupPackages, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_topup_requests', JSON.stringify(topupRequests));
      syncData({ topupRequests });
    }
  }, [topupRequests, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_reports', JSON.stringify(userReports));
      syncData({ userReports });
    }
  }, [userReports, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_templates', JSON.stringify(matchTemplates));
      syncData({ matchTemplates });
    }
  }, [matchTemplates, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_logs', JSON.stringify(transactionLogs));
      syncData({ transactionLogs });
    }
  }, [transactionLogs, isLoading, syncData]);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('ff_missions', JSON.stringify(missions));
      syncData({ missions });
    }
  }, [missions, isLoading, syncData]);

  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin') {
      const unlocked = currentUser.achievements || [];
      const newUnlocked = [...unlocked];

      // First Blood
      const matchesJoined = matches.filter(m => m.joinedPlayers.some(p => p.userId === currentUser.userId)).length;
      if (matchesJoined >= 1 && !newUnlocked.includes('first_match')) {
        newUnlocked.push('first_match');
      }

      // High Roller
      if (currentUser.balance >= 1000 && !newUnlocked.includes('high_roller')) {
        newUnlocked.push('high_roller');
      }

      // Veteran
      if (matchesJoined >= 10 && !newUnlocked.includes('veteran')) {
        newUnlocked.push('veteran');
      }

      // Richie Rich
      const totalAdded = payments.filter(p => p.userId === currentUser.userId && p.status === 'approved').reduce((acc, p) => acc + p.amount, 0);
      if (totalAdded >= 5000 && !newUnlocked.includes('rich')) {
        newUnlocked.push('rich');
      }

      if (newUnlocked.length > unlocked.length) {
        const updatedUser = { ...currentUser, achievements: newUnlocked };
        setUsers(users.map(u => u.userId === currentUser.userId ? updatedUser : u));
        setCurrentUser(updatedUser);
        alert('🏆 New Achievement Unlocked!');
      }
    }
  }, [matches, payments, currentUser]);

  useEffect(() => {
    if (currentUser) localStorage.setItem('ff_session', JSON.stringify(currentUser));
    else localStorage.removeItem('ff_session');
  }, [currentUser]);

  useEffect(() => {
    if (window.location.pathname === '/adminriad') {
      if (!currentUser || currentUser.role !== 'admin') {
        setView('adminLogin');
      } else {
        setView('admin');
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    
    const now = new Date();
    const today = now.toDateString();
    const lastReset = localStorage.getItem(`ff_mission_reset_${currentUser.userId}`);
    
    if (lastReset !== today) {
      const updatedUser = {
        ...currentUser,
        missionProgress: {},
        claimedMissions: []
      };
      setCurrentUser(updatedUser);
      setUsers(prev => prev.map(u => u.userId === updatedUser.userId ? updatedUser : u));
      localStorage.setItem('ff_session', JSON.stringify(updatedUser));
      localStorage.setItem(`ff_mission_reset_${currentUser.userId}`, today);
    }
  }, [currentUser?.userId]);

  // --- Auth Handlers ---
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Rk Tournament',
          text: 'Join the ultimate Free Fire tournament platform!',
          url: window.location.origin,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      navigator.clipboard.writeText(window.location.origin);
      alert('Link copied to clipboard!');
    }
  };

  const checkLevelUp = (oldLevel: number, newLevel: number, userId: string) => {
    if (newLevel > oldLevel) {
      const reward = (newLevel - oldLevel) * 10; // ৳10 per level
      
      const updatedUsers = users.map(u => {
        if (u.userId === userId) {
          return { ...u, balance: u.balance + reward };
        }
        return u;
      });
      setUsers(updatedUsers);
      
      if (currentUser?.userId === userId) {
        const updatedUser = { ...currentUser, balance: currentUser.balance + reward };
        setCurrentUser(updatedUser);
        localStorage.setItem('ff_session', JSON.stringify(updatedUser));
      }
      
      const newNotif: Notification = {
        id: Date.now().toString() + Math.random(),
        userId: userId,
        title: 'Level Up!',
        message: `Congratulations! You reached Level ${newLevel} and earned ৳${reward} bonus!`,
        type: 'success',
        timestamp: Date.now(),
        isRead: false
      };
      setNotifications(prev => [newNotif, ...prev]);
    }
  };

  const handleSpin = (prize: { type: 'balance' | 'xp', amount: number }) => {
    if (!currentUser) return;
    
    const today = new Date().toISOString().split('T')[0];
    if (currentUser.lastSpinDate === today) return;

    const oldLevel = currentUser.level;
    const newXp = prize.type === 'xp' ? currentUser.xp + prize.amount : currentUser.xp;
    const newLevel = Math.floor(newXp / 100) + 1;

    const updatedUser = {
      ...currentUser,
      balance: prize.type === 'balance' ? currentUser.balance + prize.amount : currentUser.balance,
      xp: newXp,
      level: newLevel,
      lastSpinDate: today
    };

    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.userId === updatedUser.userId ? updatedUser : u));
    updateMissionProgress('spin', 1);
    
    const newNotif: Notification = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.userId,
      title: 'Daily Spin Reward!',
      message: `You won ${prize.amount} ${prize.type === 'balance' ? '৳' : 'XP'}!`,
      type: 'success',
      timestamp: Date.now(),
      isRead: false
    };
    setNotifications(prev => [newNotif, ...prev]);

    if (newLevel > oldLevel) {
      checkLevelUp(oldLevel, newLevel, currentUser.userId);
    }
  };

  const handleSendMessage = (text: string) => {
    if (!currentUser) return;
    
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: currentUser.userId,
      senderName: currentUser.gameName,
      receiverId: 'admin',
      text,
      timestamp: Date.now(),
      isRead: false
    };
    
    setMessages(prev => [...prev, newMessage]);
  };

  const updateMissionProgress = (type: Mission['type'], amount: number = 1, userId?: string) => {
    const targetUserId = userId || currentUser?.userId;
    if (!targetUserId) return;
    
    setUsers(prevUsers => {
      const updatedUsers = prevUsers.map(u => {
        if (u.userId === targetUserId) {
          const relevantMissions = missions.filter(m => m.type === type);
          if (relevantMissions.length === 0) return u;
          
          const updatedProgress = { ...(u.missionProgress || {}) };
          relevantMissions.forEach(m => {
            updatedProgress[m.id] = (updatedProgress[m.id] || 0) + amount;
          });
          
          const updatedUser = { ...u, missionProgress: updatedProgress };
          if (u.userId === currentUser?.userId) {
            setCurrentUser(updatedUser);
            localStorage.setItem('ff_session', JSON.stringify(updatedUser));
          }
          return updatedUser;
        }
        return u;
      });
      localStorage.setItem('ff_users', JSON.stringify(updatedUsers));
      return updatedUsers;
    });
  };

  const claimMissionReward = (missionId: string) => {
    if (!currentUser) return;
    
    const mission = missions.find(m => m.id === missionId);
    if (!mission) return;
    
    const progress = (currentUser.missionProgress || {})[missionId] || 0;
    if (progress < mission.requirement) return;
    
    if (currentUser.claimedMissions?.includes(missionId)) return;
    
    const oldLevel = currentUser.level;
    const newXp = currentUser.xp + mission.xpReward;
    const newLevel = Math.floor(newXp / 100) + 1;
    
    const updatedUser = {
      ...currentUser,
      balance: currentUser.balance + mission.reward,
      xp: newXp,
      level: newLevel,
      claimedMissions: [...(currentUser.claimedMissions || []), missionId]
    };
    
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.userId === updatedUser.userId ? updatedUser : u));
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    
    const newNotif: Notification = {
      id: Date.now().toString() + Math.random(),
      userId: currentUser.userId,
      title: 'Mission Reward!',
      message: `You claimed ৳${mission.reward} and ${mission.xpReward} XP for completing "${mission.title}"!`,
      type: 'success',
      timestamp: Date.now(),
      isRead: false
    };
    setNotifications(prev => [newNotif, ...prev]);
    
    if (newLevel > oldLevel) {
      checkLevelUp(oldLevel, newLevel, currentUser.userId);
    }
    
    alert(`Reward claimed: ৳${mission.reward} and ${mission.xpReward} XP!`);
  };

  const buyItem = (itemId: string) => {
    if (!currentUser) {
      setView('login');
      return;
    }
    
    const item = shopItems.find(i => i.id === itemId);
    if (!item) return;

    if (currentUser.inventory?.includes(item.id)) {
      alert('You already own this item!');
      return;
    }

    if (currentUser.balance < item.price) {
      alert('Insufficient balance! Please deposit funds.');
      setView('wallet');
      return;
    }

    const updatedUser: UserData = {
      ...currentUser,
      balance: currentUser.balance - item.price,
      inventory: [...(currentUser.inventory || []), item.id],
      isVip: (item.type === 'badge' && item.id === 'badge_vip') ? true : currentUser.isVip,
      entryCards: item.type === 'entry_card' ? (currentUser.entryCards || 0) + 1 : currentUser.entryCards,
      equippedNameColor: item.type === 'name_color' ? item.color : currentUser.equippedNameColor,
    };

    setCurrentUser(updatedUser);
    const updatedUsers = users.map(u => u.userId === updatedUser.userId ? updatedUser : u);
    setUsers(updatedUsers);
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    localStorage.setItem('ff_users', JSON.stringify(updatedUsers));
    
    const newLog: TransactionLog = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.userId,
      amount: item.price,
      type: 'purchase',
      method: 'Shop',
      status: 'approved',
      details: `Purchased ${item.name}`,
      timestamp: Date.now()
    };
    setTransactionLogs([newLog, ...transactionLogs]);
    localStorage.setItem('ff_logs', JSON.stringify([newLog, ...transactionLogs]));

    alert(`Successfully purchased ${item.name}!`);
  };

  const equipFrame = (frameId: string | undefined) => {
    if (!currentUser) return;
    const updatedUser: UserData = {
      ...currentUser,
      equippedFrame: frameId
    };
    setCurrentUser(updatedUser);
    const updatedUsers = users.map(u => u.userId === updatedUser.userId ? updatedUser : u);
    setUsers(updatedUsers);
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    localStorage.setItem('ff_users', JSON.stringify(updatedUsers));
  };

  const equipNameColor = (color: string | undefined) => {
    if (!currentUser) return;
    const updatedUser: UserData = {
      ...currentUser,
      equippedNameColor: color
    };
    setCurrentUser(updatedUser);
    const updatedUsers = users.map(u => u.userId === updatedUser.userId ? updatedUser : u);
    setUsers(updatedUsers);
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    localStorage.setItem('ff_users', JSON.stringify(updatedUsers));
  };

  const handleAdminReply = (userId: string, text: string) => {
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: 'admin',
      senderName: 'Admin',
      receiverId: userId,
      text,
      timestamp: Date.now(),
      isRead: false
    };
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    localStorage.setItem('messages', JSON.stringify(updatedMessages));
    
    // Notify user
    const newNotification: Notification = {
      id: Math.random().toString(36).substr(2, 9),
      userId,
      title: 'Support Reply',
      message: 'Admin has replied to your support message.',
      type: 'info',
      timestamp: Date.now(),
      isRead: false
    };
    const updatedNotifications = [...notifications, newNotification];
    setNotifications(updatedNotifications);
    localStorage.setItem('notifications', JSON.stringify(updatedNotifications));
  };

  const handleAIChat = async (text: string) => {
    if (!text.trim()) return;
    
    const userMessage = { role: 'user' as const, text };
    setAIChatMessages(prev => [...prev, userMessage]);
    setIsAITyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: text,
        config: {
          systemInstruction: `You are the official AI Support Assistant for "RK Tournament" (formerly Winner 75). 
          Your goal is to help users with:
          1. Deposit: Users can deposit via bKash (${appConfig.bkash}) or Nagad (${appConfig.nagad}). They need to send money first and then submit the TrxID in the Wallet section.
          2. Withdrawal: Minimum withdrawal is ৳100 from Winnings balance.
          3. Game Rules: ${appConfig.matchRules}
          4. General: Be polite, professional, and concise. Use emojis. If you don't know something, ask them to contact human support.
          Respond in a friendly tone. Use Bengali if the user speaks Bengali.`
        }
      });

      const aiText = response.text || "Sorry, I'm having trouble understanding. Please try again. 🙏";
      setAIChatMessages(prev => [...prev, { role: 'model', text: aiText }]);
    } catch (error) {
      console.error("AI Chat Error:", error);
      setAIChatMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting. Please try again later or contact human support. 🙏" }]);
    } finally {
      setIsAITyping(false);
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
      setDeferredPrompt(null);
    }
  };

  const handleLogin = (userId: string, pass: string) => {
    const user = users.find(u => u.userId === userId && u.password === pass);
    if (user) {
      if (user.isBanned) {
        alert('Your account has been banned. Please contact support.');
        return;
      }
      setCurrentUser(user);
      setView('home');
    } else {
      alert('Invalid credentials');
    }
  };

  const handleAdminLogin = async (user: string, pass: string) => {
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass })
      });

      if (response.ok) {
        const data = await response.json();
        const adminUser: UserData = { 
          userId: user, 
          gameName: 'Admin', 
          balance: 0, 
          winnings: 0, 
          role: 'admin', 
          referralCode: 'ADMIN',
          xp: 0,
          level: 1,
          totalMatches: 0,
          totalWins: 0,
          totalKills: 0,
          referralCount: 0
        };
        setCurrentUser(adminUser);
        setView('admin');
        localStorage.setItem('ff_session', JSON.stringify(adminUser));
      } else {
        alert('Invalid Admin credentials');
      }
    } catch (error) {
      console.error('Admin login error:', error);
      alert('Login failed. Please try again.');
    }
  };

  const handleWithdrawRequest = (amount: number, number: string, method: 'bKash' | 'Nagad') => {
    if (!currentUser) return;
    if (amount < 100) {
      alert('Minimum withdraw amount is ৳100');
      return;
    }
    if (currentUser.winnings < amount) {
      alert('Insufficient winnings balance!');
      return;
    }

    const newRequest: WithdrawRequest = {
      id: Date.now().toString(),
      userId: currentUser.userId,
      amount,
      number,
      method,
      status: 'pending',
      timestamp: Date.now()
    };

    setWithdrawRequests([...withdrawRequests, newRequest]);
    
    const updatedUser = { ...currentUser, winnings: currentUser.winnings - amount };
    setUsers(users.map(u => u.userId === currentUser.userId ? updatedUser : u));
    setCurrentUser(updatedUser);
    alert('Withdraw request submitted successfully!');
  };

  const handleAvatarSelect = (url: string) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, avatarUrl: url };
    setUsers(users.map(u => u.userId === currentUser.userId ? updatedUser : u));
    setCurrentUser(updatedUser);
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
  };

  const handleSignup = (userId: string, gameName: string, pass: string, avatarUrl?: string, refCode?: string) => {
    if (users.some(u => u.userId === userId)) {
      alert('User ID already exists');
      return;
    }
    const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newUser: UserData = { 
      userId, 
      gameName, 
      password: pass, 
      avatarUrl: avatarUrl || '',
      balance: 0, 
      winnings: 0, 
      role: 'user',
      referralCode,
      xp: 0,
      level: 1,
      totalMatches: 0,
      totalWins: 0,
      totalKills: 0,
      referralCount: 0
    };

    let updatedUsers = [...users, newUser];
    if (refCode) {
      const referrer = users.find(u => u.referralCode === refCode);
      if (referrer) {
        updatedUsers = updatedUsers.map(u => 
          u.userId === referrer.userId ? { ...u, balance: u.balance + appConfig.referralBonus, referralCount: (u.referralCount || 0) + 1 } : u
        );
        // Add notification for referrer
        const newNotif: Notification = {
          id: Date.now().toString(),
          userId: referrer.userId,
          title: 'Referral Bonus!',
          message: `You earned ৳${appConfig.referralBonus} for referring ${gameName}!`,
          type: 'success',
          timestamp: Date.now(),
          isRead: false
        };
        setNotifications(prev => [...prev, newNotif]);
        updateMissionProgress('refer', 1, referrer.userId);
      }
    }

    setUsers(updatedUsers);
    setCurrentUser(newUser);
    setView('home');
  };

  const logout = () => {
    setCurrentUser(null);
    setView('home');
  };

  // --- User Actions ---
  const handleJoinClick = (match: Match) => {
    if (!currentUser) {
      setView('login');
      return;
    }
    setSelectedMatch(match);
  };

  const confirmJoin = () => {
    if (!currentUser || !selectedMatch) return;
    
    // Allow admins to join for testing, but still check balance
    // if (currentUser.role === 'admin') { ... }

    if (selectedMatch.joinedPlayers.some(p => p.userId === currentUser.userId)) {
      alert('Already joined this match');
      setSelectedMatch(null);
      return;
    }

    if (selectedMatch.joinedPlayers.length >= selectedMatch.totalSlots) {
      alert('Match is full!');
      setSelectedMatch(null);
      return;
    }

    if (currentUser.balance < selectedMatch.entryFee) {
      alert('Insufficient balance. Please add money to your wallet.');
      setView('wallet');
      setSelectedMatch(null);
      return;
    }

    // Update match
    const updatedMatches = matches.map(m => 
      m.id === selectedMatch.id ? { ...m, joinedPlayers: [...m.joinedPlayers, { userId: currentUser.userId, joinedAt: Date.now() }] } : m
    );
    setMatches(updatedMatches);

    // Update user balance and XP and stats
    const xpGain = 50;
    const oldLevel = currentUser.level;
    const newXp = (currentUser.xp || 0) + xpGain;
    const newLevel = Math.floor(newXp / 100) + 1;

    const updatedUsers = users.map(u => {
      if (u.userId === currentUser.userId) {
        return { 
          ...u, 
          balance: u.balance - selectedMatch.entryFee, 
          xp: newXp, 
          level: newLevel,
          totalMatches: (u.totalMatches || 0) + 1
        };
      }
      return u;
    });
    setUsers(updatedUsers);
    
    // Update current session user
    const updatedSessionUser = { 
      ...currentUser, 
      balance: currentUser.balance - selectedMatch.entryFee,
      xp: newXp,
      level: newLevel,
      totalMatches: (currentUser.totalMatches || 0) + 1
    };
    setCurrentUser(updatedSessionUser);
    localStorage.setItem('ff_session', JSON.stringify(updatedSessionUser));

    alert('Successfully joined the match!');
    setSelectedMatch(null);

    if (newLevel > oldLevel) {
      checkLevelUp(oldLevel, newLevel, currentUser.userId);
    }

    updateMissionProgress('matches', 1);
  };

  const submitPayment = (amount: number, sender: string, trxId: string, method: 'bKash' | 'Nagad') => {
    if (!currentUser) return;
    const newRequest: PaymentRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.userId,
      amount,
      senderNumber: sender,
      trxId,
      method,
      status: 'pending',
      timestamp: Date.now()
    };
    setPayments([newRequest, ...payments]);
    alert('Payment request submitted. Waiting for admin approval.');
    setView('profile');
  };

  const handleTopupRequest = (pkg: TopupPackage, gameId: string, saveId: boolean, promoCode?: string) => {
    if (!currentUser) return;
    
    let finalPrice = pkg.price;
    let bonusDiamonds = 0;

    if (promoCode) {
      const promo = promoCodes.find(p => p.code.toUpperCase() === promoCode.toUpperCase());
      if (promo && !promo.usedBy.includes(currentUser.userId)) {
        if (promo.discount) {
          finalPrice = Math.floor(pkg.price * (1 - promo.discount / 100));
        }
        if (promo.bonusDiamonds) {
          bonusDiamonds += promo.bonusDiamonds;
        }
        // Mark promo as used
        const updatedPromoCodes = promoCodes.map(p => 
          p.id === promo.id ? { ...p, usedBy: [...p.usedBy, currentUser.userId] } : p
        );
        setPromoCodes(updatedPromoCodes);
        localStorage.setItem('ff_promo_codes', JSON.stringify(updatedPromoCodes));
      }
    }

    // First topup bonus (10%)
    if (!currentUser.hasToppedUp) {
      bonusDiamonds += Math.floor(pkg.diamonds * 0.1);
    }

    if (currentUser.balance < finalPrice) {
      alert('Insufficient balance. Please add money to your wallet.');
      return;
    }

    const newRequest: TopupRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.userId,
      gameId,
      packageId: pkg.id,
      diamonds: pkg.diamonds + bonusDiamonds,
      price: finalPrice,
      status: 'pending',
      timestamp: Date.now()
    };

    // Deduct balance immediately and update user stats
    const updatedUser: UserData = {
      ...currentUser,
      balance: currentUser.balance - finalPrice,
      lastGameId: saveId ? gameId : currentUser.lastGameId,
      hasToppedUp: true
    };

    setCurrentUser(updatedUser);
    const updatedUsers = users.map(u => u.userId === updatedUser.userId ? updatedUser : u);
    setUsers(updatedUsers);
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    localStorage.setItem('ff_users', JSON.stringify(updatedUsers));

    setTopupRequests([newRequest, ...topupRequests]);
    localStorage.setItem('ff_topup_requests', JSON.stringify([newRequest, ...topupRequests]));

    // Log transaction
    const newLog: TransactionLog = {
      id: Math.random().toString(36).substr(2, 9),
      userId: currentUser.userId,
      amount: finalPrice,
      type: 'topup',
      method: 'Wallet',
      status: 'approved',
      details: `Topup: ${pkg.diamonds + bonusDiamonds} Diamonds for ID: ${gameId}${promoCode ? ` (Promo: ${promoCode})` : ''}`,
      timestamp: Date.now()
    };
    setTransactionLogs([newLog, ...transactionLogs]);
    localStorage.setItem('ff_logs', JSON.stringify([newLog, ...transactionLogs]));

    alert('Topup request submitted! Diamonds will be added to your account shortly.');
    setView('profile');
  };

  const handleDailyCheckIn = () => {
    if (!currentUser) return;
    
    const now = Date.now();
    const lastCheckIn = currentUser.lastCheckIn || 0;
    
    const lastDate = new Date(lastCheckIn).toDateString();
    const currentDate = new Date(now).toDateString();
    
    if (lastDate === currentDate) {
      alert('You have already checked in today!');
      return;
    }
    
    const oldLevel = currentUser.level;
    const newXp = currentUser.xp + appConfig.dailyRewardXP;
    const newLevel = Math.floor(newXp / 100) + 1;

    const updatedUser = {
      ...currentUser,
      balance: currentUser.balance + appConfig.dailyRewardAmount,
      xp: newXp,
      level: newLevel,
      lastCheckIn: now
    };
    
    setCurrentUser(updatedUser);
    setUsers(users.map(u => u.userId === updatedUser.userId ? updatedUser : u));
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    updateMissionProgress('checkin', 1);
    
    const newNotif: Notification = {
      id: Date.now().toString(),
      userId: currentUser.userId,
      title: 'Daily Reward!',
      message: `You earned ৳${appConfig.dailyRewardAmount} and ${appConfig.dailyRewardXP} XP!`,
      type: 'success',
      timestamp: now,
      isRead: false
    };
    setNotifications(prev => [...prev, newNotif]);
    alert(`Daily check-in successful! You got ৳${appConfig.dailyRewardAmount} and ${appConfig.dailyRewardXP} XP.`);

    if (newLevel > oldLevel) {
      checkLevelUp(oldLevel, newLevel, currentUser.userId);
    }
  };

  const redeemPromoCode = (code: string) => {
    if (!currentUser) return;
    
    const promo = promoCodes.find(p => p.code.toUpperCase() === code.toUpperCase());
    if (!promo) {
      alert('Invalid promo code!');
      return;
    }
    
    if (promo.usedBy.includes(currentUser.userId)) {
      alert('You have already used this promo code!');
      return;
    }
    
    const updatedPromo = {
      ...promo,
      usedBy: [...promo.usedBy, currentUser.userId]
    };
    
    const updatedUser = {
      ...currentUser,
      balance: currentUser.balance + promo.reward
    };
    
    setPromoCodes(promoCodes.map(p => p.id === promo.id ? updatedPromo : p));
    setCurrentUser(updatedUser);
    setUsers(users.map(u => u.userId === updatedUser.userId ? updatedUser : u));
    localStorage.setItem('ff_session', JSON.stringify(updatedUser));
    
    const newNotif: Notification = {
      id: Date.now().toString(),
      userId: currentUser.userId,
      title: 'Promo Code Redeemed!',
      message: `You earned ৳${promo.reward} from promo code ${promo.code}!`,
      type: 'success',
      timestamp: Date.now(),
      isRead: false
    };
    setNotifications(prev => [...prev, newNotif]);
    alert(`Promo code redeemed! You got ৳${promo.reward}.`);
  };

  const postComment = (matchId: string, text: string) => {
    if (!currentUser) return;
    if (!appConfig.isDiscussionEnabled) {
      alert('Discussions are currently disabled by admin.');
      return;
    }
    
    const newComment: MatchComment = {
      id: Date.now().toString(),
      matchId,
      userId: currentUser.userId,
      gameName: currentUser.gameName,
      text,
      timestamp: Date.now()
    };
    
    setMatchComments(prev => [...prev, newComment]);
  };

  const deleteComment = (commentId: string) => {
    if (currentUser?.role !== 'admin') return;
    setMatchComments(prev => prev.filter(c => c.id !== commentId));
  };

  const addPromoCode = (code: string, reward: number) => {
    if (currentUser?.role !== 'admin') return;
    const newPromo: PromoCode = {
      id: Date.now().toString(),
      code: code.toUpperCase(),
      reward,
      usedBy: []
    };
    setPromoCodes(prev => [...prev, newPromo]);
  };

  const deletePromoCode = (id: string) => {
    if (currentUser?.role !== 'admin') return;
    setPromoCodes(prev => prev.filter(p => p.id !== id));
  };

  // --- Admin Actions ---
  const approvePayment = (paymentId: string) => {
    const payment = payments.find(p => p.id === paymentId);
    if (!payment || payment.status !== 'pending') return;

    // Update payment status
    setPayments(payments.map(p => p.id === paymentId ? { ...p, status: 'approved' } : p));

    // Update user balance
    setUsers(users.map(u => u.userId === payment.userId ? { ...u, balance: u.balance + payment.amount } : u));
    
    // If current user is the one being approved (unlikely in admin view but for consistency)
    if (currentUser?.userId === payment.userId) {
      setCurrentUser({ ...currentUser, balance: currentUser.balance + payment.amount });
    }
  };

  const rejectPayment = (paymentId: string) => {
    setPayments(payments.map(p => p.id === paymentId ? { ...p, status: 'rejected' } : p));
  };

  const addMatch = (newMatch: Omit<Match, 'id' | 'joinedPlayers'>) => {
    const match: Match = {
      ...newMatch,
      id: Math.random().toString(36).substr(2, 9),
      joinedPlayers: []
    };
    setMatches([...matches, match]);
  };

  const updateMatchRoomInfo = (matchId: string, roomId: string, roomPassword: string, isRoomPublished: boolean) => {
    const match = matches.find(m => m.id === matchId);
    if (!match) return;

    setMatches(matches.map(m => 
      m.id === matchId ? { ...m, roomId, roomPassword, isRoomPublished } : m
    ));

    if (isRoomPublished) {
      const newNotifs = match.joinedPlayers.map(p => ({
        id: Date.now().toString() + Math.random(),
        userId: p.userId,
        title: 'Room Details Published!',
        message: `Room ID/Password for match "${match.name}" is now available. Go to the match details to see it!`,
        type: 'info' as const,
        timestamp: Date.now(),
        isRead: false
      }));
      setNotifications(prev => [...prev, ...newNotifs]);
      alert('Room info published and notifications sent to players!');
    } else {
      alert('Room info saved but hidden from players.');
    }
  };

  const broadcastNotification = (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => {
    const newNotifs = users.filter(u => u.role !== 'admin').map(u => ({
      id: Date.now().toString() + Math.random(),
      userId: u.userId,
      title,
      message,
      type,
      timestamp: Date.now(),
      isRead: false
    }));
    setNotifications(prev => [...prev, ...newNotifs]);
    alert(`Notification broadcasted to ${newNotifs.length} users.`);
  };

  const deleteMatch = (id: string) => {
    setMatches(matches.filter(m => m.id !== id));
  };

  const removePlayerFromMatch = (matchId: string, userId: string) => {
    setMatches(matches.map(m => 
      m.id === matchId ? { ...m, joinedPlayers: m.joinedPlayers.filter(p => p.userId !== userId) } : m
    ));
    alert(`Player ${userId} removed from match.`);
  };

  const addBalanceToUser = (userId: string, amount: number) => {
    setUsers(users.map(u => u.userId === userId ? { ...u, balance: u.balance + amount } : u));
    if (currentUser?.userId === userId) {
      setCurrentUser({ ...currentUser, balance: currentUser.balance + amount });
    }
    alert(`Added ৳${amount} to user ${userId}`);
  };

  const updateUser = (updatedUser: UserData) => {
    setUsers(users.map(u => u.userId === updatedUser.userId ? updatedUser : u));
    if (currentUser?.userId === updatedUser.userId) {
      setCurrentUser(updatedUser);
    }
    setEditingUser(null);
    alert('User profile updated!');
  };

  const resetAllData = () => {
    if (window.confirm('Are you sure you want to reset all data? This will clear all users, matches, and payments.')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  // --- UI Components ---
  const Navbar = () => (
    <nav className="fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-lg border-t border-white/10 px-4 py-3 z-50 md:top-0 md:bottom-auto md:border-t-0 md:border-b">
      <div className="max-w-2xl mx-auto flex items-center justify-between gap-4 md:gap-8 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => setView('home')}>
          <img 
            src="https://i.ibb.co/v4m0YvL/RK-ESPORTS.png" 
            alt="RK Logo" 
            className="w-8 h-8 object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://img.freepik.com/free-vector/esports-logo-design-template_23-2148604514.jpg';
            }}
          />
          <span className="font-bold text-lg tracking-tighter hidden sm:inline">RK TOURNAMENT</span>
        </div>
        <div className="flex items-center gap-6 md:gap-8 shrink-0 pb-1">
          <button onClick={() => setView('home')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'home' ? 'text-orange-500' : 'text-gray-400'}`}>
            <LayoutDashboard size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Matches</span>
          </button>
          <button onClick={() => setView('leaderboard')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'leaderboard' ? 'text-orange-500' : 'text-gray-400'}`}>
            <Trophy size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Leaderboard</span>
          </button>
          <button onClick={() => setView('wallet')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'wallet' ? 'text-orange-500' : 'text-gray-400'}`}>
            <Wallet size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Wallet</span>
          </button>
          <button onClick={() => setView('support')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'support' || view === 'report' ? 'text-orange-500' : 'text-gray-400'}`}>
            <MessageSquare size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Support</span>
          </button>
          <button onClick={() => setView('notifications')} className={`relative flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'notifications' ? 'text-orange-500' : 'text-gray-400'}`}>
            <Bell size={20} />
            {notifications.filter(n => !n.isRead && (n.userId === 'all' || n.userId === currentUser?.userId)).length > 0 && (
              <span className="absolute -top-1 right-1 w-2 h-2 bg-red-500 rounded-full border border-black"></span>
            )}
            <span className="text-[10px] uppercase font-black tracking-widest">Alerts</span>
          </button>
          <button onClick={() => setView('shop')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'shop' ? 'text-orange-500' : 'text-gray-400'}`}>
            <ShoppingBag size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Store</span>
          </button>
          <button onClick={() => setView('topup')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'topup' ? 'text-orange-500' : 'text-gray-400'}`}>
            <Smartphone size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Topup</span>
          </button>
          <button onClick={() => setView('profile')} className={`flex flex-col items-center gap-1 shrink-0 transition-colors ${view === 'profile' ? 'text-orange-500' : 'text-gray-400'}`}>
            <User size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Profile</span>
          </button>
          <button onClick={handleShare} className="flex flex-col items-center gap-1 shrink-0 text-gray-400 hover:text-orange-500 transition-colors">
            <Share2 size={20} />
            <span className="text-[10px] uppercase font-black tracking-widest">Share</span>
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-orange-500 selection:text-black">
      <AnimatePresence>
        {isLoading && (
          <motion.div 
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#050505] flex flex-col items-center justify-center gap-6"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative"
            >
              <div className="w-24 h-24 bg-orange-500 rounded-[2rem] flex items-center justify-center shadow-[0_0_50px_rgba(249,115,22,0.3)] rotate-12">
                <img 
                  src="https://i.ibb.co/v4m0YvL/RK-ESPORTS.png" 
                  alt="RK Logo" 
                  className="w-16 h-16 object-contain -rotate-12"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://img.freepik.com/free-vector/esports-logo-design-template_23-2148604514.jpg';
                  }}
                />
              </div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute -inset-4 border-2 border-dashed border-orange-500/30 rounded-full"
              />
            </motion.div>
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-black tracking-tighter uppercase italic">RK Tournament</h1>
              <div className="flex items-center justify-center gap-1">
                <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Background Effect */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-500/10 blur-[120px] rounded-full" />
      </div>

      <Navbar />

      <AnimatePresence>
        {isInstallable && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-4 left-4 right-4 z-[110] bg-orange-500 text-black p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 border border-white/20"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black/20 rounded-xl flex items-center justify-center">
                <Smartphone size={20} />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-tighter leading-none">Install RK App</p>
                <p className="text-[10px] font-medium opacity-80">Get the best experience on mobile</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={handleInstallClick}
                className="px-4 py-2 bg-black text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-black/80 transition-all"
              >
                Install
              </button>
              <button 
                onClick={() => setIsInstallable(false)}
                className="p-2 hover:bg-black/10 rounded-lg transition-all"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Maintenance Mode Overlay */}
      {appConfig.isMaintenanceMode && currentUser?.role !== 'admin' && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[200] bg-[#050505] flex flex-col items-center justify-center p-8 text-center"
        >
          <div className="w-24 h-24 bg-orange-500/10 rounded-full flex items-center justify-center mb-6">
            <Settings size={48} className="text-orange-500 animate-spin-slow" />
          </div>
          <h2 className="text-3xl font-black uppercase italic tracking-tighter mb-4">Under Maintenance</h2>
          <p className="text-gray-400 font-medium max-w-md leading-relaxed">
            {appConfig.maintenanceMessage}
          </p>
          <div className="mt-12 flex flex-col items-center gap-4">
            <div className="flex gap-2">
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce [animation-delay:0.2s]" />
              <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]" />
            </div>
            <p className="text-[10px] uppercase font-black tracking-[0.3em] text-gray-600">RK Tournament Team</p>
          </div>
        </motion.div>
      )}

      {/* Banned User Overlay */}
      {currentUser?.isBanned && <BannedOverlay reason={currentUser.banReason} />}

      <main className="relative z-10 pt-8 pb-24 px-4 max-w-2xl mx-auto md:pt-24">
        {/* Pull to Refresh Indicator */}
        <div className="absolute top-0 left-0 right-0 flex justify-center py-4 opacity-20 pointer-events-none">
          <RefreshCw size={24} className="animate-spin text-orange-500" />
        </div>
        
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Banner Slider */}
              {banners.length > 0 && (
                <div className="relative w-full h-48 rounded-3xl overflow-hidden border border-white/10 shadow-2xl group">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentBannerIndex}
                      initial={{ opacity: 0, x: 100 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                      transition={{ duration: 0.5 }}
                      className="absolute inset-0"
                    >
                      <img 
                        src={banners[currentBannerIndex].imageUrl} 
                        alt={banners[currentBannerIndex].title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6">
                        {banners[currentBannerIndex].title && (
                          <h2 className="text-xl font-black tracking-tighter uppercase italic text-white drop-shadow-lg">
                            {banners[currentBannerIndex].title}
                          </h2>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                  
                  {/* Dots */}
                  <div className="absolute bottom-4 right-6 flex gap-2 z-20">
                    {banners.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentBannerIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${idx === currentBannerIndex ? 'bg-orange-500 w-6' : 'bg-white/30'}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Daily Spin Card */}
              {currentUser && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-3xl p-6 relative overflow-hidden shadow-2xl shadow-orange-500/20 group cursor-pointer"
                  onClick={() => setView('spin')}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-3xl rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
                  <div className="relative flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="text-2xl font-black uppercase italic text-black leading-none">Daily Spin</h3>
                      <p className="text-black/70 text-xs font-bold uppercase tracking-widest">Win Balance & XP Every Day!</p>
                    </div>
                    <div className="w-14 h-14 bg-black/10 rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                      <RefreshCw size={28} className="text-black" />
                    </div>
                  </div>
                  {currentUser.lastSpinDate === new Date().toISOString().split('T')[0] && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                      <div className="bg-white/10 border border-white/20 px-4 py-2 rounded-full backdrop-blur-md">
                        <p className="text-[10px] font-black uppercase tracking-widest text-white">Come back tomorrow!</p>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Daily Missions */}
              {currentUser && (
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black uppercase tracking-widest text-teal-500 flex items-center gap-2">
                      <Zap size={16} /> Daily Missions
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {missions.map(mission => {
                      const progress = (currentUser.missionProgress || {})[mission.id] || 0;
                      const isCompleted = progress >= mission.requirement;
                      const isClaimed = currentUser.claimedMissions?.includes(mission.id);
                      
                      return (
                        <div key={mission.id} className="bg-black/40 border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="text-xs font-black uppercase tracking-tight">{mission.title}</h4>
                              <span className="text-[9px] font-black text-gray-500 uppercase">{progress}/{mission.requirement}</span>
                            </div>
                            <p className="text-[10px] text-gray-400">{mission.description}</p>
                            <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
                              <div 
                                className="h-full bg-teal-500 transition-all duration-500" 
                                style={{ width: `${Math.min(100, (progress / mission.requirement) * 100)}%` }}
                              />
                            </div>
                          </div>
                          <button 
                            disabled={!isCompleted || isClaimed}
                            onClick={() => claimMissionReward(mission.id)}
                            className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                              isClaimed 
                              ? 'bg-white/5 text-gray-600 cursor-not-allowed' 
                              : isCompleted 
                                ? 'bg-teal-500 text-black hover:bg-teal-400 shadow-lg shadow-teal-500/20' 
                                : 'bg-white/5 text-gray-500 cursor-not-allowed'
                            }`}
                          >
                            {isClaimed ? 'Claimed' : isCompleted ? 'Claim' : 'In Progress'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <header className="space-y-2 flex justify-between items-end">
                <div className="flex items-end gap-3">
                  <div className="space-y-1">
                    <h1 className="text-4xl font-black tracking-tighter uppercase italic">Rk Tournament</h1>
                    <p className="text-gray-400 text-sm font-medium">Join the battle and win big prizes.</p>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share App"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
                {currentUser && currentUser.role !== 'admin' && (
                  <div className="flex flex-col items-end gap-3">
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setView('leaderboard')}
                        className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                        title="Leaderboard"
                      >
                        <Trophy size={18} />
                      </button>
                      <button 
                        onClick={() => setView('profile')}
                        className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-teal-500"
                        title="Daily Check-in"
                      >
                        <Calendar size={18} />
                      </button>
                      <button 
                        onClick={handleShare}
                        className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                        title="Share App"
                      >
                        <Share2 size={18} />
                      </button>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
                        <Star className="text-orange-500 w-4 h-4 fill-orange-500" />
                        <span className="text-xs font-black tracking-widest uppercase">Level {currentUser.level}</span>
                      </div>
                      <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-orange-500 transition-all duration-500" 
                          style={{ width: `${(currentUser.xp % 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </header>

              <div className="grid gap-4">
                {appConfig.featureMaintenance.matches ? (
                  <MaintenanceOverlay />
                ) : (
                  matches.map(match => (
                    <div 
                      key={match.id}
                      className="group bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all duration-300 relative overflow-hidden"
                    >
                    <div className="absolute top-3 right-3 z-20">
                      <div className="bg-orange-500 text-black text-[10px] font-black px-2 py-1 rounded uppercase tracking-widest shadow-lg">
                        {match.totalSlots - match.joinedPlayers.length} Slots Left
                      </div>
                    </div>

                    {match.imageUrl && (
                      <div className="h-44 w-full overflow-hidden relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] to-transparent z-10 opacity-60" />
                        <img 
                          src={match.imageUrl} 
                          alt={match.name} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    
                    <div className="p-5 space-y-5">
                      <div className="flex justify-between items-center">
                        <div className="space-y-1">
                          <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white leading-none">{match.name}</h3>
                          <div className="flex gap-4">
                            <div className="flex items-center gap-1.5 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                              <MapPin size={12} className="text-teal-500" />
                              {match.map}
                            </div>
                            <div className="flex items-center gap-1.5 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                              <Clock size={12} className="text-teal-500" />
                              {match.time}
                            </div>
                          </div>
                        </div>
                        <Countdown targetTime={match.startTime} />
                      </div>

                      <div className="grid grid-cols-3 gap-2 bg-black/40 rounded-xl p-3 border border-white/5">
                        <div className="text-center">
                          <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Entry</div>
                          <div className="text-orange-500 font-bold">৳{match.entryFee}</div>
                        </div>
                        <div className="text-center border-x border-white/10">
                          <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Prize</div>
                          <div className="text-teal-500 font-bold">৳{match.totalPrize}</div>
                        </div>
                        <div className="text-center">
                          <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Per Kill</div>
                          <div className="text-white font-bold">৳{match.perKill}</div>
                        </div>
                      </div>

                      {/* Room Info for Joined Players */}
                      {match.joinedPlayers.some(p => p.userId === (currentUser?.userId || '')) && match.isRoomPublished && (
                        <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-4 space-y-2">
                          <div className="text-[10px] text-teal-500 font-black uppercase tracking-widest text-center">Room Information (Live)</div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-400 font-bold uppercase">Room ID:</span>
                            <span className="text-sm font-mono font-black text-white">{match.roomId || 'TBA'}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-gray-400 font-bold uppercase">Password:</span>
                            <span className="text-sm font-mono font-black text-white">{match.roomPassword || 'TBA'}</span>
                          </div>
                        </div>
                      )}

                      {match.joinedPlayers.some(p => p.userId === (currentUser?.userId || '')) && !match.isRoomPublished && (
                        <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                          <div className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Room Info Coming Soon</div>
                          <p className="text-[9px] text-gray-400 mt-1 italic">Check back 10-15 minutes before match time.</p>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleJoinClick(match)}
                          disabled={match.joinedPlayers.some(p => p.userId === (currentUser?.userId || ''))}
                          className={`flex-1 py-3 rounded-xl font-black uppercase tracking-widest transition-all ${
                            match.joinedPlayers.some(p => p.userId === (currentUser?.userId || ''))
                              ? 'bg-white/10 text-gray-500 cursor-not-allowed'
                              : 'bg-orange-500 text-black hover:bg-orange-400 active:scale-95 shadow-lg shadow-orange-500/20'
                          }`}
                        >
                          {match.joinedPlayers.some(p => p.userId === (currentUser?.userId || '')) ? 'Already Joined' : 'Join Match'}
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleShare();
                          }}
                          className="px-4 py-3 bg-white/5 border border-white/10 text-orange-500 rounded-xl hover:bg-white/10 transition-all"
                          title="Share Match"
                        >
                          <Share2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
              </div>

              {/* Join Confirmation Modal */}
              <AnimatePresence>
                {selectedMatch && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-sm space-y-6 shadow-2xl"
                    >
                      <div className="text-center space-y-2">
                        <div className="w-16 h-16 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Trophy className="text-orange-500" size={32} />
                        </div>
                        <h3 className="text-xl font-black uppercase italic tracking-tight">{selectedMatch.name}</h3>
                        <p className="text-gray-400 text-sm">Are you sure you want to join this match?</p>
                      </div>

                      <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                        <button 
                          onClick={() => setMatchModalTab('details')}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${matchModalTab === 'details' ? 'bg-orange-500 text-black' : 'text-gray-500'}`}
                        >
                          Details
                        </button>
                        <button 
                          onClick={() => setMatchModalTab('discussion')}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${matchModalTab === 'discussion' ? 'bg-teal-500 text-black' : 'text-gray-500'}`}
                        >
                          Discussion
                        </button>
                      </div>

                      {matchModalTab === 'details' ? (
                        <>
                          <div className="bg-white/5 rounded-2xl p-4 space-y-3 border border-white/5">
                            <div className="space-y-2">
                              <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Match Rules</div>
                              <div className="text-[10px] text-gray-400 whitespace-pre-line leading-relaxed bg-black/40 p-3 rounded-xl border border-white/5">
                                {appConfig.matchRules}
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Entry Fee</span>
                              <span className="font-bold text-orange-500">৳{selectedMatch.entryFee}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Your Balance</span>
                              <span className={`font-bold ${currentUser && currentUser.balance >= selectedMatch.entryFee ? 'text-teal-500' : 'text-red-500'}`}>
                                ৳{currentUser?.balance || 0}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-col gap-3">
                            {currentUser && currentUser.balance >= selectedMatch.entryFee ? (
                              <button 
                                onClick={confirmJoin}
                                className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 active:scale-95 transition-all"
                              >
                                Confirm & Join
                              </button>
                            ) : (
                              <div className="space-y-3">
                                <p className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center">Insufficient Balance</p>
                                <button 
                                  onClick={() => {
                                    setView('wallet');
                                    setSelectedMatch(null);
                                  }}
                                  className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 active:scale-95 transition-all"
                                >
                                  Add Money to Join
                                </button>
                              </div>
                            )}
                            <div className="flex gap-2">
                              <button 
                                onClick={() => setSelectedMatch(null)}
                                className="flex-1 py-4 bg-white/5 text-gray-400 font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all"
                              >
                                Cancel
                              </button>
                              <button 
                                onClick={handleShare}
                                className="px-6 py-4 bg-white/5 border border-white/10 text-orange-500 font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                              >
                                <Share2 size={20} /> Share
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-4">
                          <div className="max-h-[300px] overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-white/10">
                            {matchComments.filter(c => c.matchId === selectedMatch.id).length === 0 ? (
                              <p className="text-center py-8 text-gray-500 text-[10px] uppercase font-black tracking-widest italic">No comments yet.</p>
                            ) : (
                              matchComments.filter(c => c.matchId === selectedMatch.id).map(comment => (
                                <div key={comment.id} className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[10px] font-black text-orange-500 uppercase italic">{comment.gameName}</span>
                                    <span className="text-[8px] text-gray-500">{new Date(comment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  </div>
                                  <p className="text-xs text-gray-300">{comment.text}</p>
                                  {currentUser?.role === 'admin' && (
                                    <button onClick={() => deleteComment(comment.id)} className="text-[8px] text-red-500 uppercase font-black hover:underline">Delete</button>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                          
                          {appConfig.isDiscussionEnabled ? (
                            <form onSubmit={(e) => {
                              e.preventDefault();
                              const formData = new FormData(e.currentTarget);
                              postComment(selectedMatch.id, formData.get('comment') as string);
                              e.currentTarget.reset();
                            }} className="flex gap-2">
                              <input 
                                name="comment" 
                                placeholder="Type a message..." 
                                required
                                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-teal-500 outline-none"
                              />
                              <button type="submit" className="p-3 bg-teal-500 text-black rounded-xl hover:bg-teal-400">
                                <Send size={18} />
                              </button>
                            </form>
                          ) : (
                            <p className="text-center text-[10px] text-gray-500 uppercase font-black tracking-widest italic">Discussion is disabled.</p>
                          )}
                          
                          <div className="flex gap-3">
                            <button 
                              onClick={() => setSelectedMatch(null)}
                              className="flex-1 py-4 bg-white/5 text-gray-400 font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all"
                            >
                              Close
                            </button>
                            <button 
                              onClick={handleShare}
                              className="px-6 py-4 bg-teal-500/10 border border-teal-500/20 text-teal-500 rounded-xl hover:bg-teal-500/20 transition-all"
                            >
                              <Share2 size={20} />
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {view === 'achievements' && (
            <motion.div 
              key="achievements"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-end">
                <div className="flex items-end gap-3">
                  <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tighter uppercase italic">Achievements</h1>
                    <p className="text-gray-400 text-sm font-medium">Your tournament milestones.</p>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share Achievements"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
                <div className="flex items-end gap-3">
                  <div className="text-right">
                    <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Unlocked</div>
                    <div className="text-3xl font-black text-orange-500 tracking-tighter italic">{currentUser?.achievements?.length || 0} / {ACHIEVEMENTS.length}</div>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share Achievements"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </header>

              <div className="grid grid-cols-1 gap-4">
                {ACHIEVEMENTS.map(achievement => {
                  const isUnlocked = currentUser?.achievements?.includes(achievement.id);
                  const Icon = achievement.icon === 'Zap' ? Zap : 
                               achievement.icon === 'Trophy' ? Trophy : 
                               achievement.icon === 'Medal' ? Medal : 
                               achievement.icon === 'Wallet' ? Wallet : Award;

                  return (
                    <div 
                      key={achievement.id}
                      className={`relative overflow-hidden bg-white/5 border rounded-3xl p-6 transition-all duration-500 ${isUnlocked ? 'border-orange-500/50' : 'border-white/10 opacity-50 grayscale'}`}
                    >
                      {isUnlocked && (
                        <div className="absolute top-0 right-0 p-4">
                          <div className="bg-orange-500 text-black text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest">Unlocked</div>
                        </div>
                      )}
                      
                      <div className="flex gap-5 items-center">
                        <div className={`p-4 rounded-2xl ${isUnlocked ? 'bg-orange-500/20 text-orange-500' : 'bg-white/5 text-gray-600'}`}>
                          <Icon size={32} />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-xl font-black uppercase italic tracking-tight">{achievement.title}</h3>
                          <p className="text-xs text-gray-400 font-medium leading-relaxed">{achievement.description}</p>
                          <div className="pt-2">
                            <span className="text-[9px] font-black uppercase tracking-widest text-gray-500 bg-white/5 px-2 py-1 rounded-full border border-white/5">
                              Requirement: {achievement.requirement}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {view === 'wallet' && (
            <motion.div 
              key="wallet"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {appConfig.featureMaintenance.wallet ? (
                <MaintenanceOverlay />
              ) : (
                <>
                  <header className="flex justify-between items-end">
                <div className="flex items-end gap-3">
                  <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tighter uppercase italic">My Wallet</h1>
                    <p className="text-gray-400 text-sm font-medium">Manage your funds.</p>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share Wallet"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
                <div className="text-right flex items-end gap-4">
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Balance</div>
                    <div className="text-2xl font-black text-teal-500 tracking-tighter italic">৳{currentUser?.balance || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Winnings</div>
                    <div className="text-2xl font-black text-orange-500 tracking-tighter italic">৳{currentUser?.winnings || 0}</div>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share Wallet"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                      <CreditCard className="text-orange-500" />
                      Add Money
                    </h3>
                    
                    <div className="grid grid-cols-1 gap-3">
                      <div className="bg-black/40 p-4 rounded-2xl border border-white/5 flex justify-between items-center">
                        <div>
                          <div className="text-xs font-black text-gray-500 uppercase tracking-widest mb-1">bKash Personal</div>
                          <div className="text-lg font-mono font-bold text-orange-500">{appConfig.bkash}</div>
                        </div>
                        <button onClick={() => {
                          navigator.clipboard.writeText(appConfig.bkash);
                          alert('Number copied!');
                        }} className="p-2 bg-white/5 rounded-lg hover:bg-white/10">
                          <Smartphone size={18} />
                        </button>
                      </div>
                      <div className="bg-black/40 p-4 rounded-2xl border border-white/5 flex justify-between items-center">
                        <div>
                          <div className="text-xs font-black text-gray-500 uppercase tracking-widest mb-1">Nagad Personal</div>
                          <div className="text-lg font-mono font-bold text-teal-500">{appConfig.nagad}</div>
                        </div>
                        <button onClick={() => {
                          navigator.clipboard.writeText(appConfig.nagad);
                          alert('Number copied!');
                        }} className="p-2 bg-white/5 rounded-lg hover:bg-white/10">
                          <Smartphone size={18} />
                        </button>
                      </div>
                    </div>

                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.target as any;
                        submitPayment(
                          Number(form.amount.value),
                          form.sender.value,
                          form.trxId.value,
                          form.method.value
                        );
                        form.reset();
                      }}
                      className="space-y-4 pt-4"
                    >
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Payment Method</label>
                        <select name="method" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none appearance-none">
                          <option value="bKash">bKash</option>
                          <option value="Nagad">Nagad</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Amount (৳)</label>
                        <input name="amount" type="number" required placeholder="Min ৳10" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Sender Number</label>
                        <input name="sender" type="text" required placeholder="01XXX-XXXXXX" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Transaction ID (TrxID)</label>
                        <input name="trxId" type="text" required placeholder="8X7Y6Z..." className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                      <button type="submit" className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 active:scale-95 transition-all">
                        Submit Request
                      </button>
                    </form>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  {appConfig.featureMaintenance.withdraw ? (
                    <MaintenanceOverlay />
                  ) : (
                    <div className="space-y-4">
                      <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                        <ArrowUpRight className="text-orange-500" />
                        Withdraw Winnings
                      </h3>
                      <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Withdraw your earned prize money to your personal wallet.</p>
                      
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.target as any;
                          handleWithdrawRequest(
                            Number(form.amount.value),
                            form.number.value,
                            form.method.value
                          );
                          form.reset();
                        }}
                        className="space-y-4"
                      >
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Withdraw Method</label>
                          <select name="method" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none appearance-none">
                            <option value="bKash">bKash</option>
                            <option value="Nagad">Nagad</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Amount (৳)</label>
                          <input name="amount" type="number" required placeholder="Min ৳100" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Your Number</label>
                          <input name="number" type="text" required placeholder="01XXX-XXXXXX" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                        </div>
                        <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 active:scale-95 transition-all">
                          Request Withdraw
                        </button>
                      </form>

                      <div className="pt-6 space-y-4">
                        <h4 className="text-xs font-black uppercase tracking-widest text-gray-500 flex items-center gap-2">
                          <History size={14} /> Withdraw History
                        </h4>
                        <div className="space-y-2">
                          {withdrawRequests.filter(w => w.userId === currentUser?.userId).length === 0 ? (
                            <p className="text-center py-4 text-gray-600 text-[10px] uppercase font-bold italic">No withdraw history.</p>
                          ) : (
                            withdrawRequests.filter(w => w.userId === currentUser?.userId).map(w => (
                              <div key={w.id} className="bg-black/40 border border-white/5 rounded-xl p-3 flex justify-between items-center">
                                <div>
                                  <div className="text-xs font-bold uppercase italic">৳{w.amount} via {w.method}</div>
                                  <div className="text-[9px] text-gray-500 font-mono">{w.number}</div>
                                </div>
                                <div className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded ${
                                  w.status === 'approved' ? 'bg-teal-500/20 text-teal-500' :
                                  w.status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                                  'bg-orange-500/20 text-orange-500'
                                }`}>
                                  {w.status}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}

          {view === 'shop' && (
            <motion.div 
              key="shop"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Shop 
                items={shopItems} 
                onBuy={buyItem} 
                userBalance={currentUser?.balance || 0} 
                userInventory={currentUser?.inventory || []} 
                isMaintenance={appConfig.featureMaintenance.shop}
              />
            </motion.div>
          )}

          {view === 'topup' && (
            <motion.div 
              key="topup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Topup 
                packages={topupPackages} 
                onTopup={handleTopupRequest} 
                userBalance={currentUser?.balance || 0} 
                history={topupRequests.filter(r => r.userId === currentUser?.userId)}
                currentUser={currentUser}
                promoCodes={promoCodes}
                isMaintenance={appConfig.featureMaintenance.topup}
              />
            </motion.div>
          )}

          {view === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              {!currentUser ? (
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center space-y-6">
                  <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto">
                    <User size={40} className="text-orange-500" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black uppercase italic">Join the Arena</h2>
                    <p className="text-gray-400 text-sm">Login to track your progress and join matches.</p>
                  </div>
                  {isInstallable && (
                    <button 
                      onClick={handleInstallClick}
                      className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-teal-500/20"
                    >
                      <Smartphone size={20} /> Install App
                    </button>
                  )}
                  <div className="flex flex-col gap-3">
                    <button onClick={() => setView('login')} className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl">Login</button>
                    <button onClick={() => setView('signup')} className="w-full py-4 bg-white/10 text-white font-black uppercase tracking-widest rounded-xl">Sign Up</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <header className="bg-white/5 border border-white/10 rounded-3xl p-6 flex items-center gap-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 blur-3xl rounded-full -mr-16 -mt-16" />
                    <div className="relative group">
                      <div className="w-20 h-20 bg-teal-500/20 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-teal-500/30">
                        {currentUser.avatarUrl ? (
                          <img src={currentUser.avatarUrl} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User size={40} className="text-teal-500" />
                        )}
                      </div>
                      <label 
                        className="absolute -bottom-2 -right-2 p-2 bg-orange-500 text-black rounded-lg shadow-xl transition-opacity cursor-pointer z-20"
                        title="Change Avatar"
                      >
                        <ImageIcon size={14} />
                        <input 
                          type="file" 
                          className="hidden" 
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                handleAvatarSelect(reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-black uppercase italic tracking-tight leading-none" style={{ color: currentUser.equippedNameColor || 'inherit' }}>{currentUser.gameName}</h2>
                      <button 
                        onClick={handleShare}
                        className="p-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-all text-orange-500"
                        title="Share Profile"
                      >
                        <Share2 size={14} />
                      </button>
                    </div>
                      <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest mt-1">Player ID: {currentUser.userId}</p>
                      <div className="flex gap-2 mt-3">
                        {currentUser.role === 'admin' && (
                          <button onClick={() => setView('admin')} className="px-3 py-1 bg-teal-500 text-black text-[9px] font-black uppercase tracking-widest rounded-full">Admin Panel</button>
                        )}
                        <button onClick={() => setView('achievements')} className="px-3 py-1 bg-white/10 text-white text-[9px] font-black uppercase tracking-widest rounded-full">Achievements</button>
                        <button onClick={handleShare} className="px-3 py-1 bg-orange-500 text-black text-[9px] font-black uppercase tracking-widest rounded-full flex items-center gap-1">
                          <Share2 size={10} /> Share
                        </button>
                      </div>
                    </div>
                    <button onClick={logout} className="p-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-colors">
                      <LogOut size={20} />
                    </button>
                  </header>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                      <div className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">Balance</div>
                      <div className="text-xl font-black text-orange-500 italic">৳{currentUser.balance}</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                      <div className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">Winnings</div>
                      <div className="text-xl font-black text-teal-500 italic">৳{currentUser.winnings}</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                      <div className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">Matches</div>
                      <div className="text-xl font-black text-white italic">
                        {currentUser.totalMatches || 0}
                      </div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
                      <div className="text-[9px] text-gray-500 uppercase font-black tracking-widest mb-1">Wins / Kills</div>
                      <div className="text-xl font-black text-white italic">
                        {currentUser.totalWins || 0} / {currentUser.totalKills || 0}
                      </div>
                    </div>
                  </div>

                  {/* Daily Check-in */}
                  <div className="bg-teal-500/10 border border-teal-500/20 rounded-3xl p-6 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-black uppercase tracking-widest text-teal-500 flex items-center gap-2">
                        <Calendar size={16} /> Daily Check-in
                      </h3>
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Claim ৳{appConfig.dailyRewardAmount} & {appConfig.dailyRewardXP} XP every day!</p>
                    </div>
                    <button 
                      onClick={handleDailyCheckIn}
                      className="px-6 py-3 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 active:scale-95 transition-all shadow-lg shadow-teal-500/20"
                    >
                      Claim
                    </button>
                  </div>

                  {/* Promo Code */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-widest text-orange-500 flex items-center gap-2">
                      <Zap size={16} /> Redeem Promo Code
                    </h3>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      redeemPromoCode(formData.get('promo') as string);
                      e.currentTarget.reset();
                    }} className="flex gap-2">
                      <input 
                        name="promo" 
                        placeholder="ENTER CODE" 
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none uppercase font-black tracking-widest"
                      />
                      <button type="submit" className="px-6 py-3 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 active:scale-95 transition-all">
                        Apply
                      </button>
                    </form>
                  </div>

                  {/* Referral System */}
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-3xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="text-sm font-black uppercase tracking-widest text-orange-500 flex items-center gap-2">
                          <Share2 size={16} /> Referral Program
                        </h3>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Invite friends & earn ৳50 bonus!</p>
                      </div>
                      <div className="bg-orange-500 text-black px-3 py-1 rounded-lg font-black text-xs italic">
                        {currentUser.referralCode}
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(currentUser.referralCode);
                        alert('Referral code copied!');
                      }}
                      className="w-full py-3 bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                    >
                      Copy My Referral Code
                    </button>
                  </div>

                  {/* Support Center */}
                  {/* Level & XP Card */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center text-black shadow-lg shadow-orange-500/20 rotate-3">
                          <Star size={28} className="fill-black" />
                        </div>
                        <div>
                          <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-0.5">Current Level</div>
                          <div className="text-2xl font-black text-white italic tracking-tighter uppercase">Level {currentUser.level}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-0.5">Total XP</div>
                        <div className="text-xl font-black text-orange-500 italic tracking-tighter">{currentUser.xp} XP</div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-400">
                        <span>Progress to Level {currentUser.level + 1}</span>
                        <span>{currentUser.xp % 100}%</span>
                      </div>
                      <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden border border-white/5 p-0.5">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${currentUser.xp % 100}%` }}
                          className="h-full bg-gradient-to-r from-orange-600 to-orange-400 rounded-full shadow-[0_0_10px_rgba(249,115,22,0.5)]"
                        />
                      </div>
                      <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider text-center italic">Play more matches to level up and unlock rewards!</p>
                    </div>
                  </div>

                  {/* Inventory Section */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                      <ShoppingBag className="text-orange-500" />
                      My Inventory
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {!currentUser.inventory || currentUser.inventory.length === 0 ? (
                        <p className="col-span-2 text-center py-8 text-gray-500 text-sm italic border border-white/5 rounded-2xl">Your inventory is empty. Visit the Store!</p>
                      ) : (
                        currentUser.inventory.map((itemId, idx) => {
                          const item = shopItems.find(i => i.id === itemId);
                          if (!item) return null;
                          return (
                            <div key={`${itemId}-${idx}`} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                              <div className="flex justify-between items-start">
                                <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">{item.type.replace('_', ' ')}</div>
                                {item.type === 'frame' && (
                                  <button 
                                    onClick={() => equipFrame(currentUser.equippedFrame === item.id ? undefined : item.id)}
                                    className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded transition-all ${
                                      currentUser.equippedFrame === item.id ? 'bg-orange-500 text-black' : 'bg-white/10 text-white hover:bg-white/20'
                                    }`}
                                  >
                                    {currentUser.equippedFrame === item.id ? 'Equipped' : 'Equip'}
                                  </button>
                                )}
                                {item.type === 'name_color' && (
                                  <button 
                                    onClick={() => equipNameColor(currentUser.equippedNameColor === item.color ? undefined : item.color)}
                                    className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded transition-all ${
                                      currentUser.equippedNameColor === item.color ? 'bg-orange-500 text-black' : 'bg-white/10 text-white hover:bg-white/20'
                                    }`}
                                  >
                                    {currentUser.equippedNameColor === item.color ? 'Equipped' : 'Equip'}
                                  </button>
                                )}
                              </div>
                              <div className="text-xs font-black uppercase italic tracking-tight truncate">{item.name}</div>
                              <div className="h-16 bg-black/40 rounded-xl border border-white/5 flex items-center justify-center">
                                {item.type === 'frame' && (
                                  <div className="w-10 h-10 rounded-full border-2" style={{ borderColor: item.color }} />
                                )}
                                {item.type === 'badge' && (
                                  <Award size={24} style={{ color: item.color }} />
                                )}
                                {item.type === 'entry_card' && (
                                  <Ticket size={24} className="text-teal-500" />
                                )}
                                {item.type === 'name_color' && (
                                  <div className="text-sm font-black uppercase italic" style={{ color: item.color }}>
                                    Name
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <a 
                      href="https://wa.me/yournumber" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-[#25D366]/10 border border-[#25D366]/20 rounded-2xl p-4 flex items-center gap-3 hover:bg-[#25D366]/20 transition-all"
                    >
                      <MessageSquare className="text-[#25D366]" size={20} />
                      <div className="text-left">
                        <div className="text-[10px] font-black uppercase tracking-widest text-[#25D366]">WhatsApp</div>
                        <div className="text-[9px] text-gray-400 font-bold">Direct Support</div>
                      </div>
                    </a>
                    <a 
                      href="https://t.me/yourusername" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-[#0088cc]/10 border border-[#0088cc]/20 rounded-2xl p-4 flex items-center gap-3 hover:bg-[#0088cc]/20 transition-all"
                    >
                      <ExternalLink className="text-[#0088cc]" size={20} />
                      <div className="text-left">
                        <div className="text-[10px] font-black uppercase tracking-widest text-[#0088cc]">Telegram</div>
                        <div className="text-[9px] text-gray-400 font-bold">Join Channel</div>
                      </div>
                    </a>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                        <Trophy className="text-orange-500" />
                        Joined Matches
                      </h3>
                      <button onClick={() => setView('results')} className="text-[10px] font-black uppercase tracking-widest text-teal-500 hover:underline">View Results</button>
                    </div>
                    <div className="space-y-2">
                      {matches.filter(m => m.joinedPlayers.some(p => p.userId === currentUser.userId)).length === 0 ? (
                        <p className="text-center py-8 text-gray-500 text-sm italic border border-white/5 rounded-2xl">No matches joined yet.</p>
                      ) : (
                        matches.filter(m => m.joinedPlayers.some(p => p.userId === currentUser.userId)).map(m => (
                          <div key={m.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex justify-between items-center">
                            <div>
                              <div className="text-sm font-bold uppercase italic">{m.name}</div>
                              <div className="text-[10px] text-gray-500 uppercase tracking-widest">{m.map} • {m.time}</div>
                            </div>
                            <div className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded bg-teal-500/20 text-teal-500">
                              Joined
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                      <History className="text-orange-500" />
                      Payment History
                    </h3>
                    <div className="space-y-2">
                      {payments.filter(p => p.userId === currentUser.userId).length === 0 ? (
                        <p className="text-center py-8 text-gray-500 text-sm italic">No payment history found.</p>
                      ) : (
                        payments.filter(p => p.userId === currentUser.userId).map(p => (
                          <div key={p.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex justify-between items-center">
                            <div>
                              <div className="text-sm font-bold uppercase italic">৳{p.amount} via {p.method}</div>
                              <div className="text-[10px] text-gray-500 font-mono">{p.trxId}</div>
                            </div>
                            <div className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded ${
                              p.status === 'approved' ? 'bg-teal-500/20 text-teal-500' :
                              p.status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                              'bg-orange-500/20 text-orange-500'
                            }`}>
                              {p.status}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                      <Smartphone className="text-orange-500" />
                      Mobile App
                    </h3>
                    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-teal-500/20 rounded-xl flex items-center justify-center text-teal-500 shrink-0">
                          <Download size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white uppercase tracking-wider">How to install on Android</p>
                          <p className="text-[10px] text-gray-400 mt-1">Click the "Install Android App" button below or look for "Add to Home Screen" in your Chrome menu.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center text-orange-500 shrink-0">
                          <Smartphone size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white uppercase tracking-wider">How to install on iOS (iPhone)</p>
                          <p className="text-[10px] text-gray-400 mt-1">Tap the <span className="text-orange-500 font-black">Share</span> button in Safari and select <span className="text-orange-500 font-black">"Add to Home Screen"</span>.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {isInstallable && (
                    <button 
                      onClick={handleInstallClick}
                      className="w-full py-4 bg-teal-500/10 border border-teal-500/20 text-teal-500 font-black uppercase tracking-widest rounded-3xl flex items-center justify-center gap-2 hover:bg-teal-500/20 transition-all mt-6"
                    >
                      <Smartphone size={20} /> Install Android App
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {view === 'leaderboard' && (
            <motion.div 
              key="leaderboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {appConfig.featureMaintenance.leaderboard ? (
                <MaintenanceOverlay />
              ) : (
                <>
                  <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="flex items-end gap-3">
                  <div className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase italic">Warriors Hall</h1>
                    <p className="text-gray-400 text-sm font-medium">The best of the best in the arena.</p>
                  </div>
                  <button 
                    onClick={handleShare}
                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                    title="Share Leaderboard"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
                <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                  <button 
                    onClick={() => setLeaderboardTab('winnings')}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${leaderboardTab === 'winnings' ? 'bg-orange-500 text-black' : 'text-gray-500 hover:text-white'}`}
                  >
                    Winnings
                  </button>
                  <button 
                    onClick={() => setLeaderboardTab('kills')}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${leaderboardTab === 'kills' ? 'bg-red-500 text-black' : 'text-gray-500 hover:text-white'}`}
                  >
                    Kills
                  </button>
                  <button 
                    onClick={() => setLeaderboardTab('referrals')}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${leaderboardTab === 'referrals' ? 'bg-teal-500 text-black' : 'text-gray-500 hover:text-white'}`}
                  >
                    Referrals
                  </button>
                  <button 
                    onClick={handleShare}
                    className="px-4 py-2 text-gray-400 hover:text-orange-500 transition-all"
                    title="Share Leaderboard"
                  >
                    <Share2 size={16} />
                  </button>
                </div>
              </header>

              <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
                <div className="bg-white/5 px-6 py-4 border-b border-white/10 grid grid-cols-12 text-[10px] font-black uppercase tracking-widest text-gray-500">
                  <div className="col-span-2">Rank</div>
                  <div className="col-span-6">Player</div>
                  <div className="col-span-4 text-right">
                    {leaderboardTab === 'winnings' ? 'Winnings' : leaderboardTab === 'kills' ? 'Kills' : 'Referrals'}
                  </div>
                </div>
                <div className="divide-y divide-white/5">
                  {[...users]
                    .sort((a, b) => {
                      if (leaderboardTab === 'winnings') return (b.winnings || 0) - (a.winnings || 0);
                      if (leaderboardTab === 'kills') return (b.totalKills || 0) - (a.totalKills || 0);
                      return (b.referralCount || 0) - (a.referralCount || 0);
                    })
                    .slice(0, 20)
                    .map((user, index) => (
                    <div key={user.userId} className={`px-6 py-4 grid grid-cols-12 items-center ${user.userId === currentUser?.userId ? 'bg-orange-500/10' : ''}`}>
                      <div className="col-span-2">
                        <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${
                          index === 0 ? 'bg-yellow-500 text-black' :
                          index === 1 ? 'bg-gray-300 text-black' :
                          index === 2 ? 'bg-orange-400 text-black' :
                          'text-gray-500'
                        }`}>
                          #{index + 1}
                        </div>
                      </div>
                      <div className="col-span-6 flex items-center gap-3">
                        <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center overflow-hidden">
                          {user.avatarUrl ? (
                            <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User size={16} className="text-gray-500" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold uppercase italic truncate">{user.gameName}</span>
                          <span className="text-[8px] text-gray-500 font-black uppercase tracking-widest">Level {user.level || 1}</span>
                        </div>
                      </div>
                      <div className={`col-span-4 text-right font-black italic ${
                        leaderboardTab === 'winnings' ? 'text-orange-500' : 
                        leaderboardTab === 'kills' ? 'text-red-500' : 
                        'text-teal-500'
                      }`}>
                        {leaderboardTab === 'winnings' ? `৳${user.winnings || 0}` : 
                         leaderboardTab === 'kills' ? `${user.totalKills || 0} Kills` : 
                         `${user.referralCount || 0} Refs`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </motion.div>
      )}

          {view === 'notifications' && (
            <motion.div 
              key="notifications"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {appConfig.featureMaintenance.notifications ? (
                <MaintenanceOverlay />
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <header className="space-y-1">
                      <h1 className="text-4xl font-black tracking-tighter uppercase italic">Alerts</h1>
                      <p className="text-gray-400 text-sm font-medium">Stay updated with the latest news.</p>
                    </header>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => {
                          const updated = notifications.map(n => 
                            (n.userId === 'all' || n.userId === currentUser?.userId) ? { ...n, isRead: true } : n
                          );
                          setNotifications(updated);
                        }}
                        className="text-[10px] font-black uppercase tracking-widest text-orange-500 hover:underline"
                      >
                        Mark all as read
                      </button>
                      <button 
                        onClick={handleShare}
                        className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                        title="Share App"
                      >
                        <Share2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {notifications.filter(n => n.userId === 'all' || n.userId === currentUser?.userId).length === 0 ? (
                      <div className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl">
                        <Bell className="mx-auto text-gray-700 mb-4" size={48} />
                        <p className="text-gray-500 text-sm font-bold uppercase italic">No notifications yet.</p>
                      </div>
                    ) : (
                      [...notifications]
                        .filter(n => n.userId === 'all' || n.userId === currentUser?.userId)
                        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                        .map(n => (
                          <div 
                            key={n.id} 
                            className={`p-5 rounded-2xl border transition-all ${
                              n.isRead ? 'bg-white/5 border-white/10 opacity-60' : 'bg-orange-500/5 border-orange-500/20 shadow-lg shadow-orange-500/5'
                            }`}
                          >
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-black uppercase italic tracking-tight">{n.title}</h4>
                              <span className="text-[9px] font-mono text-gray-500">{new Date(n.timestamp).toLocaleDateString()}</span>
                            </div>
                            <p className="text-sm text-gray-400 leading-relaxed mb-3">{n.message}</p>
                            {!n.isRead && (
                              <button 
                                onClick={() => {
                                  const updated = notifications.map(notif => notif.id === n.id ? { ...notif, isRead: true } : notif);
                                  setNotifications(updated);
                                }}
                                className="text-[10px] font-black uppercase tracking-widest text-orange-500"
                              >
                                Mark as read
                              </button>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {view === 'spin' && (
            <motion.div 
              key="spin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4">
                <button onClick={() => setView('home')} className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-2xl font-black uppercase italic">Daily Spin</h2>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-4">
                <SpinWheel 
                  onSpin={handleSpin} 
                  lastSpinDate={currentUser?.lastSpinDate} 
                  prizes={appConfig.spinPrizes} 
                  isMaintenance={appConfig.featureMaintenance.spin}
                />
              </div>
            </motion.div>
          )}

          {view === 'support' && (
            <motion.div 
              key="support"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col h-[calc(100vh-12rem)]"
            >
              {appConfig.featureMaintenance.support ? (
                <MaintenanceOverlay />
              ) : (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <button onClick={() => setView('home')} className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
                        <ChevronLeft size={24} />
                      </button>
                      <h2 className="text-2xl font-black uppercase italic">Live Support</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={handleShare}
                        className="flex items-center gap-2 px-3 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full hover:bg-orange-500/20 transition-all duration-200"
                      >
                        <Share2 size={12} className="text-orange-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-orange-500">Share</span>
                      </button>
                      <button 
                        onClick={() => setView('report')}
                        className="flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full hover:bg-red-500/20 transition-all duration-200"
                      >
                        <Flag size={12} className="text-red-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Report</span>
                      </button>
                      <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-green-500">Online</span>
                      </div>
                    </div>
                  </div>

                  {/* Live Status Card */}
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-3xl p-6 mb-6">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-black">
                        <ExternalLink size={24} />
                      </div>
                      <div>
                        <h3 className="font-black uppercase tracking-widest italic">App is Live!</h3>
                        <p className="text-[10px] font-bold text-orange-500/70 uppercase tracking-widest">Version 1.0.0 Stable</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed mb-4">
                      Welcome to RK Tournament! Our platform is now fully operational. Share the app with your friends and start earning rewards today.
                    </p>
                    <div className="flex gap-3">
                      <div className="flex-1 bg-black/20 rounded-xl p-3 border border-white/5">
                        <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Status</p>
                        <div className="text-xs text-teal-500 font-bold flex items-center gap-1">
                          <div className="w-1.5 h-1.5 bg-teal-500 rounded-full animate-pulse" />
                          Operational
                        </div>
                      </div>
                      <div className="flex-1 bg-black/20 rounded-xl p-3 border border-white/5">
                        <p className="text-[10px] text-gray-500 uppercase font-black mb-1">Server</p>
                        <p className="text-xs text-white font-bold">Asia-East1</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-4 pr-2 no-scrollbar">
                    {messages.filter(m => m.senderId === currentUser?.userId || m.receiverId === currentUser?.userId).length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center">
                          <MessageSquare size={32} />
                        </div>
                        <div className="space-y-1">
                          <p className="font-black uppercase italic">No messages yet</p>
                          <p className="text-xs font-medium">Send a message to start a conversation with admin.</p>
                        </div>
                      </div>
                    ) : (
                      messages
                        .filter(m => m.senderId === currentUser?.userId || m.receiverId === currentUser?.userId)
                        .sort((a, b) => a.timestamp - b.timestamp)
                        .map((msg) => (
                          <div key={msg.id} className={`flex ${msg.senderId === currentUser?.userId ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-4 rounded-2xl ${msg.senderId === currentUser?.userId ? 'bg-orange-500 text-black rounded-tr-none' : 'bg-white/5 border border-white/10 text-white rounded-tl-none'}`}>
                              <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                              <p className={`text-[8px] mt-2 font-black uppercase tracking-widest opacity-50 ${msg.senderId === currentUser?.userId ? 'text-black' : 'text-white'}`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))
                    )}
                  </div>

                  <div className="mt-6 relative">
                    <input 
                      type="text"
                      placeholder="Type your message..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 pr-16 focus:outline-none focus:border-orange-500 transition-all font-medium"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                          handleSendMessage(e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <button 
                      onClick={(e) => {
                        const input = e.currentTarget.previousSibling as HTMLInputElement;
                        if (input.value.trim()) {
                          handleSendMessage(input.value);
                          input.value = '';
                        }
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-orange-500 text-black rounded-xl hover:scale-105 active:scale-95 transition-all"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {view === 'report' && (
            <motion.div 
              key="report"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4">
                <button onClick={() => setView('support')} className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all">
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-2xl font-black uppercase italic text-red-500">Submit Report</h2>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Report Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['bug', 'player', 'other'].map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          const form = document.getElementById('report-form') as HTMLFormElement;
                          const input = form.querySelector('input[name="type"]') as HTMLInputElement;
                          input.value = type;
                          // Force re-render for active state
                          const buttons = form.querySelectorAll('.type-btn');
                          buttons.forEach(b => b.classList.remove('bg-red-500', 'text-black'));
                          buttons.forEach(b => b.classList.add('bg-white/5', 'text-white'));
                          const btn = document.getElementById(`type-${type}`);
                          btn?.classList.remove('bg-white/5', 'text-white');
                          btn?.classList.add('bg-red-500', 'text-black');
                        }}
                        id={`type-${type}`}
                        className={`type-btn py-3 rounded-xl font-black uppercase tracking-widest text-[10px] transition-all ${type === 'bug' ? 'bg-red-500 text-black' : 'bg-white/5 text-white'}`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <form id="report-form" onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const type = formData.get('type') as 'bug' | 'player' | 'other';
                  const title = formData.get('title') as string;
                  const description = formData.get('description') as string;

                  if (!title || !description) {
                    alert('Please fill all fields');
                    return;
                  }

                  const newReport: UserReport = {
                    id: Math.random().toString(36).substr(2, 9),
                    userId: currentUser?.userId || '',
                    gameName: currentUser?.gameName || '',
                    userName: currentUser?.gameName || '',
                    type: type as string,
                    title,
                    description,
                    status: 'pending',
                    timestamp: Date.now()
                  };

                  setUserReports([newReport, ...userReports]);
                  alert('Report submitted successfully!');
                  setView('support');
                }} className="space-y-4">
                  <input type="hidden" name="type" defaultValue="bug" />
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Title</label>
                    <input 
                      name="title"
                      type="text" 
                      placeholder="Brief summary of the issue"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-red-500 transition-all font-medium"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Description</label>
                    <textarea 
                      name="description"
                      placeholder="Provide more details..."
                      rows={4}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus:outline-none focus:border-red-500 transition-all font-medium resize-none"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-4 bg-red-500 text-black rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Submit Report
                  </button>
                </form>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase italic ml-4">Your Recent Reports</h3>
                {userReports.filter(r => r.userId === currentUser?.userId).length === 0 ? (
                  <div className="p-8 bg-white/5 border border-white/10 rounded-[2rem] text-center opacity-50">
                    <p className="text-xs font-bold uppercase tracking-widest">No reports yet</p>
                  </div>
                ) : (
                  userReports
                    .filter(r => r.userId === currentUser?.userId)
                    .map(report => (
                      <div key={report.id} className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                            report.type === 'bug' ? 'bg-blue-500/20 text-blue-500' :
                            report.type === 'player' ? 'bg-red-500/20 text-red-500' :
                            'bg-orange-500/20 text-orange-500'
                          }`}>
                            {report.type}
                          </span>
                          <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                            report.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
                            report.status === 'resolved' ? 'bg-green-500/20 text-green-500' :
                            'bg-gray-500/20 text-gray-500'
                          }`}>
                            {report.status}
                          </span>
                        </div>
                        <p className="font-black uppercase italic text-sm">{report.title}</p>
                        <p className="text-[10px] text-gray-400 line-clamp-2">{report.description}</p>
                        <p className="text-[8px] font-black uppercase tracking-widest text-gray-500">
                          {new Date(report.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    ))
                )}
              </div>
            </motion.div>
          )}

          {view === 'results' && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {appConfig.featureMaintenance.results ? (
                <MaintenanceOverlay />
              ) : (
                <>
                  <header className="space-y-2">
                    <h1 className="text-4xl font-black tracking-tighter uppercase italic">Battle Reports</h1>
                    <p className="text-gray-400 text-sm font-medium">Check the results of past matches.</p>
                  </header>

                  <div className="space-y-4">
                    {matchResults.length === 0 ? (
                      <div className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl">
                        <Trophy className="mx-auto text-gray-700 mb-4" size={48} />
                        <p className="text-gray-500 text-sm font-bold uppercase italic">No results published yet.</p>
                      </div>
                    ) : (
                      [...matchResults].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(result => (
                        <div key={result.id} className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
                          <div className="bg-white/5 px-6 py-4 border-b border-white/10 flex justify-between items-center">
                            <div>
                              <h3 className="text-lg font-black uppercase italic tracking-tight">{result.matchName}</h3>
                              <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">{result.date}</p>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] text-orange-500 font-black uppercase tracking-widest">Total Prize</div>
                              <div className="text-xl font-black italic">৳{result.totalPrize}</div>
                            </div>
                          </div>
                          <div className="p-6">
                            <div className="space-y-3">
                              <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-4">Top Performers</h4>
                              {result.winners.map((winner, idx) => (
                                <div key={idx} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/5">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${
                                      idx === 0 ? 'bg-yellow-500 text-black' :
                                      idx === 1 ? 'bg-gray-300 text-black' :
                                      idx === 2 ? 'bg-orange-400 text-black' :
                                      'bg-white/10 text-white'
                                    }`}>
                                      {idx + 1}
                                    </div>
                                    <span className="text-sm font-bold uppercase italic">{winner.playerName}</span>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-[10px] text-teal-500 font-black uppercase tracking-widest">{winner.kills} Kills</div>
                                    <div className="text-xs font-black italic text-orange-500">৳{winner.prize}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {view === 'achievements' && (
            <motion.div 
              key="achievements"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <header className="space-y-2">
                <h1 className="text-4xl font-black tracking-tighter uppercase italic">Achievements</h1>
                <p className="text-gray-400 text-sm font-medium">Your milestones and rewards in the arena.</p>
              </header>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { title: 'First Blood', desc: 'Join your first match', icon: <Trophy size={24} />, unlocked: matches.some(m => m.joinedPlayers.some(p => p.userId === currentUser?.userId)) },
                  { title: 'Big Spender', desc: 'Add ৳500+ to wallet', icon: <Wallet size={24} />, unlocked: payments.filter(p => p.userId === currentUser?.userId && p.status === 'approved').reduce((acc, curr) => acc + curr.amount, 0) >= 500 },
                  { title: 'Winner Circle', desc: 'Win your first prize', icon: <Award size={24} />, unlocked: (currentUser?.winnings || 0) > 0 },
                  { title: 'Recruiter', desc: 'Refer a friend', icon: <Share2 size={24} />, unlocked: users.some(u => u.referredBy === currentUser?.referralCode) },
                ].map((ach, idx) => (
                  <div key={idx} className={`p-6 rounded-3xl border transition-all ${ach.unlocked ? 'bg-orange-500/10 border-orange-500/30' : 'bg-white/5 border-white/10 opacity-40 grayscale'}`}>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${ach.unlocked ? 'bg-orange-500 text-black' : 'bg-white/10 text-gray-500'}`}>
                      {ach.icon}
                    </div>
                    <h3 className="font-black uppercase italic tracking-tight mb-1">{ach.title}</h3>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider leading-tight">{ach.desc}</p>
                    {ach.unlocked && (
                      <div className="mt-4 text-[8px] font-black uppercase tracking-widest text-teal-500 flex items-center gap-1">
                        <ShieldCheck size={10} /> Unlocked
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {view === 'admin' && currentUser?.role !== 'admin' && (
            <motion.div 
              key="access-denied"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="min-h-[60vh] flex flex-col items-center justify-center text-center space-y-6"
            >
              <div className="w-24 h-24 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center text-red-500 animate-pulse">
                <ShieldAlert size={48} />
              </div>
              <div className="space-y-2">
                <h2 className="text-4xl font-black uppercase italic tracking-tighter text-red-500">Access Denied</h2>
                <p className="text-gray-400 text-sm font-medium max-w-xs mx-auto">You do not have the necessary permissions to access the command center.</p>
              </div>
              <button 
                onClick={() => setView('home')}
                className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all"
              >
                Return to Base
              </button>
            </motion.div>
          )}

          {view === 'admin' && currentUser?.role === 'admin' && (
            <motion.div 
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <header className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  {adminSubView !== 'dashboard' && (
                    <button 
                      onClick={() => setAdminSubView('dashboard')}
                      className="p-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all"
                    >
                      <ChevronLeft size={24} />
                    </button>
                  )}
                  <div className="space-y-1">
                    <h1 className="text-4xl font-black tracking-tighter uppercase italic">
                      {adminSubView === 'dashboard' ? 'Admin Command' : adminSubView.charAt(0).toUpperCase() + adminSubView.slice(1)}
                    </h1>
                    <p className="text-gray-400 text-sm font-medium">
                      {adminSubView === 'dashboard' ? 'Manage the arena and its warriors.' : `Control ${adminSubView} settings and data.`}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleShare} className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-orange-500">
                    <Share2 size={20} />
                  </button>
                  <button onClick={() => setView('profile')} className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10">
                    <User size={20} />
                  </button>
                </div>
              </header>

              {adminSubView === 'dashboard' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Total Users</div>
                      <div className="text-2xl font-black text-orange-500 italic">{users.length}</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Active Matches</div>
                      <div className="text-2xl font-black text-teal-500 italic">{matches.length}</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Pending Pay</div>
                      <div className="text-2xl font-black text-yellow-500 italic">{payments.filter(p => p.status === 'pending').length}</div>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1">Pending With</div>
                      <div className="text-2xl font-black text-red-500 italic">{withdrawRequests.filter(w => w.status === 'pending').length}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {[
                      { id: 'matches', label: 'Matches', icon: <Trophy size={20} />, color: 'text-orange-500' },
                      { id: 'users', label: 'Users', icon: <Users size={20} />, color: 'text-teal-500' },
                      { id: 'payments', label: 'Payments', icon: <CreditCard size={20} />, color: 'text-yellow-500' },
                      { id: 'withdraws', label: 'Withdraws', icon: <Wallet size={20} />, color: 'text-red-500' },
                      { id: 'support', label: 'Support', icon: <MessageSquare size={20} />, color: 'text-blue-500' },
                      { id: 'notifications', label: 'Alerts', icon: <Bell size={20} />, color: 'text-purple-500' },
                      { id: 'banners', label: 'Banners', icon: <ImageIcon size={20} />, color: 'text-pink-500' },
                      { id: 'spin', label: 'Spin Wheel', icon: <RefreshCw size={20} />, color: 'text-green-500' },
                      { id: 'promo', label: 'Promo Codes', icon: <Zap size={20} />, color: 'text-yellow-400' },
                      { id: 'settings', label: 'Settings', icon: <Settings size={20} />, color: 'text-gray-400' },
                      { id: 'balance', label: 'Balance', icon: <Plus size={20} />, color: 'text-emerald-500' },
                      { id: 'wallets', label: 'Wallets', icon: <Smartphone size={20} />, color: 'text-indigo-500' },
                      { id: 'reports', label: 'Reports', icon: <AlertCircle size={20} />, color: 'text-red-400' },
                      { id: 'templates', label: 'Templates', icon: <Copy size={20} />, color: 'text-orange-300' },
                      { id: 'logs', label: 'Logs', icon: <History size={20} />, color: 'text-gray-300' },
                      { id: 'shop', label: 'Shop', icon: <ShoppingBag size={20} />, color: 'text-pink-500' },
                      { id: 'topup', label: 'Topup Req', icon: <Smartphone size={20} />, color: 'text-teal-500' },
                      { id: 'topup_packages', label: 'Topup Pkg', icon: <Smartphone size={20} />, color: 'text-pink-500' },
                      { id: 'maintenance', label: 'Maintenance', icon: <ShieldAlert size={20} />, color: 'text-red-500' },
                      { id: 'analytics', label: 'Analytics', icon: <ArrowUpRight size={20} />, color: 'text-teal-400' },
                      { id: 'leaderboard', label: 'Leaderboard', icon: <BarChart size={20} />, color: 'text-yellow-500' },
                      { id: 'activity', label: 'Activity', icon: <Activity size={20} />, color: 'text-pink-400' },
                      { id: 'missions', label: 'Missions', icon: <Target size={20} />, color: 'text-orange-500' },
                    ].map(item => (
                      <button
                        key={item.id}
                        onClick={() => setAdminSubView(item.id as any)}
                        className="flex flex-col items-center justify-center p-6 bg-white/5 border border-white/10 rounded-3xl hover:bg-white/10 hover:border-white/20 transition-all group"
                      >
                        <div className={`p-3 rounded-2xl bg-white/5 mb-3 group-hover:scale-110 transition-transform ${item.color}`}>
                          {item.icon}
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest">{item.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex justify-between items-center">
                    <div>
                      <div className="text-sm font-bold text-red-500 uppercase tracking-tight">System Reset</div>
                      <div className="text-[10px] text-gray-500 uppercase">Clear all local storage data</div>
                    </div>
                    <button 
                      onClick={resetAllData}
                      className="px-4 py-2 bg-red-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg"
                    >
                      Reset Data
                    </button>
                  </div>
                </div>
              )}

              {/* Admin Sub-Views */}
              <div className="space-y-6">
                {adminSubView === 'activity' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                      <Activity className="text-pink-400" />
                      Recent Activity Timeline
                    </h3>
                    <div className="space-y-4">
                      {transactionLogs.slice(0, 20).map((log, index) => (
                        <div key={index} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-2 h-2 bg-orange-500 rounded-full" />
                            <div className="w-px h-full bg-white/10" />
                          </div>
                          <div className="pb-6">
                            <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest mb-1">{new Date(log.timestamp).toLocaleString()}</div>
                            <div className="text-sm font-black uppercase italic tracking-tight">{log.type} - {log.status}</div>
                            <div className="text-[10px] text-gray-400 italic">{log.details}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {adminSubView === 'leaderboard' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                      <BarChart className="text-yellow-500" />
                      Leaderboard Management
                    </h3>
                    <div className="flex gap-2">
                      <button className="flex-1 py-2 bg-orange-500 text-black font-black uppercase text-[10px] tracking-widest rounded-lg">Top Earners</button>
                      <button className="flex-1 py-2 bg-white/5 text-gray-400 font-black uppercase text-[10px] tracking-widest rounded-lg">Top Killers</button>
                    </div>
                    <div className="space-y-3">
                      {users.sort((a, b) => (b.totalWinnings || 0) - (a.totalWinnings || 0)).slice(0, 10).map((user, index) => (
                        <div key={user.userId} className="bg-black/40 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-8 h-8 bg-white/5 rounded-lg flex items-center justify-center font-black text-orange-500 italic">#{index + 1}</div>
                            <div>
                              <div className="text-sm font-black uppercase italic tracking-tight">{user.gameName}</div>
                              <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest">ID: {user.userId}</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-black text-teal-500 italic">৳{user.totalWinnings || 0}</div>
                            <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest">Total Winnings</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {adminSubView === 'notifications' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                    <Bell className="text-orange-500" />
                    Send Notification
                  </h3>
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const newNotif: Notification = {
                      id: Math.random().toString(36).substr(2, 9),
                      userId: formData.get('target') as string,
                      title: formData.get('title') as string,
                      message: formData.get('message') as string,
                      type: 'info',
                      timestamp: Date.now(),
                      isRead: false
                    };
                    setNotifications([...notifications, newNotif]);
                    e.currentTarget.reset();
                    alert('Notification sent!');
                  }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Target User ID (or 'all')</label>
                        <input name="target" defaultValue="all" required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Title</label>
                        <input name="title" required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Message</label>
                      <textarea name="message" required rows={3} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all resize-none" />
                    </div>
                    <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all">
                      Broadcast Message
                    </button>
                  </form>
                </div>
                )}

                {adminSubView === 'banners' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                    <ImageIcon className="text-orange-500" />
                    Banner Manager
                  </h3>
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const fileInput = e.currentTarget.querySelector('input[type="file"]') as HTMLInputElement;
                    const file = fileInput.files?.[0];

                    const handleAddBanner = (imgUrl: string) => {
                      const newBanner: Banner = {
                        id: Date.now().toString(),
                        imageUrl: imgUrl,
                        title: formData.get('title') as string,
                        link: formData.get('link') as string,
                      };
                      setBanners([...banners, newBanner]);
                      e.currentTarget.reset();
                      alert('Banner added!');
                    };

                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        handleAddBanner(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                    } else if (formData.get('imageUrl')) {
                      handleAddBanner(formData.get('imageUrl') as string);
                    } else {
                      alert('Please provide an image URL or upload a photo.');
                    }
                  }} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Banner Photo</label>
                        <div className="flex gap-2">
                          <input type="file" accept="image/*" className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs outline-none file:bg-orange-500 file:border-none file:rounded file:px-2 file:py-1 file:text-[10px] file:font-black file:uppercase file:mr-4" />
                          <span className="text-gray-500 text-[10px] flex items-center">OR</span>
                          <input name="imageUrl" placeholder="Image URL" className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Title (Optional)</label>
                        <input name="title" placeholder="Banner Title" className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                      </div>
                    </div>
                    <button type="submit" className="w-full bg-orange-500 text-black font-black uppercase italic tracking-tighter py-4 rounded-2xl hover:bg-orange-400 transition-all flex items-center justify-center gap-2">
                      <Plus size={20} /> Add Banner
                    </button>
                  </form>

                  <div className="grid gap-4 mt-6">
                    {banners.map(banner => (
                      <div key={banner.id} className="flex items-center justify-between bg-black/40 border border-white/10 p-4 rounded-2xl">
                        <div className="flex items-center gap-4">
                          <img src={banner.imageUrl} alt="" className="w-16 h-10 object-cover rounded-lg border border-white/10" referrerPolicy="no-referrer" />
                          <div>
                            <div className="text-sm font-black uppercase italic tracking-tight">{banner.title || 'No Title'}</div>
                            <div className="text-[10px] text-gray-500 truncate max-w-[150px]">{banner.imageUrl}</div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setBanners(banners.filter(b => b.id !== banner.id))}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                        >
                          <X size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {adminSubView === 'support' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                    <MessageSquare className="text-orange-500" />
                    Support Chat Manager
                  </h3>
                  <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                    {(Array.from(new Set(messages.map(m => m.senderId === 'admin' ? m.receiverId : m.senderId))) as string[]).map(userId => {
                      const userMessages = messages.filter(m => m.senderId === userId || m.receiverId === userId);
                      const lastMessage = userMessages[userMessages.length - 1];
                      const user = users.find(u => u.userId === userId);
                      
                      return (
                        <div key={userId} className="bg-black/40 border border-white/10 p-4 rounded-2xl space-y-4">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center font-black text-black uppercase italic">
                                {user?.gameName.charAt(0)}
                              </div>
                              <div>
                                <div className="text-sm font-black uppercase italic tracking-tight">{user?.gameName}</div>
                                <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest">ID: {userId}</div>
                              </div>
                            </div>
                            <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest">
                              {new Date(lastMessage.timestamp).toLocaleDateString()}
                            </div>
                          </div>
                          
                          <div className="bg-white/5 rounded-xl p-3 space-y-2">
                            <p className="text-xs text-gray-400 italic">Last: {lastMessage.text}</p>
                          </div>

                          <form onSubmit={(e) => {
                            e.preventDefault();
                            const input = e.currentTarget.querySelector('input') as HTMLInputElement;
                            if (input.value.trim()) {
                              handleAdminReply(userId, input.value);
                              input.value = '';
                            }
                          }} className="flex gap-2">
                            <input placeholder="Reply..." className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2 text-xs focus:border-orange-500 outline-none" />
                            <button type="submit" className="p-2 bg-orange-500 text-black rounded-xl hover:scale-105 transition-all">
                              <Send size={16} />
                            </button>
                          </form>
                        </div>
                      );
                    })}
                    {messages.length === 0 && (
                      <p className="text-center py-8 text-gray-500 text-sm italic">No support messages yet.</p>
                    )}
                  </div>
                </div>
                )}

                {adminSubView === 'reports' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <Flag className="text-red-500" />
                        User Reports
                      </h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setUserSearchTerm(userSearchTerm === 'is:pending' ? '' : 'is:pending')}
                          className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${
                            userSearchTerm === 'is:pending' ? 'bg-yellow-500 text-black' : 'bg-white/5 text-gray-500 border border-white/10'
                          }`}
                        >
                          Pending
                        </button>
                        <span className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] font-black uppercase tracking-widest text-red-500">
                          {userReports.filter(r => r.status === 'pending').length} Total Pending
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {userReports.filter(r => userSearchTerm === 'is:pending' ? r.status === 'pending' : true).length === 0 ? (
                        <div className="p-12 bg-white/5 border border-white/10 rounded-[2.5rem] text-center opacity-50">
                          <p className="text-xs font-bold uppercase tracking-widest">No reports matching filter</p>
                        </div>
                      ) : (
                        userReports.filter(r => userSearchTerm === 'is:pending' ? r.status === 'pending' : true).map(report => (
                          <div key={report.id} className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4">
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                    report.type === 'bug' ? 'bg-blue-500/20 text-blue-500' :
                                    report.type === 'player' ? 'bg-red-500/20 text-red-500' :
                                    'bg-orange-500/20 text-orange-500'
                                  }`}>
                                    {report.type}
                                  </span>
                                  <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                    report.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
                                    report.status === 'resolved' ? 'bg-green-500/20 text-green-500' :
                                    'bg-gray-500/20 text-gray-500'
                                  }`}>
                                    {report.status}
                                  </span>
                                </div>
                                <h4 className="text-lg font-black uppercase italic tracking-tight">{report.title}</h4>
                                <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                                  From: {report.userName} (ID: {report.userId})
                                </p>
                              </div>
                              <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                                {new Date(report.timestamp).toLocaleString()}
                              </div>
                            </div>

                            <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                              <p className="text-sm text-gray-300 leading-relaxed">{report.description}</p>
                            </div>

                            <div className="flex gap-2">
                              {report.status === 'pending' && (
                                <button 
                                  onClick={() => {
                                    const updated = userReports.map(r => r.id === report.id ? { ...r, status: 'resolved' as const } : r);
                                    setUserReports(updated);
                                    alert('Report marked as resolved!');
                                  }}
                                  className="flex-1 py-3 bg-green-500 text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-green-400 transition-all"
                                >
                                  Mark Resolved
                                </button>
                              )}
                              <button 
                                onClick={() => {
                                  if (confirm('Are you sure you want to delete this report?')) {
                                    setUserReports(userReports.filter(r => r.id !== report.id));
                                  }
                                }}
                                className="px-4 py-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {adminSubView === 'results' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <Trophy className="text-yellow-400" />
                        Match Results
                      </h3>
                      <div className="flex gap-2">
                        <span className="px-3 py-1 bg-yellow-400/10 border border-yellow-400/20 rounded-full text-[10px] font-black uppercase tracking-widest text-yellow-400">
                          {matchResults.length} Total
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {matchResults.length === 0 ? (
                        <div className="p-12 bg-white/5 border border-white/10 rounded-[2.5rem] text-center opacity-50">
                          <p className="text-xs font-bold uppercase tracking-widest">No results published yet</p>
                        </div>
                      ) : (
                        matchResults.sort((a, b) => b.timestamp - a.timestamp).map(result => (
                          <div key={result.id} className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4">
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <h4 className="text-lg font-black uppercase italic tracking-tight">{result.matchName}</h4>
                                <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                                  Match ID: {result.matchId} • {new Date(result.timestamp).toLocaleString()}
                                </p>
                              </div>
                              <button 
                                onClick={() => {
                                  if (confirm('Delete this result?')) {
                                    setMatchResults(matchResults.filter(r => r.id !== result.id));
                                  }
                                }}
                                className="p-2 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {result.winners.map((winner, idx) => (
                                <div key={idx} className="bg-white/5 p-4 rounded-2xl border border-white/5 flex justify-between items-center">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                                      winner.rank === 1 ? 'bg-yellow-500 text-black' :
                                      winner.rank === 2 ? 'bg-gray-300 text-black' :
                                      winner.rank === 3 ? 'bg-orange-600 text-white' :
                                      'bg-white/10 text-white'
                                    }`}>
                                      #{winner.rank}
                                    </div>
                                    <div>
                                      <div className="text-sm font-bold uppercase italic">{winner.gameName}</div>
                                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{winner.kills} Kills</div>
                                    </div>
                                  </div>
                                  <div className="text-sm font-black text-green-500 italic">৳{winner.prize}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {adminSubView === 'templates' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                      <Copy className="text-orange-300" />
                      Match Templates
                    </h3>
                    
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      const formData = new FormData(e.currentTarget);
                      const newTemplate: MatchTemplate = {
                        id: Math.random().toString(36).substr(2, 9),
                        name: formData.get('name') as string,
                        entryFee: Number(formData.get('entryFee')),
                        perKill: Number(formData.get('perKill')),
                        totalPrize: Number(formData.get('totalPrize')),
                        map: formData.get('map') as string,
                        type: formData.get('type') as string,
                        totalSlots: Number(formData.get('totalSlots')),
                        imageUrl: formData.get('imageUrl') as string
                      };
                      setMatchTemplates([...matchTemplates, newTemplate]);
                      e.currentTarget.reset();
                      alert('Template saved!');
                    }} className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-black/40 p-6 rounded-3xl border border-white/10">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Template Name</label>
                        <input name="name" required placeholder="e.g. Daily Solo Erangel" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Image URL</label>
                        <input name="imageUrl" placeholder="Banner URL" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Entry Fee (৳)</label>
                        <input name="entryFee" type="number" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Per Kill (৳)</label>
                        <input name="perKill" type="number" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Total Prize (৳)</label>
                        <input name="totalPrize" type="number" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Map</label>
                        <input name="map" required placeholder="Erangel / Miramar" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Type</label>
                        <input name="type" required placeholder="Solo / Duo / Squad" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Total Slots</label>
                        <input name="totalSlots" type="number" defaultValue={100} required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      </div>
                      <button type="submit" className="md:col-span-2 py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all">
                        Save Template
                      </button>
                    </form>

                    <div className="grid gap-4">
                      {matchTemplates.map(template => (
                        <div key={template.id} className="bg-black/40 border border-white/10 p-4 rounded-2xl flex items-center justify-between group">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center text-orange-500">
                              <Trophy size={24} />
                            </div>
                            <div>
                              <div className="text-sm font-black uppercase italic tracking-tight">{template.name}</div>
                              <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                                {template.map} • {template.type} • ৳{template.entryFee} Entry
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => {
                                const newMatch: Match = {
                                  ...template,
                                  id: Math.random().toString(36).substr(2, 9),
                                  startTime: Date.now() + 3600000, // 1 hour from now
                                  time: new Date(Date.now() + 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                  joinedPlayers: [],
                                  isRoomPublished: false
                                };
                                setMatches([...matches, newMatch]);
                                setAdminSubView('matches');
                                alert('Match created from template!');
                              }}
                              className="px-4 py-2 bg-teal-500 text-black text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-teal-400 transition-all"
                            >
                              Use
                            </button>
                            <button 
                              onClick={() => setMatchTemplates(matchTemplates.filter(t => t.id !== template.id))}
                              className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {adminSubView === 'results' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                  <form onSubmit={(e) => {
                    e.preventDefault();
                    const formData = new FormData(e.currentTarget);
                    const winners = [
                      { rank: 1, gameName: formData.get('p1') as string, kills: Number(formData.get('k1')), prize: Number(formData.get('pr1')) },
                      { rank: 2, gameName: formData.get('p2') as string, kills: Number(formData.get('k2')), prize: Number(formData.get('pr2')) },
                      { rank: 3, gameName: formData.get('p3') as string, kills: Number(formData.get('k3')), prize: Number(formData.get('pr3')) },
                    ].filter(w => w.gameName);

                    const newResult: MatchResult = {
                      id: Math.random().toString(36).substr(2, 9),
                      matchId: formData.get('matchId') as string,
                      matchName: formData.get('matchName') as string,
                      timestamp: Date.now(),
                      winners
                    };

                    // Update user balances and stats
                    const updatedUsers = users.map(u => {
                      const winner = winners.find(w => w.gameName === u.gameName);
                      if (winner) {
                        return {
                          ...u,
                          winnings: (u.winnings || 0) + winner.prize,
                          totalWins: winner.rank === 1 ? (u.totalWins || 0) + 1 : (u.totalWins || 0),
                          totalKills: (u.totalKills || 0) + winner.kills
                        };
                      }
                      return u;
                    });
                    setUsers(updatedUsers);

                    // Update current user if they won
                    const currentWinner = winners.find(w => w.gameName === currentUser?.gameName);
                    if (currentWinner && currentUser) {
                      const updatedSessionUser = {
                        ...currentUser,
                        winnings: (currentUser.winnings || 0) + currentWinner.prize,
                        totalWins: currentWinner.rank === 1 ? (currentUser.totalWins || 0) + 1 : (currentUser.totalWins || 0),
                        totalKills: (currentUser.totalKills || 0) + currentWinner.kills
                      };
                      setCurrentUser(updatedSessionUser);
                      localStorage.setItem('ff_session', JSON.stringify(updatedSessionUser));

                      if (currentWinner.rank === 1) {
                        updateMissionProgress('wins', 1);
                      }
                      if (currentWinner.kills > 0) {
                        updateMissionProgress('kills', currentWinner.kills);
                      }
                    }

                    setMatchResults([...matchResults, newResult]);
                    e.currentTarget.reset();
                    alert('Result published!');
                  }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <input name="matchId" placeholder="Match ID" required className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                      <input name="matchName" placeholder="Match Name" required className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                    </div>
                    <input name="totalPrize" type="number" placeholder="Total Prize Pool" required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <input name="p1" placeholder="Winner 1 Name" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                        <input name="k1" type="number" placeholder="Kills" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                        <input name="pr1" type="number" placeholder="Prize" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input name="p2" placeholder="Winner 2 Name" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                        <input name="k2" type="number" placeholder="Kills" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                        <input name="pr2" type="number" placeholder="Prize" className="bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs" />
                      </div>
                    </div>
                    <button type="submit" className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 transition-all">
                      Publish Results
                    </button>
                  </form>
                </div>
                )}

                {adminSubView === 'withdraws' && (
                  <div className="space-y-4">
                    <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                      <CreditCard className="text-orange-500" />
                      Withdraw Requests
                    </h3>
                <div className="space-y-3">
                  {withdrawRequests.filter(w => w.status === 'pending').length === 0 ? (
                    <p className="text-center py-8 text-gray-500 text-sm italic border border-white/5 rounded-2xl">No pending withdraw requests.</p>
                  ) : (
                    withdrawRequests.filter(w => w.status === 'pending').map(w => (
                      <div key={w.id} className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-black italic">৳{w.amount}</span>
                            <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-orange-500 text-black rounded">{w.method}</span>
                          </div>
                          <p className="text-xs text-gray-400 font-mono">{w.number}</p>
                          <p className="text-[9px] text-gray-500 uppercase font-bold tracking-widest">User: {w.userId}</p>
                        </div>
                        <div className="flex gap-2 w-full md:w-auto">
                          <button 
                            onClick={() => {
                              const updated = withdrawRequests.map(req => req.id === w.id ? { ...req, status: 'approved' } : req);
                              setWithdrawRequests(updated);
                              
                              // Send notification
                              const newNotif: Notification = {
                                id: Math.random().toString(36).substr(2, 9),
                                userId: w.userId,
                                title: 'Withdraw Approved',
                                message: `Your withdrawal of ৳${w.amount} via ${w.method} has been approved and sent.`,
                                type: 'success',
                                timestamp: Date.now(),
                                isRead: false
                              };
                              setNotifications([...notifications, newNotif]);
                            }}
                            className="flex-1 md:flex-none px-6 py-2 bg-teal-500 text-black text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-teal-400"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => {
                              const updated = withdrawRequests.map(req => req.id === w.id ? { ...req, status: 'rejected' } : req);
                              setWithdrawRequests(updated);
                              
                              // Refund winnings
                              const updatedUsers = users.map(u => {
                                if (u.userId === w.userId) {
                                  return { ...u, winnings: (u.winnings || 0) + w.amount };
                                }
                                return u;
                              });
                              setUsers(updatedUsers);
                              if (currentUser?.userId === w.userId) {
                                setCurrentUser({ ...currentUser, winnings: (currentUser.winnings || 0) + w.amount });
                              }

                              // Send notification
                              const newNotif: Notification = {
                                id: Math.random().toString(36).substr(2, 9),
                                userId: w.userId,
                                title: 'Withdraw Rejected',
                                message: `Your withdrawal of ৳${w.amount} has been rejected. The amount has been refunded to your winnings balance.`,
                                type: 'warning',
                                timestamp: Date.now(),
                                isRead: false
                              };
                              setNotifications([...notifications, newNotif]);
                            }}
                            className="flex-1 md:flex-none px-6 py-2 bg-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-red-500/20 border border-red-500/20"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              )}

                {adminSubView === 'spin' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                  <RefreshCw className="text-orange-500" />
                  Spin Prize Manager
                </h3>
                <p className="text-xs text-gray-500 font-medium italic">Note: The wheel always has 8 slots. Update the prizes below.</p>
                
                <div className="space-y-4">
                  {appConfig.spinPrizes.map((prize, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end bg-black/40 p-4 rounded-2xl border border-white/5">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Slot {idx + 1} Type</label>
                        <select 
                          value={prize.type}
                          onChange={(e) => {
                            const newPrizes = [...appConfig.spinPrizes];
                            newPrizes[idx] = { ...newPrizes[idx], type: e.target.value as 'balance' | 'xp' };
                            setAppConfig({ ...appConfig, spinPrizes: newPrizes });
                          }}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all appearance-none"
                        >
                          <option value="balance">Balance (৳)</option>
                          <option value="xp">XP</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Amount</label>
                        <input 
                          type="number" 
                          value={prize.amount}
                          onChange={(e) => {
                            const newPrizes = [...appConfig.spinPrizes];
                            newPrizes[idx] = { ...newPrizes[idx], amount: Number(e.target.value) };
                            setAppConfig({ ...appConfig, spinPrizes: newPrizes });
                          }}
                          className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Color (Hex)</label>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={prize.color}
                            onChange={(e) => {
                              const newPrizes = [...appConfig.spinPrizes];
                              newPrizes[idx] = { ...newPrizes[idx], color: e.target.value };
                              setAppConfig({ ...appConfig, spinPrizes: newPrizes });
                            }}
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all"
                          />
                          <div className="w-12 h-12 rounded-xl border border-white/10 shrink-0" style={{ backgroundColor: prize.color }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              )}

                {adminSubView === 'settings' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                  <Settings className="text-orange-500" />
                  Global App Settings
                </h3>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  setAppConfig({
                    ...appConfig,
                    referralBonus: Number(formData.get('referralBonus')),
                    matchRules: formData.get('matchRules') as string,
                    dailyRewardAmount: Number(formData.get('dailyRewardAmount')),
                    dailyRewardXP: Number(formData.get('dailyRewardXP')),
                    isDiscussionEnabled: formData.get('isDiscussionEnabled') === 'true',
                    isMaintenanceMode: formData.get('isMaintenanceMode') === 'true',
                    maintenanceMessage: formData.get('maintenanceMessage') as string
                  });
                  alert('Settings updated!');
                }} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Maintenance Mode</label>
                      <select name="isMaintenanceMode" defaultValue={appConfig.isMaintenanceMode ? 'true' : 'false'} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all appearance-none">
                        <option value="true">Enabled</option>
                        <option value="false">Disabled</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Maintenance Message</label>
                      <input name="maintenanceMessage" defaultValue={appConfig.maintenanceMessage} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Referral Bonus (৳)</label>
                      <input name="referralBonus" type="number" defaultValue={appConfig.referralBonus} required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Discussion System</label>
                      <select name="isDiscussionEnabled" defaultValue={appConfig.isDiscussionEnabled ? 'true' : 'false'} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all appearance-none">
                        <option value="true">Enabled</option>
                        <option value="false">Disabled</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Daily Reward (৳)</label>
                      <input name="dailyRewardAmount" type="number" defaultValue={appConfig.dailyRewardAmount} required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Daily Reward (XP)</label>
                      <input name="dailyRewardXP" type="number" defaultValue={appConfig.dailyRewardXP} required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Match Rules</label>
                    <textarea name="matchRules" defaultValue={appConfig.matchRules} required rows={5} className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all resize-none" />
                  </div>
                  <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all">
                    Update Global Settings
                  </button>
                </form>
              </div>
              )}

                {adminSubView === 'promo' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                  <Zap className="text-orange-500" />
                  Promo Code Manager
                </h3>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  addPromoCode(formData.get('code') as string, Number(formData.get('reward')));
                  e.currentTarget.reset();
                  alert('Promo code added!');
                }} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Code</label>
                      <input name="code" placeholder="WELCOME50" required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all uppercase" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Reward (৳)</label>
                      <input name="reward" type="number" placeholder="50" required className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none transition-all" />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all">
                    Create Promo Code
                  </button>
                </form>

                <div className="grid gap-4 mt-6">
                  {promoCodes.length === 0 ? (
                    <p className="text-center py-4 text-gray-500 text-xs italic">No promo codes created.</p>
                  ) : (
                    promoCodes.map(promo => (
                      <div key={promo.id} className="flex items-center justify-between bg-black/40 border border-white/10 p-4 rounded-2xl">
                        <div>
                          <div className="text-sm font-black uppercase italic tracking-tight text-orange-500">{promo.code}</div>
                          <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Reward: ৳{promo.reward} • Used by: {promo.usedBy.length} users</div>
                        </div>
                        <button 
                          onClick={() => deletePromoCode(promo.id)}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                        >
                          <X size={20} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
              )}

              {/* Broadcast Notification */}

                {adminSubView === 'balance' && (
                  <section className="space-y-4">
                <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                  <User className="text-orange-500" />
                  Manage User Balance
                </h3>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.target as any;
                      addBalanceToUser(form.userId.value, Number(form.amount.value));
                      form.reset();
                    }}
                    className="flex gap-2"
                  >
                    <input name="userId" required placeholder="User ID" className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="amount" type="number" required placeholder="Amount" className="w-24 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <button type="submit" className="p-3 bg-orange-500 text-black rounded-xl">
                      <Plus size={20} />
                    </button>
                  </form>
                </div>
              </section>
              )}

                {adminSubView === 'wallets' && (
                  <section className="space-y-4">
                <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                  <Wallet className="text-orange-500" />
                  Wallet Numbers
                </h3>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.target as any;
                      setAppConfig({
                        ...appConfig,
                        bkash: form.bkash.value,
                        nagad: form.nagad.value
                      });
                      alert('Wallet numbers updated successfully!');
                    }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div className="space-y-2">
                      <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">bKash Number</label>
                      <input name="bkash" defaultValue={appConfig.bkash} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Nagad Number</label>
                      <input name="nagad" defaultValue={appConfig.nagad} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-teal-500" />
                    </div>
                    <button type="submit" className="sm:col-span-2 py-3 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 transition-all">
                      Update Wallet Numbers
                    </button>
                  </form>
                </div>
              </section>
              )}

                {adminSubView === 'payments' && (
                  <section className="space-y-4">
                <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                  <CreditCard className="text-orange-500" />
                  Payment Requests ({payments.filter(p => p.status === 'pending').length})
                </h3>
                <div className="space-y-3">
                  {payments.filter(p => p.status === 'pending').length === 0 ? (
                    <p className="text-center py-8 text-gray-500 text-sm italic border border-white/5 rounded-2xl">No pending requests.</p>
                  ) : (
                    payments.filter(p => p.status === 'pending').map(p => (
                      <div key={p.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="text-lg font-black text-teal-500 italic">৳{p.amount}</div>
                            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">User: {p.userId}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-black text-orange-500 uppercase tracking-widest">{p.method}</div>
                            <div className="text-[10px] text-gray-500 font-mono">{p.trxId}</div>
                          </div>
                        </div>
                        <div className="text-[10px] text-gray-500">Sender: {p.senderNumber}</div>
                        <div className="flex gap-2">
                          <button onClick={() => approvePayment(p.id)} className="flex-1 py-2 bg-teal-500 text-black font-black uppercase text-[10px] tracking-widest rounded-lg flex items-center justify-center gap-1">
                            <Check size={14} /> Approve
                          </button>
                          <button onClick={() => rejectPayment(p.id)} className="flex-1 py-2 bg-red-500/20 text-red-500 font-black uppercase text-[10px] tracking-widest rounded-lg border border-red-500/20 flex items-center justify-center gap-1">
                            <X size={14} /> Reject
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
              )}

                {adminSubView === 'matches' && (
                  <section className="space-y-4">
                <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                  <Trophy className="text-orange-500" />
                  Match Manager
                </h3>
                <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Add New Match</h4>
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.target as any;
                      const fileInput = form.photo as HTMLInputElement;
                      const file = fileInput.files?.[0];

                      const handleCreation = (imgUrl: string) => {
                        const startTime = new Date(form.startTime.value).getTime();
                        addMatch({
                          name: form.name.value,
                          map: form.map.value,
                          time: form.time.value,
                          startTime: startTime,
                          entryFee: Number(form.entry.value),
                          totalPrize: Number(form.prize.value),
                          perKill: Number(form.perKill.value),
                          totalSlots: Number(form.totalSlots.value),
                          imageUrl: imgUrl,
                          roomId: form.roomId.value,
                          roomPassword: form.roomPassword.value
                        });
                        form.reset();
                      };

                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          handleCreation(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      } else {
                        handleCreation(form.imageUrl.value);
                      }
                    }}
                    className="grid grid-cols-2 gap-3"
                  >
                    <input name="name" required placeholder="Match Name" className="col-span-2 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <div className="col-span-2 space-y-2">
                      <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Match Photo</label>
                      <div className="flex gap-2">
                        <input name="photo" type="file" accept="image/*" className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs outline-none file:bg-orange-500 file:border-none file:rounded file:px-2 file:py-1 file:text-[10px] file:font-black file:uppercase file:mr-4" />
                        <span className="text-gray-500 text-[10px] flex items-center">OR</span>
                        <input name="imageUrl" placeholder="Image URL" className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                      </div>
                    </div>
                    <input name="map" required placeholder="Map" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="time" required placeholder="Display Time (e.g. 8:00 PM)" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <div className="col-span-2 space-y-2">
                      <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Countdown Start Time</label>
                      <input name="startTime" type="datetime-local" required className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    </div>
                    <input name="entry" type="number" required placeholder="Entry Fee" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="prize" type="number" required placeholder="Total Prize" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="perKill" type="number" required placeholder="Per Kill" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="totalSlots" type="number" required placeholder="Total Slots" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="roomId" placeholder="Room ID (Optional)" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <input name="roomPassword" placeholder="Room Password (Optional)" className="bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none" />
                    <button type="submit" className="col-span-2 py-3 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2">
                      <Plus size={18} /> Create Match
                    </button>
                  </form>
                </div>

                <div className="space-y-3">
                  {matches.map(m => (
                    <div key={m.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex justify-between items-center">
                      <div>
                        <div className="font-bold uppercase italic">{m.name}</div>
                        <div className="flex items-center gap-3 mt-1">
                          <div className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            <Users size={10} /> {m.joinedPlayers.length} / {m.totalSlots} Slots
                          </div>
                          <Countdown targetTime={m.startTime} showLabel={false} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setAdminViewingMatchId(m.id)}
                          className="p-2 bg-teal-500/10 text-teal-500 rounded-lg"
                        >
                          <Users size={18} />
                        </button>
                        <button 
                          onClick={() => {
                            const winnersCount = prompt('How many winners to add? (e.g. 3)', '3');
                            if (!winnersCount) return;
                            
                            const winners = [];
                            for (let i = 1; i <= Number(winnersCount); i++) {
                              const gameName = prompt(`Rank #${i} Game Name:`);
                              const kills = prompt(`Rank #${i} Kills:`, '0');
                              const prize = prompt(`Rank #${i} Prize (৳):`, '0');
                              
                              if (gameName) {
                                winners.push({
                                  rank: i,
                                  gameName,
                                  kills: Number(kills),
                                  prize: Number(prize)
                                });
                              }
                            }
                            
                            if (winners.length > 0) {
                              const newResult: MatchResult = {
                                id: Math.random().toString(36).substr(2, 9),
                                matchId: m.id,
                                matchName: m.name,
                                winners,
                                timestamp: Date.now()
                              };
                              setMatchResults([...matchResults, newResult]);
                              alert('Results published successfully!');
                            }
                          }}
                          className="p-2 bg-yellow-500/10 text-yellow-500 rounded-lg"
                          title="Publish Results"
                        >
                          <Trophy size={18} />
                        </button>
                        <button onClick={() => deleteMatch(m.id)} className="p-2 bg-red-500/10 text-red-500 rounded-lg">
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              )}

                {adminSubView === 'users' && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold uppercase italic flex items-center gap-2">
                        <Users className="text-orange-500" />
                        User Management
                      </h3>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setUserSearchTerm(userSearchTerm === 'is:banned' ? '' : 'is:banned')}
                          className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest transition-all ${
                            userSearchTerm === 'is:banned' ? 'bg-red-500 text-black' : 'bg-white/5 text-gray-500 border border-white/10'
                          }`}
                        >
                          Banned
                        </button>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
                          <input 
                            type="text" 
                            placeholder="Search users..." 
                            value={userSearchTerm === 'is:banned' ? '' : userSearchTerm}
                            onChange={(e) => setUserSearchTerm(e.target.value)}
                            className="bg-white/5 border border-white/10 rounded-full pl-9 pr-4 py-2 text-[10px] outline-none focus:border-orange-500 transition-all"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {users.filter(u => {
                        if (userSearchTerm === 'is:banned') return u.isBanned;
                        return u.gameName.toLowerCase().includes(userSearchTerm.toLowerCase()) || 
                               u.userId.toLowerCase().includes(userSearchTerm.toLowerCase());
                      }).map(u => (
                        <div key={u.userId} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex justify-between items-center">
                          <div>
                            <div className="flex items-center gap-2">
                              <div className="font-bold uppercase italic">{u.gameName}</div>
                              {u.isBanned && (
                                <span className="px-2 py-0.5 bg-red-500 text-black text-[8px] font-black uppercase rounded-full">Banned</span>
                              )}
                            </div>
                            <div className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">ID: {u.userId}</div>
                            <div className="text-[10px] text-teal-500 font-bold uppercase tracking-widest mt-1">
                              Balance: ৳{u.balance} | Winnings: ৳{u.winnings}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button 
                              onClick={() => setEditingUser(u)}
                              className="p-2 bg-orange-500/10 text-orange-500 rounded-lg"
                            >
                              <User size={18} />
                            </button>
                            <button 
                              onClick={() => setEditingUser(u)}
                              className={`p-2 rounded-lg ${u.isBanned ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}
                            >
                              <ShieldAlert size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
                {adminSubView === 'logs' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <History className="text-gray-300" />
                        Transaction Logs
                      </h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            if (confirm('Are you sure you want to clear all logs?')) {
                              setTransactionLogs([]);
                            }
                          }}
                          className="px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-[8px] font-black uppercase tracking-widest text-red-500"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 no-scrollbar">
                      {transactionLogs.length === 0 ? (
                        <p className="text-center py-8 text-gray-500 text-sm italic">No transaction logs yet.</p>
                      ) : (
                        transactionLogs.sort((a, b) => b.timestamp - a.timestamp).map(log => (
                          <div key={log.id} className="bg-black/40 border border-white/10 p-4 rounded-2xl flex justify-between items-center">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                  log.type === 'payment' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                                }`}>
                                  {log.type}
                                </span>
                                <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                                  log.status === 'approved' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                                }`}>
                                  {log.status}
                                </span>
                              </div>
                              <div className="text-sm font-black uppercase italic tracking-tight">৳{log.amount} via {log.method}</div>
                              <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest">
                                User ID: {log.userId} • {new Date(log.timestamp).toLocaleString()}
                              </div>
                              <div className="text-[10px] text-gray-400 italic">{log.details}</div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {adminSubView === 'shop' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <ShoppingBag className="text-pink-500" />
                        Store Management
                      </h3>
                    </div>

                    <div className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-6">
                      <h4 className="text-sm font-black uppercase tracking-widest text-gray-500">Add New Product</h4>
                      <form onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget;
                        const newItem: ShopItem = {
                          id: Math.random().toString(36).substr(2, 9),
                          name: form.productName.value,
                          description: form.description.value,
                          price: Number(form.price.value),
                          type: form.type.value as any,
                          color: form.color.value || undefined
                        };
                        setShopItems([...shopItems, newItem]);
                        form.reset();
                        alert('Product added successfully!');
                      }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Product Name</label>
                          <input name="productName" required placeholder="e.g. Neon Frame" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Price (৳)</label>
                          <input name="price" type="number" required placeholder="500" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                        </div>
                        <div className="space-y-2 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Description</label>
                          <textarea name="description" required placeholder="Describe the item..." className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none h-20 resize-none" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Category</label>
                          <select name="type" required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none appearance-none">
                            <option value="frame">Profile Frame</option>
                            <option value="badge">Badge</option>
                            <option value="entry_card">Entry Card</option>
                            <option value="name_color">Name Color</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-1">Color (Hex Code, optional)</label>
                          <input name="color" placeholder="#FF0000" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-orange-500 outline-none" />
                        </div>
                        <button type="submit" className="md:col-span-2 py-4 bg-pink-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-pink-400 transition-all flex items-center justify-center gap-2">
                          <Plus size={18} /> Add to Store
                        </button>
                      </form>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-sm font-black uppercase tracking-widest text-gray-500">Current Inventory</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {shopItems.map(item => (
                          <div key={item.id} className="bg-black/40 border border-white/10 p-4 rounded-2xl flex justify-between items-center group">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
                                {item.type === 'frame' && <div className="w-8 h-8 rounded border-2" style={{ borderColor: item.color || '#fff' }} />}
                                {item.type === 'badge' && <Trophy className="text-yellow-500" size={24} />}
                                {item.type === 'entry_card' && <CreditCard className="text-teal-500" size={24} />}
                                {item.type === 'name_color' && <div className="w-6 h-6 rounded-full" style={{ backgroundColor: item.color || '#fff' }} />}
                              </div>
                              <div>
                                <div className="font-bold uppercase italic text-sm">{item.name}</div>
                                <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">৳{item.price} • {item.type}</div>
                              </div>
                            </div>
                            <button 
                              onClick={() => {
                                if (confirm(`Delete ${item.name} from store?`)) {
                                  setShopItems(shopItems.filter(i => i.id !== item.id));
                                }
                              }}
                              className="p-2 bg-red-500/10 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <X size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {adminSubView === 'topup' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <Smartphone className="text-teal-500" />
                        Topup Requests ({topupRequests.filter(r => r.status === 'pending').length})
                      </h3>
                    </div>

                    <div className="space-y-4">
                      {topupRequests.filter(r => r.status === 'pending').length === 0 ? (
                        <p className="text-center py-12 text-gray-500 text-sm italic border border-white/5 rounded-3xl bg-black/20">No pending topup requests.</p>
                      ) : (
                        topupRequests.filter(r => r.status === 'pending').map(request => (
                          <div key={request.id} className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4 group hover:border-teal-500/30 transition-all">
                            <div className="flex justify-between items-start">
                              <div className="space-y-1">
                                <div className="text-2xl font-black text-teal-500 italic leading-none">{request.diamonds} Diamonds</div>
                                <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">Player ID: <span className="text-white font-mono">{request.gameId}</span></div>
                                <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">User ID: <span className="text-white">{request.userId}</span></div>
                              </div>
                              <div className="text-right space-y-1">
                                <div className="text-lg font-black text-white italic leading-none">৳{request.price}</div>
                                <div className="text-[8px] font-black uppercase tracking-widest text-gray-500">{new Date(request.timestamp).toLocaleString()}</div>
                              </div>
                            </div>
                            
                            <div className="flex gap-3">
                              <button 
                                onClick={() => {
                                  const updated = topupRequests.map(r => r.id === request.id ? { ...r, status: 'approved' as const } : r);
                                  setTopupRequests(updated);
                                  
                                  // Send notification
                                  const newNotif: Notification = {
                                    id: Math.random().toString(36).substr(2, 9),
                                    userId: request.userId,
                                    title: 'Topup Approved!',
                                    message: `Your topup request for ${request.diamonds} Diamonds has been approved.`,
                                    timestamp: Date.now(),
                                    isRead: false,
                                    type: 'success'
                                  };
                                  setNotifications([newNotif, ...notifications]);
                                  localStorage.setItem('ff_notifications', JSON.stringify([newNotif, ...notifications]));
                                  updateMissionProgress('topup', 1, request.userId);

                                  alert('Topup request approved!');
                                }}
                                className="flex-1 py-3 bg-teal-500 text-black font-black uppercase tracking-widest text-xs rounded-xl hover:bg-teal-400 transition-all shadow-lg shadow-teal-500/10 flex items-center justify-center gap-2"
                              >
                                <Check size={16} /> Mark as Done
                              </button>
                              <button 
                                onClick={() => {
                                  if (confirm('Reject this topup request and refund the user?')) {
                                    const updated = topupRequests.map(r => r.id === request.id ? { ...r, status: 'rejected' as const } : r);
                                    setTopupRequests(updated);
                                    
                                    // Send notification
                                    const newNotif: Notification = {
                                      id: Math.random().toString(36).substr(2, 9),
                                      userId: request.userId,
                                      title: 'Topup Rejected',
                                      message: `Your topup request for ${request.diamonds} Diamonds was rejected. Balance refunded.`,
                                      timestamp: Date.now(),
                                      isRead: false,
                                      type: 'warning'
                                    };
                                    setNotifications([newNotif, ...notifications]);
                                    localStorage.setItem('ff_notifications', JSON.stringify([newNotif, ...notifications]));

                                    // Refund user
                                    const user = users.find(u => u.userId === request.userId);
                                    if (user) {
                                      const updatedUser = { ...user, balance: user.balance + request.price };
                                      const updatedUsers = users.map(u => u.userId === user.userId ? updatedUser : u);
                                      setUsers(updatedUsers);
                                      if (currentUser?.userId === user.userId) {
                                        setCurrentUser(updatedUser);
                                        localStorage.setItem('ff_session', JSON.stringify(updatedUser));
                                      }
                                      localStorage.setItem('ff_users', JSON.stringify(updatedUsers));
                                    }
                                    alert('Topup request rejected and refunded.');
                                  }
                                }}
                                className="px-6 py-3 bg-red-500/10 text-red-500 border border-red-500/20 font-black uppercase tracking-widest text-xs rounded-xl hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"
                              >
                                <X size={16} /> Reject
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Recent History</h4>
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 no-scrollbar">
                        {topupRequests.filter(r => r.status !== 'pending').sort((a, b) => b.timestamp - a.timestamp).map(request => (
                          <div key={request.id} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center opacity-60">
                            <div>
                              <div className="text-sm font-black italic">{request.diamonds} Diamonds</div>
                              <div className="text-[8px] font-black uppercase tracking-widest text-gray-500">ID: {request.gameId} • {request.status}</div>
                            </div>
                            <div className={`text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full ${
                              request.status === 'approved' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                            }`}>
                              {request.status}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {adminSubView === 'topup_packages' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <Smartphone className="text-teal-500" />
                        Manage Topup Packages
                      </h3>
                      <button 
                        onClick={() => setShowAddTopupModal(true)}
                        className="px-4 py-2 bg-teal-500 text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 transition-all flex items-center gap-2"
                      >
                        <Plus size={14} /> Add Package
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {topupPackages.map(pkg => (
                        <div key={pkg.id} className="bg-black/40 border border-white/10 p-6 rounded-3xl flex justify-between items-center group hover:border-teal-500/30 transition-all">
                          <div className="space-y-1">
                            <div className="text-2xl font-black text-teal-500 italic leading-none">{pkg.diamonds} Diamonds</div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">Price: <span className="text-white">৳{pkg.price}</span></div>
                            {pkg.tag && <div className="text-[8px] font-black uppercase tracking-widest text-pink-500">{pkg.tag}</div>}
                          </div>
                          <button 
                            onClick={() => {
                              const updated = topupPackages.filter(p => p.id !== pkg.id);
                              setTopupPackages(updated);
                              localStorage.setItem('ff_topup_packages', JSON.stringify(updated));
                            }}
                            className="p-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {adminSubView === 'maintenance' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <ShieldAlert className="text-red-500" />
                        Maintenance Settings
                      </h3>
                    </div>

                    {/* Global Site Maintenance */}
                    <div className={`p-6 rounded-3xl border transition-all ${appConfig.isMaintenanceMode ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}>
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="space-y-1">
                          <div className="text-xl font-black uppercase italic">Global Site Maintenance</div>
                          <p className="text-xs text-gray-500 font-medium">When enabled, the entire site will be inaccessible to regular users.</p>
                        </div>
                        <button 
                          onClick={() => {
                            const updatedConfig = { ...appConfig, isMaintenanceMode: !appConfig.isMaintenanceMode };
                            setAppConfig(updatedConfig);
                            localStorage.setItem('ff_config', JSON.stringify(updatedConfig));
                          }}
                          className={`px-8 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                            appConfig.isMaintenanceMode 
                            ? 'bg-green-500 text-black hover:bg-green-400' 
                            : 'bg-red-500 text-white hover:bg-red-400'
                          }`}
                        >
                          {appConfig.isMaintenanceMode ? 'Turn Site ON' : 'Turn Site OFF'}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-widest text-gray-500 ml-2">Individual Feature Maintenance</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(appConfig.featureMaintenance).map(([feature, isUnderMaintenance]) => (
                          <div key={feature} className={`bg-black/40 border p-5 rounded-3xl flex justify-between items-center group transition-all ${isUnderMaintenance ? 'border-red-500/30' : 'border-white/10 hover:border-white/20'}`}>
                            <div className="space-y-1">
                              <div className="text-sm font-black text-white uppercase italic leading-none">{feature}</div>
                              <div className={`text-[9px] font-black uppercase tracking-widest ${isUnderMaintenance ? 'text-red-500' : 'text-green-500'}`}>
                                {isUnderMaintenance ? 'Maintenance' : 'Active'}
                              </div>
                            </div>
                            <button 
                              onClick={() => {
                                const updatedConfig = {
                                  ...appConfig,
                                  featureMaintenance: {
                                    ...appConfig.featureMaintenance,
                                    [feature as keyof typeof appConfig.featureMaintenance]: !isUnderMaintenance
                                  }
                                };
                                setAppConfig(updatedConfig);
                                localStorage.setItem('ff_config', JSON.stringify(updatedConfig));
                              }}
                              className={`p-2 rounded-xl transition-all ${
                                isUnderMaintenance 
                                ? 'bg-green-500/20 text-green-500 hover:bg-green-500/30' 
                                : 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
                              }`}
                            >
                              {isUnderMaintenance ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-widest text-gray-500">Maintenance Message</h4>
                      <p className="text-[10px] text-gray-600 uppercase font-bold">This message will be shown when the site or a feature is under maintenance.</p>
                      <textarea 
                        value={appConfig.maintenanceMessage}
                        onChange={(e) => {
                          const updatedConfig = { ...appConfig, maintenanceMessage: e.target.value };
                          setAppConfig(updatedConfig);
                          localStorage.setItem('ff_config', JSON.stringify(updatedConfig));
                        }}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-sm font-bold focus:border-red-500 outline-none transition-all min-h-[100px]"
                        placeholder="Enter maintenance message..."
                      />
                    </div>
                  </div>
                )}

                {adminSubView === 'analytics' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                      <BarChart3 className="text-teal-400" />
                      Financial Analytics
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4">
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Revenue Overview</div>
                        <div className="space-y-4">
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-gray-400">Total Deposits</div>
                            <div className="text-2xl font-black text-green-500 italic">৳{payments.filter(p => p.status === 'approved').reduce((acc, p) => acc + p.amount, 0)}</div>
                          </div>
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-gray-400">Total Payouts</div>
                            <div className="text-2xl font-black text-red-500 italic">৳{withdrawRequests.filter(w => w.status === 'approved').reduce((acc, w) => acc + w.amount, 0)}</div>
                          </div>
                          <div className="h-px bg-white/10" />
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-white">Net Profit</div>
                            <div className="text-3xl font-black text-orange-500 italic">
                              ৳{payments.filter(p => p.status === 'approved').reduce((acc, p) => acc + p.amount, 0) - 
                                withdrawRequests.filter(w => w.status === 'approved').reduce((acc, w) => acc + w.amount, 0)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4">
                        <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">User Engagement</div>
                        <div className="space-y-4">
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-gray-400">Total Registered Users</div>
                            <div className="text-2xl font-black text-teal-500 italic">{users.length}</div>
                          </div>
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-gray-400">Total Matches Played</div>
                            <div className="text-2xl font-black text-orange-500 italic">{matches.reduce((acc, m) => acc + m.joinedPlayers.length, 0)}</div>
                          </div>
                          <div className="flex justify-between items-end">
                            <div className="text-sm font-bold text-gray-400">Average XP</div>
                            <div className="text-2xl font-black text-purple-500 italic">
                              {users.length > 0 ? Math.round(users.reduce((acc, u) => acc + (u.xp || 0), 0) / users.length) : 0}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/40 border border-white/10 p-6 rounded-3xl space-y-4">
                      <div className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Recent Activity (Last 24h)</div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest mb-1">New Users</div>
                          <div className="text-xl font-black text-white italic">
                            {users.filter(u => u.createdAt && (Date.now() - new Date(u.createdAt).getTime()) < 86400000).length}
                          </div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest mb-1">Deposits</div>
                          <div className="text-xl font-black text-green-500 italic">
                            ৳{payments.filter(p => p.status === 'approved' && (Date.now() - p.timestamp) < 86400000).reduce((acc, p) => acc + p.amount, 0)}
                          </div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest mb-1">Withdraws</div>
                          <div className="text-xl font-black text-red-500 italic">
                            ৳{withdrawRequests.filter(w => w.status === 'approved' && (Date.now() - w.timestamp) < 86400000).reduce((acc, w) => acc + w.amount, 0)}
                          </div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <div className="text-[8px] text-gray-500 uppercase font-black tracking-widest mb-1">Match Joins</div>
                          <div className="text-xl font-black text-orange-500 italic">
                            {matches.reduce((acc, m) => acc + m.joinedPlayers.filter(p => (Date.now() - p.joinedAt) < 86400000).length, 0)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {adminSubView === 'missions' && (
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6 space-y-8">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-black uppercase italic flex items-center gap-2">
                        <Target className="text-orange-500" />
                        Manage Daily Missions
                      </h3>
                      <button 
                        onClick={() => setShowAddMissionModal(true)}
                        className="px-4 py-2 bg-orange-500 text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all flex items-center gap-2"
                      >
                        <Plus size={14} /> Add Mission
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {missions.map(mission => (
                        <div key={mission.id} className="bg-black/40 border border-white/10 p-6 rounded-3xl flex justify-between items-center group hover:border-orange-500/30 transition-all">
                          <div className="space-y-1">
                            <div className="text-lg font-black text-white uppercase italic leading-none">{mission.title}</div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                              Reward: <span className="text-orange-500">৳{mission.reward}</span> • XP: <span className="text-teal-500">{mission.xpReward}</span> • Req: <span className="text-white">{mission.requirement}</span> • Type: <span className="text-pink-500">{mission.type}</span>
                            </div>
                          </div>
                          <button 
                            onClick={() => {
                              const updated = missions.filter(m => m.id !== mission.id);
                              setMissions(updated);
                              localStorage.setItem('ff_missions', JSON.stringify(updated));
                            }}
                            className="p-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Player Management Modal */}
              <AnimatePresence>
                {adminViewingMatchId && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/90 backdrop-blur-md z-[110] flex items-center justify-center p-4"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-md space-y-6 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="text-xl font-black uppercase italic tracking-tight">
                          {matches.find(m => m.id === adminViewingMatchId)?.name} Players
                        </h3>
                        <button onClick={() => setAdminViewingMatchId(null)} className="p-2 bg-white/5 rounded-lg">
                          <X size={20} />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                        {/* Room Info Editor */}
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
                          <h4 className="text-[10px] text-orange-500 font-black uppercase tracking-widest">Update Room Info</h4>
                          <form 
                            onSubmit={(e) => {
                              e.preventDefault();
                              const form = e.target as any;
                              updateMatchRoomInfo(adminViewingMatchId, form.roomId.value, form.roomPassword.value, form.isPublished.checked);
                            }}
                            className="space-y-3"
                          >
                            <input name="roomId" defaultValue={matches.find(m => m.id === adminViewingMatchId)?.roomId} placeholder="Room ID" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs outline-none" />
                            <input name="roomPassword" defaultValue={matches.find(m => m.id === adminViewingMatchId)?.roomPassword} placeholder="Room Password" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs outline-none" />
                            
                            <div className="flex items-center gap-2 px-2">
                              <input 
                                type="checkbox" 
                                name="isPublished" 
                                id="isPublished"
                                defaultChecked={matches.find(m => m.id === adminViewingMatchId)?.isRoomPublished}
                                className="w-4 h-4 accent-orange-500"
                              />
                              <label htmlFor="isPublished" className="text-[10px] text-gray-400 font-black uppercase tracking-widest cursor-pointer">Publish to Players</label>
                            </div>

                            <button type="submit" className="w-full py-2 bg-teal-500 text-black font-black uppercase text-[10px] tracking-widest rounded-lg">Save & Update</button>
                          </form>
                        </div>

                        <div className="h-px bg-white/10 my-4" />

                      {/* Add Topup Modal */}
                      <AnimatePresence>
                        {showAddTopupModal && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[120] flex items-center justify-center p-4"
                          >
                            <motion.div 
                              initial={{ scale: 0.9, y: 20 }}
                              animate={{ scale: 1, y: 0 }}
                              exit={{ scale: 0.9, y: 20 }}
                              className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-md space-y-6 shadow-2xl"
                            >
                              <div className="flex justify-between items-center">
                                <h3 className="text-xl font-black uppercase italic tracking-tight">Add Topup Package</h3>
                                <button onClick={() => setShowAddTopupModal(false)} className="p-2 bg-white/5 rounded-lg">
                                  <X size={20} />
                                </button>
                              </div>
                              <form 
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const form = e.target as any;
                                  const diamonds = parseInt(form.diamonds.value);
                                  const price = parseInt(form.price.value);
                                  const tag = form.tag.value;
                                  if (diamonds && price) {
                                    const newPkg: TopupPackage = {
                                      id: 'tp_' + Date.now(),
                                      diamonds,
                                      price,
                                      tag: tag || undefined
                                    };
                                    const updated = [...topupPackages, newPkg];
                                    setTopupPackages(updated);
                                    localStorage.setItem('ff_topup_packages', JSON.stringify(updated));
                                    setShowAddTopupModal(false);
                                  }
                                }}
                                className="space-y-4"
                              >
                                <div className="space-y-2">
                                  <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Diamonds</label>
                                  <input name="diamonds" type="number" required placeholder="Number of Diamonds" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-teal-500 outline-none" />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Price (৳)</label>
                                  <input name="price" type="number" required placeholder="Price in BDT" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-teal-500 outline-none" />
                                </div>
                                <div className="space-y-2">
                                  <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Tag (Optional)</label>
                                  <input name="tag" type="text" placeholder="e.g. Popular, Best Value" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-teal-500 outline-none" />
                                </div>
                                <button type="submit" className="w-full py-4 bg-teal-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-teal-400 active:scale-95 transition-all">Add Package</button>
                              </form>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Add Mission Modal */}
                      <AnimatePresence>
                        {showAddMissionModal && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[120] flex items-center justify-center p-4"
                          >
                            <motion.div 
                              initial={{ scale: 0.9, y: 20 }}
                              animate={{ scale: 1, y: 0 }}
                              exit={{ scale: 0.9, y: 20 }}
                              className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-md space-y-6 shadow-2xl"
                            >
                              <div className="flex justify-between items-center">
                                <h3 className="text-xl font-black uppercase italic tracking-tight">Add Daily Mission</h3>
                                <button onClick={() => setShowAddMissionModal(false)} className="p-2 bg-white/5 rounded-lg">
                                  <X size={20} />
                                </button>
                              </div>
                              <form 
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const form = e.target as any;
                                  const title = form.title.value;
                                  const reward = parseInt(form.reward.value);
                                  const xpReward = parseInt(form.xpReward.value);
                                  const requirement = parseInt(form.requirement.value);
                                  const type = form.type.value;
                                  if (title && reward && xpReward && requirement && type) {
                                    const newMission: Mission = {
                                      id: 'm_' + Date.now(),
                                      title,
                                      description: '',
                                      reward,
                                      xpReward,
                                      requirement,
                                      type: type as any
                                    };
                                    const updated = [...missions, newMission];
                                    setMissions(updated);
                                    localStorage.setItem('ff_missions', JSON.stringify(updated));
                                    setShowAddMissionModal(false);
                                  }
                                }}
                                className="space-y-4"
                              >
                                <div className="space-y-2">
                                  <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Mission Title</label>
                                  <input name="title" type="text" required placeholder="e.g. Play 5 Matches" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Reward (৳)</label>
                                    <input name="reward" type="number" required placeholder="Amount" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">XP Reward</label>
                                    <input name="xpReward" type="number" required placeholder="XP" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Requirement</label>
                                    <input name="requirement" type="number" required placeholder="Count" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                                  </div>
                                  <div className="space-y-2">
                                    <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Type</label>
                                    <select name="type" required className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none text-xs">
                                      <option value="matches">Matches</option>
                                      <option value="wins">Wins</option>
                                      <option value="kills">Kills</option>
                                      <option value="spin">Spin</option>
                                      <option value="checkin">Check-in</option>
                                      <option value="refer">Refer</option>
                                      <option value="topup">Topup</option>
                                    </select>
                                  </div>
                                </div>
                                <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 active:scale-95 transition-all">Add Mission</button>
                              </form>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                        {matches.find(m => m.id === adminViewingMatchId)?.joinedPlayers.length === 0 ? (
                          <p className="text-center py-8 text-gray-500 text-sm italic">No players have joined yet.</p>
                        ) : (
                          matches.find(m => m.id === adminViewingMatchId)?.joinedPlayers.map(player => {
                            const user = users.find(u => u.userId === player.userId);
                            return (
                              <div key={player.userId} className="bg-white/5 border border-white/10 rounded-xl p-3 flex justify-between items-center">
                                <div>
                                  <div className="text-sm font-bold text-white">{user?.gameName || 'Unknown'}</div>
                                  <div className="text-[10px] text-gray-500 font-mono uppercase tracking-widest">ID: {player.userId}</div>
                                  <div className="text-[9px] text-teal-500 font-bold uppercase tracking-tighter">
                                    Joined: {new Date(player.joinedAt).toLocaleTimeString()}
                                  </div>
                                </div>
                                <button 
                                  onClick={() => removePlayerFromMatch(adminViewingMatchId, player.userId)}
                                  className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <button 
                        onClick={() => setAdminViewingMatchId(null)}
                        className="w-full py-4 bg-white/10 text-white font-black uppercase tracking-widest rounded-xl"
                      >
                        Close
                      </button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Edit User Modal */}
              <AnimatePresence>
                {editingUser && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/90 backdrop-blur-md z-[120] flex items-center justify-center p-4"
                  >
                    <motion.div 
                      initial={{ scale: 0.9, y: 20 }}
                      animate={{ scale: 1, y: 0 }}
                      exit={{ scale: 0.9, y: 20 }}
                      className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-md space-y-6 shadow-2xl"
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="text-xl font-black uppercase italic tracking-tight">Edit User Profile</h3>
                        <button onClick={() => setEditingUser(null)} className="p-2 bg-white/5 rounded-lg">
                          <X size={20} />
                        </button>
                      </div>

                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          const form = e.target as any;
                          updateUser({
                            ...editingUser,
                            gameName: form.gameName.value,
                            balance: Number(form.balance.value),
                            winnings: Number(form.winnings.value),
                            role: form.role.value,
                            isBanned: form.isBanned.value === 'true',
                            banReason: form.banReason.value
                          });
                        }}
                        className="space-y-4"
                      >
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Game Name</label>
                          <input name="gameName" defaultValue={editingUser.gameName} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Balance</label>
                            <input name="balance" type="number" defaultValue={editingUser.balance} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Winnings</label>
                            <input name="winnings" type="number" defaultValue={editingUser.winnings} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Role</label>
                            <select name="role" defaultValue={editingUser.role} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500">
                              <option value="user">User</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Status</label>
                            <select name="isBanned" defaultValue={editingUser.isBanned ? 'true' : 'false'} className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500">
                              <option value="false">Active</option>
                              <option value="true">Banned</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Ban Reason (Optional)</label>
                          <input name="banReason" defaultValue={editingUser.banReason || ''} placeholder="e.g. Using hacks, abusive behavior" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500" />
                        </div>
                        <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 transition-all">
                          Update Profile
                        </button>
                      </form>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {(view === 'login' || view === 'signup' || view === 'adminLogin') && (
            <motion.div 
              key="auth"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <header className="flex justify-between items-center">
                <div className="space-y-1">
                  <h1 className="text-4xl font-black tracking-tighter uppercase italic">
                    {view === 'login' ? 'Welcome Back' : view === 'signup' ? 'Create Account' : 'Admin Access'}
                  </h1>
                  <p className="text-gray-400 text-sm font-medium">
                    {view === 'login' ? 'Login to your account' : view === 'signup' ? 'Join the tournament platform' : 'Restricted area'}
                  </p>
                </div>
                <button 
                  onClick={handleShare}
                  className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-orange-500"
                  title="Share App"
                >
                  <Share2 size={20} />
                </button>
              </header>

              <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-6">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.target as any;
                    if (view === 'login') handleLogin(form.userId.value, form.password.value);
                    else if (view === 'signup') {
                      const file = form.avatar?.files?.[0];
                      const handleSignupWithAvatar = (avatarUrl?: string) => {
                        handleSignup(form.userId.value, form.gameName.value, form.password.value, avatarUrl, form.refCode?.value);
                      };

                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          handleSignupWithAvatar(reader.result as string);
                        };
                        reader.readAsDataURL(file);
                      } else {
                        handleSignupWithAvatar();
                      }
                    }
                    else if (view === 'adminLogin') handleAdminLogin(form.username.value, form.password.value);
                  }}
                  className="space-y-4"
                >
                  {view !== 'adminLogin' ? (
                    <>
                      {view === 'signup' && (
                        <div className="flex flex-col items-center gap-4 mb-6">
                          <div className="w-24 h-24 bg-teal-500/10 rounded-2xl border-2 border-dashed border-teal-500/30 flex items-center justify-center overflow-hidden relative group">
                            <User size={40} className="text-teal-500" />
                            <label className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                              <ImageIcon size={24} className="text-white" />
                              <input 
                                type="file" 
                                name="avatar" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    const img = e.target.parentElement?.parentElement?.querySelector('img') || document.createElement('img');
                                    img.className = "w-full h-full object-cover absolute inset-0";
                                    reader.onloadend = () => {
                                      img.src = reader.result as string;
                                      if (!img.parentElement) {
                                        e.target.parentElement?.parentElement?.appendChild(img);
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>
                          <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Upload Profile Photo</p>
                        </div>
                      )}
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">User ID</label>
                        <input name="userId" type="text" required placeholder="Unique ID" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                      {view === 'signup' && (
                        <>
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Game Name</label>
                            <input name="gameName" type="text" required placeholder="In-game Name" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Referral Code (Optional)</label>
                            <input name="refCode" type="text" placeholder="Referral Code" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                          </div>
                        </>
                      )}
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Password</label>
                        <input name="password" type="password" required placeholder="••••••••" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Admin Username</label>
                        <input name="username" type="text" required placeholder="Admin ID" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] text-gray-500 uppercase font-black tracking-widest ml-1">Admin Password</label>
                        <input name="password" type="password" required placeholder="••••••••" className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 focus:border-orange-500 outline-none" />
                      </div>
                    </>
                  )}
                  <button type="submit" className="w-full py-4 bg-orange-500 text-black font-black uppercase tracking-widest rounded-xl hover:bg-orange-400 active:scale-95 transition-all">
                    {view === 'login' ? 'Sign In' : view === 'signup' ? 'Register' : 'Authenticate'}
                  </button>
                  <button type="button" onClick={handleShare} className="w-full py-4 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
                    <Share2 size={20} /> Share App
                  </button>
                </form>

                <div className="text-center">
                  {view === 'login' ? (
                    <button onClick={() => setView('signup')} className="text-xs text-gray-400 hover:text-orange-500">Don't have an account? <span className="font-bold text-white">Sign Up</span></button>
                  ) : view === 'signup' ? (
                    <button onClick={() => setView('login')} className="text-xs text-gray-400 hover:text-orange-500">Already have an account? <span className="font-bold text-white">Login</span></button>
                  ) : (
                    <button onClick={() => setView('profile')} className="text-xs text-gray-400 hover:text-orange-500">Back to Profile</button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isAIChatOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="fixed bottom-24 right-4 left-4 md:left-auto md:w-96 bg-[#0a0a0a] border border-white/10 rounded-3xl shadow-2xl z-[100] overflow-hidden flex flex-col h-[500px]"
            >
              {/* Header */}
              <div className="p-4 bg-orange-500 flex items-center justify-between">
                <div className="flex items-center gap-3 text-black">
                  <div className="w-10 h-10 bg-black/10 rounded-xl flex items-center justify-center">
                    <Bot size={24} />
                  </div>
                  <div>
                    <h3 className="font-black uppercase tracking-tighter text-sm">AI Support</h3>
                    <p className="text-[10px] font-bold opacity-70">Online & Ready to Help</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsAIChatOpen(false)}
                  className="p-2 hover:bg-black/10 rounded-lg transition-colors"
                >
                  <X size={20} className="text-black" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                {aiChatMessages.length === 0 && (
                  <div className="text-center py-8 space-y-4">
                    <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto text-orange-500">
                      <Bot size={32} />
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-black uppercase tracking-widest text-sm">Welcome to RK Support</h4>
                      <p className="text-xs text-gray-500 max-w-[200px] mx-auto">Ask me anything about deposits, withdrawals, or game rules!</p>
                    </div>
                  </div>
                )}
                {aiChatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-3 rounded-2xl text-xs font-medium ${
                      msg.role === 'user' 
                        ? 'bg-orange-500 text-black rounded-tr-none' 
                        : 'bg-white/5 border border-white/10 text-white rounded-tl-none'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isAITyping && (
                  <div className="flex justify-start">
                    <div className="bg-white/5 border border-white/10 p-3 rounded-2xl rounded-tl-none">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce" />
                        <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.elements.namedItem('message') as HTMLInputElement;
                  if (input.value.trim()) {
                    handleAIChat(input.value);
                    input.value = '';
                  }
                }}
                className="p-4 border-t border-white/10 bg-black/40"
              >
                <div className="relative">
                  <input 
                    name="message"
                    autoComplete="off"
                    placeholder="Type your question..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pr-12 text-xs focus:border-orange-500 outline-none transition-all duration-200"
                  />
                  <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-orange-500 hover:scale-110 transition-transform">
                    <Send size={18} />
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating AI Chat Button */}
        <button 
          onClick={() => setIsAIChatOpen(true)}
          className={`fixed bottom-24 right-6 w-14 h-14 bg-orange-500 text-black rounded-2xl shadow-2xl shadow-orange-500/20 flex items-center justify-center z-[90] hover:scale-110 active:scale-95 transition-all duration-200 ${isAIChatOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
        >
          <Bot size={28} />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-teal-500 border-2 border-[#0a0a0a] rounded-full animate-pulse" />
        </button>

      </main>
    </div>
  );
}
