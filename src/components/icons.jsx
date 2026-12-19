// Iconos (lucide) usados en toda la app — sin emojis.
import React from 'react';
import {
  Rows3, Ghost, Rocket, Sunset, Search, Laugh, Drama, Heart, Palette, Siren, Fingerprint, Shield, Music, Newspaper, Wand2, Compass, KeyRound, Landmark, Baby, Zap,
  Award, Globe, Leaf, Crown, Medal, Star, Trophy, Gem, Sparkles, Globe2, Shell, CalendarDays, Hourglass, Clapperboard, Languages, Building2,
  Film, Tv, Popcorn, Ticket, Video, Disc3, Library, BookOpen, PenLine, ListChecks, BarChart3, Download, Target, Flame, Footprints, FolderKanban,
  Timer, Power, MapPin, Cake, Cross, KeyRound as Key, Clock, Flag, Eye, Check, Plus, X, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Menu, Map, LayoutGrid,
  Home, Store, User, Settings, Dice5, Play, Pause, Minus, Minimize, Cast, RotateCcw, RotateCw, Volume2, VolumeX, Maximize, PictureInPicture2, Subtitles, SlidersHorizontal,
  Link2, FolderOpen, Repeat, ArrowLeft, Info, AlertTriangle, CheckCircle2, Undo2, CalendarClock, Receipt, CreditCard, Monitor, Smartphone, Share2,
  Mountain, Smile, Brain, Frown, Orbit, Sword, Infinity as InfinityIcon, Gauge, Hash, Gift, Moon,
  BellRing, Shuffle, TreePine, Snowflake, PartyPopper, Egg, Skull, Candy, Church, Sun, Flower2, WifiOff, HardDriveDownload, Trash2, CloudOff, Package, HandHeart, Drumstick, Wheat, MoonStar, Rabbit, Clover, CandyCane, BookHeart, ScrollText, Sprout, Feather, Users, Copy, QrCode, ExternalLink, Laptop, Tablet, HardDrive, Flower, Bird, Wine, Book, HeartHandshake, Scissors, MonitorPlay,
  GraduationCap, Stethoscope, Scale, ChefHat, PenTool, Guitar, FlaskConical, Plane, Code2, Tractor, Brush, Briefcase, Vote, PawPrint, Truck, Car, Camera, HeartPulse, Mic2, Dumbbell, Ruler, BookMarked, Crosshair, Tent, Umbrella, Swords, Shirt, Earth, Upload, ImagePlus, Bookmark, BookmarkCheck, Phone, PhoneOff, Mic, Send, MessageCircle,
} from 'lucide-react';

export const ICONS = {
  Rows3, Ghost, Rocket, Sunset, Search, Laugh, Drama, Heart, Palette, Siren, Fingerprint, Shield, Music, Newspaper, Wand2, Compass, KeyRound, Landmark, Baby, Zap,
  Award, Globe, Leaf, Crown, Medal, Star, Trophy, Gem, Sparkles, Globe2, Shell, CalendarDays, Hourglass, Clapperboard, Languages, Building2,
  Film, Tv, Popcorn, Ticket, Video, Disc3, Library, BookOpen, PenLine, ListChecks, BarChart3, Download, Target, Flame, Footprints, FolderKanban,
  Timer, Power, MapPin, Cake, Cross, Key, Clock, Flag, Eye, Check, Plus, X, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Menu, Map, LayoutGrid,
  Home, Store, User, Settings, Dice5, Play, Pause, Minus, Minimize, Cast, RotateCcw, RotateCw, Volume2, VolumeX, Maximize, PictureInPicture2, Subtitles, SlidersHorizontal,
  Link2, FolderOpen, Repeat, ArrowLeft, Info, AlertTriangle, CheckCircle2, Undo2, CalendarClock, Receipt, CreditCard, Monitor, Smartphone, Share2,
  Mountain, Smile, Brain, Frown, Orbit, Sword, InfinityIcon, Gauge, Hash, Gift, Moon,
  BellRing, Shuffle, TreePine, Snowflake, PartyPopper, Egg, Skull, Candy, Church, Sun, Flower2, WifiOff, HardDriveDownload, Trash2, CloudOff, Package, HandHeart, Drumstick, Wheat, MoonStar, Rabbit, Clover, CandyCane, BookHeart, ScrollText, Sprout, Feather, Users, Copy, QrCode, ExternalLink, Laptop, Tablet, HardDrive, Flower, Bird, Wine, Book, HeartHandshake, Scissors, MonitorPlay,
  GraduationCap, Stethoscope, Scale, ChefHat, PenTool, Guitar, FlaskConical, Plane, Code2, Tractor, Brush, Briefcase, Vote, PawPrint, Truck, Car, Camera, HeartPulse, Mic2, Dumbbell, Ruler, BookMarked, Crosshair, Tent, Umbrella, Swords, Shirt, Earth, Upload, ImagePlus, Bookmark, BookmarkCheck, Phone, PhoneOff, Mic, Send, MessageCircle,
};

export function Ico({ name, size = 18, ...rest }) {
  const C = ICONS[name] || Film;
  return <C size={size} strokeWidth={2} aria-hidden="true" {...rest} />;
}
