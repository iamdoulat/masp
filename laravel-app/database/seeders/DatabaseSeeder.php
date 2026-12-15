<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create admin user (password: admin123)
        User::firstOrCreate(
            ['email' => 'admin@masm.com'],
            [
                'name' => 'Admin',
                'password' => 'admin123',
                'username' => 'Admin',
                'role' => 'admin',
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        // Create default notification settings
        $this->call(SettingSeeder::class);
    }
}
