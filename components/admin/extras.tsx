"use client";
// cinematic-web: more tabs for the admin page. See templates/admin/bookings for one.
import type { ComponentType } from "react";
export const tabs: { key: string; label: string; needs: string; view: ComponentType<{ onExpired: () => void }> }[] = [];
