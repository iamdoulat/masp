<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->constrained()->onDelete('cascade');
            $table->string('email');
            $table->text('password_enc');
            $table->text('cookies_enc')->nullable();
            $table->enum('status', ['active', 'inactive', 'banned', 'expired'])->default('active');
            $table->integer('max_users')->default(1);
            $table->timestamp('cookies_updated_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['service_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('accounts');
    }
};
