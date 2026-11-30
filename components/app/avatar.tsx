"use client";
import { User } from "lucide-react";
import { cn } from "cn";
import { useStore } from "@/lib/store";

// Фото з профілю; без нього - перша літера імені або значок.
export function Avatar({ className }: { className?: string }) {
  const { profile } = useStore();
  const base = cn("grid shrink-0 place-items-center overflow-hidden rounded-full", className);
  // eslint-disable-next-line @next/next/no-img-element -- локальна картинка data:, оптимізувати нічого
  if (profile.avatar) return <img src={profile.avatar} alt="" className={cn(base, "object-cover")} />;
  const letter = profile.name.trim().slice(0, 1).toUpperCase();
  return <span className={cn(base, "bg-brand-dim font-extrabold text-brand")}>{letter || <User className="size-1/2" />}</span>;
}
