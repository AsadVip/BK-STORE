import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ShieldCheck } from "lucide-react";
import { useGuestCart } from "@/lib/cart/guest-cart";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
    const items = useGuestCart((s) => s.items);
    const isOpen = useGuestCart((s) => s.isDrawerOpen);
    const setOpen = useGuestCart((s) => s.setDrawerOpen);
    const updateQuantity = useGuestCart((s) => s.updateQuantity);
    const removeItem = useGuestCart((s) => s.removeItem);
    const subtotal = useGuestCart((s) => s.subtotal());
    const discount = useGuestCart((s) => s.discount());
    const couponCode = useGuestCart((s) => s.couponCode);
    const total = useGuestCart((s) => s.total());
    const navigate = useNavigate();

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [isOpen]);

    const handleCheckout = () => {
        setOpen(false);
        navigate("/checkout");
    };

    const handleViewCart = () => {
        setOpen(false);
        navigate("/cart");
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[99999] flex justify-end">
                    {/* Dark Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                        onClick={() => setOpen(false)}
                    />

                    {/* Right Sliding Drawer Panel */}
                    <motion.aside
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ type: "spring", stiffness: 350, damping: 35 }}
                        className="relative z-10 flex h-full w-full max-w-md flex-col bg-gradient-to-b from-[#06122B] to-[#030816] shadow-2xl border-l border-neon-sky/35"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-neon-sky/20 px-5 sm:px-6 py-4 sm:py-5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl btn-electric text-white">
                                    <ShoppingBag className="h-5 w-5" />
                                </div>
                                <div>
                                    <h2 className="font-display text-lg font-extrabold text-white">
                                        Your Cart
                                    </h2>
                                    <p className="text-xs text-text-secondary">
                                        {items.length} {items.length === 1 ? "item" : "items"} selected
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-neon-sky/25 bg-white/5 text-slate-300 transition-colors hover:bg-neon-blue/20 hover:text-white"
                                aria-label="Close cart drawer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Cart Items List */}
                        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3.5">
                            {items.length === 0 ? (
                                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-full neon-card mb-4 text-neon-cyan">
                                        <ShoppingBag className="h-8 w-8" />
                                    </div>
                                    <h3 className="font-display text-lg font-extrabold text-white mb-1">
                                        Your cart is empty
                                    </h3>
                                    <p className="text-xs text-text-secondary max-w-[240px] mb-6">
                                        Explore our New Year deals on watches, earbuds, and shoes!
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            navigate("/shop");
                                        }}
                                        className="rounded-full btn-chrome px-7 py-2.5 text-xs font-black uppercase tracking-wider"
                                    >
                                        Start Shopping
                                    </button>
                                </div>
                            ) : (
                                items.map((item) => (
                                    <motion.div
                                        key={item.variant_id}
                                        layout
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="flex gap-3.5 rounded-2xl neon-card p-3.5 transition-all hover:border-neon-cyan/60"
                                    >
                                        {/* Product Image */}
                                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#030816] border border-neon-sky/25">
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.product_name}
                                                    className="h-full w-full object-cover object-center"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-xs font-display text-chrome font-black">
                                                    BK
                                                </div>
                                            )}
                                        </div>

                                        {/* Item Info */}
                                        <div className="flex flex-1 flex-col justify-between min-w-0">
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h4 className="line-clamp-1 font-sans text-sm font-bold text-white">
                                                        {item.product_name}
                                                    </h4>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeItem(item.variant_id)}
                                                        className="text-slate-400 transition-colors hover:text-rose-400 shrink-0"
                                                        title="Remove item"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                                {item.variant_name && (
                                                    <p className="text-[11px] font-medium text-text-secondary mt-0.5">
                                                        Variant: {item.variant_name}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex items-center justify-between pt-2 mt-1 border-t border-neon-sky/15">
                                                {/* Quantity Controls */}
                                                <div className="flex items-center rounded-lg border border-neon-sky/30 bg-[#040B1D]">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(item.variant_id, item.quantity - 1)}
                                                        className="flex h-7 w-7 items-center justify-center text-slate-300 hover:text-neon-cyan"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        <Minus className="h-3 w-3" />
                                                    </button>
                                                    <span className="w-7 text-center font-mono text-xs font-bold text-white">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateQuantity(item.variant_id, item.quantity + 1)}
                                                        className="flex h-7 w-7 items-center justify-center text-slate-300 hover:text-neon-cyan"
                                                        aria-label="Increase quantity"
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                    </button>
                                                </div>

                                                <span className="font-sans text-sm font-extrabold text-neon-cyan">
                                                    {formatCurrency(item.unit_price * item.quantity)}
                                                </span>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </div>

                        {/* Drawer Footer */}
                        {items.length > 0 && (
                            <div className="border-t border-neon-sky/25 bg-[#040B1D]/95 px-5 sm:px-6 py-5 space-y-4 shrink-0">
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between text-text-secondary">
                                        <span>Subtotal</span>
                                        <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
                                    </div>
                                    {discount > 0 && (
                                        <div className="flex justify-between text-emerald-400 font-medium">
                                            <span>Discount {couponCode ? `(${couponCode})` : ""}</span>
                                            <span className="font-bold">−{formatCurrency(discount)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-text-secondary">
                                        <span>Shipping</span>
                                        <span className="font-extrabold text-neon-cyan uppercase text-xs">Free</span>
                                    </div>
                                    <div className="flex justify-between border-t border-neon-sky/20 pt-2 text-base font-extrabold text-white">
                                        <span>Total</span>
                                        <span className="font-display text-lg text-neon-cyan">{formatCurrency(total)}</span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300 bg-neon-blue/10 py-1.5 rounded-lg border border-neon-sky/25">
                                    <ShieldCheck className="h-3.5 w-3.5 text-neon-cyan" />
                                    <span>Safe Checkout • Cash on Delivery Nationwide</span>
                                </div>

                                <div className="flex flex-col gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleCheckout}
                                        className="w-full rounded-full btn-chrome font-display font-black h-12 text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2"
                                    >
                                        Proceed to Checkout <ArrowRight className="h-4 w-4" />
                                    </button>

                                    <Button
                                        variant="outline"
                                        onClick={handleViewCart}
                                        className="w-full rounded-full border-neon-sky/35 bg-transparent font-bold text-slate-200 hover:bg-neon-blue/20 hover:text-white h-10 text-xs"
                                    >
                                        View Full Cart
                                    </Button>
                                </div>
                            </div>
                        )}
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}
