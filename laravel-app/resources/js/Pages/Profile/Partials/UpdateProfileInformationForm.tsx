import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { ChangeEvent, FormEventHandler, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage().props.auth.user as any;
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const { data, setData, post, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name || '',
            username: user.username || '',
            email: user.email || '',
            avatar: null as File | null,
            remove_avatar: false as boolean,
            _method: 'patch',
        });

    useEffect(() => {
        if (data.avatar instanceof File) {
            const url = URL.createObjectURL(data.avatar);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
        setPreviewUrl(null);
    }, [data.avatar]);

    useEffect(() => {
        if (recentlySuccessful) {
            setData('avatar', null);
            setData('remove_avatar', false);
            toast.success('Profile updated successfully!', {
                icon: '👤',
                duration: 4000,
            });
        }
    }, [recentlySuccessful]);

    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;

        if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
            toast.error('Only JPG, PNG, GIF, or WebP images are allowed.');
            e.target.value = '';
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            toast.error('Image must be 2MB or smaller.');
            e.target.value = '';
            return;
        }

        setData((prev) => ({
            ...prev,
            avatar: file,
            remove_avatar: false,
        }));
    };

    const handleRemovePhoto = () => {
        setData((prev) => ({
            ...prev,
            avatar: null,
            remove_avatar: true,
        }));
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('profile.update'), {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const currentAvatarSrc = previewUrl
        ? previewUrl
        : !data.remove_avatar && user.avatar
            ? `/storage/${user.avatar}`
            : null;

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                    Profile Information
                </h2>

                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    Update your account's profile information, photo, and email address.
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                <div>
                    <InputLabel htmlFor="name" value="Name" />

                    <TextInput
                        id="name"
                        className="mt-1 block w-full"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        isFocused
                        autoComplete="name"
                    />

                    <InputError className="mt-2" message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="username" value="Username" />
                    <TextInput
                        id="username"
                        className="mt-1 block w-full"
                        value={data.username}
                        onChange={(e) => setData('username', e.target.value)}
                        required
                        autoComplete="username"
                    />
                    <InputError className="mt-2" message={errors.username} />
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/20 border border-gray-100 dark:border-gray-800/50">
                    <div className="relative group shrink-0">
                        <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white text-2xl font-bold shadow-lg overflow-hidden">
                            {currentAvatarSrc ? (
                                <img src={currentAvatarSrc} alt="Avatar Preview" className="w-full h-full object-cover" />
                            ) : (
                                (user.name || user.username)?.charAt(0)?.toUpperCase() ?? 'U'
                            )}
                        </div>
                    </div>

                    <div className="flex-1 w-full">
                        <div className="flex items-center justify-between mb-2">
                            <InputLabel htmlFor="avatar" value="Profile Photo" />
                            {(user.avatar || data.avatar) && !data.remove_avatar && (
                                <button
                                    type="button"
                                    onClick={handleRemovePhoto}
                                    className="text-xs font-semibold text-rose-500 hover:text-rose-400 transition-colors"
                                >
                                    Remove photo
                                </button>
                            )}
                        </div>
                        <div className="relative">
                            <input
                                id="avatar"
                                type="file"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                onChange={handleFileSelect}
                                accept="image/jpeg,image/png,image/gif,image/webp"
                            />
                            <div className="px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-400 flex items-center justify-between group-hover:border-indigo-500 transition-colors">
                                <span className="truncate">
                                    {data.avatar
                                        ? (data.avatar as File).name
                                        : data.remove_avatar
                                            ? 'Photo will be removed on save'
                                            : 'Choose new image...'}
                                </span>
                                <span className="text-indigo-600 dark:text-cyan-400 font-bold shrink-0 ml-2">Browse</span>
                            </div>
                        </div>
                        <p className="mt-2 text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                            JPG, PNG, GIF or WebP. Max 2MB.
                        </p>
                        <InputError className="mt-2" message={errors.avatar as string} />
                    </div>
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email" />

                    <TextInput
                        id="email"
                        type="email"
                        className="mt-1 block w-full"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />

                    <InputError className="mt-2" message={errors.email} />
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div>
                        <p className="mt-2 text-sm text-gray-800 dark:text-gray-200">
                            Your email address is unverified.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="ml-1 rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-100 dark:focus:ring-offset-gray-800"
                            >
                                Click here to re-send the verification email.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-green-600 dark:text-green-400">
                                A new verification link has been sent to your email address.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing}>Save</PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Saved.
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
