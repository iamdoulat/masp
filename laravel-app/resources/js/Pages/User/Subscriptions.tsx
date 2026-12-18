import UserLayout from '@/Layouts/UserLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { ReactNode, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '@/Components/Modal';

interface Plan { id: number; name: string; price: number; max_services: number; max_sessions: number; description: string; }
interface Sub { status: string; plan: { id: number; name: string; price: number; } | null; current_period_end: string; }

export default function Subscriptions({ plans, currentSubscription }: { plans: Plan[], currentSubscription: Sub | null }) {
    const { props } = usePage();
    const globalSettings = (props as any).global_settings || {};

    const [confirmingCancel, setConfirmingCancel] = useState(false);

    // Checkout Modal State
    const [showCheckout, setShowCheckout] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
    const [selectedGateway, setSelectedGateway] = useState<string>('');

    const { setData, post, processing, reset } = useForm({ plan_id: 0, payment_method: 'free' });

    // Available gateways based on settings
    const gateways = [
        { id: 'bank', name: 'Bank Transfer', icon: '🏦', enabled: globalSettings.payment_bank_enabled === '1' },
        { id: 'offline', name: 'Offline Payment', icon: '💵', enabled: globalSettings.payment_offline_enabled === '1' },
        { id: 'stripe', name: 'Credit Card (Stripe)', icon: '💳', enabled: globalSettings.payment_stripe_enabled === '1' },
        { id: 'paypal', name: 'PayPal', icon: '🅿️', enabled: globalSettings.payment_paypal_enabled === '1' },
        { id: 'wise', name: 'Wise', icon: '🦉', enabled: globalSettings.payment_wise_enabled === '1' },
        { id: 'payoneer', name: 'Payoneer', icon: '🔄', enabled: globalSettings.payment_payoneer_enabled === '1' },
    ].filter(g => g.enabled);

    const handleSubscribeClick = (plan: Plan) => {
        setData({ plan_id: plan.id, payment_method: 'free' });
        if (Number(plan.price) === 0) {
            submitSubscription(plan.id, 'free');
        } else {
            setSelectedPlan(plan);
            setSelectedGateway('');
            setShowCheckout(true);
        }
    };

    const submitSubscription = (planId: number, paymentMethod: string) => {
        setData({ plan_id: planId, payment_method: paymentMethod });
        post('/subscriptions', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(paymentMethod === 'free' || paymentMethod === 'stripe' || paymentMethod === 'paypal'
                    ? 'Subscription activated successfully!'
                    : 'Subscription request submitted and is pending approval.');
                setShowCheckout(false);
                reset();
            },
            onError: () => toast.error('Failed to process subscription')
        });
    };

    const handleCancel = () => {
        router.delete('/subscriptions', {
            onSuccess: () => {
                toast.success('Subscription cancelled');
                setConfirmingCancel(false);
            },
            onError: () => toast.error('Failed to cancel subscription'),
            preserveScroll: true
        });
    };

    return (
        <>
            <Head title="Subscriptions" />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Subscription Plans</h1>
                        <p className="text-gray-500 dark:text-gray-400">Choose a plan that fits your needs.</p>
                    </div>
                </div>

                {currentSubscription && (
                    <div className={`rounded-xl border p-5 shadow-lg backdrop-blur-sm ${currentSubscription.status === 'active'
                        ? 'bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border-emerald-500/20 shadow-emerald-500/5'
                        : 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/20 shadow-amber-500/5'
                        }`}>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl ${currentSubscription.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                                    }`}>
                                    {currentSubscription.status === 'active' ? '✓' : '⏳'}
                                </div>
                                <div>
                                    <h3 className={`font-bold text-lg ${currentSubscription.status === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                                        }`}>
                                        {currentSubscription.status === 'active' ? 'Active Subscription' : 'Pending Activation'}
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        You are currently on the <strong className="text-gray-900 dark:text-white font-semibold">{currentSubscription.plan?.name}</strong> plan.
                                        {currentSubscription.status === 'pending' && <span className="block mt-1">Your payment is being verified by an administrator.</span>}
                                    </p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Renews on {new Date(currentSubscription.current_period_end).toLocaleDateString()}</p>
                                </div>
                            </div>
                            {currentSubscription.status === 'active' && (
                                <button
                                    onClick={() => setConfirmingCancel(true)}
                                    className="text-sm text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-red-500/30 dark:hover:border-red-900/30"
                                >
                                    Cancel Plan
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {plans.map(p => {
                        const isCurrentActive = currentSubscription?.plan?.id === p.id && currentSubscription.status === 'active';
                        const isCurrentPending = currentSubscription?.plan?.id === p.id && currentSubscription.status === 'pending';
                        const isCurrent = isCurrentActive || isCurrentPending;

                        return (
                            <div key={p.id} className={`relative rounded-2xl bg-white dark:bg-gray-900/60 border ${isCurrent ? (isCurrentActive ? 'border-indigo-500' : 'border-amber-500') : 'border-gray-200 dark:border-gray-800/50'} p-6 flex flex-col hover:border-indigo-500/30 transition-all shadow-sm dark:shadow-xl backdrop-blur-sm`}>
                                {isCurrent && (
                                    <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 text-white text-[10px] font-bold uppercase tracking-wider rounded-full shadow-lg ${isCurrentActive ? 'bg-indigo-500' : 'bg-amber-600'}`}>
                                        {isCurrentActive ? 'Current Plan' : 'Pending'}
                                    </div>
                                )}
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{p.name}</h3>
                                <div className="mb-4">
                                    <span className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">${p.price}</span>
                                    <span className="text-gray-400 dark:text-gray-500 ml-1 italic">/month</span>
                                </div>
                                {p.description && <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 leading-relaxed">{p.description}</p>}

                                <ul className="space-y-3 text-sm text-gray-600 dark:text-gray-300 mb-8 flex-1">
                                    <li className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-xs shadow-inner">✓</div>
                                        <span>Up to <span className="text-gray-900 dark:text-white font-medium">{p.max_sessions}</span> parallel sessions</span>
                                    </li>
                                    <li className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-xs shadow-inner">✓</div>
                                        <span>Connect up to <span className="text-gray-900 dark:text-white font-medium">{p.max_services}</span> services</span>
                                    </li>
                                    <li className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xs shadow-inner">✓</div>
                                        <span className="text-gray-400 italic">Premium 24/7 Support</span>
                                    </li>
                                </ul>

                                <button
                                    onClick={() => handleSubscribeClick(p)}
                                    disabled={processing || isCurrentActive}
                                    className={`w-full py-3 rounded-xl font-bold transition-all duration-300 shadow-lg ${isCurrentActive
                                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 cursor-not-allowed border border-gray-200 dark:border-gray-700/50'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-500/30 active:scale-[0.98]'
                                        }`}
                                >
                                    {isCurrentActive ? 'Active Now' : (isCurrentPending ? 'Pending Approval (Cancel to Switch)' : (currentSubscription ? 'Switch to this Plan' : 'Get Started'))}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Checkout Modal */}
            <Modal show={showCheckout && selectedPlan !== null} onClose={() => setShowCheckout(false)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Checkout</h2>
                        <button onClick={() => setShowCheckout(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 mb-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-center mb-1">
                            <span className="text-gray-500 dark:text-gray-400 text-sm">Selected Plan</span>
                            <span className="text-gray-900 dark:text-white font-bold">{selectedPlan?.name}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 dark:text-gray-400 text-sm">Total Price</span>
                            <span className="text-indigo-600 dark:text-indigo-400 font-bold text-lg">${selectedPlan?.price}/mo</span>
                        </div>
                    </div>

                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Select Payment Method</h3>

                    {gateways.length > 0 ? (
                        <div className="space-y-3 mb-8">
                            {gateways.map(g => (
                                <label key={g.id} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${selectedGateway === g.id
                                    ? 'bg-indigo-600/10 border-indigo-500 ring-1 ring-indigo-500'
                                    : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 hover:border-indigo-300 dark:hover:border-gray-700 shadow-sm'
                                    }`}>
                                    <input
                                        type="radio"
                                        name="payment_method"
                                        value={g.id}
                                        checked={selectedGateway === g.id}
                                        onChange={() => setSelectedGateway(g.id)}
                                        className="hidden"
                                    />
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedGateway === g.id ? 'border-indigo-500' : 'border-gray-300 dark:border-gray-600'
                                        }`}>
                                        {selectedGateway === g.id && <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />}
                                    </div>
                                    <span className="text-xl">{g.icon}</span>
                                    <span className="text-gray-900 dark:text-white font-medium">{g.name}</span>
                                </label>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm mb-6">
                            No payment gateways are currently configured. Please contact the administrator.
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
                        <button onClick={() => setShowCheckout(false)} className="px-5 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white font-medium transition-colors">Cancel</button>
                        <button
                            onClick={() => selectedPlan && submitSubscription(selectedPlan.id, selectedGateway)}
                            disabled={processing || !selectedGateway}
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 active:scale-95"
                        >
                            {processing ? 'Processing...' : 'Complete Purchase'}
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Cancel Confirmation Modal */}
            <Modal show={confirmingCancel} onClose={() => setConfirmingCancel(false)} maxWidth="md">
                <div className="p-6 bg-white dark:bg-gray-900">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Cancel Subscription</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">Are you sure you want to cancel your <span className="text-gray-900 dark:text-white font-semibold">{currentSubscription?.plan?.name}</span> plan? You will lose access to premium features at the end of the current billing cycle.</p>
                    <div className="flex justify-end gap-3">
                        <button onClick={() => setConfirmingCancel(false)} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-white text-sm transition-colors">Keep Plan</button>
                        <button onClick={handleCancel} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm transition-colors shadow-lg shadow-red-500/20">Yes, Cancel Plan</button>
                    </div>
                </div>
            </Modal>
        </>
    );
}

Subscriptions.layout = (page: ReactNode) => <UserLayout>{page}</UserLayout>;
