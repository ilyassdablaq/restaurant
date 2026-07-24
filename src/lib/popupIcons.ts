import {
  Megaphone, Bell, Gift, Percent, Star, Sparkles, PartyPopper,
  CalendarDays, Info, UtensilsCrossed, Heart, Flame, type LucideIcon,
} from "lucide-react";

// Shared between the public PopupAnnouncement and the admin PopupTab preview/
// picker so both always agree on which icon a given key renders as.
export const POPUP_ICONS = {
  megaphone: Megaphone,
  bell: Bell,
  gift: Gift,
  percent: Percent,
  star: Star,
  sparkles: Sparkles,
  party: PartyPopper,
  calendar: CalendarDays,
  info: Info,
  utensils: UtensilsCrossed,
  heart: Heart,
  flame: Flame,
} satisfies Record<string, LucideIcon>;

export type PopupIconKey = keyof typeof POPUP_ICONS;

export const POPUP_ICON_KEYS = Object.keys(POPUP_ICONS) as PopupIconKey[];

export function getPopupIcon(key: string): LucideIcon {
  return POPUP_ICONS[key as PopupIconKey] ?? Megaphone;
}
