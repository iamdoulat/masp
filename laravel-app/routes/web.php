<?php

use App\Http\Controllers\LandingController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Admin;
use App\Http\Controllers\User;
use Illuminate\Support\Facades\Route;

// Public single-page landing page & lead capture
Route::get('/', [LandingController::class, 'index'])->name('home');
Route::post('/contact', [LandingController::class, 'submitContact'])
    ->middleware('throttle:10,1')
    ->name('landing.contact');
Route::post('/newsletter', [LandingController::class, 'subscribeNewsletter'])
    ->middleware('throttle:10,1')
    ->name('landing.newsletter');

// User routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', function () {
        if (auth()->user()->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }
        return app(User\DashboardController::class)->index(request());
    })->name('dashboard');

    Route::get('/subscriptions', [User\SubscriptionController::class, 'index'])->name('user.subscriptions');
    Route::post('/subscriptions', [User\SubscriptionController::class, 'subscribe'])->name('user.subscribe');
    Route::delete('/subscriptions', [User\SubscriptionController::class, 'cancel'])->name('user.subscription.cancel');

    Route::get('/extension', [User\ExtensionController::class, 'index'])->name('user.extension');
    Route::get('/extension/download', [User\ExtensionController::class, 'download'])->name('user.extension.download');
    Route::post('/sessions/revoke-all', [User\DashboardController::class, 'revokeAll'])->name('user.sessions.revokeAll');
    Route::delete('/sessions/{session}', [User\DashboardController::class, 'revokeSession'])->name('user.sessions.destroy');
    Route::post('/impersonate/stop', [Admin\UserController::class, 'stopImpersonating'])->name('impersonate.stop');
});

