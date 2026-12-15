import { motion } from "framer-motion";
import { Check, Watch } from "lucide-react";

const COMPARISON_FEATURES = [
    { feature: "Premium stainless steel & leather straps" },
    { feature: "Scratch-resistant glass & crystal clarity" },
    { feature: "Water-resistant everyday durability" },
    { feature: "Luxury look at honest prices" },
    { feature: "Fast delivery & Cash on Delivery nationwide" },
    { feature: "Verified craftsmanship & quality guarantee" },
];

export function WhyChooseUsComparison() {
    return (
        <section className="py-10 sm:py-16">
            <div className="container-bk max-w-4xl px-3 sm:px-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5 }}
                    className="text-center mb-6 sm:mb-10 space-y-2"
                >
                    <h2 className="font-display text-xl sm:text-4xl font-black text-white tracking-tight">
                        Why Choose <span className="text-neon-cyan">BK Store</span> Pakistan
                    </h2>
                    <div className="inline-flex items-center gap-2 text-[10px] sm:text-sm font-bold uppercase tracking-widest text-text-secondary pt-0.5">
                        <span className="text-white">BK STORE</span>
                        <Watch className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-neon-cyan" />
                        <span>VS Others</span>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="overflow-hidden rounded-2xl sm:rounded-3xl neon-card"
                >
                    <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                            <tr className="border-b border-neon-sky/25">
                                <th className="py-3.5 sm:py-4 px-3 sm:px-6 font-display font-bold text-xs sm:text-base text-white w-[50%]">
                                    Features
                                </th>
                                <th className="py-3.5 sm:py-4 px-1.5 sm:px-6 bg-gradient-to-r from-[#0A4BFF] to-[#00A6FF] text-white text-center font-display font-black text-[10px] sm:text-base tracking-wider uppercase w-[25%]">
                                    BK STORE
                                </th>
                                <th className="py-3.5 sm:py-4 px-1.5 sm:px-6 bg-[#040A18] text-slate-400 text-center font-bold text-[10px] sm:text-base tracking-wider uppercase w-[25%]">
                                    Others
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neon-sky/15">
                            {COMPARISON_FEATURES.map((row) => (
                                <tr key={row.feature} className="hover:bg-white/[0.03] transition-colors">
                                    <td className="py-3 sm:py-4 px-3 sm:px-6 font-semibold text-[11px] sm:text-sm text-slate-100 leading-tight">
                                        {row.feature}
                                    </td>
                                    <td className="py-3 sm:py-4 px-1.5 sm:px-6 text-center border-x border-neon-sky/20 bg-neon-blue/10">
                                        <div className="mx-auto flex h-6 w-6 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-neon-cyan text-slate-950 shadow-[0_0_10px_rgba(0,210,255,0.6)]">
                                            <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[3]" />
                                        </div>
                                    </td>
                                    <td className="py-3 sm:py-4 px-1.5 sm:px-6 text-center">
                                        <span className="text-sm sm:text-lg font-bold text-slate-500">✕</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </motion.div>
            </div>
        </section>
    );
}
