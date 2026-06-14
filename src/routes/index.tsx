import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home, Radio, QrCode, User, Wallet, Search, ArrowUpRight,
  Flame, Timer, Gavel, TrendingUp, X, ScanLine, 
  ChevronRight, Globe, Layers, Zap, Lock, ArrowRightLeft, LogOut, Plus, CheckCircle2,
  History, DollarSign, ActivitySquare, Award, XCircle, Clock, Info, ExternalLink, ShieldCheck, ShieldAlert,
  Bell, Settings
} from "lucide-react";
import { supabase } from "./supabaseClient"; 

// --- Types & Global Declarations ---
declare global {
  interface Window {
    solana: any;
  }
}

type BidRecord = {
  bidder: string; 
  amount: number;
  time: number;
  rawWallet: string; 
};

type Auction = {
  id: string;
  title: string;
  category: string;
  image: string;
  bid: number;
  bids: number;
  endsAt: number;
  hot?: boolean;
  author: string;
  owner: string; 
  rawOwner: string; 
  isVerified: boolean; 
  description: string;
  history: BidRecord[];
};

type ToastType = {
  id: number;
  text: string;
  user: "Success" | "Error" | "Warning" | "System" | "Won" | "Lost";
  targetAuctionId?: string;
};

type NotificationItem = {
  id: string;
  text: string;
  type: "Won" | "Lost" | "System" | "Success";
  time: number;
  isRead: boolean;
  targetAuctionId?: string;
};

type UserProfile = {
  wallet: string;
  username: string;
  avatarUrl: string;
  role: "User" | "Curator";
};

const CATEGORIES = ["All", "Luxury", "Estate", "Classic", "Fine Art", "Gems", "Digital"];

// --- Utilities ---
function useCountdown(endsAt: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  const ms = Math.max(0, endsAt - now);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  
  const isEnded = ms === 0;

  return {
    label: isEnded ? "Ended" : (h > 0 ? `${h}h ${m}m ${s}s` : `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`),
    urgent: ms > 0 && ms < 600000, 
    isEnded,
    ms
  };
}

export const Route = createFileRoute("/")({
  component: Index,
});

