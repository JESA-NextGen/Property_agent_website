import {
  ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, BedDouble, Bath, Maximize2, LandPlot, MapPin, Car, Phone, PhoneCall, Mail,
  MessageCircle, Clock, Check, CircleCheck, X, Menu, CalendarDays, Search, Images, Compass, Sofa, Hammer, Eye, Share2, Lock, LogOut, Pencil, Trash2,
  Plus, Upload, Star, ExternalLink, House, Building2, Users, Inbox, LayoutDashboard, Type, RefreshCw, Waves, Circle, BadgeCheck, Heart,
  SlidersHorizontal, User, Store, Briefcase, Trees, Hotel, Layers, ArrowUpDown, Dumbbell, ShieldCheck, Cctv, Baby, Sun, Zap, Droplets, Flower2,
  Video, Tag, TrendingUp, Camera, Info, KeyRound, HousePlus, Fence, IndianRupee, Sparkles, Building, Headset, FileCheck, Award, Wallet, ThumbsUp,
} from 'lucide-react';

const MAP = {
  arrow: ArrowRight, 'arrow-up': ArrowUpRight, left: ChevronLeft, right: ChevronRight, down: ChevronDown, up: ChevronUp,
  bed: BedDouble, bath: Bath, area: Maximize2, land: LandPlot, pin: MapPin, car: Car, phone: Phone, call: PhoneCall, mail: Mail, wa: MessageCircle,
  clock: Clock, check: Check, 'check-circle': CircleCheck, close: X, menu: Menu, calendar: CalendarDays, search: Search, images: Images, compass: Compass, sofa: Sofa,
  year: Hammer, eye: Eye, share: Share2, lock: Lock, logout: LogOut, edit: Pencil, trash: Trash2, plus: Plus, upload: Upload, star: Star,
  external: ExternalLink, home: House, building: Building2, tower: Building, users: Users, inbox: Inbox, layout: LayoutDashboard, text: Type, refresh: RefreshCw, waves: Waves,
  verified: BadgeCheck, heart: Heart, filter: SlidersHorizontal, user: User, store: Store, office: Briefcase, trees: Trees, hotel: Hotel, layers: Layers,
  lift: ArrowUpDown, gym: Dumbbell, shield: ShieldCheck, cctv: Cctv, baby: Baby, sun: Sun, zap: Zap, water: Droplets, flower: Flower2, video: Video, tag: Tag,
  trend: TrendingUp, camera: Camera, info: Info, key: KeyRound, 'house-plus': HousePlus, fence: Fence, rupee: IndianRupee, sparkles: Sparkles,
  headset: Headset, doc: FileCheck, award: Award, wallet: Wallet, thumb: ThumbsUp,
};
export default function Icon({ name, size = 18, stroke = 1.75, ...rest }) {
  const C = MAP[name] || Circle;
  return <C size={size} strokeWidth={stroke} {...rest} />;
}

// amenity → icon
export const AMENITY_ICON = {
  Lift: 'lift', 'Power Backup': 'zap', 'Car Parking': 'car', Security: 'shield', CCTV: 'cctv', 'Gated Community': 'fence', 'Swimming Pool': 'waves', Gym: 'gym',
  'Club House': 'building', Garden: 'flower', 'Children Play Area': 'baby', 'Rainwater Harvesting': 'water', 'Water Storage': 'water', Borewell: 'water',
  'Solar Water Heater': 'sun', Intercom: 'phone', 'Vaastu Compliant': 'compass', 'Sea View': 'waves',
};
export const CATEGORY_ICON = {
  Apartment: 'tower', 'Independent House': 'home', Villa: 'house-plus', 'Beach House': 'waves', 'Heritage Home': 'award', Plot: 'land', 'Farm Land': 'trees',
  'Office Space': 'office', 'Shop / Showroom': 'store', 'Hotel / Resort': 'hotel',
};