// Profile routes
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar'])->name('profile.avatar');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// ── Admin Routes ──
Route::middleware(['auth', 'verified', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    // Dashboard
    Route::get('/', [Admin\DashboardController::class, 'index'])->name('dashboard');

    // Services
    Route::get('/services', [Admin\ServiceController::class, 'index'])->name('services.index');
    Route::post('/services', [Admin\ServiceController::class, 'store'])->name('services.store');
    Route::put('/services/{service}', [Admin\ServiceController::class, 'update'])->name('services.update');
    Route::delete('/services/{service}', [Admin\ServiceController::class, 'destroy'])->name('services.destroy');

    // Accounts
    Route::get('/accounts', [Admin\AccountController::class, 'index'])->name('accounts.index');
    Route::post('/accounts', [Admin\AccountController::class, 'store'])->name('accounts.store');
    Route::put('/accounts/{account}', [Admin\AccountController::class, 'update'])->name('accounts.update');
    Route::post('/accounts/{account}/clear-cookies', [Admin\AccountController::class, 'clearCookies'])->name('accounts.clearCookies');
    Route::delete('/accounts/{account}', [Admin\AccountController::class, 'destroy'])->name('accounts.destroy');

    // Users
    Route::get('/users', [Admin\UserController::class, 'index'])->name('users.index');
    Route::post('/users', [Admin\UserController::class, 'store'])->name('users.store');
    Route::put('/users/{user}', [Admin\UserController::class, 'update'])->name('users.update');
    Route::put('/users/{user}/clear-device', [Admin\UserController::class, 'clearDevice'])->name('users.clearDevice');
    Route::post('/users/{user}/impersonate', [Admin\UserController::class, 'impersonate'])->name('users.impersonate');
    Route::delete('/users/{user}', [Admin\UserController::class, 'destroy'])->name('users.destroy');

    // Subscriptions
    Route::get('/subscriptions', [Admin\SubscriptionController::class, 'index'])->name('subscriptions.index');
    Route::post('/subscriptions/plans', [Admin\SubscriptionController::class, 'storePlan'])->name('subscriptions.storePlan');
    Route::put('/subscriptions/plans/{plan}', [Admin\SubscriptionController::class, 'updatePlan'])->name('subscriptions.updatePlan');
    Route::delete('/subscriptions/plans/{plan}', [Admin\SubscriptionController::class, 'destroyPlan'])->name('subscriptions.destroyPlan');
    Route::put('/subscriptions/{subscription}/status', [Admin\SubscriptionController::class, 'updateStatus'])->name('subscriptions.updateStatus');
    Route::put('/subscriptions/{subscription}', [Admin\SubscriptionController::class, 'updateSubscription'])->name('subscriptions.updateSubscription');

    // Sessions
    Route::get('/sessions', [Admin\SessionController::class, 'index'])->name('sessions.index');
    Route::delete('/sessions', [Admin\SessionController::class, 'destroyAll'])->name('sessions.destroyAll');
    Route::delete('/sessions/inactive', [Admin\SessionController::class, 'destroyInactive'])->name('sessions.destroyInactive');
    Route::delete('/sessions/{session}', [Admin\SessionController::class, 'destroy'])->name('sessions.destroy');

    // Settings
    Route::get('/settings', [Admin\SettingController::class, 'index'])->name('settings.index');
    Route::post('/settings/bulk', [Admin\SettingController::class, 'bulkUpdate'])->name('settings.bulkUpdate');
    Route::post('/settings/test-email', [Admin\SettingController::class, 'testEmail'])->name('settings.testEmail');
    Route::post('/settings/test-sms', [Admin\SettingController::class, 'testSms'])->name('settings.testSms');
    Route::post('/settings/test-whatsapp', [Admin\SettingController::class, 'testWhatsapp'])->name('settings.testWhatsapp');
    Route::post('/settings/fetch-whatsapp-templates', [Admin\SettingController::class, 'fetchWhatsappTemplates'])->name('settings.fetchWhatsappTemplates');
    Route::post('/settings/test-notification', [Admin\SettingController::class, 'testNotification'])->name('settings.testNotification');

    // Marketing routes
    Route::group(['prefix' => 'marketing'], function () {
        Route::get('/contacts', [App\Http\Controllers\Admin\ContactController::class, 'index'])->name('marketing.contacts');
        Route::post('/contacts', [App\Http\Controllers\Admin\ContactController::class, 'store'])->name('marketing.contacts.store');
        Route::delete('/contacts/{id}', [App\Http\Controllers\Admin\ContactController::class, 'destroy'])->name('marketing.contacts.destroy');

        Route::get('/campaigns', [App\Http\Controllers\Admin\CampaignController::class, 'index'])->name('marketing.campaigns');
        Route::post('/campaigns', [App\Http\Controllers\Admin\CampaignController::class, 'store'])->name('marketing.campaigns.store');
        Route::get('/campaigns/{id}', [App\Http\Controllers\Admin\CampaignController::class, 'show'])->name('marketing.campaigns.show');
        Route::post('/campaigns/{id}/send', [App\Http\Controllers\Admin\CampaignController::class, 'send'])->name('marketing.campaigns.send');
        Route::post('/campaigns/test', [App\Http\Controllers\Admin\CampaignController::class, 'test'])->name('marketing.campaigns.test');

        Route::get('/contact-lists', [App\Http\Controllers\Admin\ContactListController::class, 'index'])->name('marketing.contact-lists');
        Route::post('/contact-lists', [App\Http\Controllers\Admin\ContactListController::class, 'store'])->name('marketing.contact-lists.store');
        Route::delete('/contact-lists/{id}', [App\Http\Controllers\Admin\ContactListController::class, 'destroy'])->name('marketing.contact-lists.destroy');
    });

    // Extensions
    Route::get('/extensions', [Admin\ExtensionController::class, 'index'])->name('extensions.index');
    Route::post('/extensions/upload', [Admin\ExtensionController::class, 'upload'])->name('extensions.upload');
    Route::get('/extensions/download', [Admin\ExtensionController::class, 'download'])->name('extensions.download');
    Route::delete('/extensions/{extension}', [Admin\ExtensionController::class, 'destroy'])->name('extensions.destroy');
});

require __DIR__ . '/auth.php';