export default function Index() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  
  // Modals State
  const [scanOpen, setScanOpen] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false); 
  const [biddingAuction, setBiddingAuction] = useState<Auction | null>(null); 
  const [detailAuction, setDetailAuction] = useState<Auction | null>(null); 
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Data States (DB Driven)
  const [toast, setToast] = useState<ToastType | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [notifiedAuctions, setNotifiedAuctions] = useState<string[]>([]); 
  
  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  // User & Auth States
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  // --- EFFECT: GANTI TITLE TAB ---
  useEffect(() => {
    document.title = "Lumen | Real World Asset Auctions";
  }, []);

  // --- DATABASE DATA LOADER & AUTO-SEED LOGIC ---
  const loadData = async () => {
    try {
      let aucRes = await supabase.from('auctions').select('*').order('created_at', { ascending: false });
      
      if (aucRes.data && aucRes.data.length === 0) {
        console.log("Database kosong, menyuntikkan data dummy untuk demo...");
        
        const { error: profileError } = await supabase.from('profiles').upsert([{ 
          wallet_address: 'system_escrow', 
          username: '@lumen_system', 
          avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=system', 
          role: 'Curator' 
        }], { onConflict: 'wallet_address' });

        if (profileError) console.error("Error inject profil bot:", profileError);

        const NOW = Date.now();
        const { error: auctionError } = await supabase.from('auctions').insert([
          {
            title: "Patek Philippe Nautilus 5711", category: "Luxury", image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&q=80",
            starting_bid: 412.8, current_bid: 412.8, bids_count: 0, ends_at: new Date(NOW + 1000 * 60 * 60 * 24).toISOString(), is_hot: true,
            author_wallet: 'system_escrow', owner_wallet: 'system_escrow', is_verified: true, description: "Kondisi sangat mulus (Mint 9.9/10). Kelengkapan box set original beserta sertifikasi on-chain eksklusif terverifikasi."
          },
          {
            title: "1962 Ferrari 250 GTO Heritage", category: "Classic", image: "https://images.unsplash.com/photo-1592198084033-aade902d1aae?auto=format&fit=crop&q=80",
            starting_bid: 18200.5, current_bid: 18200.5, bids_count: 0, ends_at: new Date(NOW + 1000 * 60 * 12).toISOString(), is_hot: true, 
            author_wallet: 'system_escrow', owner_wallet: 'system_escrow', is_verified: false, description: "Nomor sasis bersertifikat resmi Ferrari Classiche. Gunakan fitur scanner lalu masukkan/scan kode lelang untuk memverifikasi keaslian mobil ini."
          }
        ]);

        if (auctionError) console.error("Error inject produk bot:", auctionError);

        aucRes = await supabase.from('auctions').select('*').order('created_at', { ascending: false });
      }

      const [bidRes, profRes, notifRes] = await Promise.all([
        supabase.from('bids').select('*'),
        supabase.from('profiles').select('*'),
        walletAddress ? supabase.from('notifications').select('*').eq('user_wallet', walletAddress).order('created_at', { ascending: false }) : Promise.resolve({ data: [] })
      ]);

      if (aucRes.data && bidRes.data && profRes.data) {
        const getUname = (wallet: string) => profRes.data.find(p => p.wallet_address === wallet)?.username || wallet;

        const mappedAuctions: Auction[] = aucRes.data.map(auc => {
          const aucBids = bidRes.data
            .filter(b => b.auction_id === auc.id)
            .map(b => ({
              bidder: getUname(b.bidder_wallet),
              rawWallet: b.bidder_wallet,
              amount: Number(b.amount),
              time: new Date(b.created_at).getTime()
            }))
            .sort((a, b) => b.amount - a.amount);

          return {
            id: auc.id,
            title: auc.title,
            category: auc.category,
            image: auc.image,
            bid: Number(auc.current_bid) || Number(auc.starting_bid),
            bids: auc.bids_count,
            endsAt: new Date(auc.ends_at).getTime(),
            hot: auc.is_hot,
            author: getUname(auc.author_wallet),
            owner: getUname(auc.owner_wallet),
            rawOwner: auc.owner_wallet,
            isVerified: auc.is_verified,
            description: auc.description,
            history: aucBids
          };
        });
        setAuctions(mappedAuctions);
      }

      if (notifRes.data) {
        setNotifications(notifRes.data.map(n => ({
          id: n.id,
          text: n.text,
          type: n.type as NotificationItem["type"],
          time: new Date(n.created_at).getTime(),
          isRead: n.is_read,
          targetAuctionId: n.target_auction_id
        })));
      }
    } catch (err) {
      console.error("Gagal load data dari DB:", err);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line
  }, [walletAddress]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // --- LOGIC: Mendaftarkan Profile ke DB dengan Role yang Dipilih ---
  const initializeProfile = async (wallet: string, selectedRole: "User" | "Curator") => {
    try {
      const { data, error: selectErr } = await supabase.from('profiles').select('*').eq('wallet_address', wallet).maybeSingle();
      
      if (selectErr) console.error("Error cek profil:", selectErr);

      if (data) {
        // Jika sudah ada, update rolenya sesuai pilihan demo
        await supabase.from('profiles').update({ role: selectedRole }).eq('wallet_address', wallet);
        setCurrentUser({ wallet: data.wallet_address, username: data.username, avatarUrl: data.avatar_url, role: selectedRole });
      } else {
        const formatted = `${wallet.slice(0, 4)}...${wallet.slice(-4)}`;
        const newProfile = {
          wallet_address: wallet,
          username: `@user_${formatted}`,
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${wallet}`,
          role: selectedRole
        };
        const { error: insertErr } = await supabase.from('profiles').insert([newProfile]);
        if (insertErr) console.error("Gagal buat profil baru:", insertErr);
        
        setCurrentUser({ wallet: newProfile.wallet_address, username: newProfile.username, avatarUrl: newProfile.avatar_url, role: selectedRole });
      }
    } catch (e) {
      console.error("Profile initialization error", e);
    }
  };

  // --- LOGIC: Connect Wallet & Set Role ---
  const handleConnectWallet = async (selectedRole: "User" | "Curator") => {
    const provider = window.solana;
    if (provider?.isPhantom) {
      try {
        const resp = await provider.connect();
        const wallet = resp.publicKey.toString();
        setWalletAddress(wallet);
        await initializeProfile(wallet, selectedRole);
        
        setLoginModalOpen(false);
        setToast({ id: Date.now(), text: `Berhasil Login sebagai ${selectedRole}!`, user: "Success" });
      } catch (err: any) {
        setToast({ id: Date.now(), text: "Gagal menghubungkan wallet Phantom.", user: "Error" });
      }
    } else {
      window.open('https://phantom.app/', '_blank');
      setToast({ id: Date.now(), text: "Silakan install extension Phantom Wallet!", user: "Warning" });
    }
  };

  const disconnectWallet = async () => {
    if (window.solana) await window.solana.disconnect();
    setWalletAddress(null);
    setCurrentUser(null);
    setActiveTab("home");
    setToast({ id: Date.now(), text: "Wallet disconnected", user: "System" });
  };

  // --- Real-time Settlement Monitor ---
  useEffect(() => {
    if (!walletAddress || !currentUser || auctions.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      
      auctions.forEach(async (auc) => {
        if (auc.endsAt <= now && !notifiedAuctions.includes(auc.id)) {
          
          setNotifiedAuctions(prev => [...prev, auc.id]);
          const amIHighest = auc.history[0]?.rawWallet === walletAddress;
          
          if (auc.history.some(r => r.rawWallet === walletAddress)) {
            if (amIHighest) {
              const msg = `🏆 Selamat! Anda MEMENANGKAN lelang untuk "${auc.title}".`;
              setToast({ id: Date.now(), text: msg, user: "Won", targetAuctionId: auc.id });
              await supabase.from('notifications').insert([{ user_wallet: walletAddress, text: msg, type: 'Won', target_auction_id: auc.id }]);
              await supabase.from('auctions').update({ owner_wallet: walletAddress }).eq('id', auc.id);
            } else {
              const msg = `❌ Yah! Anda KALAH lelang untuk "${auc.title}".`;
              setToast({ id: Date.now(), text: msg, user: "Lost", targetAuctionId: auc.id });
              await supabase.from('notifications').insert([{ user_wallet: walletAddress, text: msg, type: 'Lost', target_auction_id: auc.id }]);
            }
            loadData(); 
          }
        }
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [auctions, walletAddress, notifiedAuctions, currentUser]);


  const handlePlaceBid = async (auctionId: string, bidAmount: number) => {
    if (!walletAddress) return;

    const { error: bidErr } = await supabase.from('bids').insert([{ auction_id: auctionId, bidder_wallet: walletAddress, amount: bidAmount }]);
    if (bidErr) console.error("Bid Error:", bidErr);

    const targetAuc = auctions.find(a => a.id === auctionId);
    if(targetAuc) {
       await supabase.from('auctions').update({ current_bid: bidAmount, bids_count: targetAuc.bids + 1 }).eq('id', auctionId);
    }

    const msg = `Berhasil menempatkan Bid sebesar ${bidAmount} SOL!`;
    setToast({ id: Date.now(), text: msg, user: "Success", targetAuctionId: auctionId });
    await supabase.from('notifications').insert([{ user_wallet: walletAddress, text: msg, type: 'Success', target_auction_id: auctionId }]);
    
    setBiddingAuction(null); 
    loadData(); 
  };

  const handleMintAsset = async (title: string, category: string, startBid: number, imgUrl: string, desc: string) => {
    if (!walletAddress) return;

    const endsAtStr = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(); 
    const newAuc = {
      title, category, image: imgUrl, starting_bid: startBid, current_bid: startBid,
      bids_count: 0, ends_at: endsAtStr, is_hot: false, author_wallet: walletAddress,
      owner_wallet: walletAddress, is_verified: false, description: desc
    };

    const { data, error: mintErr } = await supabase.from('auctions').insert([newAuc]).select().single();
    if(mintErr) {
      console.error("Gagal Mint Asset:", mintErr);
      setToast({ id: Date.now(), text: "Gagal menyimpan aset ke Database. Cek Console log.", user: "Error" });
      return;
    }

    if(data) {
      await supabase.from('notifications').insert([{ user_wallet: walletAddress, text: `Berhasil mencetak Aset: ${title}`, type: 'Success', target_auction_id: data.id }]);
      loadData();
    }
  };

  const handleVerifyAssetById = async (scannedId: string) => {
    const target = auctions.find(a => a.id === scannedId);
    if (target) {
      await supabase.from('auctions').update({ is_verified: true }).eq('id', scannedId);
      setToast({ id: Date.now(), text: `✅ Sukses Memverifikasi Keaslian Fisik Item [ID: ${scannedId}]!`, user: "Success", targetAuctionId: scannedId });
      setScanOpen(false);
      loadData();
    } else {
      setToast({ id: Date.now(), text: `❌ Gagal! Kode QR [${scannedId}] tidak terdaftar di database.`, user: "Error" });
    }
  };

  const handleToastClick = (targetId?: string) => {
    if (!targetId) return;
    const found = auctions.find(a => a.id === targetId);
    if (found) { setDetailAuction(found); setToast(null); setNotificationsOpen(false); }
  };

  const markNotificationsRead = async () => {
    if (!walletAddress) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_wallet', walletAddress).eq('is_read', false);
    loadData();
  };

  const handleUpdateProfile = async (newUsername: string, newRole: "User" | "Curator") => {
    if (!walletAddress || !currentUser) return;
    await supabase.from('profiles').update({ username: newUsername, role: newRole }).eq('wallet_address', walletAddress);
    setCurrentUser({ ...currentUser, username: newUsername, role: newRole });
    setProfileOpen(false);
    setToast({ id: Date.now(), text: "Profil berhasil diperbarui!", user: "Success" });
    loadData();
  };

  const filteredAuctions = auctions.filter(auc => {
    const matchCat = activeCategory === "All" || auc.category === activeCategory;
    const matchSearch = auc.title.toLowerCase().includes(searchQuery.toLowerCase()) || auc.author.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-indigo-500/30 font-sans overflow-x-hidden pb-24 md:pb-0">
      {/* --- DESKTOP NAVBAR --- */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 hidden md:block ${
        isScrolled ? "py-3 px-4" : "py-6 px-8"
      }`}>
        <div className={`max-w-7xl mx-auto flex items-center justify-between transition-all duration-500 ${
          isScrolled ? "bg-black/60 backdrop-blur-2xl border border-white/10 rounded-2xl px-6 py-3 shadow-[0_0_40px_-10px_rgba(0,0,0,0.5)]" : ""
        }`}>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 group cursor-pointer" onClick={() => {setActiveTab("home"); window.scrollTo({top: 0, behavior: 'smooth'})}}>
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center rotate-3 overflow-hidden group-hover:rotate-0 transition-transform shadow-lg shadow-indigo-500/20">
                <img src="/download.jpg" alt="Lumen Logo" className="w-full h-full object-cover" />
              </div>
              <span className="text-xl font-black tracking-tighter uppercase italic pr-4 border-r border-white/10">Lumen.</span>
            </div>
            
            <div className="hidden lg:flex items-center gap-2">
              <button onClick={() => { setActiveTab("home"); window.scrollTo({top: 0, behavior: 'smooth'}); }} className={`px-4 py-2 text-sm font-bold transition-colors relative group ${activeTab === "home" ? "text-indigo-400" : "text-zinc-400 hover:text-white"}`}>
                Auctions
                <span className={`absolute bottom-0 left-4 right-4 h-[2px] bg-indigo-500 transition-transform origin-left ${activeTab === "home" ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
              </button>
              <button onClick={() => { if(!walletAddress) return setLoginModalOpen(true); setActiveTab("activity"); }} className={`px-4 py-2 text-sm font-bold transition-colors relative group ${activeTab === "activity" ? "text-indigo-400" : "text-zinc-400 hover:text-white"}`}>
                Vault & Bids
                <span className={`absolute bottom-0 left-4 right-4 h-[2px] bg-indigo-500 transition-transform origin-left ${activeTab === "activity" ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
              </button>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-8 hidden xl:block">
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search assets, creators..." 
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                />
             </div>
          </div>

          <div className="flex items-center gap-4">
            {currentUser?.role === "Curator" && (
              <button onClick={() => setScanOpen(true)} className="flex items-center gap-2 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/5">
                <ScanLine className="w-4 h-4" /> Scanner Kurator
              </button>
            )}

            {walletAddress && (
              <button onClick={() => setAddProductOpen(true)} className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-bold transition-all border border-white/10">
                <Plus className="w-4 h-4" /> Mint
              </button>
            )}

            <div className="relative">
              <button onClick={() => setNotificationsOpen(!notificationsOpen)} className="p-2.5 text-zinc-400 hover:text-white transition-colors bg-white/5 rounded-xl hover:bg-white/10 relative">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />}
              </button>
              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="absolute right-0 mt-2 w-80 bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50">
                    <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/50">
                      <h4 className="font-bold text-sm">Notifications</h4>
                      <button onClick={markNotificationsRead} className="text-[10px] text-indigo-400 hover:text-indigo-300">Mark all read</button>
                    </div>
                    <div className="max-h-80 overflow-y-auto custom-scrollbar">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-zinc-500">No notifications yet</div>
                      ) : (
                        notifications.map(n => (
                          <div key={n.id} onClick={() => { if(n.targetAuctionId) handleToastClick(n.targetAuctionId); }} className={`p-4 border-b border-white/5 cursor-pointer hover:bg-white/5 transition-colors ${!n.isRead ? 'bg-indigo-500/5' : ''}`}>
                            <div className="flex gap-3 items-start">
                              <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${n.type === 'Won' ? 'bg-emerald-500' : n.type === 'Lost' ? 'bg-rose-500' : 'bg-indigo-500'}`} />
                              <div>
                                <p className="text-xs font-medium text-zinc-300 line-clamp-2 leading-relaxed">{n.text}</p>
                                <span className="text-[9px] text-zinc-500 mt-1 block">{new Date(n.time).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="h-6 w-[1px] bg-white/10 mx-1" />
            
            {currentUser ? (
               <button onClick={() => setProfileOpen(true)} className="flex items-center gap-3 px-2 py-1.5 pr-4 rounded-xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/10">
                 <img src={currentUser.avatarUrl} alt="avatar" className="w-8 h-8 rounded-lg bg-zinc-800" />
                 <div className="text-left">
                   <div className="text-xs font-bold text-white leading-tight">{currentUser.username}</div>
                   <div className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">{currentUser.role}</div>
                 </div>
               </button>
            ) : (
              <button onClick={() => setLoginModalOpen(true)} className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-black text-sm transition-all active:scale-95 duration-200 bg-white text-black hover:bg-indigo-400 hover:text-white shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:shadow-indigo-500/50">
                <Wallet className="w-4 h-4" /> Connect Wallet
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* --- MOBILE HEADER --- */}
      <header className="md:hidden sticky top-0 z-50 bg-[#050505]/80 backdrop-blur-xl border-b border-white/5 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => {setActiveTab("home"); window.scrollTo({top: 0, behavior: 'smooth'})}}>
          <div className="w-6 h-6 rounded-lg overflow-hidden shrink-0 inline-block mr-1">
             <img src="/download.jpg" alt="logo" className="w-full h-full object-cover" />
          </div>
          <span className="font-black tracking-tighter uppercase text-lg italic">Lumen.</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setNotificationsOpen(true)} className="relative p-2 text-zinc-400">
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />}
          </button>
          {currentUser ? (
            <img src={currentUser.avatarUrl} onClick={() => setProfileOpen(true)} alt="avatar" className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10" />
          ) : (
            <button onClick={() => setLoginModalOpen(true)} className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <Wallet className="w-4 h-4 text-black" />
            </button>
          )}
        </div>
      </header>
      
      {/* Mobile Search Bar */}
      {activeTab === "home" && (
        <div className="md:hidden px-4 pt-4 relative z-40">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets..." 
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-indigo-500"
              />
           </div>
        </div>
      )}

      {/* --- MAIN CONTENT ROUTING --- */}
      {activeTab === "home" ? (
        <main className="relative pt-6 md:pt-32 pb-10">
          <div className="absolute top-0 left-1/4 w-[300px] md:w-[500px] h-[300px] md:h-[500px] bg-indigo-600/20 rounded-full blur-[100px] md:blur-[120px] pointer-events-none" />
          <div className="absolute top-40 right-0 w-[250px] md:w-[400px] h-[250px] md:h-[400px] bg-purple-600/10 rounded-full blur-[100px] md:blur-[120px] pointer-events-none" />

          <section className="px-4 md:px-8 max-w-7xl mx-auto relative z-10 hidden md:block">
            <div className="flex flex-col items-center text-center">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-6 md:mb-8 backdrop-blur-sm">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                <span className="text-[10px] md:text-xs font-black tracking-widest uppercase text-indigo-400">Solana Mainnet Live</span>
              </motion.div>
              <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl sm:text-5xl md:text-8xl font-black tracking-tighter mb-6 md:mb-8 leading-[1.1] md:leading-[0.9]">
                THE FUTURE OF <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-white to-purple-400">REAL WORLD ASSETS</span>
              </motion.h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="text-zinc-400 max-w-2xl text-base md:text-xl mb-8 md:mb-10 font-medium leading-relaxed px-2">
                Lelang aset fisik terverifikasi dengan penyelesaian instan di Solana berbasis Supabase Backend.
              </motion.p>
            </div>
          </section>

          <section id="live-auctions" className="px-4 md:px-8 max-w-7xl mx-auto mt-6 md:mt-20 scroll-mt-24 md:scroll-mt-32">
            
            <div className="flex overflow-x-auto custom-scrollbar gap-2 mb-8 pb-2">
              {CATEGORIES.map(cat => (
                <button 
                  key={cat} 
                  onClick={() => setActiveCategory(cat)}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all border ${
                    activeCategory === cat ? "bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20" : "bg-white/5 text-zinc-400 border-white/10 hover:bg-white/10"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAuctions.length === 0 ? (
                <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-[32px]">
                   <Search className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
                   <h3 className="text-xl font-bold mb-2">No Assets Found</h3>
                   <p className="text-zinc-500 text-sm">Mengambil data dari Supabase... Jika macet pastikan SQL RLS patch sudah di-run di database.</p>
                </div>
              ) : (
                filteredAuctions.map((auction, idx) => (
                  <AuctionCard 
                    key={auction.id} auction={auction} index={idx} currentUser={currentUser}
                    onLoginRequest={() => setLoginModalOpen(true)} setBiddingAuction={setBiddingAuction}
                    onOpenDetail={(auc) => setDetailAuction(auc)} 
                  />
                ))
              )}
            </div>
          </section>
        </main>
      ) : (
        <main className="relative pt-8 md:pt-32 pb-10 min-h-screen px-4 md:px-8 max-w-4xl mx-auto">
           <div className="mb-10">
              <h2 className="text-3xl md:text-5xl font-black tracking-tight italic uppercase mb-2">My Vault & Activity</h2>
              <div className="flex items-center gap-2 text-zinc-500 uppercase tracking-widest text-[10px] font-black">
                <div className="w-4 h-[2px] bg-indigo-500" />
                Manajemen Hak Kepemilikan Fisik & Penawaran Anda
              </div>
           </div>
           <ActivityList auctions={auctions} currentUser={currentUser} walletAddress={walletAddress} onOpenDetail={(auc) => setDetailAuction(auc)} />
        </main>
      )}

      {/* --- MODALS & TOASTS --- */}
      <AnimatePresence>
        {loginModalOpen && <LoginRoleModal onClose={() => setLoginModalOpen(false)} onConnect={handleConnectWallet} />}

        {scanOpen && <ScanModal onClose={() => setScanOpen(false)} onScannedSuccess={handleVerifyAssetById} />}
        {howItWorksOpen && <HowItWorksModal onClose={() => setHowItWorksOpen(false)} />}
        
        {addProductOpen && (
          <AddProductModal onClose={() => setAddProductOpen(false)} setToast={setToast} walletAddress={walletAddress} onMintSubmit={handleMintAsset} />
        )}

        {profileOpen && currentUser && (
          <UserProfileModal profile={currentUser} onClose={() => setProfileOpen(false)} onUpdate={handleUpdateProfile} disconnectWallet={disconnectWallet} />
        )}

        {biddingAuction && (
          <BiddingModal auction={biddingAuction} onClose={() => setBiddingAuction(null)} onSubmit={(amount) => handlePlaceBid(biddingAuction.id, amount)} />
        )}

        {detailAuction && (
          <ProductDetailModal auction={detailAuction} onClose={() => setDetailAuction(null)} currentUser={currentUser} onLoginRequest={() => setLoginModalOpen(true)} setBiddingAuction={setBiddingAuction} />
        )}
        
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-20 md:top-24 right-4 left-4 md:left-auto md:right-8 z-[60] p-4 rounded-2xl backdrop-blur-md shadow-2xl flex items-start gap-3 border transition-all cursor-pointer hover:scale-[1.02] ${
              toast.user === "Won" ? "bg-emerald-600/95 border-emerald-400/50 shadow-emerald-500/30" :
              toast.user === "Lost" ? "bg-rose-600/95 border-rose-400/50 shadow-rose-500/30" :
              "bg-indigo-600/95 border-indigo-400/30 shadow-indigo-500/40"
            }`}
            onClick={() => {
              if (toast.targetAuctionId) {
                handleToastClick(toast.targetAuctionId);
              }
            }}
          >
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              {toast.user === "Warning" ? <Lock className="w-4 h-4 text-white" /> : null}
              {toast.user === "Won" ? <Award className="w-4 h-4 text-white" /> : null}
              {toast.user === "Lost" ? <XCircle className="w-4 h-4 text-white" /> : null}
              {(toast.user === "Success" || toast.user === "Error" || toast.user === "System") ? <Gavel className="w-4 h-4 text-white" /> : null}
            </div>
            <div className="flex-1">
              <div className="text-xs font-black uppercase tracking-wider mb-0.5 text-white flex items-center gap-1.5">
                <span>System Alert • {toast.user}</span>
                {toast.targetAuctionId ? <ExternalLink className="w-3 h-3 text-white/70" /> : null}
              </div>
              <div className="text-[12px] text-indigo-50 font-medium">{toast.text}</div>
            </div>
            <button onClick={(e) => { e.stopPropagation(); setToast(null); }} className="ml-auto text-white/50 hover:text-white p-1"><X className="w-4 h-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-Components ---

function LoginRoleModal({ onClose, onConnect }: { onClose: () => void, onConnect: (role: "User"|"Curator") => void }) {
  const [role, setRole] = useState<"User"|"Curator">("User");

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-zinc-950 rounded-[32px] p-6 border border-white/10 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 bg-white/5 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-600 flex items-center justify-center mb-4 shadow-lg shadow-indigo-500/20">
             <Wallet className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-black uppercase italic tracking-tighter">Pilih Role Login</h3>
          <p className="text-xs text-zinc-400 mt-1">Simulasi Web3 Identity Demo</p>
        </div>
        
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-white/5 bg-white/[0.02]">
            <select value={role} onChange={(e) => setRole(e.target.value as "User"|"Curator")} className="w-full bg-black border border-white/10 rounded-lg px-3 py-3 text-sm focus:outline-none focus:border-indigo-500 text-white font-bold">
              <option value="User">🧑‍💻 Standard User (Bidder)</option>
              <option value="Curator">🕵️‍♂️ Lumen Curator (Admin)</option>
            </select>
          </div>
          
          <button onClick={() => onConnect(role)} className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest transition-all shadow-lg text-xs mt-2">
            Connect Phantom
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function AuctionCard({ auction, index, currentUser, onLoginRequest, setBiddingAuction, onOpenDetail }: { auction: Auction; index: number; currentUser: UserProfile | null; onLoginRequest: () => void; setBiddingAuction: (val: Auction | null) => void; onOpenDetail: (val: Auction) => void; }) {
  const { label, isEnded } = useCountdown(auction.endsAt);
  const handleBidClick = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    if (isEnded) return;
    if (!currentUser) { onLoginRequest(); } else { setBiddingAuction(auction); }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-50px" }} transition={{ delay: index * 0.1, duration: 0.5 }}
      onClick={() => onOpenDetail(auction)}
      className={`group border rounded-[32px] overflow-hidden transition-all flex flex-col cursor-pointer ${isEnded ? 'bg-zinc-900/50 border-white/5 opacity-75' : 'bg-white/5 border-white/10 hover:bg-white/[0.08] hover:border-indigo-500/30 hover:shadow-[0_0_30px_rgba(79,70,229,0.1)]'}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden m-3 rounded-[24px]">
        <img src={auction.image} alt={auction.title} className={`w-full h-full object-cover transition-transform duration-700 ${!isEnded && 'group-hover:scale-110'} ${isEnded && 'grayscale'}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent opacity-80" />
        
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
           <div className="px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/10 flex items-center gap-1">{auction.category}</div>
           {auction.isVerified ? (
             <div className="px-3 py-1.5 bg-emerald-500 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg shadow-emerald-500/20"><ShieldCheck className="w-3 h-3 text-white" /> VERIFIED RWA</div>
           ) : (
             <div className="px-3 py-1.5 bg-amber-500 text-black rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-lg shadow-amber-500/20"><ShieldAlert className="w-3 h-3 text-black" /> UNVERIFIED</div>
           )}
        </div>
        <div className={`absolute bottom-3 right-3 px-3 py-2 rounded-xl backdrop-blur-md border flex items-center gap-1.5 text-xs font-bold ${isEnded ? "bg-zinc-800/80 border-white/10 text-zinc-400" : "bg-black/60 border-white/10 text-white"}`}><Timer className="w-3.5 h-3.5" />{label}</div>
      </div>

      <div className="p-5 pt-2 flex flex-col flex-1">
        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Owner: {auction.owner}</div>
        <div className="flex justify-between items-start gap-2 mb-4">
          <h3 className={`text-lg md:text-xl font-black tracking-tight line-clamp-1 italic transition-colors ${!isEnded && 'group-hover:text-indigo-400'}`}>{auction.title}</h3>
          <Info className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors shrink-0 mt-1" />
        </div>
        
        <div className="mt-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Highest Bid</div>
            <div className="flex items-center gap-1.5"><span className={`text-2xl font-black tabular-nums ${isEnded ? 'text-zinc-400' : 'text-white'}`}>{auction.bid.toLocaleString()}</span><span className={`text-xs font-bold ${isEnded ? 'text-zinc-500' : 'text-indigo-400'}`}>SOL</span></div>
            <div className="text-[10px] text-zinc-500 font-medium mt-0.5">{auction.bids} bids placed</div>
          </div>
          {isEnded ? (
            <div className="w-full sm:w-auto sm:flex-1 max-w-none sm:max-w-[140px] py-3 text-center rounded-2xl font-black text-xs uppercase tracking-widest bg-zinc-800 text-zinc-500">Ended</div>
          ) : (
            <button onClick={handleBidClick} className={`w-full sm:w-auto sm:flex-1 max-w-none sm:max-w-[140px] py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-xl ${currentUser ? "bg-indigo-600 text-white hover:bg-indigo-500 hover:shadow-indigo-500/30" : "bg-white text-black hover:bg-gray-200"}`}>{currentUser ? "Bid Now" : "Connect"}</button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function ProductDetailModal({ auction, onClose, currentUser, onLoginRequest, setBiddingAuction }: { auction: Auction, onClose: () => void, currentUser: UserProfile | null, onLoginRequest: () => void, setBiddingAuction: (val: Auction | null) => void }) {
  const { label, isEnded } = useCountdown(auction.endsAt);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-zinc-950 rounded-[32px] border border-white/10 shadow-2xl overflow-hidden relative flex flex-col md:flex-row max-h-[90vh] md:max-h-none">
        <div className="w-full md:w-1/2 relative aspect-video md:aspect-auto bg-black">
          <img src={auction.image} className="w-full h-full object-cover" alt={auction.title} />
          <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-zinc-950/80 to-transparent" />
          <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/10">{auction.category}</div>
        </div>

        <div className="w-full md:w-1/2 p-6 flex flex-col justify-between overflow-y-auto custom-scrollbar">
          <button onClick={onClose} className="absolute top-4 right-4 w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors z-10"><X className="w-5 h-5" /></button>
          <div>
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Minter: {auction.author}</span>
            <h3 className="text-xl md:text-3xl font-black italic uppercase tracking-tighter mt-1 mb-2 leading-none text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-200 to-zinc-400">{auction.title}</h3>
            <div className="text-[10px] font-mono text-zinc-500 mb-4 truncate">Current Owner: <span className="text-indigo-400">{auction.owner}</span></div>

            <div className="flex gap-4 mb-6">
              <div className="flex-1 bg-white/5 border border-white/5 rounded-xl p-3"><span className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Waktu Tersisa</span><span className={`text-sm font-black flex items-center gap-1.5 mt-0.5 ${isEnded ? 'text-zinc-400' : 'text-indigo-400'}`}><Clock className="w-4 h-4" /> {label}</span></div>
              <div className="flex-1 bg-white/5 border border-white/5 rounded-xl p-3"><span className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest">Current Bid</span><span className="text-sm font-black text-emerald-400 block mt-0.5">{auction.bid} SOL</span></div>
            </div>

            <div className="mb-6"><h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5">Deskripsi Produk</h4><p className="text-sm text-zinc-400 font-medium leading-relaxed bg-white/[0.02] p-3 rounded-xl border border-white/5">{auction.description}</p></div>
          </div>

          <div className="pt-4 border-t border-white/5 mt-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {auction.isVerified ? <ShieldCheck className="w-5 h-5 text-emerald-400" /> : <ShieldAlert className="w-5 h-5 text-amber-500" />}
              <div><span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block leading-none">Provenance</span><span className="text-[11px] font-bold text-zinc-300">{auction.isVerified ? "Authentic RWA Tagged" : "Awaiting Verification"}</span></div>
            </div>
            
            {!isEnded ? (
              <button onClick={() => { onClose(); if (!currentUser) { onLoginRequest(); } else { setBiddingAuction(auction); } }} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-lg">Bid Now</button>
            ) : (<span className="px-6 py-3 bg-zinc-800 text-zinc-500 rounded-xl font-black text-xs uppercase tracking-widest">Closed</span>)}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ActivityList({ auctions, currentUser, walletAddress, onOpenDetail }: { auctions: Auction[], currentUser: UserProfile | null, walletAddress: string | null, onOpenDetail: (val: Auction) => void }) {
  if (!currentUser || !walletAddress) return null;

  const relevantAuctions = auctions.filter(auc => auc.rawOwner === walletAddress || auc.history.some(record => record.rawWallet === walletAddress));

  if (relevantAuctions.length === 0) {
    return (
      <div className="text-center py-20 bg-white/5 border border-white/5 rounded-[32px]">
        <History className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
        <h3 className="text-xl font-bold mb-2">No Vault Activity</h3>
        <p className="text-zinc-500 text-sm">Anda belum memiliki aset atau melakukan penawaran lelang.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {relevantAuctions.map(auction => {
        const userBids = auction.history.filter(h => h.rawWallet === walletAddress).map(h => h.amount);
        const myHighestBid = userBids.length > 0 ? Math.max(...userBids) : 0;
        
        const isEnded = auction.endsAt <= Date.now();
        const amIOwner = auction.rawOwner === walletAddress;
        const amIHighest = auction.history[0]?.rawWallet === walletAddress;
        
        let status = "Active Bid"; let statusColor = "text-indigo-400 bg-indigo-500/10 border-indigo-500/20"; let StatusIcon = Clock;
        if (isEnded) {
          if (amIOwner) { status = "Owned Asset"; statusColor = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"; StatusIcon = Award; } 
          else { status = "Outbidded / Lost"; statusColor = "text-rose-400 bg-rose-500/10 border-rose-500/20"; StatusIcon = XCircle; }
        } else if (amIOwner) { status = "Your Listing"; statusColor = "text-amber-400 bg-amber-500/10 border-amber-500/20"; StatusIcon = Layers; }

        return (
          <div key={auction.id} onClick={() => onOpenDetail(auction)} className="flex flex-col sm:flex-row gap-4 p-4 rounded-[24px] bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-colors cursor-pointer">
            <div className="w-full sm:w-32 h-24 rounded-2xl overflow-hidden shrink-0"><img src={auction.image} className={`w-full h-full object-cover ${isEnded && !amIOwner && 'grayscale'}`} alt={auction.title} /></div>
            <div className="flex-1 flex flex-col justify-center">
              <div className="flex justify-between items-start mb-1">
                 <h4 className="text-lg font-black italic tracking-tight line-clamp-1">{auction.title}</h4>
                 <div className={`px-2.5 py-1 flex items-center gap-1.5 rounded-lg border text-[10px] font-black uppercase tracking-widest ${statusColor}`}><StatusIcon className="w-3 h-3" /> {status}</div>
              </div>
              <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mb-3">Category: {auction.category}</p>
              <div className="flex gap-6 mt-auto">
                <div><div className="text-[10px] text-zinc-500 font-bold uppercase">Your Highest Bid</div><div className="text-sm font-black text-white">{myHighestBid ? `${myHighestBid} SOL` : "-"}</div></div>
                <div><div className="text-[10px] text-zinc-500 font-bold uppercase">Current Escrow</div><div className={`text-sm font-black ${amIHighest && !isEnded ? 'text-emerald-400' : 'text-zinc-400'}`}>{auction.bid} SOL</div></div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UserProfileModal({ profile, onClose, onUpdate, disconnectWallet }: { profile: UserProfile, onClose: () => void, onUpdate: (name: string, role: "User"|"Curator") => void, disconnectWallet: () => void }) {
  const [uname, setUname] = useState(profile.username);
  const [role, setRole] = useState(profile.role);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-zinc-950 rounded-[32px] p-6 border border-white/10 relative shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 bg-white/5 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"><X className="w-4 h-4" /></button>
        <div className="text-center mb-6">
          <img src={profile.avatarUrl} alt="avatar" className="w-20 h-20 mx-auto rounded-2xl bg-zinc-800 border-2 border-white/10 mb-3" />
          <h3 className="text-xl font-black uppercase italic tracking-tighter">Web3 Profile</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Username</label>
            <div className="relative mt-1">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input type="text" value={uname} onChange={(e) => setUname(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:border-indigo-500 transition-colors" />
            </div>
          </div>
          <div className="p-4 rounded-xl border border-white/5 bg-white/[0.02]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5"><Settings className="w-3 h-3"/> Dosen / Evaluator Demo Role</label>
            </div>
            <select value={role} onChange={(e) => setRole(e.target.value as "User"|"Curator")} className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-white font-bold">
              <option value="User">Standard User</option>
              <option value="Curator">Lumen Curator (Can Verify QR)</option>
            </select>
          </div>
          <button onClick={() => onUpdate(uname, role)} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black uppercase tracking-widest transition-all shadow-lg text-xs mt-2">Save Profile</button>
          <button onClick={() => { onClose(); disconnectWallet(); }} className="w-full py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl font-black uppercase tracking-widest transition-all text-xs flex items-center justify-center gap-2"><LogOut className="w-4 h-4"/> Disconnect Wallet</button>
        </div>
      </div>
    </motion.div>
  );
}

function BiddingModal({ auction, onClose, onSubmit }: { auction: Auction, onClose: () => void, onSubmit: (amount: number) => void }) {
  const [bidAmount, setBidAmount] = useState<string>("");
  const minBid = auction.bid + 0.1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseFloat(bidAmount) >= minBid) onSubmit(parseFloat(bidAmount));
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-950 rounded-[32px] p-6 border border-white/10 relative shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center mb-6 shrink-0">
          <div><h3 className="text-xl font-black uppercase italic tracking-tighter line-clamp-1">{auction.title}</h3><p className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase mt-1">Place Secure Escrow Bid</p></div>
          <button onClick={onClose} className="w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors shrink-0 ml-4"><X className="w-5 h-5" /></button>
        </div>
        <div className="bg-white/5 rounded-2xl p-4 mb-6 border border-white/5 shrink-0">
          <div className="flex justify-between items-end mb-2"><span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Current Active Bid</span></div>
          <div className="flex justify-between items-end">
            <div className="flex items-center gap-1.5"><span className="text-3xl font-black">{auction.bid}</span><span className="text-sm font-bold text-indigo-400">SOL</span></div>
            <span className="text-xs font-bold text-emerald-400 animate-pulse flex items-center gap-1"><Radio className="w-3 h-3"/> Live Smart Contract</span>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="shrink-0 pt-4">
          <div className="relative flex items-center gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><DollarSign className="w-4 h-4 text-zinc-400" /></div>
              <input required type="number" step="0.1" min={minBid} value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} placeholder={`Min. ${minBid} SOL`} className="w-full bg-black border border-white/10 rounded-2xl pl-10 pr-12 py-4 text-base font-bold focus:outline-none focus:border-indigo-500 transition-colors" />
              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-zinc-500 text-xs font-bold">SOL</div>
            </div>
            <button type="submit" disabled={parseFloat(bidAmount) < minBid || !bidAmount} className="px-6 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-lg active:scale-95">Bid</button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}

function AddProductModal({ onClose, setToast, walletAddress, onMintSubmit }: { onClose: () => void, setToast: (val: any) => void, walletAddress: string | null, onMintSubmit: (title: string, cat: string, bid: number, img: string, desc: string) => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Luxury");
  const [startBid, setStartBid] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const [desc, setDesc] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if(!walletAddress) return;
    setToast({ id: Date.now(), text: "Membuat Metadata & Mengunggah ke Arweave/IPFS...", user: "System" });
    setTimeout(() => {
      onMintSubmit(title, category, parseFloat(startBid), imgUrl, desc);
      onClose();
    }, 1500);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-zinc-950 rounded-[32px] p-6 md:p-8 border border-white/10 relative max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <div><h3 className="text-2xl font-black uppercase italic tracking-tighter">Mint New Asset</h3><p className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase mt-1">Registrasi Buku Besar Provenance</p></div>
          <button onClick={onClose} className="w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Nama Item / Aset Fisik</label><input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Rolex Submariner" className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Kategori</label><select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 text-white"><option className="bg-zinc-900">Luxury</option><option className="bg-zinc-900">Estate</option><option className="bg-zinc-900">Classic</option><option className="bg-zinc-900">Fine Art</option></select></div>
            <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Harga Pembuka</label><input required type="number" step="0.1" value={startBid} onChange={(e) => setStartBid(e.target.value)} placeholder="10.0" className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500" /></div>
          </div>
          <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">URL Foto Aset</label><input required type="url" value={imgUrl} onChange={(e) => setImgUrl(e.target.value)} placeholder="https://..." className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500" /></div>
          <div><label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Deskripsi Detail</label><textarea required rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Detail fisik..." className="w-full mt-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 resize-none font-medium text-zinc-300" /></div>
          <div className="pt-2"><button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg">Mint Aset ke Blockchain</button></div>
        </form>
      </div>
    </motion.div>
  );
}

function ScanModal({ onClose, onScannedSuccess }: { onClose: () => void, onScannedSuccess: (id: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [manualId, setManualId] = useState("");
  const [cameraError, setCameraError] = useState(false);

  useEffect(() => {
    async function startCamera() {
      try { const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); if (videoRef.current) { videoRef.current.srcObject = mediaStream; setStream(mediaStream); } } 
      catch (err) { setCameraError(true); }
    }
    startCamera();
    return () => { if (stream) { stream.getTracks().forEach(track => track.stop()); } };
  }, []);

  const handleManualSubmit = (e: React.FormEvent) => { e.preventDefault(); if (manualId.trim()) { onScannedSuccess(manualId.trim()); } };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-950 rounded-[32px] p-6 border border-white/10 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500 animate-pulse" />
        <div className="flex justify-between items-center mb-6">
          <div><h3 className="text-xl font-black uppercase italic tracking-tighter">Lumen Kurator Scanner</h3><p className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase mt-1">Verifying Provenance</p></div>
          <button onClick={onClose} className="w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="aspect-square bg-black rounded-[24px] border-2 border-dashed border-zinc-800 flex items-center justify-center relative mb-6 overflow-hidden shadow-inner">
           {!cameraError ? (<video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />) : (<div className="text-center p-4 text-zinc-500 text-xs"><QrCode className="w-12 h-12 mx-auto mb-2 text-zinc-700" />Webcam tidak mendeteksi feed, gunakan fallback manual.</div>)}
           <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(79,70,229,0.05),transparent_70%)] pointer-events-none" />
           <motion.div animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }} className="absolute left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_15px_rgba(79,70,229,1)] z-10 pointer-events-none" />
           <div className="absolute top-4 left-4 w-6 h-6 border-t-4 border-l-4 border-indigo-500 rounded-tl-xl pointer-events-none" /><div className="absolute top-4 right-4 w-6 h-6 border-t-4 border-r-4 border-indigo-500 rounded-tr-xl pointer-events-none" /><div className="absolute bottom-4 left-4 w-6 h-6 border-b-4 border-l-4 border-indigo-500 rounded-bl-xl pointer-events-none" /><div className="absolute bottom-4 right-4 w-6 h-6 border-b-4 border-r-4 border-indigo-500 rounded-br-xl pointer-events-none" />
        </div>
        <form onSubmit={handleManualSubmit} className="pt-2 border-t border-white/5">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">Simulasi Pembacaan Hash QR / ID Barang</label>
          <div className="flex gap-2">
            <input type="text" value={manualId} onChange={(e) => setManualId(e.target.value)} placeholder="Masukkan ID dari Database Supabase" className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-indigo-500" />
            <button type="submit" className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-black uppercase tracking-wider">Verify</button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}

function HowItWorksModal({ onClose }: { onClose: () => void }) {
  const steps = [
    { icon: ScanLine, title: "1. Verifikasi Aset Fisik", desc: "Aset fisik dinilai, diverifikasi keasliannya oleh kurator, lalu diikat dengan chip cryptographic NFC." },
    { icon: Lock, title: "2. Smart Contract Escrow", desc: "Penawaran berjalan transparan. Dana bid Anda aman terkunci di dalam Smart Contract on-chain." },
    { icon: ArrowRightLeft, title: "3. Settlement Instan", desc: "Saat timer habis, hak kepemilikan aset langsung dialihkan ke wallet pemenang, dan dana otomatis dicairkan ke penjual asli." },
  ];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-zinc-950 rounded-[32px] p-6 md:p-8 border border-white/10 relative overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div><h3 className="text-2xl font-black uppercase italic tracking-tighter">Cara Kerja</h3><p className="text-[10px] text-indigo-400 font-bold tracking-widest uppercase mt-1">Ekosistem Keaslian Lumen</p></div>
          <button onClick={onClose} className="w-10 h-10 bg-white/5 rounded-2xl flex items-center justify-center hover:bg-white/10 transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-6 relative">
          <div className="absolute left-6 top-6 bottom-6 w-0.5 bg-white/10" />
          {steps.map((step, idx) => (
            <motion.div key={idx} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.2 }} className="flex gap-4 relative z-10">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg"><step.icon className="w-5 h-5 text-white" /></div>
              <div className="pt-1"><h4 className="text-base md:text-lg font-black tracking-tight mb-1 text-white">{step.title}</h4><p className="text-xs md:text-sm text-zinc-400 font-medium">{step.desc}</p></div>
            </motion.div>
          ))}
        </div>
        <button onClick={onClose} className="w-full mt-8 py-4 bg-white text-black rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all text-xs">Saya Mengerti</button>
      </div>
    </motion.div>
  );
}