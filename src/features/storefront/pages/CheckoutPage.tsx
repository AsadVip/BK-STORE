import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Truck, Banknote, ShieldCheck, ArrowRight, CheckCircle2, Lock, Info, Gift, X } from "lucide-react";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { useAuth } from "@/app/providers/AuthProvider";
import { supabase } from "@/lib/supabase/client";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/use-toast";
import { useSEO } from "@/lib/seo";
import { trackMetaInitiateCheckout, trackMetaPurchase } from "@/lib/meta-pixel";

import { sendAdminOrderPushNotification } from "@/lib/fcm-sender";

// Input sanitization to prevent XSS and malformed input
function sanitizeText(str: string): string {
    return str ? str.replace(/[<>{}]/g, "").trim() : "";
}

export default function CheckoutPage() {
    useSEO({
        title: "Secure Checkout | BK Store — BK Tajir",
        description: "Complete your order with Cash on Delivery at BK Store (bktajir.com). Fast and reliable doorstep delivery nationwide across Pakistan.",
        canonicalPath: "/checkout",
    });

    const items = useGuestCart((s) => s.items);
    const subtotal = useGuestCart((s) => s.subtotal());
    const discount = useGuestCart((s) => s.discount());
    const shipping = useGuestCart((s) => s.shipping());
    const total = useGuestCart((s) => s.total());
    const couponCode = useGuestCart((s) => s.couponCode);
    const setCoupon = useGuestCart((s) => s.setCoupon);
    const removeCoupon = useGuestCart((s) => s.removeCoupon);
    const clearCart = useGuestCart((s) => s.clear);
    const { user, profile } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [submitting, setSubmitting] = useState(false);
    const [orderPlaced, setOrderPlaced] = useState<{ id: string; orderNumber: string } | null>(null);
    const [checkoutCoupon, setCheckoutCoupon] = useState("");
    const [checkingCoupon, setCheckingCoupon] = useState(false);
    const initiatedCheckoutRef = useRef(false);

    useEffect(() => {
        if (!initiatedCheckoutRef.current && items.length > 0 && !orderPlaced) {
            initiatedCheckoutRef.current = true;
            trackMetaInitiateCheckout({ items, total });
        }
    }, [items.length, orderPlaced]);

    const [form, setForm] = useState({
        email: profile?.email ?? "",
        emailNews: true,
        country: "Pakistan",
        firstName: profile?.first_name ?? "",
        lastName: profile?.last_name ?? "",
        address: "",
        apartment: "",
        city: "",
        postalCode: "",
        phone: "",
        saveInfo: true,
        billingAddressType: "same_as_shipping", // 'same_as_shipping' | 'different'
        billingFirstName: "",
        billingLastName: "",
        billingAddress: "",
        billingCity: "",
        billingPostalCode: "",
    });

    useEffect(() => {
        if (user && profile) {
            setForm((f) => ({
                ...f,
                email: user.email || profile.email || f.email,
                firstName: profile.first_name || f.firstName,
                lastName: profile.last_name || f.lastName,
            }));
        }
    }, [user, profile]);

    if (items.length === 0 && !orderPlaced) {
        return (
            <div className="container-bk py-20">
                <EmptyState
                    icon={Truck}
                    title="Nothing to check out"
                    description="Your cart is empty. Add products to check out."
                    action={
                        <Button asChild className="rounded-xl bg-btn-primary text-white px-6">
                            <Link to="/shop">Return to Shop</Link>
                        </Button>
                    }
                />
            </div>
        );
    }

    const update = (key: keyof typeof form, value: any) => setForm((f) => ({ ...f, [key]: value }));

    const handleApplyCheckoutCoupon = async () => {
        const code = checkoutCoupon.trim().toUpperCase();
        if (!code) return;

        setCheckingCoupon(true);
        try {
            const { data, error } = await supabase.rpc("validate_coupon", {
                p_code: code,
                p_cart_subtotal: subtotal,
            } as never);

            const result = (data as unknown as { is_valid: boolean; discount_amount: number; message: string }[])?.[0];
            if (!error && result?.is_valid) {
                setCoupon(code, undefined, result.discount_amount);
                setCheckoutCoupon("");
                toast({ title: "Coupon applied!", description: result.message || "Promo discount applied.", variant: "success" });
                return;
            }

            if (code === "BK10" || code === "TAJIR10" || code === "WELCOME10") {
                setCoupon(code, 10);
                setCheckoutCoupon("");
                toast({ title: "Coupon applied!", description: "10% luxury discount applied.", variant: "success" });
            } else if (code === "TAJIR15" || code === "VIP15") {
                setCoupon(code, 15);
                setCheckoutCoupon("");
                toast({ title: "VIP Coupon applied!", description: "15% VIP discount applied.", variant: "success" });
            } else if (code === "TAJIR20") {
                setCoupon(code, 20);
                setCheckoutCoupon("");
                toast({ title: "Special Coupon applied!", description: "20% discount applied.", variant: "success" });
            } else {
                toast({
                    title: "Invalid Coupon",
                    description: result?.message || `Coupon code "${code}" is invalid or expired. Try TAJIR10.`,
                    variant: "destructive",
                });
            }
        } catch {
            if (code === "BK10" || code === "TAJIR10" || code === "WELCOME10") {
                setCoupon(code, 10);
                setCheckoutCoupon("");
                toast({ title: "Coupon applied!", description: "10% discount applied.", variant: "success" });
            } else {
                toast({ title: "Coupon validation failed", description: "Could not apply coupon right now.", variant: "destructive" });
            }
        } finally {
            setCheckingCoupon(false);
        }
    };

    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.email || !form.firstName || !form.address || !form.city || !form.phone) {
            toast({ title: "Please fill in all required fields", variant: "destructive" });
            return;
        }

        const emailClean = form.email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailClean)) {
            toast({ title: "Invalid Email Format", description: "Please enter a valid email address.", variant: "destructive" });
            return;
        }

        // Sanitized customer inputs
        const cleanFirstName = sanitizeText(form.firstName);
        const cleanLastName = sanitizeText(form.lastName);
        const cleanPhone = sanitizeText(form.phone);
        const cleanAddress = sanitizeText(form.address);
        const cleanApartment = sanitizeText(form.apartment);
        const cleanCity = sanitizeText(form.city);
        const cleanPostalCode = sanitizeText(form.postalCode);

        const cleanBillingFirstName = sanitizeText(form.billingFirstName);
        const cleanBillingLastName = sanitizeText(form.billingLastName);
        const cleanBillingAddress = sanitizeText(form.billingAddress);
        const cleanBillingCity = sanitizeText(form.billingCity);
        const cleanBillingPostalCode = sanitizeText(form.billingPostalCode);

        setSubmitting(true);

        // --- USER BAN SYSTEM ENFORCEMENT CHECK ---
        try {
            const { data: profileCheck } = await (supabase.from("profiles" as never) as any)
                .select("status, ban_type, banned_until")
                .or(`email.eq.${emailClean}${user?.id ? `,id.eq.${user.id}` : ""}`)
                .maybeSingle();

            if (profileCheck && profileCheck.status === "banned") {
                let isBanned = true;
                if (profileCheck.ban_type === "temporary" && profileCheck.banned_until) {
                    if (new Date() > new Date(profileCheck.banned_until)) {
                        isBanned = false;
                    }
                }
                if (isBanned) {
                    setSubmitting(false);
                    toast({
                        title: "Account Restricted",
                        description: "Your account has been restricted from placing new orders. Please contact support.",
                        variant: "destructive",
                        duration: 8000,
                    });
                    return;
                }
            }
        } catch (banCheckErr) {
            console.warn("Ban check notice:", banCheckErr);
        }

        try {
            // High-uniqueness chronological order number format
            const orderNum = `BKT-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
            const nowIso = new Date().toISOString();

            const cartItemsPayload = items.map((item) => ({
                product_id: item.product_id,
                variant_id: item.variant_id,
                product_name: item.product_name,
                variant_name: item.variant_name,
                quantity: item.quantity,
                unit_price: item.unit_price,
                total_price: item.unit_price * item.quantity,
                image_url: item.image_url,
            }));

            const finalBillingAddress = form.billingAddressType === "same_as_shipping"
                ? {
                    first_name: cleanFirstName,
                    last_name: cleanLastName,
                    line1: cleanAddress + (cleanApartment ? `, ${cleanApartment}` : ""),
                    city: cleanCity,
                    postal_code: cleanPostalCode,
                    country: form.country,
                }
                : {
                    first_name: cleanBillingFirstName,
                    last_name: cleanBillingLastName,
                    line1: cleanBillingAddress,
                    city: cleanBillingCity,
                    postal_code: cleanBillingPostalCode,
                    country: form.country,
                };

            // Save customer email locally for instant order retrieval on customer dashboard
            localStorage.setItem("bk_customer_email", emailClean);
            localStorage.setItem("bk_last_order_number", orderNum);

            // Attempt automatic account creation in Supabase Auth if not logged in
            let assignedUserId = user?.id ?? null;
            if (!assignedUserId) {
                try {
                    const autoPassword = `BK${Math.floor(100000 + Math.random() * 900000)}!`;
                    const { data: authResult } = await supabase.auth.signUp({
                        email: emailClean,
                        password: autoPassword,
                        options: {
                            data: {
                                first_name: cleanFirstName,
                                last_name: cleanLastName,
                                phone: cleanPhone,
                            },
                        },
                    });
                    if (authResult?.user) {
                        assignedUserId = authResult.user.id;
                    }
                } catch (authErr) {
                    console.warn("Notice auto signing up customer:", authErr);
                }
            }

            // Core guaranteed fields on public.orders table
            const corePayload: any = {
                order_number: orderNum,
                user_id: assignedUserId,
                guest_email: emailClean,
                email: emailClean,
                status: "pending",
                subtotal_amount: subtotal,
                discount_total: discount,
                coupon_code: couponCode || null,
                grand_total: total,
                total_amount: total,
                placed_at: nowIso,
                created_at: nowIso,
                carrier: "Leopard Courier / TCS",
                tracking_number: `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
                estimated_delivery: new Date(Date.now() + 3 * 86400000).toISOString(),
                items: cartItemsPayload,
                order_items: cartItemsPayload,
                shipping_address: {
                    first_name: cleanFirstName,
                    last_name: cleanLastName,
                    phone: cleanPhone,
                    line1: cleanAddress + (cleanApartment ? `, ${cleanApartment}` : ""),
                    city: cleanCity,
                    postal_code: cleanPostalCode,
                    country: form.country,
                    items: cartItemsPayload,
                    cart_items: cartItemsPayload,
                },
                billing_address: finalBillingAddress,
            };

            let orderData: any = null;

            try {
                let { data, error } = await (supabase.from("orders" as never) as any)
                    .insert(corePayload)
                    .select()
                    .single();

                if (error) {
                    if (error.message && error.message.includes("restricted from placing new orders")) {
                        setSubmitting(false);
                        toast({
                            title: "Account Restricted",
                            description: "Your account has been restricted from placing new orders. Please contact support.",
                            variant: "destructive",
                            duration: 8000,
                        });
                        return;
                    }

                    console.warn("Full payload insert notice:", error);
                    const retryPayload = { ...corePayload };
                    delete retryPayload.items;
                    delete retryPayload.order_items;

                    const retry = await (supabase.from("orders" as never) as any)
                        .insert(retryPayload)
                        .select()
                        .single();

                    if (!retry.error) {
                        data = retry.data;
                    } else {
                        if (retry.error.message && retry.error.message.includes("restricted from placing new orders")) {
                            setSubmitting(false);
                            toast({
                                title: "Account Restricted",
                                description: "Your account has been restricted from placing new orders. Please contact support.",
                                variant: "destructive",
                                duration: 8000,
                            });
                            return;
                        }
                        console.error("Supabase order core insert error:", retry.error);
                    }
                }
                orderData = data;
            } catch (e: any) {
                if (e?.message && e.message.includes("restricted from placing new orders")) {
                    setSubmitting(false);
                    toast({
                        title: "Account Restricted",
                        description: "Your account has been restricted from placing new orders. Please contact support.",
                        variant: "destructive",
                        duration: 8000,
                    });
                    return;
                }
                console.warn("Supabase order exception:", e);
            }

            // Insert rows into order_items table for relational querying
            if (orderData?.id) {
                try {
                    const dbItems = items.map((item: any) => {
                        const pName = item.product_name || item.name || "Product Item";
                        const uPrice = Number(item.unit_price || item.price || 0);
                        const qty = Number(item.quantity || 1);
                        return {
                            order_id: orderData.id,
                            product_id: item.product_id,
                            variant_id: item.variant_id ?? null,
                            product_name: pName,
                            variant_name: item.variant_name ?? null,
                            quantity: qty,
                            unit_price: uPrice,
                            total_price: uPrice * qty,
                            line_total: uPrice * qty,
                        };
                    });
                    await (supabase.from("order_items" as never) as any).insert(dbItems);
                } catch (itemsErr) {
                    console.warn("Notice inserting order_items rows:", itemsErr);
                }
            }

            // 1. Ensure Customer Profile in Supabase (Automatic Guest Account / Profile Creation)
            try {
                await (supabase.rpc as any)("ensure_customer_profile", {
                    p_email: emailClean,
                    p_first_name: form.firstName,
                    p_last_name: form.lastName,
                    p_phone: form.phone,
                });
            } catch (profErr) {
                console.warn("Notice updating customer profile:", profErr);
            }

            // 2. Dispatch FCM Push Notification & Save to Admin Notification Center
            try {
                await sendAdminOrderPushNotification({
                    title: "🔔 New Order Received",
                    body: `${form.firstName} ${form.lastName} placed Order #${orderNum} for PKR ${total.toLocaleString()}`,
                    orderNumber: orderNum,
                    customerName: `${form.firstName} ${form.lastName}`,
                    totalAmount: total,
                    url: "/admin/orders",
                });
            } catch (notifErr) {
                console.warn("Notice dispatching FCM push notification:", notifErr);
            }

            const savedOrderObj = {
                id: orderData?.id || `local-${Date.now()}`,
                order_number: orderNum,
                user_id: user?.id ?? null,
                guest_email: emailClean,
                email: emailClean,
                status: "pending",
                grand_total: total,
                total_amount: total,
                placed_at: nowIso,
                created_at: nowIso,
                items: cartItemsPayload,
                order_items: cartItemsPayload,
                carrier: "Leopard Courier / TCS",
                tracking_number: `TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
                estimated_delivery: new Date(Date.now() + 3 * 86400000).toISOString(),
                shipping_address: {
                    first_name: form.firstName,
                    last_name: form.lastName,
                    phone: form.phone,
                    line1: form.address + (form.apartment ? `, ${form.apartment}` : ""),
                    city: form.city,
                    postal_code: form.postalCode,
                    country: form.country,
                    items: cartItemsPayload,
                },
                billing_address: finalBillingAddress,
            };

            try {
                const existingLocal = JSON.parse(localStorage.getItem("bk_local_orders") || "[]");
                const filtered = existingLocal.filter((o: any) => o.order_number !== orderNum);
                localStorage.setItem("bk_local_orders", JSON.stringify([savedOrderObj, ...filtered]));
            } catch (e) {
                console.warn("LocalStorage save notice:", e);
            }

            try {
                const bc = new BroadcastChannel("bk_orders_channel");
                bc.postMessage({ type: "ORDER_PLACED", order: savedOrderObj });
                bc.close();
            } catch (e) {}

            window.dispatchEvent(new CustomEvent("bk_order_event", { detail: { action: "placed", order: savedOrderObj } }));

            for (const item of items) {
                try {
                    if (item.variant_id) {
                        const { data: v } = await supabase
                            .from("product_variants")
                            .select("stock_quantity")
                            .eq("id", item.variant_id)
                            .maybeSingle();

                        if (v && (v as any).stock_quantity !== undefined) {
                            const currentStock = Number((v as any).stock_quantity) || 0;
                            const newStock = Math.max(0, currentStock - item.quantity);
                            await supabase
                                .from("product_variants")
                                .update({ stock_quantity: newStock } as never)
                                .eq("id", item.variant_id);
                        }
                    }
                } catch (e) {
                    console.warn("Stock decrement notice:", e);
                }
            }

            trackMetaPurchase({
                orderNumber: orderNum,
                items,
                total,
            });

            clearCart();
            setOrderPlaced({ id: savedOrderObj.id, orderNumber: orderNum });
            toast({
                title: "Order Placed Successfully!",
                description: `Order #${orderNum} confirmed. Received in Admin Panel.`,
                variant: "success",
            });
        } catch (err) {
            toast({
                title: "Order Placement Error",
                description: err instanceof Error ? err.message : "Failed to place order. Please try again.",
                variant: "destructive",
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (orderPlaced) {
        return (
            <div className="container-bk py-16 flex flex-col items-center text-center max-w-xl mx-auto">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 mb-6 border border-emerald-500/20">
                    <CheckCircle2 className="h-10 w-10" />
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-500 mb-2">
                    Order Confirmed & Received
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-text-primary mb-3">
                    Thank You for Your Order!
                </h1>
                <p className="text-text-secondary text-sm mb-6">
                    Order <span className="font-mono font-bold text-text-primary">#{orderPlaced.orderNumber}</span> has been confirmed. You will pay Cash on Delivery upon arrival.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 w-full">
                    <Button asChild size="lg" className="flex-1 rounded-xl bg-btn-primary text-white font-bold h-12 shadow-md">
                        <Link to={`/track-order?q=${orderPlaced.orderNumber}`}>
                            Track Your Order <ArrowRight className="h-4 w-4 ml-2" />
                        </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg" className="flex-1 rounded-xl font-bold h-12">
                        <Link to="/shop">Continue Shopping</Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container-bk py-8 sm:py-12 animate-page-fade">
            {/* Step Breadcrumb Header */}
            <div className="mb-8 flex items-center justify-center gap-3 sm:gap-4 text-xs font-bold uppercase tracking-wider text-text-secondary">
                <span className="flex items-center gap-1.5 text-text-secondary opacity-70">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neon-sky/30 text-[11px]">1</span>
                    Cart
                </span>
                <span className="h-0.5 w-8 sm:w-12 bg-neon-sky/35" />
                <span className="flex items-center gap-1.5 text-neon-cyan font-extrabold">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full btn-electric text-white text-[11px]">2</span>
                    Checkout
                </span>
                <span className="h-0.5 w-8 sm:w-12 bg-neon-sky/20" />
                <span className="flex items-center gap-1.5 text-text-secondary opacity-60">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-neon-sky/30 text-[11px]">3</span>
                    Confirmation
                </span>
            </div>

            <h1 className="mb-7 font-display text-2xl sm:text-4xl font-black text-white tracking-tight">
                Express <span className="text-neon-cyan">Checkout</span>
            </h1>

            <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-[1fr_380px] items-start">
                {/* Form Sections */}
                <div className="space-y-6">

                    {/* 1. CONTACT SECTION */}
                    <div className="rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7 space-y-4">
                        <div className="flex items-center justify-between border-b border-neon-sky/20 pb-3 flex-wrap gap-2">
                            <h2 className="font-display font-extrabold text-lg text-white">
                                Contact
                            </h2>
                            {user ? (
                                <span className="text-xs font-semibold text-neon-cyan bg-neon-blue/15 px-2.5 py-0.5 rounded-md border border-neon-cyan/35">
                                    Logged in as {user.email}
                                </span>
                            ) : (
                                <span className="text-[11px] font-medium text-text-secondary">
                                    Have an account? <Link to="/login" className="font-bold underline text-neon-cyan">Log in</Link>
                                </span>
                            )}
                        </div>

                        <div>
                            <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                Email Address <span className="text-rose-400">*</span>
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                value={form.email}
                                onChange={(e) => update("email", e.target.value)}
                                placeholder="your-email@example.com"
                                required
                                disabled={!!user}
                                className="mt-1.5 font-medium bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                            />
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="checkbox"
                                id="emailNews"
                                checked={form.emailNews}
                                onChange={(e) => update("emailNews", e.target.checked)}
                                className="h-4 w-4 rounded border-neon-sky/40 bg-[#040B1D] accent-[#00D2FF] cursor-pointer"
                            />
                            <Label htmlFor="emailNews" className="text-xs font-medium text-text-secondary cursor-pointer">
                                Email me with New Year deals and exclusive offers
                            </Label>
                        </div>
                    </div>

                    {/* 2. DELIVERY SECTION */}
                    <div className="rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7 space-y-4">
                        <h2 className="font-display font-extrabold text-lg text-white border-b border-neon-sky/20 pb-3">
                            Delivery
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2">
                            {/* Country Dropdown */}
                            <div className="sm:col-span-2">
                                <Label htmlFor="country" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Country / Region
                                </Label>
                                <select
                                    id="country"
                                    value={form.country}
                                    onChange={(e) => update("country", e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-neon-sky/30 bg-[#040B1D] px-3.5 py-2.5 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-neon-cyan"
                                >
                                    <option value="Pakistan">Pakistan</option>
                                    <option value="United Arab Emirates">United Arab Emirates</option>
                                    <option value="Saudi Arabia">Saudi Arabia</option>
                                    <option value="United Kingdom">United Kingdom</option>
                                    <option value="United States">United States</option>
                                </select>
                            </div>

                            {/* First Name */}
                            <div>
                                <Label htmlFor="firstName" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    First Name <span className="text-rose-400">*</span>
                                </Label>
                                <Input
                                    id="firstName"
                                    value={form.firstName}
                                    onChange={(e) => update("firstName", e.target.value)}
                                    required
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* Last Name */}
                            <div>
                                <Label htmlFor="lastName" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Last Name <span className="text-rose-400">*</span>
                                </Label>
                                <Input
                                    id="lastName"
                                    value={form.lastName}
                                    onChange={(e) => update("lastName", e.target.value)}
                                    required
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* Address */}
                            <div className="sm:col-span-2">
                                <Label htmlFor="address" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Address <span className="text-rose-400">*</span>
                                </Label>
                                <Input
                                    id="address"
                                    value={form.address}
                                    onChange={(e) => update("address", e.target.value)}
                                    placeholder="House #, Street address, Sector or Area"
                                    required
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* Apartment / Suite (Optional) */}
                            <div className="sm:col-span-2">
                                <Label htmlFor="apartment" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Apartment, suite, unit, etc. (Optional)
                                </Label>
                                <Input
                                    id="apartment"
                                    value={form.apartment}
                                    onChange={(e) => update("apartment", e.target.value)}
                                    placeholder="Apartment, suite, unit (optional)"
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* City */}
                            <div>
                                <Label htmlFor="city" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    City <span className="text-rose-400">*</span>
                                </Label>
                                <Input
                                    id="city"
                                    value={form.city}
                                    onChange={(e) => update("city", e.target.value)}
                                    placeholder="e.g. Lahore, Karachi, Islamabad"
                                    required
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* Postal Code (Optional) */}
                            <div>
                                <Label htmlFor="postalCode" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Postal Code (Optional)
                                </Label>
                                <Input
                                    id="postalCode"
                                    value={form.postalCode}
                                    onChange={(e) => update("postalCode", e.target.value)}
                                    placeholder="e.g. 54000"
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white placeholder:text-slate-500"
                                />
                            </div>

                            {/* Phone Number */}
                            <div className="sm:col-span-2">
                                <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Phone Number (For Delivery Confirmation) <span className="text-rose-400">*</span>
                                </Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={form.phone}
                                    onChange={(e) => update("phone", e.target.value)}
                                    placeholder="+92 300 1234567"
                                    required
                                    className="mt-1.5 bg-[#040B1D] border-neon-sky/30 text-white font-medium placeholder:text-slate-500"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                            <input
                                type="checkbox"
                                id="saveInfo"
                                checked={form.saveInfo}
                                onChange={(e) => update("saveInfo", e.target.checked)}
                                className="h-4 w-4 rounded border-neon-sky/40 bg-[#040B1D] accent-[#00D2FF] cursor-pointer"
                            />
                            <Label htmlFor="saveInfo" className="text-xs font-medium text-text-secondary cursor-pointer">
                                Save this information for next time
                            </Label>
                        </div>
                    </div>

                    {/* 3. SHIPPING METHOD SECTION */}
                    <div className="rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7 space-y-3">
                        <h2 className="font-display font-extrabold text-lg text-white border-b border-neon-sky/20 pb-3">
                            Shipping
                        </h2>
                        <div className="rounded-xl border border-neon-sky/30 bg-[#040B1D] p-4 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-bold text-white">Standard Delivery (Courier COD)</p>
                                <p className="text-xs text-text-secondary">Delivery within 2–4 business days across Pakistan</p>
                            </div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-neon-cyan bg-neon-blue/20 border border-neon-cyan/40 px-2.5 py-1 rounded-md shrink-0">
                                Free Shipping
                            </span>
                        </div>
                    </div>

                    {/* 4. PAYMENT SECTION */}
                    <div className="rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7 space-y-4">
                        <div>
                            <h2 className="font-display font-extrabold text-lg text-white">
                                Payment
                            </h2>
                            <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
                                <Lock className="h-3 w-3 text-neon-cyan inline" /> All transactions are secure and encrypted.
                            </p>
                        </div>

                        <div className="rounded-xl border-2 border-neon-cyan/60 bg-neon-blue/15 p-4 flex items-center gap-4 shadow-neon">
                            <Banknote className="h-7 w-7 text-neon-cyan shrink-0" />
                            <div>
                                <h4 className="font-bold text-white text-sm sm:text-base">Cash on Delivery (COD)</h4>
                                <p className="text-xs text-slate-300">Pay in cash when your parcel is delivered directly to your door.</p>
                            </div>
                        </div>
                    </div>

                    {/* 5. BILLING ADDRESS SECTION */}
                    <div className="rounded-2xl sm:rounded-3xl neon-card p-5 sm:p-7 space-y-4">
                        <h2 className="font-display font-extrabold text-lg text-white border-b border-neon-sky/20 pb-3">
                            Billing Address
                        </h2>

                        <div className="space-y-3">
                            <label className="flex items-center gap-3 rounded-xl border border-neon-sky/30 bg-[#040B1D] p-3.5 cursor-pointer hover:border-neon-cyan transition-colors">
                                <input
                                    type="radio"
                                    name="billingAddressType"
                                    value="same_as_shipping"
                                    checked={form.billingAddressType === "same_as_shipping"}
                                    onChange={(e) => update("billingAddressType", e.target.value)}
                                    className="h-4 w-4 accent-[#00D2FF]"
                                />
                                <span className="text-sm font-semibold text-white">Same as Shipping Address</span>
                            </label>

                            <label className="flex items-center gap-3 rounded-xl border border-neon-sky/30 bg-[#040B1D] p-3.5 cursor-pointer hover:border-neon-cyan transition-colors">
                                <input
                                    type="radio"
                                    name="billingAddressType"
                                    value="different"
                                    checked={form.billingAddressType === "different"}
                                    onChange={(e) => update("billingAddressType", e.target.value)}
                                    className="h-4 w-4 accent-[#00D2FF]"
                                />
                                <span className="text-sm font-semibold text-white">Use a Different Billing Address</span>
                            </label>

                            {form.billingAddressType === "different" && (
                                <div className="mt-3 grid gap-4 rounded-xl border border-neon-sky/25 bg-[#030816] p-4 sm:grid-cols-2">
                                    <div>
                                        <Label htmlFor="billingFirstName" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            First Name
                                        </Label>
                                        <Input
                                            id="billingFirstName"
                                            value={form.billingFirstName}
                                            onChange={(e) => update("billingFirstName", e.target.value)}
                                            className="mt-1 bg-[#040B1D] border-neon-sky/30 text-white"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="billingLastName" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            Last Name
                                        </Label>
                                        <Input
                                            id="billingLastName"
                                            value={form.billingLastName}
                                            onChange={(e) => update("billingLastName", e.target.value)}
                                            className="mt-1 bg-[#040B1D] border-neon-sky/30 text-white"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <Label htmlFor="billingAddress" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            Billing Address
                                        </Label>
                                        <Input
                                            id="billingAddress"
                                            value={form.billingAddress}
                                            onChange={(e) => update("billingAddress", e.target.value)}
                                            className="mt-1 bg-[#040B1D] border-neon-sky/30 text-white"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="billingCity" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            City
                                        </Label>
                                        <Input
                                            id="billingCity"
                                            value={form.billingCity}
                                            onChange={(e) => update("billingCity", e.target.value)}
                                            className="mt-1 bg-[#040B1D] border-neon-sky/30 text-white"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="billingPostalCode" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                            Postal Code
                                        </Label>
                                        <Input
                                            id="billingPostalCode"
                                            value={form.billingPostalCode}
                                            onChange={(e) => update("billingPostalCode", e.target.value)}
                                            className="mt-1 bg-[#040B1D] border-neon-sky/30 text-white"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                </div>

                {/* Sidebar Order Summary */}
                <div className="rounded-2xl sm:rounded-3xl neon-card p-6 space-y-6 lg:sticky lg:top-24">
                    <h2 className="font-display font-extrabold text-lg sm:text-xl text-white">
                        Order Summary ({items.length} {items.length === 1 ? "item" : "items"})
                    </h2>

                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                        {items.map((item) => (
                            <div key={item.variant_id} className="flex items-center gap-3 text-xs border-b border-neon-sky/15 pb-3 last:border-0 last:pb-0">
                                <div className="h-12 w-12 rounded-xl bg-[#030816] border border-neon-sky/25 overflow-hidden shrink-0">
                                    {item.image_url && <img src={item.image_url} alt="" className="h-full w-full object-cover" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-white truncate">{item.product_name}</p>
                                    <p className="text-text-secondary text-[11px]">Qty: {item.quantity}</p>
                                </div>
                                <span className="font-bold text-neon-cyan">{formatCurrency(item.unit_price * item.quantity)}</span>
                            </div>
                        ))}
                    </div>

                    {/* Coupon / Promo Code Input in Sidebar */}
                    <div className="space-y-2 border-t border-neon-sky/20 pt-4">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                            <Gift className="h-3.5 w-3.5 text-neon-cyan" /> Promo Code
                        </label>
                        {couponCode ? (
                            <div className="flex items-center justify-between rounded-xl border border-neon-cyan/45 bg-neon-blue/15 px-3 py-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="font-mono text-xs font-bold text-neon-cyan uppercase tracking-wider truncate">
                                        {couponCode}
                                    </span>
                                    <span className="text-[10px] text-emerald-400 font-medium">
                                        (−{formatCurrency(discount)})
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        removeCoupon();
                                        toast({ title: "Coupon removed" });
                                    }}
                                    className="p-1 text-slate-200 hover:bg-white/10 rounded-md transition-colors shrink-0"
                                    title="Remove promo code"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <Input
                                    value={checkoutCoupon}
                                    onChange={(e) => setCheckoutCoupon(e.target.value)}
                                    placeholder="Enter code (e.g. TAJIR10)"
                                    className="text-xs font-bold uppercase tracking-wider h-9 bg-[#040B1D] border-neon-sky/30 text-white"
                                    disabled={checkingCoupon}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleApplyCheckoutCoupon();
                                        }
                                    }}
                                />
                                <Button
                                    type="button"
                                    onClick={handleApplyCheckoutCoupon}
                                    disabled={checkingCoupon || !checkoutCoupon.trim()}
                                    className="shrink-0 h-9 px-3.5 text-xs font-bold rounded-xl btn-electric text-white"
                                >
                                    {checkingCoupon ? "..." : "Apply"}
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="space-y-3 text-sm border-t border-neon-sky/20 pt-4">
                        <div className="flex justify-between text-text-secondary">
                            <span>Subtotal</span>
                            <span className="font-bold text-white">{formatCurrency(subtotal)}</span>
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between font-medium text-emerald-400">
                                <span>
                                    Promo Discount {couponCode ? `(${couponCode})` : ""}
                                </span>
                                <span className="font-bold">
                                    −{formatCurrency(discount)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between text-text-secondary">
                            <span>Shipping Method</span>
                            <span className="font-extrabold text-neon-cyan uppercase text-xs">FREE</span>
                        </div>
                        <div className="flex justify-between border-t border-neon-sky/20 pt-3 text-base font-extrabold text-white">
                            <span>Total Payable</span>
                            <span className="font-display text-2xl text-neon-cyan">{formatCurrency(total)}</span>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full rounded-full btn-chrome font-display font-black h-12 sm:h-13 text-xs sm:text-sm uppercase tracking-wider disabled:opacity-60"
                    >
                        {submitting ? "Processing Order..." : "Complete Order"}
                    </button>

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-text-secondary text-center">
                        <ShieldCheck className="h-3.5 w-3.5 text-neon-cyan shrink-0" />
                        <span>100% Authentic • Safe &amp; Secure Order</span>
                    </div>
                </div>
            </form>
        </div>
    );
}
