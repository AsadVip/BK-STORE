import { Link, useParams } from "react-router-dom";
import { CheckCircle2, Package } from "lucide-react";
import { motion } from "framer-motion";
import { useSEO } from "@/lib/seo";

export default function OrderSuccessPage() {
    const { orderNumber } = useParams();

    useSEO({
        title: "Order Confirmed | BK Store — BK Tajir",
        description: "Your BK Store (bktajir.com) order has been confirmed successfully.",
    });

    return (
        <div className="container-bk flex min-h-[70vh] items-center justify-center py-14">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md rounded-3xl neon-card p-7 sm:p-8 text-center"
            >
                <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring" }}
                    className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full btn-electric text-white shadow-neon-strong"
                >
                    <CheckCircle2 className="h-10 w-10 text-white" />
                </motion.div>
                <h1 className="font-display text-2xl sm:text-3xl font-black text-white">Order Confirmed!</h1>
                <p className="mt-2 text-text-secondary text-sm font-medium">
                    Thank you for your purchase. You will pay Cash on Delivery upon arrival.
                </p>
                {orderNumber && (
                    <div className="mt-6 rounded-2xl border border-neon-sky/30 bg-[#040B1D] p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-neon-cyan">Order Number</p>
                        <p className="font-mono text-xl font-extrabold text-white mt-1">#{orderNumber}</p>
                    </div>
                )}
                <div className="mt-8 flex flex-col gap-3">
                    <Link
                        to={orderNumber ? `/track-order?q=${orderNumber}` : "/account/orders"}
                        className="inline-flex h-12 items-center justify-center rounded-full btn-chrome font-display text-xs sm:text-sm font-black uppercase tracking-wider"
                    >
                        Track My Order
                    </Link>
                    <Link
                        to="/shop"
                        className="inline-flex h-12 items-center justify-center rounded-full btn-electric font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider"
                    >
                        Continue Shopping
                    </Link>
                </div>
                <p className="mt-6 flex items-center justify-center gap-2 text-xs text-text-secondary font-medium">
                    <Package className="h-3.5 w-3.5 text-neon-cyan" /> Live tracking updates available anytime
                </p>
            </motion.div>
        </div>
    );
}
